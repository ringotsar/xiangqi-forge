// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'bun:test';
import {
  decodeHumanVsBotMatchSnapshot,
  restoreHumanVsBotMatch,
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
    version: 1,
    humanColor: 'red',
    turn: game.getTurn(),
    moves: [{ from, to }],
    fen: game.getFen(),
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
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('purges a corrupt legacy entry instead of keeping it forever (M4)', () => {
  localStorage.setItem('xiangqi-forge_suspended_solo_v1', '{not-json');
  expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  expect(localStorage.getItem('xiangqi-forge_suspended_solo_v1')).toBeNull();
});

it('round-trips a valid match, including the bot-to-move state and both clocks', () => {
  const saved = snapshot();
  expect(saved.turn).toBe('black');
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

it('migrates the former single slot into its persona slot with an unknown date', () => {
  const saved = snapshot('hard');
  localStorage.setItem('xiangqi-forge_suspended_solo_v1', JSON.stringify(saved));

  expect(loadSuspendedHumanVsBotMatch('hard')).toEqual({ snapshot: saved, savedAt: 0 });
  expect(localStorage.getItem('xiangqi-forge_suspended_solo_v1')).toBeNull();
  expect(loadAllSuspendedHumanVsBotMatches()).toEqual([{ snapshot: saved, savedAt: 0 }]);
});

it('migrates a former solo-named persona slot into the humanVsBot slot', () => {
  const saved = snapshot('easy');
  const legacyKey = 'xiangqi-forge_suspended_solo_v1:easy';
  localStorage.setItem(legacyKey, JSON.stringify({ savedAt: 42, snapshot: saved }));

  expect(loadSuspendedHumanVsBotMatch('easy')).toEqual({ snapshot: saved, savedAt: 42 });
  expect(localStorage.getItem(legacyKey)).toBeNull();
  expect(JSON.parse(localStorage.getItem(`${SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT}:easy`)!)).toEqual({
    savedAt: 42,
    snapshot: saved,
  });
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

it('rejects unsupported versions, flagged clocks, illegal history and mismatched positions', () => {
  const saved = snapshot();
  expect(decodeHumanVsBotMatchSnapshot({ ...saved, version: 2 })).toBeNull();
  expect(
    decodeHumanVsBotMatchSnapshot({
      ...saved,
      clock: { ...saved.clock, remainingMs: { red: 0, black: 12 } },
    }),
  ).toBeNull();
  expect(
    decodeHumanVsBotMatchSnapshot({
      ...saved,
      moves: [{ from: { col: 4, row: 4 }, to: { col: 4, row: 5 } }],
    }),
  ).toBeNull();
  expect(decodeHumanVsBotMatchSnapshot({ ...saved, fen: new XiangqiGame().getFen() })).toBeNull();
  expect(decodeHumanVsBotMatchSnapshot({ ...saved, turn: 'red' })).toBeNull();
});

it('ignores malformed or oversized storage and does not overwrite a valid match with an invalid one', () => {
  localStorage.setItem(SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT, '{');
  expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  localStorage.setItem(SUSPENDED_HUMAN_VS_BOT_STORAGE_SLOT, ' '.repeat(256_001));
  expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  const saved = snapshot();
  expect(saveSuspendedHumanVsBotMatch(saved)).toBe(true);
  expect(saveSuspendedHumanVsBotMatch({ ...saved, turn: 'red' })).toBe(false);
  expect(loadSuspendedHumanVsBotMatch('easy')?.snapshot).toEqual(saved);
});

it('handles unavailable browser storage without interrupting startup', () => {
  const saved = snapshot();
  vi.stubGlobal('window', {
    get localStorage() {
      throw new Error('blocked');
    },
  });
  expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  expect(loadAllSuspendedHumanVsBotMatches()).toEqual([]);
  expect(saveSuspendedHumanVsBotMatch(saved)).toBe(false);
  expect(clearSuspendedHumanVsBotMatch('easy')).toBe(false);
});

it('restores a linked move record and uses the saved persona, camp and cadence', () => {
  const saved = snapshot();
  const game = new XiangqiGame();
  const second = { from: { col: 1, row: 7 }, to: { col: 4, row: 7 } };
  for (const { from, to } of [...saved.moves, second])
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
  expect(restoreHumanVsBotMatch({ ...saved, version: 2 }, context)).toBeNull();
  expect(describeBot).not.toHaveBeenCalled();
  const restored = restoreHumanVsBotMatch(
    {
      ...saved,
      humanColor: 'black',
      moves: [...saved.moves, second],
      turn: game.getTurn(),
      fen: game.getFen(),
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

it.each([
  ['hce', 'fairy-stockfish-hce'],
  ['nnue', 'fairy-stockfish-nnue'],
] as const)('migrates the saved solo engine %s to %s', (legacy, current) => {
  const saved = snapshot();
  expect(
    decodeHumanVsBotMatchSnapshot({ ...saved, opponent: { ...saved.opponent, engine: legacy } })
      ?.opponent.engine,
  ).toBe(current);
});
