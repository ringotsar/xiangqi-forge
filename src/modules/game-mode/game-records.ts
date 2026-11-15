/**
 * Builds the empty record (PGN headers and metadata) of a new game, for each
 * kind of game the application can start.
 *
 * @remarks
 * Pure functions: `useGameModeController` supplies the players and the time
 * control and stores the record. The names and the event titles are French
 * sentences, as they were before being gathered here.
 *
 * @packageDocumentation
 */
import { INITIAL_XIANGQI_FEN, type PieceColor } from '../xiangqi-core';
import type { ParsedPgn } from '../pgn-parser';
import { toPgnTimeControl, type TimeControl } from '../time-control/clock';
import { pgnDate } from './game-flow';

/** Engine named in the record of a game the bot takes part in. */
export const BOT_ENGINE_NAME = 'Fairy-Stockfish 14';

/** Name given to the person in the record of a game against the bot. */
export const HUMAN_PLAYER_NAME = 'Joueur Humain';

/** The bot opponent as a game record names it. */
export interface RecordedBot {
  /** Displayed name. */
  readonly name: string;
  /** Displayed title, for instance the rank of the persona. */
  readonly title: string;
  /** Estimated Elo rating of its playing level. */
  readonly elo: number;
}

/** What every record needs besides its players. */
export interface RecordContext {
  /** Time control of the game. */
  readonly timeControl: TimeControl;
  /** Instant the record is created; the current one by default. */
  readonly now?: Date | undefined;
}

/** A record with no move, from the initial position. */
function emptyRecord(headers: ParsedPgn['headers'], metadata: ParsedPgn['metadata']): ParsedPgn {
  return {
    headers,
    metadata,
    rootMoves: [],
    allNodes: new Map(),
    mainLine: [],
    initialFen: INITIAL_XIANGQI_FEN,
    errors: [],
    warnings: [],
  };
}

/**
 * Record of a game between a person and the bot.
 *
 * @remarks
 * The record shown while the game is being set up (`lobby`) differs from the
 * one of the game once started: its site is `Xiangqi Forge Web`, it has a
 * `FEN` header and no `Result` header. It is replaced when the game starts.
 *
 * @param game The bot opponent, the colour of the person, and whether the
 * game is being set up or has started.
 * @param context Time control and instant.
 * @returns The record, with no move.
 */
export function soloGameRecord(
  game: { readonly bot: RecordedBot; readonly humanColor: PieceColor; readonly stage: 'lobby' | 'started' },
  context: RecordContext
): ParsedPgn {
  const { bot, stage } = game;
  const botIsRed = game.humanColor === 'black';
  const event = `Partie vs ${bot.name}`;
  const site = stage === 'lobby' ? 'Xiangqi Forge Web' : 'Xiangqi Forge';
  const date = pgnDate(context.now);
  const red = botIsRed ? bot.name : HUMAN_PLAYER_NAME;
  const black = botIsRed ? HUMAN_PLAYER_NAME : bot.name;
  const elo = String(bot.elo);

  return emptyRecord(
    {
      Event: event,
      Site: site,
      Date: date,
      Round: '?',
      Red: red,
      Black: black,
      ...(stage === 'started' ? { Result: '*' } : {}),
      RedType: botIsRed ? 'program' : 'human',
      BlackType: botIsRed ? 'human' : 'program',
      ...(botIsRed
        ? { RedEngine: BOT_ENGINE_NAME, RedTitle: bot.title, RedElo: elo }
        : { BlackEngine: BOT_ENGINE_NAME, BlackTitle: bot.title, BlackElo: elo }),
      ...(stage === 'lobby' ? { FEN: INITIAL_XIANGQI_FEN } : {}),
      TimeControl: toPgnTimeControl(context.timeControl),
    },
    {
      event,
      site,
      date,
      round: '?',
      red,
      black,
      result: '*',
      variant: 'xiangqi',
      redType: botIsRed ? 'program' : 'human',
      whiteType: botIsRed ? 'program' : 'human',
      blackType: botIsRed ? 'human' : 'program',
      ...(botIsRed ? { redElo: elo } : { blackElo: elo }),
      ...(botIsRed
        ? {
            redEngine: BOT_ENGINE_NAME,
            whiteEngine: BOT_ENGINE_NAME,
            redTitle: bot.title,
            whiteTitle: bot.title,
          }
        : { blackEngine: BOT_ENGINE_NAME, blackTitle: bot.title }),
      ...(stage === 'lobby' ? { fen: INITIAL_XIANGQI_FEN } : {}),
    }
  );
}

/**
 * Record of a game between two people at the same screen.
 *
 * @param context Time control and instant.
 * @returns The record, with no move.
 */
export function twoPlayerGameRecord(context: RecordContext): ParsedPgn {
  const event = 'Partie Locale (PvP)';
  const date = pgnDate(context.now);
  const red = 'Joueur 1 (Rouge)';
  const black = 'Joueur 2 (Noir)';

  return emptyRecord(
    {
      Event: event,
      Site: 'Xiangqi Forge',
      Date: date,
      Round: '1',
      Red: red,
      Black: black,
      Result: '*',
      RedType: 'human',
      BlackType: 'human',
      TimeControl: toPgnTimeControl(context.timeControl),
    },
    {
      event,
      site: 'Xiangqi Forge',
      date,
      round: '1',
      red,
      black,
      result: '*',
      variant: 'xiangqi',
      redType: 'human',
      whiteType: 'human',
      blackType: 'human',
    }
  );
}

/**
 * Record of a game the bot plays against itself.
 *
 * @param bot The bot opponent, which plays both sides.
 * @param context Time control and instant.
 * @returns The record, with no move.
 */
export function botVsBotGameRecord(bot: RecordedBot, context: RecordContext): ParsedPgn {
  const event = 'Simulation IA vs IA';
  const date = pgnDate(context.now);
  const red = `${bot.name} (Rouge)`;
  const black = `${bot.name} (Noir)`;
  const elo = String(bot.elo);

  return emptyRecord(
    {
      Event: event,
      Site: 'Xiangqi Forge',
      Date: date,
      Round: '1',
      Red: red,
      Black: black,
      Result: '*',
      WhiteType: 'program',
      RedType: 'program',
      BlackType: 'program',
      RedEngine: BOT_ENGINE_NAME,
      BlackEngine: BOT_ENGINE_NAME,
      RedTitle: bot.title,
      BlackTitle: bot.title,
      RedElo: elo,
      BlackElo: elo,
      TimeControl: toPgnTimeControl(context.timeControl),
    },
    {
      event,
      site: 'Xiangqi Forge',
      date,
      round: '1',
      red,
      black,
      result: '*',
      variant: 'xiangqi',
      redType: 'program',
      whiteType: 'program',
      blackType: 'program',
      redEngine: BOT_ENGINE_NAME,
      whiteEngine: BOT_ENGINE_NAME,
      blackEngine: BOT_ENGINE_NAME,
      redTitle: bot.title,
      whiteTitle: bot.title,
      blackTitle: bot.title,
      redElo: elo,
      blackElo: elo,
    }
  );
}
