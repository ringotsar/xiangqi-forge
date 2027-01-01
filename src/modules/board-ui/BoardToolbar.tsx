/**
 * Board toolbar: flip, coordinates, sound, theme selector, undo and restart.
 *
 * @remarks
 * Extracted from `GameControls.tsx` (issue #347, lot 2). The exported props and
 * rendering are unchanged; `GameControls.tsx` keeps only the composite that
 * groups this toolbar with the playback strip.
 *
 * @packageDocumentation
 */
import React from 'react';
import { RotateCcw, Palette, Undo2, RefreshCw, Hash, Volume2, VolumeX } from 'lucide-react';
import type { PieceStyleMode } from './types';
import { useBoardPieceTheme } from './board-theme-context';
import { ALL_PRESETS } from './themes';
import { useI18n } from '../i18n';
import type { GameMode } from '../game-mode';
import { useXiangqiAudio } from '../audio';
import {
  canFlipBoardInMode,
  hasBoardCommand,
  isBoardCommandEnabled,
  type BoardCommand,
} from './board-commands';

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
          title={soundEnabled ? t('gameControls.soundEnabled') : t('gameControls.soundMuted')}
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
