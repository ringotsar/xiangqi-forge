import { z } from 'zod';
import { ResumableClockSchema } from '../time-control/clock';
import { XiangqiGame } from '../xiangqi-core/game';
import type { ParsedPgn } from '../pgn-parser/types';
import { recordMove } from './game-flow';
import { soloGameRecord, type RecordedBot, type RecordLabels } from './game-records';

const Color = z.enum(['red', 'black']);
const Position = z.object({
  col: z.number().int().min(0).max(8),
  row: z.number().int().min(0).max(9),
});

/** Version 1 supports active human-vs-bot matches started from the standard position. */
const HumanVsBotSnapshotV1 = z.object({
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
    engine: z.preprocess(
      (engine) => {
        if (engine === 'hce') return 'fairy-stockfish-hce';
        if (engine === 'nnue') return 'fairy-stockfish-nnue';
        return engine;
      },
      z.enum(['fairy-stockfish-hce', 'fairy-stockfish-nnue']),
    ),
  }),
  clock: ResumableClockSchema,
});

export type HumanVsBotMatchSnapshot = z.infer<typeof HumanVsBotSnapshotV1>;

function replayHumanVsBotMatch(
  value: unknown,
): { snapshot: HumanVsBotMatchSnapshot; game: XiangqiGame } | null {
  const parsed = HumanVsBotSnapshotV1.safeParse(value);
  if (!parsed.success) return null;
  const snapshot = parsed.data;
  const game = new XiangqiGame();
  for (const { from, to } of snapshot.moves) {
    if (game.isGameOver() || !game.makeMove(from, to)) return null;
  }
  if (game.isGameOver() || game.getTurn() !== snapshot.turn || game.getFen() !== snapshot.fen) {
    return null;
  }
  return { snapshot, game };
}

/** Validates a saved active match by replaying every move, preserving repetition history. */
export function decodeHumanVsBotMatchSnapshot(value: unknown): HumanVsBotMatchSnapshot | null {
  return replayHumanVsBotMatch(value)?.snapshot ?? null;
}

/** Rebuilds the playable board and navigable match record, not a FEN-only position. */
export function restoreHumanVsBotMatch(
  value: unknown,
  context: {
    labels: RecordLabels;
    describeBot: (persona: HumanVsBotMatchSnapshot['opponent']['persona']) => RecordedBot;
    now: Date;
  },
): { snapshot: HumanVsBotMatchSnapshot; game: XiangqiGame; record: ParsedPgn } | null {
  const restored = replayHumanVsBotMatch(value);
  if (!restored) return null;
  const { snapshot, game } = restored;
  const record = soloGameRecord(
    {
      bot: context.describeBot(snapshot.opponent.persona),
      humanColor: snapshot.humanColor,
      stage: 'started',
    },
    { labels: context.labels, timeControl: snapshot.clock.control, now: context.now },
  );
  for (const move of game.getHistory()) {
    const turn = move.piece.color;
    const { node } = recordMove(
      record.mainLine,
      {
        move,
        uci: move.uci,
        turn,
        author: turn === snapshot.humanColor ? 'human' : 'bot',
      },
      context.now.getTime(),
    );
    const previous = record.mainLine.at(-1);
    if (previous) previous.children.push(node);
    else record.rootMoves.push(node);
    record.allNodes.set(node.id, node);
    record.mainLine.push(node);
  }
  return { snapshot, game, record };
}
