import { z } from 'zod';
import { ResumableClockSchema } from '../time-control/clock';
import { XiangqiGame } from '../xiangqi-core/game';
import { INITIAL_XIANGQI_FEN } from '../xiangqi-core/constants';
import { formatUciMove } from '../xiangqi-core/coordinates';
import type { PieceColor } from '../xiangqi-core/types';
import { parsePgn } from '../pgn-parser/parser';
import type { ParsedPgn } from '../pgn-parser/types';
import { recordMove } from './game-flow';
import { soloGameRecord, type RecordedBot, type RecordLabels } from './game-records';

const Color = z.enum(['red', 'black']);

/**
 * Hard cap on the plies of a resumable snapshot — a safety bound on the stored
 * serialization only, never a draw rule: repetition and 60-move termination
 * stay in the game core, and the live game (dynamic history array) is not
 * capped. About twice the longest documented modern competition game
 * (543 plies, Jiang Chuan vs Li Xuesong, 2009).
 */
export const MAX_SUSPENDED_PLIES = 1024;

/** Upper bound of the stored UCI movetext (1024 plies need ~6 KB). */
const MAX_PGN_LENGTH = 16_384;

const Opponent = z.object({
  persona: z.enum(['easy', 'medium', 'hard', 'expert']),
  nodes: z.number().int().nonnegative(),
  depth: z.number().int().min(0).max(64),
  movetimeMs: z.number().int().min(1).max(120_000),
  minMoveDelayMs: z.number().int().min(0).max(120_000),
  multiPv: z.number().int().min(1).max(5),
  skillLevel: z.number().int().min(0).max(20),
  drawAcceptanceThresholdCp: z.number().int().optional(),
  engine: z.enum(['fairy-stockfish-hce', 'fairy-stockfish-nnue']),
});

/**
 * Version 2 supports active human-vs-bot matches started from the standard
 * position. The move history is stored as headerless UCI PGN movetext and
 * reparsed strictly on decode; clocks and bot settings stay structured JSON.
 */
const HumanVsBotSnapshotV2 = z.object({
  version: z.literal(2),
  humanColor: Color,
  opponent: Opponent,
  clock: ResumableClockSchema,
  pgn: z.string().min(1).max(MAX_PGN_LENGTH),
});

export type HumanVsBotMatchSnapshot = z.infer<typeof HumanVsBotSnapshotV2>;

/** Formats moves as headerless UCI PGN movetext (`1. e1e2 e8e9 2. ... *`). */
export function movesToUciMovetext(
  moves: readonly { from: { col: number; row: number }; to: { col: number; row: number } }[],
): string {
  const tokens: string[] = [];
  moves.forEach((move, index) => {
    const uci = formatUciMove(move.from, move.to);
    tokens.push(index % 2 === 0 ? `${index / 2 + 1}. ${uci}` : uci);
  });
  tokens.push('*');
  return tokens.join(' ');
}

interface ReplayOutcome {
  game: XiangqiGame;
  mainLine: ParsedPgn['mainLine'];
}

/**
 * Parses and replays a stored snapshot. Rejects unreadable PGN (any parser
 * error), non-standard starts, histories beyond the safety cap and games
 * that ended before the last stored ply.
 */
function replayStoredSnapshot(snapshot: HumanVsBotMatchSnapshot): ReplayOutcome | null {
  const parsed = parsePgn(snapshot.pgn, { strictLegality: true });
  if (parsed.errors.length > 0) return null;
  if (parsed.initialFen !== INITIAL_XIANGQI_FEN) return null;
  if (parsed.mainLine.length > MAX_SUSPENDED_PLIES) return null;
  const game = new XiangqiGame();
  for (const node of parsed.mainLine) {
    if (game.isGameOver() || !game.makeMove(node.move.from, node.move.to)) return null;
  }
  if (game.isGameOver()) return null;
  return { game, mainLine: parsed.mainLine };
}

/** Validates a stored snapshot by reparsing and replaying every move. */
export function decodeHumanVsBotMatchSnapshot(value: unknown): HumanVsBotMatchSnapshot | null {
  const parsed = HumanVsBotSnapshotV2.safeParse(value);
  if (!parsed.success) return null;
  return replayStoredSnapshot(parsed.data) ? parsed.data : null;
}

/**
 * Ply count and side to move of a stored snapshot, derived from its PGN.
 * Snapshots always start from the standard position with Red to move, so the
 * turn follows ply parity. The safety cap is not applied here: callers need
 * the raw count to decide how to handle overlong games.
 */
export function snapshotProgress(
  snapshot: HumanVsBotMatchSnapshot,
): { plies: number; turn: PieceColor } | null {
  const parsed = parsePgn(snapshot.pgn, { strictLegality: true });
  if (parsed.errors.length > 0 || parsed.initialFen !== INITIAL_XIANGQI_FEN) return null;
  const plies = parsed.mainLine.length;
  return { plies, turn: plies % 2 === 0 ? 'red' : 'black' };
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
  const parsed = HumanVsBotSnapshotV2.safeParse(value);
  if (!parsed.success) return null;
  const snapshot = parsed.data;
  const replayed = replayStoredSnapshot(snapshot);
  if (!replayed) return null;
  const record = soloGameRecord(
    {
      bot: context.describeBot(snapshot.opponent.persona),
      humanColor: snapshot.humanColor,
      stage: 'started',
    },
    { labels: context.labels, timeControl: snapshot.clock.control, now: context.now },
  );
  for (const node of replayed.mainLine) {
    const move = node.move;
    const turn = move.piece.color;
    const { node: created } = recordMove(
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
    if (previous) previous.children.push(created);
    else record.rootMoves.push(created);
    record.allNodes.set(created.id, created);
    record.mainLine.push(created);
  }
  return { snapshot, game: replayed.game, record };
}
