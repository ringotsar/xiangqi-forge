/**
 * Lobby and game-start actions of the live modes.
 *
 * @remarks
 * Extracted from `useMatchSetup.ts` (issue #347, lot 7). The shared session
 * reset (`beginSession`) and the record builders stay in `useMatchSetup`;
 * this hook only composes them into the five lobby/start callbacks, in the
 * same hook order as before the extraction.
 *
 * @packageDocumentation
 */
import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { LOCAL_ENGINE_NAMES } from '@xiangqi-forge/core/engine';
import { XiangqiGame, INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import type { PieceColor } from '@xiangqi-forge/core/xiangqi-core';
import type { ParsedPgn, PgnMoveNode } from '@xiangqi-forge/core/pgn-parser';
import type { TimeControl } from '@xiangqi-forge/core/time-control';
import type { BotDifficulty, BotPresetDifficulty, PlayerSideChoice } from '../solo-game';
import {
  botVsBotGameRecord,
  soloGameRecord,
  twoPlayerGameRecord,
  lockSimulationSetup,
  opponentDifficultyInMode,
  isSoloMode,
  type GameMode,
  type RecordedBot,
  type RecordLabels,
  type SimulationSetup,
  type SoloMode,
} from '@xiangqi-forge/core/game-mode';

interface UseMatchLobbiesOptions {
  beginSession: (
    mode: Exclude<GameMode, 'analysis'>,
    status: 'setup' | 'playing',
    restoring?: boolean,
  ) => void;
  soloModeNow: () => SoloMode;
  recordedBot: (difficulty: BotDifficulty) => RecordedBot;
  recordLabels: () => RecordLabels;
  playerSideChoice: PlayerSideChoice;
  pickedDifficulty: BotPresetDifficulty;
  modeRef: MutableRefObject<GameMode>;
  humanColorRef: MutableRefObject<PieceColor>;
  timeControlRef: MutableRefObject<TimeControl>;
  simulationRef: MutableRefObject<SimulationSetup | null>;
  setActualHumanColor: (color: PieceColor) => void;
  setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  setCurrentPly: Dispatch<SetStateAction<number>>;
  onBoardFlipChange: ((flipped: boolean) => void) | undefined;
  startClock: (control: TimeControl) => void;
  resetClock: (control: TimeControl) => void;
  triggerBotMove: (gameInstance: XiangqiGame, mainLine: PgnMoveNode[]) => Promise<void>;
}

/**
 * Builds the `humanVsHumanLocal`, `botVsBot` and solo lobby and starting callbacks; the solo
 * game start (`startSoloGame`) stays in `useMatchSetup`.
 */
export function useMatchLobbies({
  beginSession,
  soloModeNow,
  recordedBot,
  recordLabels,
  playerSideChoice,
  pickedDifficulty,
  modeRef,
  humanColorRef,
  timeControlRef,
  simulationRef,
  setActualHumanColor,
  setParsedPgn,
  setCurrentPly,
  onBoardFlipChange,
  startClock,
  resetClock,
  triggerBotMove,
}: UseMatchLobbiesOptions) {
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

  return {
    setupSoloLobby,
    setupHumanVsHumanLocalLobby,
    startHumanVsHumanLocalGame,
    setupBotVsBotLobby,
    startBotVsBotGame,
  };
}
