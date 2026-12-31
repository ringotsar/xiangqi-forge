/**
 * Prepares new match sessions and their game records across the live modes.
 *
 * @remarks
 * The mode, match, colour, ply and time-control refs belong to the controller:
 * switching modes or starting a game must update them before React rerenders.
 * This hook owns the shared reset and the mode-specific lobby/start actions;
 * the controller keeps move execution and clock timeout handling.
 *
 * @packageDocumentation
 */
import { LOCAL_ENGINE_NAMES } from '@xiangqi-forge/core/engine';
import type { SoloEngineResources, SoloOpponent } from './solo-opponent';
import { engineService } from '../engine/engine-service';
import { opponentResourcesFrom } from '../engine/opponent-engine';
import {
  useCallback,
  useRef,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import type { PieceColor, Position } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import type {
  BotCustomSettings,
  BotDifficulty,
  BotPresetDifficulty,
  GameResult,
  PlayerSideChoice,
} from '../solo-game';
import { getDifficultyConfig } from '../solo-game';
import type { ResumableClock, TimeControl } from '@xiangqi-forge/core/time-control';
import {
  botVsBotGameRecord,
  soloGameRecord,
  twoPlayerGameRecord,
  restoreHumanVsBotMatch,
  lockSimulationSetup,
  type SimulationSetup,
  type HumanVsBotMatchSnapshot,
  type RecordedBot,
  type RecordLabels,
} from '@xiangqi-forge/core/game-mode';
import { opponentDifficultyInMode } from '@xiangqi-forge/core/game-mode';
import {
  isSoloMode,
  type GameMode,
  type MatchStatus,
  type SoloMode,
} from '@xiangqi-forge/core/game-mode';

interface UseMatchSetupOptions {
  modeRef: MutableRefObject<GameMode>;
  matchStatusRef: MutableRefObject<MatchStatus>;
  humanColorRef: MutableRefObject<PieceColor>;
  latestPlyRef: MutableRefObject<number>;
  timeControlRef: MutableRefObject<TimeControl>;
  playerSideChoice: PlayerSideChoice;
  pickedDifficulty: BotPresetDifficulty;
  customBotSettings: BotCustomSettings;
  setActualHumanColor: (color: PieceColor) => void;
  setGameMode: (mode: GameMode) => void;
  setMatchStatus: (status: MatchStatus) => void;
  cancelPendingBot: () => void;
  /** Frees the opponent's worker once no move request depends on it. */
  releaseOpponentEngine: () => void;
  clearGameOverModalTimer: () => void;
  setIsGameOverModalOpen: (open: boolean) => void;
  setIsBotThinking: (thinking: boolean) => void;
  setSelectedSquare: (pos: Position | null) => void;
  setGameResult: (result: GameResult | null) => void;
  setDrawOfferNotification: (notification: string | null) => void;
  setIsPlaying: (playing: boolean) => void;
  resetSimulationPause: () => void;
  resetHumanVsBotPause: () => void;
  /** Presentation pace chosen for the next solo game; `null` plays the persona's own. */
  soloResponsePaceRef: MutableRefObject<number | null>;
  simulationRef: MutableRefObject<SimulationSetup | null>;
  soloOpponentRef: MutableRefObject<SoloOpponent | null>;
  /** Engine build and resources frozen for the current solo match. */
  soloResourcesRef: MutableRefObject<SoloEngineResources | null>;
  setResumePly: (ply: number) => void;
  setPickedDifficulty: (difficulty: BotPresetDifficulty) => void;
  setPlayerSideChoice: (side: PlayerSideChoice) => void;
  setTimeControl: (control: TimeControl) => void;
  resumeClock: (saved: ResumableClock, turn: PieceColor, ply: number) => void;
  startClock: (control: TimeControl) => void;
  resetClock: (control: TimeControl) => void;
  stopClock: () => void;
  triggerBotMove: (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => Promise<void>;
  setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  setCurrentPly: Dispatch<SetStateAction<number>>;
  onBoardFlipChange: ((flipped: boolean) => void) | undefined;
  onResetAuxiliaryState: (() => void) | undefined;
  t: (path: string) => string;
}

/** Creates lobbies and new games, cancelling any activity from the previous match. */
export function useMatchSetup({
  modeRef,
  matchStatusRef,
  humanColorRef,
  latestPlyRef,
  timeControlRef,
  playerSideChoice,
  pickedDifficulty,
  customBotSettings,
  setActualHumanColor,
  setGameMode,
  setMatchStatus,
  cancelPendingBot,
  releaseOpponentEngine,
  clearGameOverModalTimer,
  setIsGameOverModalOpen,
  setIsBotThinking,
  setSelectedSquare,
  setGameResult,
  setDrawOfferNotification,
  setIsPlaying,
  resetSimulationPause,
  resetHumanVsBotPause,
  soloResponsePaceRef,
  simulationRef,
  soloOpponentRef,
  soloResourcesRef,
  setResumePly,
  setPickedDifficulty,
  setPlayerSideChoice,
  setTimeControl,
  resumeClock,
  startClock,
  resetClock,
  stopClock,
  triggerBotMove,
  setParsedPgn,
  setCurrentPly,
  onBoardFlipChange,
  onResetAuxiliaryState,
  t,
}: UseMatchSetupOptions) {
  // The last solo mode survives an interlude in analysis or a local match.
  const soloModeRef = useRef<SoloMode>(
    isSoloMode(modeRef.current) ? modeRef.current : 'humanVsBot',
  );

  /** The bot opponent of a difficulty, as a game record names it. */
  const recordedBot = useCallback(
    (difficulty: BotDifficulty): RecordedBot => {
      return {
        name: t(`soloGame.bots.${difficulty}.name`),
        title: t(`soloGame.bots.${difficulty}.title`),
        elo: getDifficultyConfig(difficulty, customBotSettings).elo,
      };
    },
    [customBotSettings, t],
  );

  /** User-facing strings for the pure record builders, already localized. */
  const recordLabels = useCallback(
    (): RecordLabels => ({
      humanName: t('playerRow.human'),
      localRedName: t('playerRow.localRed'),
      localBlackName: t('playerRow.localBlack'),
      eventVsBot: t('gameRecord.eventVsBot'),
      eventLocal: t('gameRecord.eventLocal'),
      eventSimulation: t('gameRecord.eventSimulation'),
      sideRed: t('moveHistory.red'),
      sideBlack: t('moveHistory.black'),
    }),
    [t],
  );

  /** Clears the old match before opening the new one, including same-tick refs. */
  const beginSession = useCallback(
    (mode: Exclude<GameMode, 'analysis'>, status: 'setup' | 'playing', restoring = false) => {
      cancelPendingBot();
      resetSimulationPause();
      resetHumanVsBotPause();
      soloOpponentRef.current = null;
      soloResourcesRef.current = null;
      setResumePly(0);
      clearGameOverModalTimer();
      setIsGameOverModalOpen(false);
      setIsBotThinking(false);
      setSelectedSquare(null);
      setGameResult(null);
      setDrawOfferNotification(null);
      setIsPlaying(false);
      setGameMode(mode);
      modeRef.current = mode;
      if (isSoloMode(mode)) soloModeRef.current = mode;
      latestPlyRef.current = 0;
      setMatchStatus(status);
      matchStatusRef.current = status;
      if (status === 'playing' && !restoring) {
        startClock(timeControlRef.current);
      } else {
        stopClock();
      }

      onResetAuxiliaryState?.();
    },
    [
      cancelPendingBot,
      resetSimulationPause,
      resetHumanVsBotPause,
      soloOpponentRef,
      soloResourcesRef,
      setResumePly,
      clearGameOverModalTimer,
      setIsGameOverModalOpen,
      setIsBotThinking,
      setSelectedSquare,
      setGameResult,
      setDrawOfferNotification,
      setIsPlaying,
      setGameMode,
      setMatchStatus,
      startClock,
      stopClock,
      onResetAuxiliaryState,
      modeRef,
      matchStatusRef,
      latestPlyRef,
      timeControlRef,
    ],
  );

  const resumeHumanVsBotGame = useCallback(
    (value: HumanVsBotMatchSnapshot): boolean => {
      const restored = restoreHumanVsBotMatch(value, {
        labels: recordLabels(),
        describeBot: recordedBot,
        now: new Date(),
      });
      if (!restored) return false;
      const { snapshot, game, record } = restored;
      const ply = record.mainLine.length;
      beginSession('humanVsBot', 'playing', true);
      soloOpponentRef.current = snapshot.opponent;
      // Resources are frozen again for the rest of this match, keeping the build
      // the snapshot was saved with so a resumed game plays like the saved one.
      soloResourcesRef.current = {
        ...opponentResourcesFrom(engineService.getSettings()),
        engine: snapshot.opponent.engine,
      };
      setResumePly(ply);
      setPickedDifficulty(snapshot.opponent.persona);
      setPlayerSideChoice(snapshot.humanColor);
      setActualHumanColor(snapshot.humanColor);
      humanColorRef.current = snapshot.humanColor;
      onBoardFlipChange?.(snapshot.humanColor === 'black');
      setTimeControl(snapshot.clock.control);
      resumeClock(snapshot.clock, game.getTurn(), ply);
      latestPlyRef.current = ply;
      setParsedPgn(record);
      setCurrentPly(ply);
      if (game.getTurn() !== snapshot.humanColor) void triggerBotMove(game, record.mainLine);
      return true;
    },
    [
      recordLabels,
      recordedBot,
      beginSession,
      soloOpponentRef,
      soloResourcesRef,
      setResumePly,
      setPickedDifficulty,
      setPlayerSideChoice,
      setActualHumanColor,
      humanColorRef,
      onBoardFlipChange,
      setTimeControl,
      resumeClock,
      latestPlyRef,
      setParsedPgn,
      setCurrentPly,
      triggerBotMove,
    ],
  );

  /** The mode a game against the bot opens in when none is named. */
  const soloModeNow = useCallback(
    (): SoloMode => (isSoloMode(modeRef.current) ? modeRef.current : soloModeRef.current),
    [modeRef],
  );

  /** Starts a solo game in the last solo mode, even after visiting analysis. */
  const startSoloGame = useCallback(
    (side: PlayerSideChoice = playerSideChoice, diff: BotPresetDifficulty = pickedDifficulty) => {
      const mode = soloModeNow();
      beginSession(mode, 'playing');

      const safeSide: PlayerSideChoice =
        side === 'red' || side === 'black' || side === 'random' ? side : playerSideChoice;
      const safeDiff: BotPresetDifficulty =
        diff === 'easy' || diff === 'medium' || diff === 'hard' || diff === 'expert'
          ? diff
          : pickedDifficulty;

      if (mode === 'humanVsBot') {
        const config = getDifficultyConfig(safeDiff, customBotSettings);
        soloOpponentRef.current = {
          nodes: config.nodes,
          depth: config.depth,
          movetimeMs: config.movetimeMs,
          // Only the presentation wait can be overridden here: the search
          // settings of the persona stay the ones the laboratory defines.
          minMoveDelayMs: soloResponsePaceRef.current ?? config.minMoveDelayMs,
          multiPv: config.multiPv,
          skillLevel: config.skillLevel,
          drawAcceptanceThresholdCp: config.drawAcceptanceThresholdCp,
          persona: safeDiff,
        };
        // Frozen here, once: a settings change during the match must not
        // reconfigure a bot whose search is already running.
        soloResourcesRef.current = opponentResourcesFrom(engineService.getSettings());
      }

      let chosenColor: PieceColor;
      if (safeSide === 'random') {
        chosenColor = Math.random() < 0.5 ? 'red' : 'black';
      } else {
        chosenColor = safeSide;
      }
      setActualHumanColor(chosenColor);
      humanColorRef.current = chosenColor;

      // Perspective flip: if human is Black, flip board so player is at the bottom
      onBoardFlipChange?.(chosenColor === 'black');

      setParsedPgn(
        soloGameRecord(
          {
            bot: recordedBot(opponentDifficultyInMode(mode, safeDiff)),
            humanColor: chosenColor,
            stage: 'started',
          },
          { timeControl: timeControlRef.current, labels: recordLabels() },
        ),
      );
      setCurrentPly(0);

      // If human chose Black, Fairy-Stockfish (Red) moves first!
      if (chosenColor === 'black') {
        void triggerBotMove(new XiangqiGame(INITIAL_XIANGQI_FEN), []);
      }
    },
    [
      playerSideChoice,
      pickedDifficulty,
      customBotSettings,
      soloOpponentRef,
      soloResourcesRef,
      soloResponsePaceRef,
      soloModeNow,
      beginSession,
      recordedBot,
      recordLabels,
      triggerBotMove,
      onBoardFlipChange,
      setParsedPgn,
      setCurrentPly,
      setActualHumanColor,
      humanColorRef,
      timeControlRef,
    ],
  );

  /** Prepares the solo lobby, with no running clock or bot search. */
  const setupSoloLobby = useCallback(
    (target?: SoloMode) => {
      // Defensively ignore event objects passed as the optional target by a UI handler.
      const mode = target !== undefined && isSoloMode(target) ? target : soloModeNow();
      beginSession(mode, 'setup');

      const chosenColor: PieceColor = playerSideChoice === 'black' ? 'black' : 'red';
      setActualHumanColor(chosenColor);
      humanColorRef.current = chosenColor;
      onBoardFlipChange?.(chosenColor === 'black');

      setParsedPgn(
        soloGameRecord(
          {
            bot: recordedBot(opponentDifficultyInMode(mode, pickedDifficulty)),
            humanColor: chosenColor,
            stage: 'lobby',
          },
          { timeControl: timeControlRef.current, labels: recordLabels() },
        ),
      );
      setCurrentPly(0);
    },
    [
      soloModeNow,
      beginSession,
      recordedBot,
      recordLabels,
      pickedDifficulty,
      playerSideChoice,
      onBoardFlipChange,
      setParsedPgn,
      setCurrentPly,
      setActualHumanColor,
      humanColorRef,
      timeControlRef,
    ],
  );

  /** Opens the local human-vs-human lobby without starting the clock. */
  const setupHumanVsHumanLocalLobby = useCallback(() => {
    beginSession('humanVsHumanLocal', 'setup');
    onBoardFlipChange?.(false);
    setParsedPgn(
      twoPlayerGameRecord({ timeControl: timeControlRef.current, labels: recordLabels() }),
    );
    setCurrentPly(0);
  }, [beginSession, onBoardFlipChange, recordLabels, setParsedPgn, setCurrentPly, timeControlRef]);

  /** Starts a new local human-vs-human match. */
  const startHumanVsHumanLocalGame = useCallback(() => {
    beginSession('humanVsHumanLocal', 'playing');
    onBoardFlipChange?.(false);
    setParsedPgn(
      twoPlayerGameRecord({ timeControl: timeControlRef.current, labels: recordLabels() }),
    );
    setCurrentPly(0);
  }, [beginSession, onBoardFlipChange, recordLabels, setParsedPgn, setCurrentPly, timeControlRef]);

  const setupBotVsBotLobby = useCallback(() => {
    beginSession('botVsBot', 'setup');
    simulationRef.current = null;
  }, [beginSession, simulationRef]);

  /** Starts an autonomous bot-vs-bot simulation from Red. */
  const startBotVsBotGame = useCallback(
    (draft?: SimulationSetup) => {
      const explicit = draft === undefined ? null : lockSimulationSetup(draft);
      if (draft !== undefined && !explicit) return;
      const config = explicit ?? (modeRef.current === 'botVsBot' ? simulationRef.current : null);
      beginSession('botVsBot', 'playing', config !== null);
      simulationRef.current = config;
      // The locked setup owns the clock: its cadence when timed, nothing at all
      // when untimed — which also clears the flag of a previous timed match.
      // Without a setup, the session keeps the chosen cadence `beginSession`
      // has just started.
      if (config?.timeControl) startClock(config.timeControl);
      else if (config !== null) resetClock(timeControlRef.current);
      onBoardFlipChange?.(false);
      setParsedPgn(
        botVsBotGameRecord(recordedBot(pickedDifficulty), {
          timeControl: config ? config.timeControl : timeControlRef.current,
          ...(config && {
            engineNames: {
              red: LOCAL_ENGINE_NAMES[config.bots.red.engine],
              black: LOCAL_ENGINE_NAMES[config.bots.black.engine],
            },
          }),
          labels: recordLabels(),
        }),
      );
      setCurrentPly(0);
      void triggerBotMove(new XiangqiGame(INITIAL_XIANGQI_FEN), []);
    },
    [
      modeRef,
      simulationRef,
      pickedDifficulty,
      beginSession,
      startClock,
      resetClock,
      recordedBot,
      recordLabels,
      triggerBotMove,
      onBoardFlipChange,
      setParsedPgn,
      setCurrentPly,
      timeControlRef,
    ],
  );

  /** Leaves a live match for analysis, cancelling its bot and clock. */
  const enterAnalysisMode = useCallback(() => {
    cancelPendingBot();
    // Leaving a match for analysis: the bot will not move again in it.
    releaseOpponentEngine();
    resetSimulationPause();
    resetHumanVsBotPause();
    clearGameOverModalTimer();
    setIsBotThinking(false);
    setGameMode('analysis');
    modeRef.current = 'analysis';
    setMatchStatus('idle');
    matchStatusRef.current = 'idle';
    stopClock();
    setGameResult(null);
    setIsGameOverModalOpen(false);
    setDrawOfferNotification(null);
  }, [
    cancelPendingBot,
    releaseOpponentEngine,
    resetSimulationPause,
    resetHumanVsBotPause,
    clearGameOverModalTimer,
    setIsBotThinking,
    setGameMode,
    setMatchStatus,
    stopClock,
    setGameResult,
    setIsGameOverModalOpen,
    setDrawOfferNotification,
    modeRef,
    matchStatusRef,
  ]);

  return {
    resumeHumanVsBotGame,
    startSoloGame,
    setupSoloLobby,
    setupHumanVsHumanLocalLobby,
    startHumanVsHumanLocalGame,
    startBotVsBotGame,
    setupBotVsBotLobby,
    enterAnalysisMode,
  };
}
