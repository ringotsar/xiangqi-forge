// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'bun:test';
import {
  MAX_SUSPENDED_PLIES,
  decodeHumanVsBotMatchSnapshot,
  movesToUciMovetext,
  restoreHumanVsBotMatch,
  snapshotProgress,
  type HumanVsBotMatchSnapshot,
} from '@xiangqi-forge/core/game-mode';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { TIME_CONTROLS } from '@xiangqi-forge/core/time-control';
import {
  clearSuspendedHumanVsBotMatch,
  loadAllSuspendedHumanVsBotMatches,
  loadSuspendedHumanVsBotMatch,
  saveSuspendedHumanVsBotMatch,
  type SuspendedHumanVsBotPersona,
} from '../modules/solo-game/human-vs-bot-match-storage';

const SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT = 'xiangqi-forge_suspended_humanvsbot_v1';

function snapshot(persona: SuspendedHumanVsBotPersona = 'easy'): HumanVsBotMatchSnapshot {
  const game = new XiangqiGame();
  const from = { col: 1, row: 2 };
  const to = { col: 4, row: 2 };
  expect(game.makeMove(from, to)).not.toBeNull();
  return {
    version: 2,
    humanColor: 'red',
    opponent: {
      persona,
      nodes: 2000,
      depth: 4,
      movetimeMs: 1200,
      minMoveDelayMs: 600,
      multiPv: 4,
      skillLevel: 3,
      engine: 'fairy-stockfish-hce',
    },
    clock: { control: TIME_CONTROLS[0]!, remainingMs: { red: 59_321, black: 60_000 } },
    pgn: movesToUciMovetext(game.getHistory()),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('round-trips a valid match, including the bot-to-move state and both clocks', () => {
  const saved = snapshot();
  expect(snapshotProgress(saved)).toEqual({ plies: 1, turn: 'black' });
  expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  expect(saveSuspendedHumanVsBotMatch(saved, 1_700_000_000_000)).toBe(true);
  expect(loadSuspendedHumanVsBotMatch('easy')).toEqual({
    snapshot: saved,
    savedAt: 1_700_000_000_000,
  });
  expect(clearSuspendedHumanVsBotMatch('easy')).toBe(true);
  expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
});

it('isolates slots per persona and lists every saved match newest first (PMB-07)', () => {
  expect(saveSuspendedHumanVsBotMatch(snapshot('easy'), 1_000)).toBe(true);
  expect(saveSuspendedHumanVsBotMatch(snapshot('hard'), 3_000)).toBe(true);
  expect(saveSuspendedHumanVsBotMatch(snapshot('medium'), 2_000)).toBe(true);

  expect(loadSuspendedHumanVsBotMatch('expert')).toBeNull();
  expect(loadSuspendedHumanVsBotMatch('easy')?.snapshot.opponent.persona).toBe('easy');
  expect(
    loadAllSuspendedHumanVsBotMatches().map((match) => match.snapshot.opponent.persona),
  ).toEqual(['hard', 'medium', 'easy']);

  // Clearing one persona never touches the others.
  expect(clearSuspendedHumanVsBotMatch('hard')).toBe(true);
  expect(loadSuspendedHumanVsBotMatch('hard')).toBeNull();
  expect(loadSuspendedHumanVsBotMatch('easy')).not.toBeNull();
  expect(loadSuspendedHumanVsBotMatch('medium')).not.toBeNull();

  // A persona slot only ever holds its own persona's snapshot.
  localStorage.setItem(
    'xiangqi-forge_suspended_humanvsbot_v1:expert',
    JSON.stringify({ savedAt: 9_999, snapshot: snapshot('easy') }),
  );
  expect(loadSuspendedHumanVsBotMatch('expert')).toBeNull();
});

it('bounds savedAt at the storage boundary (round-2 review M1)', () => {
  const saved = snapshot('easy');
  const slot = `${SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT}:easy`;
  // `1e999` parses to Infinity; negatives and out-of-Date-range stamps are unknown dates.
  for (const raw of ['1e999', '-5', '1e16', '"soon"']) {
    localStorage.setItem(slot, `{"savedAt":${raw},"snapshot":${JSON.stringify(saved)}}`);
    expect(loadSuspendedHumanVsBotMatch('easy')).toEqual({ snapshot: saved, savedAt: 0 });
  }
  localStorage.setItem(slot, JSON.stringify({ savedAt: 1234, snapshot: saved }));
  expect(loadSuspendedHumanVsBotMatch('easy')?.savedAt).toBe(1234);
});

it('rejects unsupported versions, flagged clocks and unreadable PGN', () => {
  const saved = snapshot();
  expect(decodeHumanVsBotMatchSnapshot({ ...saved, version: 1 })).toBeNull();
  expect(
    decodeHumanVsBotMatchSnapshot({
      ...saved,
      clock: { ...saved.clock, remainingMs: { red: 0, black: 12 } },
    }),
  ).toBeNull();
  // A single unreadable token voids the whole stored history.
  expect(decodeHumanVsBotMatchSnapshot({ ...saved, pgn: `${saved.pgn} zzzz` })).toBeNull();
  // A well-formed token that is illegal in position is rejected too.
  expect(decodeHumanVsBotMatchSnapshot({ ...saved, pgn: '1. e4e5 e4e5 *' })).toBeNull();
});

it('rejects histories beyond the safety cap, but still counts their plies', () => {
  const saved = snapshot();
  const cycle = [
    { from: { col: 1, row: 0 }, to: { col: 2, row: 2 } },
    { from: { col: 7, row: 9 }, to: { col: 6, row: 7 } },
    { from: { col: 2, row: 2 }, to: { col: 1, row: 0 } },
    { from: { col: 6, row: 7 }, to: { col: 7, row: 9 } },
  ];
  const shuttle = movesToUciMovetext(
    Array.from({ length: MAX_SUSPENDED_PLIES + 1 }, (_, i) => cycle[i % 4]!),
  );
  expect(decodeHumanVsBotMatchSnapshot({ ...saved, pgn: shuttle })).toBeNull();
  expect(snapshotProgress({ ...saved, pgn: shuttle })?.plies).toBe(MAX_SUSPENDED_PLIES + 1);
});

it('rejects a movetext that already finished the game by triple repetition, under the cap', () => {
  const saved = snapshot();
  const cycle = [
    { from: { col: 1, row: 0 }, to: { col: 2, row: 2 } },
    { from: { col: 7, row: 9 }, to: { col: 6, row: 7 } },
    { from: { col: 2, row: 2 }, to: { col: 1, row: 0 } },
    { from: { col: 6, row: 7 }, to: { col: 7, row: 9 } },
  ];
  // Eight plies: the initial position occurs for the third time, so the
  // replay ends the game before the movetext does.
  const repetition = movesToUciMovetext(Array.from({ length: 8 }, (_, i) => cycle[i % 4]!));
  expect(decodeHumanVsBotMatchSnapshot({ ...saved, pgn: repetition })).toBeNull();
});

it('rejects a non-standard FEN header and an oversized movetext', () => {
  const saved = snapshot();
  expect(
    decodeHumanVsBotMatchSnapshot({
      ...saved,
      pgn: '[FEN "4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1"]\n\n1. b3e3 *',
    }),
  ).toBeNull();
  const oversized = `1. b3e3 h8e8 {${'x'.repeat(17_000)}}\n*`;
  expect(oversized.length).toBeGreaterThan(16_384);
  expect(decodeHumanVsBotMatchSnapshot({ ...saved, pgn: oversized })).toBeNull();
});

it('ignores malformed or oversized storage and does not overwrite a valid match with an invalid one', () => {
  localStorage.setItem(`${SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT}:easy`, '{');
  expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  localStorage.setItem(`${SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT}:easy`, ' '.repeat(256_001));
  expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  const saved = snapshot();
  expect(saveSuspendedHumanVsBotMatch(saved)).toBe(true);
  expect(saveSuspendedHumanVsBotMatch({ ...saved, pgn: '1. e4e5 e4e5 *' })).toBe(false);
  expect(loadSuspendedHumanVsBotMatch('easy')?.snapshot).toEqual(saved);
});

it('falls back to session memory when browser storage is unavailable', () => {
  const saved = snapshot();
  vi.stubGlobal('window', {
    get localStorage() {
      throw new Error('blocked');
    },
  });
  // The bare global must throw too: getPreferenceStorage() probes it after
  // window.localStorage, and under happy-dom it stays a working store —
  // stubbing only window would exercise real storage, not the fallback.
  vi.stubGlobal('localStorage', {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  });
  // Blocked storage (private mode): reads miss, writes land in the session
  // fallback and stay resumable until reload — nothing throws.
  expect(loadSuspendedHumanVsBotMatch('hard')).toBeNull();
  expect(saveSuspendedHumanVsBotMatch(saved)).toBe(true);
  expect(loadSuspendedHumanVsBotMatch('easy')?.snapshot).toEqual(saved);
  expect(clearSuspendedHumanVsBotMatch('easy')).toBe(true);
  expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
});

it('restores a linked move record and uses the saved persona, camp and cadence', () => {
  const saved = snapshot();
  const game = new XiangqiGame();
  const openingMove = { from: { col: 1, row: 2 }, to: { col: 4, row: 2 } };
  const secondMove = { from: { col: 1, row: 7 }, to: { col: 4, row: 7 } };
  for (const { from, to } of [openingMove, secondMove])
    expect(game.makeMove(from, to)).not.toBeNull();
  const describeBot = vi.fn(() => ({ name: 'Persona', title: 'Bot', elo: 1200 }));
  const context = {
    describeBot,
    now: new Date('2026-11-19T00:00:00Z'),
    labels: {
      humanName: 'Human',
      localRedName: 'Red',
      localBlackName: 'Black',
      eventVsBot: 'Versus {bot}',
      eventLocal: 'Local',
      eventSimulation: 'Simulation',
      sideRed: 'Red',
      sideBlack: 'Black',
    },
  };
  expect(restoreHumanVsBotMatch({ ...saved, version: 1 }, context)).toBeNull();
  expect(describeBot).not.toHaveBeenCalled();
  const restored = restoreHumanVsBotMatch(
    {
      ...saved,
      humanColor: 'black',
      pgn: movesToUciMovetext([openingMove, secondMove]),
    },
    context,
  )!;
  expect(describeBot).toHaveBeenCalledWith('easy');
  expect(restored.record.headers).toMatchObject({
    Red: 'Persona',
    Black: 'Human',
    TimeControl: '60+1',
    Result: '*',
  });
  expect(restored.game.getFen()).toBe(game.getFen());
  expect(restored.game.getHistory()).toHaveLength(2);
  const [first, last] = restored.record.mainLine;
  expect(first?.id).toMatch(/^bot_/);
  expect(last?.id).toMatch(/^custom_/);
  expect(restored.record.rootMoves).toEqual([first]);
  expect(first?.children).toEqual([last]);
  expect(last?.parentId).toBe(first?.id);
  expect(restored.record.allNodes.get(last!.id)).toBe(last);
});

it('rejects saved snapshots carrying a former engine name', () => {
  const saved = snapshot();
  expect(
    decodeHumanVsBotMatchSnapshot({ ...saved, opponent: { ...saved.opponent, engine: 'hce' } }),
  ).toBeNull();
  expect(
    decodeHumanVsBotMatchSnapshot({ ...saved, opponent: { ...saved.opponent, engine: 'nnue' } }),
  ).toBeNull();
});
