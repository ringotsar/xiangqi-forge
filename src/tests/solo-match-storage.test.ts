// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'bun:test';
import {
  decodeSoloMatchSnapshot,
  restoreSoloMatch,
  type SoloMatchSnapshot,
} from '@xiangqi-forge/core/game-mode';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { TIME_CONTROLS } from '@xiangqi-forge/core/time-control';
import {
  clearSuspendedSoloMatch,
  loadAllSuspendedSoloMatches,
  loadSuspendedSoloMatch,
  saveSuspendedSoloMatch,
  type SuspendedSoloPersona,
} from '../modules/solo-game/solo-match-storage';

const SUSPENDED_SOLO_STORAGE_SLOT = 'xiangqi-forge_suspended_solo_v1';

function snapshot(persona: SuspendedSoloPersona = 'easy'): SoloMatchSnapshot {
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

it('round-trips a valid match, including the bot-to-move state and both clocks', () => {
  const saved = snapshot();
  expect(saved.turn).toBe('black');
  expect(loadSuspendedSoloMatch('easy')).toBeNull();
  expect(saveSuspendedSoloMatch(saved, 1_700_000_000_000)).toBe(true);
  expect(loadSuspendedSoloMatch('easy')).toEqual({ snapshot: saved, savedAt: 1_700_000_000_000 });
  expect(clearSuspendedSoloMatch('easy')).toBe(true);
  expect(loadSuspendedSoloMatch('easy')).toBeNull();
});

it('isolates slots per persona and lists every saved match newest first (PMB-07)', () => {
  expect(saveSuspendedSoloMatch(snapshot('easy'), 1_000)).toBe(true);
  expect(saveSuspendedSoloMatch(snapshot('hard'), 3_000)).toBe(true);
  expect(saveSuspendedSoloMatch(snapshot('medium'), 2_000)).toBe(true);

  expect(loadSuspendedSoloMatch('expert')).toBeNull();
  expect(loadSuspendedSoloMatch('easy')?.snapshot.opponent.persona).toBe('easy');
  expect(loadAllSuspendedSoloMatches().map((match) => match.snapshot.opponent.persona)).toEqual([
    'hard',
    'medium',
    'easy',
  ]);

  // Clearing one persona never touches the others.
  expect(clearSuspendedSoloMatch('hard')).toBe(true);
  expect(loadSuspendedSoloMatch('hard')).toBeNull();
  expect(loadSuspendedSoloMatch('easy')).not.toBeNull();
  expect(loadSuspendedSoloMatch('medium')).not.toBeNull();

  // A persona slot only ever holds its own persona's snapshot.
  localStorage.setItem(
    'xiangqi-forge_suspended_solo_v1:expert',
    JSON.stringify({ savedAt: 9_999, snapshot: snapshot('easy') }),
  );
  expect(loadSuspendedSoloMatch('expert')).toBeNull();
});

it('migrates the former single slot into its persona slot with an unknown date', () => {
  const saved = snapshot('hard');
  localStorage.setItem(SUSPENDED_SOLO_STORAGE_SLOT, JSON.stringify(saved));

  expect(loadSuspendedSoloMatch('hard')).toEqual({ snapshot: saved, savedAt: 0 });
  expect(localStorage.getItem(SUSPENDED_SOLO_STORAGE_SLOT)).toBeNull();
  expect(loadAllSuspendedSoloMatches()).toEqual([{ snapshot: saved, savedAt: 0 }]);
});

it('rejects unsupported versions, flagged clocks, illegal history and mismatched positions', () => {
  const saved = snapshot();
  expect(decodeSoloMatchSnapshot({ ...saved, version: 2 })).toBeNull();
  expect(
    decodeSoloMatchSnapshot({
      ...saved,
      clock: { ...saved.clock, remainingMs: { red: 0, black: 12 } },
    }),
  ).toBeNull();
  expect(
    decodeSoloMatchSnapshot({
      ...saved,
      moves: [{ from: { col: 4, row: 4 }, to: { col: 4, row: 5 } }],
    }),
  ).toBeNull();
  expect(decodeSoloMatchSnapshot({ ...saved, fen: new XiangqiGame().getFen() })).toBeNull();
  expect(decodeSoloMatchSnapshot({ ...saved, turn: 'red' })).toBeNull();
});

it('ignores malformed or oversized storage and does not overwrite a valid match with an invalid one', () => {
  localStorage.setItem(SUSPENDED_SOLO_STORAGE_SLOT, '{');
  expect(loadSuspendedSoloMatch('easy')).toBeNull();
  localStorage.setItem(SUSPENDED_SOLO_STORAGE_SLOT, ' '.repeat(256_001));
  expect(loadSuspendedSoloMatch('easy')).toBeNull();
  const saved = snapshot();
  expect(saveSuspendedSoloMatch(saved)).toBe(true);
  expect(saveSuspendedSoloMatch({ ...saved, turn: 'red' })).toBe(false);
  expect(loadSuspendedSoloMatch('easy')?.snapshot).toEqual(saved);
});

it('handles unavailable browser storage without interrupting startup', () => {
  const saved = snapshot();
  vi.stubGlobal('window', {
    get localStorage() {
      throw new Error('blocked');
    },
  });
  expect(loadSuspendedSoloMatch('easy')).toBeNull();
  expect(loadAllSuspendedSoloMatches()).toEqual([]);
  expect(saveSuspendedSoloMatch(saved)).toBe(false);
  expect(clearSuspendedSoloMatch('easy')).toBe(false);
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
  expect(restoreSoloMatch({ ...saved, version: 2 }, context)).toBeNull();
  expect(describeBot).not.toHaveBeenCalled();
  const restored = restoreSoloMatch(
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
    decodeSoloMatchSnapshot({ ...saved, opponent: { ...saved.opponent, engine: legacy } })?.opponent
      .engine,
  ).toBe(current);
});
