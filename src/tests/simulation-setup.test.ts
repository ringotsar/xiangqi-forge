import { describe, expect, it } from 'bun:test';
import {
  copySimulationBot,
  createSimulationSetup,
  lockSimulationSetup,
} from '@xiangqi-forge/core/game-mode';
import { TIME_CONTROLS } from '@xiangqi-forge/core/time-control';

describe('simulation preparation', () => {
  it('starts both sides with equivalent independent local defaults and no Fischer clock', () => {
    const draft = createSimulationSetup();
    expect(draft.bots.red).toEqual(draft.bots.black);
    expect(draft.bots.red).not.toBe(draft.bots.black);
    expect(draft.bots.red).toMatchObject({
      engine: 'fairy-stockfish-hce',
      nodes: 20_000,
      minMoveDelayMs: 600,
    });
    expect(lockSimulationSetup(draft)).toEqual(draft);
    expect(draft.timeControl).toBeNull();
  });

  it('locks asymmetric configurations and copies either side without mutating the draft', () => {
    const defaults = createSimulationSetup();
    const draft = {
      bots: {
        red: { ...defaults.bots.red, engine: 'fairy-stockfish-nnue', nodes: 80_000 },
        black: defaults.bots.black,
      },
      timeControl: TIME_CONTROLS[0]!,
    } as const;
    const live = lockSimulationSetup(draft);
    expect(live).toEqual(draft);
    expect(live?.bots.red).not.toBe(draft.bots.red);
    expect(live?.timeControl).not.toBe(draft.timeControl);
    const copiedToBlack = copySimulationBot(draft, 'red');
    expect(copiedToBlack.bots.black).toEqual(draft.bots.red);
    expect(copiedToBlack.bots.black).not.toBe(draft.bots.red);
    expect(copySimulationBot(draft, 'black').bots.red).toEqual(draft.bots.black);
    expect(draft.bots.black.engine).toBe('fairy-stockfish-hce');
  });

  it('rejects analysis-only providers and unbounded or invalid search budgets', () => {
    const draft = createSimulationSetup();
    for (const overrides of [
      { engine: 'cloud' },
      { movetimeMs: 0 },
      { minMoveDelayMs: -1 },
      { multiPv: 6 },
    ]) {
      expect(
        lockSimulationSetup({
          ...draft,
          bots: { ...draft.bots, black: { ...draft.bots.black, ...overrides } },
        }),
      ).toBeNull();
    }
    expect(
      lockSimulationSetup({
        ...draft,
        timeControl: { id: 'bullet', initialSeconds: -1, incrementSeconds: 0 },
      }),
    ).toBeNull();
  });
});
