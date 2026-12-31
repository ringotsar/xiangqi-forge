/**
 * Public property shapes of the game-mode controller.
 *
 * @remarks
 * The contract between the mode-specific UI and `useGameModeController`, kept
 * beside the hook so the exposure is readable without the orchestration. The
 * hook re-exports these types; its importers are unaffected.
 *
 * @packageDocumentation
 */
import type { Dispatch, SetStateAction } from 'react';
import type { XiangqiGame, Position, PieceColor, Move } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import type { GameMode, NavigationTarget, SoloMode, MatchStatus } from './index';
import type {
  BotDifficulty,
  BotPresetDifficulty,
  PlayerSideChoice,
  BotCustomSettings,
  BotPersona,
  GameResult,
} from '../solo-game';
import type { getDifficultyConfig } from '../solo-game';
import type { TimeControl, ClockSnapshot } from '@xiangqi-forge/core/time-control';
import type { SimulationSetup, HumanVsBotMatchSnapshot } from '@xiangqi-forge/core/game-mode';
import type { OpponentEngineKind } from '../engine/opponent-engine';

/** Current game state and actions required by the mode controller. */
export interface UseGameModeControllerOptions {
  readonly currentGame: XiangqiGame;
  readonly currentPly: number;
  readonly totalPlies: number;
  readonly currentTurn: PieceColor;
  readonly parsedPgn: ParsedPgn;
  readonly setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  readonly setCurrentPly: Dispatch<SetStateAction<number>>;
  readonly selectedSquare: Position | null;
  readonly setSelectedSquare: (pos: Position | null) => void;
  readonly setIsPlaying: Dispatch<SetStateAction<boolean>>;
  readonly onBoardFlipChange?: ((flipped: boolean) => void) | undefined;
  readonly onResetAuxiliaryState?: (() => void) | undefined;
  readonly onGoHome?: (() => void) | undefined;
  readonly initialGameMode?: GameMode | undefined;
  readonly initialHumanColor?: PieceColor | undefined;
  /** Bot picked when the controller is created; `medium` by default. */
  readonly initialBotDifficulty?: BotPresetDifficulty | undefined;
  readonly initialCustomSettings?: BotCustomSettings | undefined;
}

/** Mode-switching and game-interruption actions exposed by the controller hook. */
export interface GameModeController {
  readonly timeControl: TimeControl;
  readonly setTimeControl: (control: TimeControl) => void;
  readonly clock: ClockSnapshot;
  readonly resumeHumanVsBotGame: (snapshot: HumanVsBotMatchSnapshot) => boolean;
  readonly resumePly: number;
  /** Plies of the live game head (the count a suspension would persist). */
  readonly totalPlies: number;
  readonly captureHumanVsBotMatch: () => HumanVsBotMatchSnapshot | null;
  readonly gameMode: GameMode;
  readonly setGameMode: Dispatch<SetStateAction<GameMode>>;
  readonly isSoloGame: boolean;
  readonly playerSideChoice: PlayerSideChoice;
  readonly setPlayerSideChoice: (side: PlayerSideChoice) => void;
  readonly actualHumanColor: PieceColor;
  readonly setActualHumanColor: (color: PieceColor) => void;
  /** Difficulty of the opponent in the mode on screen: `custom` in the laboratory, the picked bot elsewhere. */
  readonly botDifficulty: BotDifficulty;
  /** Picks one of the built-in bots. The custom bot cannot be picked: it is the laboratory's. */
  readonly setBotDifficulty: (diff: BotPresetDifficulty) => void;
  readonly customBotSettings: BotCustomSettings;
  readonly setCustomBotSettings: (settings: BotCustomSettings) => void;
  /**
   * Presentation pace of the next solo game, in milliseconds; `null` keeps the
   * persona's own delay. It paces a found move, never the search itself.
   */
  readonly soloResponsePaceMs: number | null;
  readonly setSoloResponsePaceMs: (ms: number | null) => void;
  readonly currentDiffConfig: ReturnType<typeof getDifficultyConfig>;
  readonly currentBotPersona: BotPersona;
  readonly currentBotName: string;
  readonly isCustomDifficultyModalOpen: boolean;
  readonly setIsCustomDifficultyModalOpen: (open: boolean) => void;
  readonly isGameOverModalOpen: boolean;
  readonly setIsGameOverModalOpen: (open: boolean) => void;
  readonly gameResult: GameResult | null;
  readonly setGameResult: (result: GameResult | null) => void;
  readonly isBotThinking: boolean;
  /** Latched kind of motor per camp that supplied the bots' last played moves. */
  readonly botMoveEngineKinds: Record<PieceColor, OpponentEngineKind>;
  readonly isBotVsBotPaused: boolean;
  readonly toggleBotVsBotPause: () => void;
  /** True while the live humanVsBot match is paused (clock frozen, board inert, PMB-06). */
  readonly isHumanVsBotPaused: boolean;
  /** Pauses or resumes the live humanVsBot match: freezes/unfreezes the clock and cancels/re-arms the bot. */
  readonly toggleHumanVsBotPause: () => void;
  /** True when the last resume attempt could not unfreeze the clock (the match stays paused). */
  readonly humanVsBotResumeClockFailed: boolean;
  /** Dismisses the resume-clock failure alert of the pause dialog. */
  readonly clearHumanVsBotResumeClockFailed: () => void;
  /** Invalidates any bot search in flight (used before cutting a humanVsBot snapshot). */
  readonly cancelPendingBot: () => void;
  readonly drawOfferNotification: string | null;
  readonly setDrawOfferNotification: (notification: string | null) => void;
  readonly clearGameOverModalTimer: () => void;
  readonly handleGameOver: (result: GameResult, delayMs?: number) => void;
  readonly triggerBotMove: (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => Promise<void>;
  readonly matchStatus: MatchStatus;
  readonly isSoloGameStarted: boolean;
  readonly isHumanVsHumanLocalGameStarted: boolean;
  readonly setupSoloLobby: (target?: SoloMode) => void;
  readonly setupHumanVsHumanLocalLobby: () => void;
  readonly startSoloGame: (side?: PlayerSideChoice, diff?: BotPresetDifficulty) => void;
  readonly startHumanVsHumanLocalGame: () => void;
  readonly startBotVsBotGame: (draft?: SimulationSetup) => void;
  readonly selectMode: (newMode: GameMode, force?: boolean) => void;
  readonly requestGoHome: (force?: boolean) => void;
  readonly requestReconfigure: (force?: boolean) => void;
  readonly pendingModeChange: NavigationTarget | null;
  readonly confirmPendingModeChange: () => void;
  readonly cancelPendingModeChange: () => void;
  readonly isGameInProgress: boolean;
  readonly executeMove: (from: Position, to: Position, moveRes: Move) => void;
  readonly handleSquareClick: (pos: Position) => void;
  readonly handlePieceDrop: (from: Position, to: Position) => void;
  readonly handleUndo: () => void;
  readonly handleRestart: () => void;
  /**
   * True when resigning is offered: a running match, on the player's turn, and
   * at least one move played in a solo game (a resignation before any move is
   * just a start-over).
   */
  readonly canResign: boolean;
  /** True while the resignation confirmation is open. */
  readonly pendingResign: boolean;
  /** Opens the resignation confirmation, if resigning is offered. */
  readonly requestResign: () => void;
  /** Performs the resignation the user confirmed. */
  readonly confirmResign: () => void;
  /** Drops the resignation confirmation without touching the game. */
  readonly cancelResign: () => void;
  readonly handleResign: () => void;
  readonly handleOfferDraw: () => void;
  readonly canClaim60MovesDraw: boolean;
  readonly handleClaim60MovesDraw: () => void;
  readonly resetModeState: () => void;
}
