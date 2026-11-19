/**
 * Builds the empty record (PGN headers and metadata) of a new game, for each
 * kind of game the application can start.
 *
 * @remarks
 * Pure functions: `useMatchSetup` supplies the players and the time control
 * and stores the record. The user-facing strings embedded in a record
 * (event titles, player names) arrive via {@link RecordLabels}, already
 * localized by the caller — no language literal lives in this module.
 *
 * @packageDocumentation
 */
import { INITIAL_XIANGQI_FEN, type PieceColor } from '../xiangqi-core';
import type { ParsedPgn } from '../pgn-parser';
import { toPgnTimeControl, type TimeControl } from '../time-control/clock';
import { pgnDate } from './game-flow';

/** Engine named in the record of a game the bot takes part in. Proper engine name, not UI copy. */
export const BOT_ENGINE_NAME = 'Fairy-Stockfish 14';

/**
 * User-facing strings embedded in a record, already localized by the caller.
 *
 * @remarks
 * `eventVsBot`, `eventLocal`, `eventSimulation` map to `gameRecord.*` keys and
 * `humanName`/`localRedName`/`localBlackName` to `playerRow.*` keys;
 * `sideRed`/`sideBlack` are the bare side names (`moveHistory.red`/`.black`),
 * used to tag the two sides of a bot-vs-bot record. `eventVsBot` may carry a
 * `{bot}` placeholder, substituted by the builder with the bot's display name.
 */
export interface RecordLabels {
  /** The person's name, as the record names them. */
  readonly humanName: string;
  /** Name of the first local player (Red), at the same screen. */
  readonly localRedName: string;
  /** Name of the second local player (Black), at the same screen. */
  readonly localBlackName: string;
  /** Event title of a bot game; `{bot}` is substituted with the bot's display name. */
  readonly eventVsBot: string;
  /** Event title of a local human-vs-human game. */
  readonly eventLocal: string;
  /** Event title of a bot-vs-bot simulation. */
  readonly eventSimulation: string;
  /** Side name of the Red side (e.g. `Rouge`), used to tag sides of a bot-vs-bot record. */
  readonly sideRed: string;
  /** Side name of the Black side (e.g. `Noir`), used to tag sides of a bot-vs-bot record. */
  readonly sideBlack: string;
}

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
  /** User-facing strings to embed in the record, already localized. */
  readonly labels: RecordLabels;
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
 * @param context Time control, instant, and the localized {@link RecordLabels} to embed.
 * @returns The record, with no move.
 */
export function soloGameRecord(
  game: {
    readonly bot: RecordedBot;
    readonly humanColor: PieceColor;
    readonly stage: 'lobby' | 'started';
  },
  context: RecordContext,
): ParsedPgn {
  const { bot, stage } = game;
  const { labels } = context;
  const botIsRed = game.humanColor === 'black';
  const event = labels.eventVsBot.replace('{bot}', bot.name);
  const site = stage === 'lobby' ? 'Xiangqi Forge Web' : 'Xiangqi Forge';
  const date = pgnDate(context.now);
  const red = botIsRed ? bot.name : labels.humanName;
  const black = botIsRed ? labels.humanName : bot.name;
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
    },
  );
}

/**
 * Record of a game between two people at the same screen.
 *
 * @param context Time control, instant, and the localized {@link RecordLabels} to embed.
 * @returns The record, with no move.
 */
export function twoPlayerGameRecord(context: RecordContext): ParsedPgn {
  const { labels } = context;
  const event = labels.eventLocal;
  const date = pgnDate(context.now);
  const red = labels.localRedName;
  const black = labels.localBlackName;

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
    },
  );
}

/**
 * Record of a game the bot plays against itself.
 *
 * @param bot The bot opponent, which plays both sides.
 * @param context Time control, instant, and the localized {@link RecordLabels} to embed.
 * @returns The record, with no move.
 */
export function botVsBotGameRecord(
  bot: RecordedBot,
  context: Omit<RecordContext, 'timeControl'> & {
    timeControl: TimeControl | null;
    engineNames?: Readonly<Record<PieceColor, string>>;
  },
): ParsedPgn {
  const { labels } = context;
  const event = labels.eventSimulation;
  const date = pgnDate(context.now);
  const redEngine = context.engineNames?.red ?? BOT_ENGINE_NAME;
  const blackEngine = context.engineNames?.black ?? BOT_ENGINE_NAME;
  const red = `${context.engineNames ? redEngine : bot.name} (${labels.sideRed})`;
  const black = `${context.engineNames ? blackEngine : bot.name} (${labels.sideBlack})`;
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
      RedEngine: redEngine,
      BlackEngine: blackEngine,
      ...(!context.engineNames && {
        RedTitle: bot.title,
        BlackTitle: bot.title,
        RedElo: elo,
        BlackElo: elo,
      }),
      TimeControl: context.timeControl ? toPgnTimeControl(context.timeControl) : '-',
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
      redEngine,
      whiteEngine: redEngine,
      blackEngine,
      ...(!context.engineNames && {
        redTitle: bot.title,
        whiteTitle: bot.title,
        blackTitle: bot.title,
        redElo: elo,
        blackElo: elo,
      }),
    },
  );
}
