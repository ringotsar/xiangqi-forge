/**
 * Fixed bottom (portrait) / right-rail (landscape) action bar for the mobile zero-scroll
 * board shell (D11 / W-17).
 *
 * Exposes each mode's primary match or navigation controls with guaranteed >=44x44px touch
 * targets and opens the superimposed `MobileBoardSheet` for secondary panels (moves, PGN,
 * MultiPV/graph, Laboratory analysis aids, and game review).
 *
 * @packageDocumentation
 */

import React, { useEffect } from 'react';
import { isShortcutUnavailable } from '../keyboard/shortcuts';
import type { GameMode, MatchStatus } from '@xiangqi-forge/core/game-mode';
import { useI18n } from '../i18n';
import { hasBoardCommand, isBoardCommandEnabled, type BoardCommand } from './board-commands';
import { HumanVsBotMobileActionBar, MovesButton } from './HumanVsBotMobileActionBar';
import { AnalysisMobileButtons, BotVsBotMobileButtons } from './mobile-playback-simulation-actions';
import {
  ActiveMatchMobileButtons,
  DrawActionButton,
  EndedMobileButtons,
} from './mobile-match-state-actions';

export type MobileSheetTab = 'moves' | 'analysis' | 'aids' | 'options';

export interface MobileBoardActionBarProps {
  gameMode: GameMode;
  matchStatus: MatchStatus;
  totalPlies: number;
  isPlaying: boolean;
  /** Commands offered on this board, from `boardCommandsFor`. */
  commands: readonly BoardCommand[];
  activeLabAidCount: number;
  isReviewLoading: boolean;
  onFirst: () => void;
  onPrev: () => void;
  onNext: () => void;
  onLast: () => void;
  onTogglePlay: () => void;
  onUndo: () => void;
  /** Toggles the humanVsBot pause (human-vs-bot only, PMB-06); the pause button renders only when offered. */
  onPauseToggle?: () => void;
  /** True while the humanVsBot match is paused: the workspace is inert under the veil and the bar button keeps its Pause icon/label. */
  isHumanVsBotPaused?: boolean;
  /** Quitter (PMB-07): saves the humanVsBot match and returns home; renders only when offered. */
  onLeave?: () => void;
  onOfferDraw: () => void;
  onClaim60MovesDraw: () => void;
  onResign: () => void;
  onRestart: () => void;
  onReconfigure: () => void;
  onStartReview: () => void;
  onOpenSheet: (tab: MobileSheetTab) => void;
  /** Layout variant: bottom `'bar'` (portrait) or compact side `'rail'` (landscape). @defaultValue 'bar' */
  layout?: 'bar' | 'rail';
}

/**
 * Mode-specific mobile action bar with >=44x44px touch targets and zero layout drift.
 */
export const MobileBoardActionBar: React.FC<MobileBoardActionBarProps> = ({
  gameMode,
  matchStatus,
  totalPlies,
  isPlaying,
  commands,
  activeLabAidCount,
  isReviewLoading,
  onFirst,
  onPrev,
  onNext,
  onLast,
  onTogglePlay,
  onUndo,
  onPauseToggle,
  isHumanVsBotPaused = false,
  onLeave,
  onOfferDraw,
  onClaim60MovesDraw,
  onResign,
  onRestart,
  onReconfigure,
  onStartReview,
  onOpenSheet,
  layout = 'bar',
}) => {
  const { t } = useI18n();

  // The model owns presence and availability; this bar only lays them out.
  const offers = (id: Parameters<typeof hasBoardCommand>[1]): boolean =>
    hasBoardCommand(commands, id);
  const can = (id: Parameters<typeof isBoardCommandEnabled>[1]): boolean =>
    isBoardCommandEnabled(commands, id);
  const canGoBack = can('prev');
  const canGoForward = can('next');
  const isEnded = matchStatus === 'ended';
  const playDisabled = !can('playPause');

  // Preserve keyboard shortcuts when a hardware keyboard is paired with a phone/tablet.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // A paused humanVsBot match is inert, hardware keyboard included (PMB-06);
      // resuming happens through the veil only (the bar sits under it).
      if (isHumanVsBotPaused) {
        return;
      }
      if (isShortcutUnavailable(event)) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (canGoBack) onPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (canGoForward) onNext();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (canGoBack) onFirst();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (canGoForward) onLast();
      } else if (event.key === ' ' && hasBoardCommand(commands, 'playPause')) {
        event.preventDefault();
        if (!playDisabled) onTogglePlay();
      }
    };

    globalThis.window.addEventListener('keydown', handleKeyDown);
    return () => globalThis.window.removeEventListener('keydown', handleKeyDown);
  }, [
    commands,
    isHumanVsBotPaused,
    canGoBack,
    canGoForward,
    playDisabled,
    onFirst,
    onPrev,
    onNext,
    onLast,
    onTogglePlay,
  ]);

  const buttonGroupsProps = {
    gameMode,
    isEnded,
    totalPlies,
    isPlaying,
    activeLabAidCount,
    isReviewLoading,
    canGoBack,
    canGoForward,
    playDisabled,
    offers,
    can,
    onFirst,
    onPrev,
    onNext,
    onLast,
    onTogglePlay,
    onUndo,
    onPauseToggle,
    isHumanVsBotPaused,
    onLeave,
    onOfferDraw,
    onClaim60MovesDraw,
    onResign,
    onRestart,
    onReconfigure,
    onStartReview,
    onOpenSheet,
    layout,
  };

  const renderButtons = () => {
    if (gameMode === 'analysis') {
      return <AnalysisMobileButtons {...buttonGroupsProps} />;
    }

    if (gameMode === 'botVsBot') {
      return <BotVsBotMobileButtons {...buttonGroupsProps} />;
    }

    if (gameMode === 'humanVsBot') {
      return (
        <HumanVsBotMobileActionBar
          gameStatus={isEnded ? 'ended' : 'playing'}
          commands={commands}
          isHumanVsBotPaused={isHumanVsBotPaused}
          totalPlies={totalPlies}
          isReviewLoading={isReviewLoading}
          onUndo={onUndo}
          onPauseToggle={onPauseToggle}
          onLeave={onLeave}
          onResign={onResign}
          onRestart={onRestart}
          onReconfigure={onReconfigure}
          onStartReview={onStartReview}
          onOpenSheet={onOpenSheet}
          drawAction={<DrawActionButton {...buttonGroupsProps} />}
          movesAction={
            layout === 'rail' ? (
              <MovesButton fullWidth totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
            ) : null
          }
        />
      );
    }

    if (isEnded) {
      return <EndedMobileButtons {...buttonGroupsProps} />;
    }

    // Active match: humanVsHumanLocal or lab
    return <ActiveMatchMobileButtons {...buttonGroupsProps} />;
  };

  const isRail = layout === 'rail';
  const railGridCols = gameMode === 'analysis' ? 'grid-cols-3' : 'grid-cols-2';

  return (
    <nav
      data-testid="mobile-action-bar"
      aria-label={t('ui.board.actionBarLabel')}
      className={
        isRail
          ? 'board-mobile-actions bg-surface-sheet border border-border-warm rounded-xl p-1.5 pr-[max(0.375rem,var(--safe-right))] shrink-0 select-none'
          : 'board-mobile-actions bg-surface-sheet border-t border-border-warm px-1.5 pt-1.5 pb-[max(0.375rem,var(--safe-bottom))] pl-[max(0.375rem,var(--safe-left))] pr-[max(0.375rem,var(--safe-right))] shrink-0 select-none'
      }
    >
      <div
        className={
          isRail
            ? `board-action-row grid ${railGridCols} gap-1.5 w-full min-w-0`
            : 'board-action-row flex items-center gap-1 w-full min-w-0'
        }
      >
        {renderButtons()}
      </div>
    </nav>
  );
};
