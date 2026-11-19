import { z } from 'zod';
import { TimeControlSchema } from '../time-control/clock';
import { XiangqiGame } from '../xiangqi-core/game';

const Color = z.enum(['red', 'black']);
const Position = z.object({
  col: z.number().int().min(0).max(8),
  row: z.number().int().min(0).max(9),
});

/** Version 1 supports active human-vs-bot matches started from the standard position. */
const SoloSnapshotV1 = z.object({
  version: z.literal(1),
  humanColor: Color,
  turn: Color,
  moves: z.array(z.object({ from: Position, to: Position })).max(2048),
  fen: z.string().max(256),
  opponent: z.object({
    persona: z.enum(['easy', 'medium', 'hard', 'expert']),
    nodes: z.number().int().nonnegative(),
    depth: z.number().int().min(0).max(64),
    movetimeMs: z.number().int().min(1).max(120_000),
    minMoveDelayMs: z.number().int().min(0).max(120_000),
    multiPv: z.number().int().min(1).max(5),
    skillLevel: z.number().int().min(0).max(20),
    drawAcceptanceThresholdCp: z.number().int().optional(),
    engine: z.enum(['hce', 'nnue']),
  }),
  clock: z.object({
    control: TimeControlSchema,
    remainingMs: z.object({ red: z.number().positive(), black: z.number().positive() }),
  }),
});

export type SoloMatchSnapshot = z.infer<typeof SoloSnapshotV1>;

/** Validates a saved active match by replaying every move, preserving repetition history. */
export function decodeSoloMatchSnapshot(value: unknown): SoloMatchSnapshot | null {
  const parsed = SoloSnapshotV1.safeParse(value);
  if (!parsed.success) return null;
  const snapshot = parsed.data;
  const game = new XiangqiGame();
  for (const { from, to } of snapshot.moves) {
    if (game.isGameOver() || !game.makeMove(from, to)) return null;
  }
  if (game.isGameOver() || game.getTurn() !== snapshot.turn || game.getFen() !== snapshot.fen) {
    return null;
  }
  return snapshot;
}
