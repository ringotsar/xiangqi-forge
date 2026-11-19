import { z } from 'zod';
import { TimeControlSchema } from '../time-control/clock';
import type { PieceColor } from '../xiangqi-core';

/** Only local adapters can play a move under a search budget. */
const SimulationBotSchema = z.object({
  engine: z.enum(['fairy-stockfish-hce', 'fairy-stockfish-nnue']),
  nodes: z.number().int().min(0).max(10_000_000),
  depth: z.number().int().min(0).max(64),
  movetimeMs: z.number().int().min(1).max(120_000),
  minMoveDelayMs: z.number().int().min(0).max(120_000),
  multiPv: z.number().int().min(1).max(5),
  skillLevel: z.number().int().min(0).max(20),
});

const SimulationSetupSchema = z.object({
  bots: z.object({ red: SimulationBotSchema, black: SimulationBotSchema }),
  timeControl: TimeControlSchema.nullable(),
});

export type SimulationBot = Readonly<z.infer<typeof SimulationBotSchema>>;
export type SimulationSetup = {
  readonly bots: Readonly<Record<PieceColor, SimulationBot>>;
  /** Null disables Fischer clocks, not the per-move search budget. */
  readonly timeControl: z.infer<typeof TimeControlSchema> | null;
};

/** Creates an independent draft with equivalent defaults for both sides. */
export function createSimulationSetup(): SimulationSetup {
  const bot: SimulationBot = {
    engine: 'fairy-stockfish-hce',
    nodes: 20_000,
    depth: 8,
    movetimeMs: 1_500,
    minMoveDelayMs: 600,
    multiPv: 1,
    skillLevel: 20,
  };
  return { bots: { red: { ...bot }, black: { ...bot } }, timeControl: null };
}

/** Copies settings without linking the two cards or changing the source draft. */
export function copySimulationBot(draft: SimulationSetup, from: PieceColor): SimulationSetup {
  const to = from === 'red' ? 'black' : 'red';
  return { ...draft, bots: { ...draft.bots, [to]: { ...draft.bots[from] } } };
}

/** Validates and detaches the live configuration from the editable draft. */
export function lockSimulationSetup(value: unknown): SimulationSetup | null {
  const result = SimulationSetupSchema.safeParse(value);
  return result.success ? result.data : null;
}

/**
 * Whether a simulated match runs without Fischer clocks.
 *
 * @remarks
 * Only a locked setup says so: without one, the simulation follows the chosen
 * cadence, as the restart of an existing simulation does. The per-move search
 * budget still applies to both. Callers gate on the mode first: a solo game
 * also has no setup, but it always plays on a clock.
 *
 * @param setup The locked setup of the running simulation, if any.
 */
export function isUntimedSimulation(setup: SimulationSetup | null): boolean {
  return setup?.timeControl === null;
}
