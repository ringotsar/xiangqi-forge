/**
 * Groups move playback, navigation, and board-level toolbar controls.
 *
 * @remarks
 * Actions are delegated to callbacks so this UI layer does not own replay or
 * board state.
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Palette,
  Undo2,
  RefreshCw,
  Hash,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PieceStyleMode } from './types';
import { useBoardPieceTheme } from './board-theme-context';
import { ALL_PRESETS } from './themes';
import { useI18n } from '../i18n';
import type { GameMode } from '../game-mode';
import { useXiangqiAudio } from '../audio';
import {
  boardCommandsFor,
  canFlipBoardInMode,
  hasBoardCommand,
  isBoardCommandEnabled,
  type BoardCommand,
} from './board-commands';
import { isTextEntryTarget } from '../keyboard/shortcuts';

// ---------------------------------------------------------------------------
// 1. PlaybackControls (Navigation Buttons: |<  <  ▶  >  >|)
// ---------------------------------------------------------------------------

export interface PlaybackControlsProps {
  currentPly: number;
  totalPlies: number;
  isPlaying: boolean;
  onFirst: () => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onLast: () => void;
  /** Current playback delay in milliseconds between automatic moves. @defaultValue 1200 */
  playbackSpeed?: number | undefined;
  /** Callback fired when user selects a new playback speed. */
  onSpeedChange?: ((ms: number) => void) | undefined;
  /** Whether the autoplay speed selector is shown (typically analysis/review only). @defaultValue true */
  showSpeedSelector?: boolean | undefined;
  /**
   * Mode on screen. Space only plays or pauses where autoplay is expected
   * (`analysis` and `botVsBot`); a live human match must not start a replay.
   */
  gameMode?: GameMode | undefined;
  /**
   * Commands offered on this board, from `boardCommandsFor`. The strip lays out
   * the navigation ones and lets the model decide whether a replay exists.
   */
  commands?: readonly BoardCommand[] | undefined;
  className?: string | undefined;
}

/** Provides controls for navigating and playing through a move sequence. */
export const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  currentPly,
  totalPlies,
  isPlaying,
  onFirst,
  onPrev,
  onTogglePlay,
  onNext,
  onLast,
  playbackSpeed = 1200,
  onSpeedChange,
  showSpeedSelector,
  gameMode,
  commands,
  className = '',
}) => {
  const { t } = useI18n();
  const [localSpeed, setLocalSpeed] = useState<number>(playbackSpeed);
  // Fallback for the standalone composite: derive the same list the app does.
  const boardCommands =
    commands ??
    boardCommandsFor({
      mode: gameMode ?? 'analysis',
      matchStatus: 'playing',
      currentPly,
      totalPlies,
      canUndo: false,
      canOfferDraw: false,
      canClaimDraw60: false,
      canResign: false,
      isReviewLoading: false,
    });
  const can = (id: Parameters<typeof isBoardCommandEnabled>[1]): boolean =>
    isBoardCommandEnabled(boardCommands, id);
  // A replay speed only means something where a replay is offered — not during a
  // live simulation, where play/pause drives the match itself.
  const withSpeedSelector =
    (showSpeedSelector ??
      (hasBoardCommand(boardCommands, 'playPause') && gameMode !== 'botVsBot')) &&
    onSpeedChange !== undefined;

  useEffect(() => {
    setLocalSpeed(playbackSpeed);
  }, [playbackSpeed]);

  // Keyboard navigation shortcuts
  useEffect(() => {
    // Autoplay only makes sense where the surface is a replay, as on the mobile bar.
    const spaceTogglesPlay = hasBoardCommand(boardCommands, 'playPause');
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      // Never steal a key from a field, a button, a listbox or an open dialog.
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        target?.tagName === 'SELECT' ||
        target?.tagName === 'BUTTON' ||
        target?.isContentEditable ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }

      switch (e.key) {
        case 'ArrowRight':
          e.preventDefault();
          onNext();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          onPrev();
          break;
        case 'ArrowUp':
          e.preventDefault();
          onFirst();
          break;
        case 'ArrowDown':
          e.preventDefault();
          onLast();
          break;
        case ' ':
          if (!spaceTogglesPlay) return;
          e.preventDefault();
          onTogglePlay();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNext, onPrev, onFirst, onLast, onTogglePlay, boardCommands]);

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-1.5 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs transition-colors ${className}`}
    >
      <button
        type="button"
        data-testid="btn-first-move"
        onClick={onFirst}
        disabled={!can('first')}
        title={t('gameControls.firstMove')}
        className="flex-1 max-w-[48px] h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center"
      >
        <ChevronFirst className="w-4 h-4" />
      </button>

      <button
        type="button"
        data-testid="btn-prev-move"
        onClick={onPrev}
        disabled={!can('prev')}
        title={t('gameControls.prevMove')}
        className="flex-1 max-w-[48px] h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {hasBoardCommand(boardCommands, 'playPause') && (
        <button
          type="button"
          data-testid="btn-play-pause"
          onClick={onTogglePlay}
          disabled={!can('playPause')}
          title={isPlaying ? t('gameControls.pause') : t('gameControls.play')}
          className={`flex-1 max-w-[64px] h-8 rounded-lg transition-colors font-semibold flex items-center justify-center gap-1.5 disabled:opacity-30 disabled:pointer-events-none ${
            isPlaying
              ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-xs shadow-amber-900/40'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs shadow-emerald-900/40'
          }`}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>
      )}

      <button
        type="button"
        data-testid="btn-next-move"
        onClick={onNext}
        disabled={!can('next')}
        title={t('gameControls.nextMove')}
        className="flex-1 max-w-[48px] h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      <button
        type="button"
        data-testid="btn-last-move"
        onClick={onLast}
        disabled={!can('last')}
        title={t('gameControls.lastMove')}
        className="flex-1 max-w-[48px] h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center"
      >
        <ChevronLast className="w-4 h-4" />
      </button>

      {withSpeedSelector && onSpeedChange && (
        <select
          id="playback-speed"
          data-testid="select-playback-speed"
          name="playbackSpeed"
          value={localSpeed}
          onChange={(e) => {
            const val = Number.parseInt(e.target.value, 10);
            setLocalSpeed(val);
            onSpeedChange(val);
          }}
          className="h-8 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-lg px-2 focus:outline-none focus:ring-1 focus:ring-red-500 font-medium shrink-0 ml-0.5"
          title={t('gameControls.speedTooltip')}
        >
          <option value="600">{t('gameControls.speedFast')}</option>
          <option value="1200">{t('gameControls.speedNormal')}</option>
          <option value="2000">{t('gameControls.speedSlow')}</option>
          <option value="3000">{t('gameControls.speedAnalysis')}</option>
        </select>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. BoardToolbar (Flip Board, Coordinates, Theme, Sound, Live Undo/Restart)
// ---------------------------------------------------------------------------

export interface BoardToolbarProps {
  isFlipped: boolean;
  onFlip: () => void;
  /** @deprecated Playback speed has moved to PlaybackControls. */
  playbackSpeed?: number | undefined;
  /** @deprecated Playback speed has moved to PlaybackControls. */
  onSpeedChange?: ((ms: number) => void) | undefined;
  onOpenThemeSelector?: (() => void) | undefined;
  styleMode?: PieceStyleMode | undefined;
  onUndo?: (() => void) | undefined;
  onRestart?: (() => void) | undefined;
  canUndo?: boolean | undefined;
  isSoloGame?: boolean | undefined;
  gameMode?: GameMode | undefined;
  /** Commands offered on this board, from `boardCommandsFor`. */
  commands?: readonly BoardCommand[] | undefined;
  className?: string | undefined;
}

/** Provides board actions such as flipping, themes, and coordinate visibility. */
export const BoardToolbar: React.FC<BoardToolbarProps> = ({
  isFlipped,
  onFlip,
  onOpenThemeSelector,
  styleMode,
  onUndo,
  onRestart,
  canUndo = true,
  isSoloGame,
  gameMode,
  commands,
  className = '',
}) => {
  const { t } = useI18n();
  const { openPopover, themeState, showCoordinates, toggleCoordinates } = useBoardPieceTheme();
  const { soundEnabled, toggleSound } = useXiangqiAudio();
  // Without the app's model, fall back to the mode rules alone (composite usage).
  const isLive = gameMode ? gameMode !== 'analysis' : Boolean(isSoloGame);
  const canFlipBoard = commands
    ? hasBoardCommand(commands, 'flip')
    : gameMode
      ? canFlipBoardInMode(gameMode)
      : !isSoloGame;
  const offersUndo = commands ? hasBoardCommand(commands, 'undo') : isLive;
  const canUndoNow = commands ? isBoardCommandEnabled(commands, 'undo') : canUndo;
  const offersRestart = commands ? hasBoardCommand(commands, 'restart') : isLive;

  const handleOpenTheme = () => {
    if (onOpenThemeSelector) {
      onOpenThemeSelector();
    } else if (openPopover) {
      openPopover();
    }
  };

  // Keyboard shortcut: 'f' or 'F' to flip board
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTextEntryTarget(e.target)) return;
      if (canFlipBoard && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        onFlip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canFlipBoard, onFlip]);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-1.5 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs transition-colors ${className}`}
    >
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* Flip Board View — available only when no human is playing. */}
        {canFlipBoard && (
          <button
            type="button"
            data-testid="btn-flip-board"
            data-view={isFlipped ? 'black' : 'red'}
            data-flipped={isFlipped ? 'true' : 'false'}
            onClick={onFlip}
            title={t('gameControls.flipTooltip')}
            className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
              isFlipped
                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-600/70 text-amber-800 dark:text-amber-300'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <RotateCcw
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-300 ${
                isFlipped ? '-rotate-180' : 'rotate-0'
              }`}
            />
            <span className="grid">
              <span className="col-start-1 row-start-1">
                {isFlipped ? t('gameControls.flipViewBlack') : t('gameControls.flipViewRed')}
              </span>
              <span aria-hidden="true" className="invisible col-start-1 row-start-1">
                {isFlipped ? t('gameControls.flipViewRed') : t('gameControls.flipViewBlack')}
              </span>
            </span>
          </button>
        )}

        {/* Toggle Board Coordinates */}
        <button
          type="button"
          data-testid="btn-toggle-coordinates"
          onClick={toggleCoordinates}
          title={
            showCoordinates ? t('gameControls.hideCoordinates') : t('gameControls.showCoordinates')
          }
          className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
            showCoordinates
              ? 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-700/70 text-red-800 dark:text-red-300'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Hash className="w-3.5 h-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
          <span className="truncate">{t('gameControls.coordinatesLabel')}</span>
        </button>

        {/* Toggle Sound (Mute / Unmute) */}
        <button
          type="button"
          data-testid="btn-toggle-sound"
          data-sound-enabled={soundEnabled ? 'true' : 'false'}
          onClick={toggleSound}
          aria-keyshortcuts="M"
          title={`${soundEnabled ? t('gameControls.soundEnabled') : t('gameControls.soundMuted')} (M)`}
          className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
            soundEnabled
              ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              : 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700/70 text-amber-800 dark:text-amber-300'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <span className="grid">
            <span className="col-start-1 row-start-1">
              {soundEnabled ? t('gameControls.soundOn') : t('gameControls.soundOff')}
            </span>
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {soundEnabled ? t('gameControls.soundOff') : t('gameControls.soundOn')}
            </span>
          </span>
        </button>

        {/* Theme modal trigger */}
        <button
          type="button"
          onClick={handleOpenTheme}
          title={t('gameControls.themeTooltip')}
          className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors group shrink-0"
        >
          <Palette className="w-3.5 h-3.5 shrink-0 text-amber-500 dark:text-amber-400 group-hover:scale-110 transition-transform" />
          <span className="grid max-w-[150px]">
            <span className="col-start-1 row-start-1 min-w-0 truncate">
              {t('gameControls.themeLabel')} :{' '}
              {themeState?.category === 'personalized'
                ? t('themeModal.personalized')
                : themeState?.presetId
                  ? t(`themeModal.presets.${themeState.presetId}.name`)
                  : styleMode === 'traditional'
                    ? t('gameControls.themeChinese')
                    : styleMode === 'western'
                      ? t('gameControls.themeWxf')
                      : t('gameControls.themeIcons')}
            </span>
            {[
              ...ALL_PRESETS.map((preset) => t(`themeModal.presets.${preset.id}.name`)),
              t('themeModal.personalized'),
              t('gameControls.themeChinese'),
              t('gameControls.themeWxf'),
              t('gameControls.themeIcons'),
            ].map((label, index) => (
              <span
                key={index}
                aria-hidden="true"
                className="invisible col-start-1 row-start-1 min-w-0 truncate"
              >
                {t('gameControls.themeLabel')} : {label}
              </span>
            ))}
          </span>
        </button>
      </div>

      {/* Live play helpers: Undo & Restart */}
      {(offersUndo && onUndo) || (offersRestart && onRestart) ? (
        <div className="flex items-center gap-1.5 shrink-0">
          {offersUndo && onUndo && (
            <button
              type="button"
              data-testid="btn-undo-move"
              onClick={onUndo}
              disabled={!canUndoNow}
              title={t('ui.common.undoTitle')}
              className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <Undo2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{t('ui.common.undo')}</span>
            </button>
          )}

          {offersRestart && onRestart && (
            <button
              type="button"
              data-testid="btn-restart-game"
              onClick={onRestart}
              title={t('ui.common.restartTitle')}
              className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{t('ui.common.restart')}</span>
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Composite GameControls (for full backward-compatibility with tests)
// ---------------------------------------------------------------------------

export interface GameControlsProps {
  currentPly: number;
  totalPlies: number;
  isPlaying: boolean;
  isFlipped: boolean;
  styleMode: PieceStyleMode;
  onFirst: () => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onLast: () => void;
  onFlip: () => void;
  onToggleTheme?: () => void;
  onToggleStyle?: () => void;
  onOpenThemeSelector?: () => void;
  playbackSpeed?: number | undefined;
  onSpeedChange?: (ms: number) => void;
  showSpeedSelector?: boolean | undefined;
  onUndo?: (() => void) | undefined;
  onRestart?: (() => void) | undefined;
  canUndo?: boolean | undefined;
  isSoloGame?: boolean | undefined;
  gameMode?: GameMode | undefined;
}

/** Groups the game's move navigation and board action controls. */
export const GameControls: React.FC<GameControlsProps> = ({
  currentPly,
  totalPlies,
  isPlaying,
  isFlipped,
  styleMode,
  onFirst,
  onPrev,
  onTogglePlay,
  onNext,
  onLast,
  onFlip,
  onOpenThemeSelector,
  playbackSpeed,
  onSpeedChange,
  showSpeedSelector,
  onUndo,
  onRestart,
  canUndo = true,
  isSoloGame,
  gameMode,
}) => {
  const isSpeedVisible = showSpeedSelector ?? (gameMode ? gameMode === 'analysis' : true);
  return (
    <div className="flex flex-col gap-2">
      <PlaybackControls
        currentPly={currentPly}
        totalPlies={totalPlies}
        isPlaying={isPlaying}
        onFirst={onFirst}
        onPrev={onPrev}
        onTogglePlay={onTogglePlay}
        onNext={onNext}
        onLast={onLast}
        playbackSpeed={playbackSpeed}
        onSpeedChange={onSpeedChange}
        showSpeedSelector={isSpeedVisible}
        gameMode={gameMode}
      />
      <BoardToolbar
        isFlipped={isFlipped}
        onFlip={onFlip}
        onOpenThemeSelector={onOpenThemeSelector}
        onSpeedChange={onSpeedChange}
        styleMode={styleMode}
        onUndo={onUndo}
        onRestart={onRestart}
        canUndo={canUndo}
        isSoloGame={isSoloGame}
        gameMode={gameMode}
      />
    </div>
  );
};
