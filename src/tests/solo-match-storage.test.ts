// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { decodeSoloMatchSnapshot, type SoloMatchSnapshot } from '@xiangqi-forge/core/game-mode';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { TIME_CONTROLS } from '@xiangqi-forge/core/time-control';
import {
  clearSuspendedSoloMatch,
  loadSuspendedSoloMatch,
  saveSuspendedSoloMatch,
} from '../modules/solo-game/solo-match-storage';

const SUSPENDED_SOLO_STORAGE_SLOT = 'xiangqi-forge_suspended_solo_v1';

function snapshot(): SoloMatchSnapshot {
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
      persona: 'easy',
      nodes: 2000,
      depth: 4,
      movetimeMs: 1200,
      minMoveDelayMs: 600,
      multiPv: 4,
      skillLevel: 3,
      engine: 'hce',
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
  expect(loadSuspendedSoloMatch()).toBeNull();
  expect(saveSuspendedSoloMatch(saved)).toBe(true);
  expect(loadSuspendedSoloMatch()).toEqual(saved);
  expect(clearSuspendedSoloMatch()).toBe(true);
  expect(loadSuspendedSoloMatch()).toBeNull();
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
  expect(loadSuspendedSoloMatch()).toBeNull();
  localStorage.setItem(SUSPENDED_SOLO_STORAGE_SLOT, ' '.repeat(256_001));
  expect(loadSuspendedSoloMatch()).toBeNull();
  const saved = snapshot();
  expect(saveSuspendedSoloMatch(saved)).toBe(true);
  expect(saveSuspendedSoloMatch({ ...saved, turn: 'red' })).toBe(false);
  expect(loadSuspendedSoloMatch()).toEqual(saved);
});

it('handles unavailable browser storage without interrupting startup', () => {
  const saved = snapshot();
  vi.stubGlobal('window', {
    get localStorage() {
      throw new Error('blocked');
    },
  });
  expect(loadSuspendedSoloMatch()).toBeNull();
  expect(saveSuspendedSoloMatch(saved)).toBe(false);
  expect(clearSuspendedSoloMatch()).toBe(false);
});
