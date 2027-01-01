/**
 * Move-history playback strip: first/previous/play/next/last and playback speed.
 *
 * @remarks
 * Extracted from `GameControls.tsx` (issue #347, lot 2). The exported props and
 * rendering are unchanged; `GameControls.tsx` keeps only the composite that
 * groups this strip with the board toolbar.
 *
 * @packageDocumentation
 */
import React, { useEffect, useState } from 'react';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';
import { isShortcutUnavailable } from '../keyboard/shortcuts';
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react';
import { useI18n } from '../i18n';
import type { GameMode } from '../game-mode';
import {
  boardCommandsFor,
  hasBoardCommand,
  isBoardCommandEnabled,
  type BoardCommand,
} from './board-commands';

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
      isHumanVsBotPaused: false,
      canLeave: false,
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
      if (isShortcutUnavailable(e) || target?.tagName === 'BUTTON') {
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
          className={`h-8 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-lg px-2 ${FOCUS_OUTLINE_CLASS} font-medium shrink-0 ml-0.5`}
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
