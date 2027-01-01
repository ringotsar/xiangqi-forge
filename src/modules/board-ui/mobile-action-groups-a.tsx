/**
 * Mobile action bar button groups: analysis playback and bot-vs-bot controls (issue #347, lot 5).
 *
 * @packageDocumentation
 */
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { MovesButton, BarSettingsButton } from './HumanVsBotMobileActionBar';
import type { BoardCommandId } from './board-commands';
import {
  ACTION_BTN_BASE,
  ACTION_BTN_NEUTRAL,
  ICON_BTN_FLUID,
  ICON_BTN_NEUTRAL,
  LABEL_SMALL_HIDDEN,
} from './mobile-bar-classes';
import type { MobileBoardActionBarProps } from './MobileBoardActionBar';

/** Shared shell offers/availability plus callbacks the button groups consume. */
export interface MobileButtonsProps extends Omit<
  MobileBoardActionBarProps,
  'commands' | 'matchStatus' | 'onPauseToggle' | 'onLeave' | 'layout'
> {
  readonly isEnded: boolean;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  readonly playDisabled: boolean;
  /** True when the board model offers this command. */
  readonly offers: (id: BoardCommandId) => boolean;
  /** True when the board model both offers and enables this command. */
  readonly can: (id: BoardCommandId) => boolean;
  readonly onPauseToggle: MobileBoardActionBarProps['onPauseToggle'] | undefined;
  readonly onLeave: MobileBoardActionBarProps['onLeave'] | undefined;
  readonly layout: MobileBoardActionBarProps['layout'] | undefined;
}

/** Primary playback controls of the analysis mode. */
export function AnalysisMobileButtons(props: MobileButtonsProps) {
  const { t } = useI18n();
  const {
    isPlaying,
    canGoBack,
    canGoForward,
    playDisabled,
    totalPlies,
    onFirst,
    onPrev,
    onNext,
    onLast,
    onTogglePlay,
    onOpenSheet,
  } = props;
  const playClasses = isPlaying
    ? 'min-h-11 min-w-0 flex-1 rounded-xl border bg-brand-cinnabar hover:bg-brand-cinnabar-end border-brand-cinnabar text-white flex items-center justify-center transition-colors select-none'
    : 'min-h-11 min-w-0 flex-1 rounded-xl border bg-surface-card hover:bg-surface-card-hover border-border-warm text-text-primary flex items-center justify-center transition-colors select-none disabled:opacity-40 disabled:pointer-events-none';

  return (
    <>
      <button
        type="button"
        data-testid="btn-first-move"
        onClick={onFirst}
        disabled={!canGoBack}
        className={ICON_BTN_FLUID}
        aria-label={t('gameControls.firstMove')}
        title={t('gameControls.firstMove')}
      >
        <ChevronFirst className="w-4 h-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        data-testid="btn-prev-move"
        onClick={onPrev}
        disabled={!canGoBack}
        className={ICON_BTN_FLUID}
        aria-label={t('gameControls.prevMove')}
        title={t('gameControls.prevMove')}
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        data-testid="btn-play-pause"
        onClick={onTogglePlay}
        disabled={playDisabled}
        className={playClasses}
        aria-label={isPlaying ? t('gameControls.pause') : t('gameControls.play')}
        title={isPlaying ? t('gameControls.pause') : t('gameControls.play')}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Play className="w-4 h-4" aria-hidden="true" />
        )}
      </button>
      <button
        type="button"
        data-testid="btn-next-move"
        onClick={onNext}
        disabled={!canGoForward}
        className={ICON_BTN_FLUID}
        aria-label={t('gameControls.nextMove')}
        title={t('gameControls.nextMove')}
      >
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        data-testid="btn-last-move"
        onClick={onLast}
        disabled={!canGoForward}
        className={ICON_BTN_FLUID}
        aria-label={t('gameControls.lastMove')}
        title={t('gameControls.lastMove')}
      >
        <ChevronLast className="w-4 h-4" aria-hidden="true" />
      </button>
      <MovesButton compactIconOnly totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
      <BarSettingsButton className={ICON_BTN_FLUID} iconOnly onOpenSheet={onOpenSheet} />
    </>
  );
}

/** Primary controls of the bot-vs-bot simulation. */
export function BotVsBotMobileButtons(props: MobileButtonsProps) {
  const { t } = useI18n();
  const {
    isPlaying,
    playDisabled,
    totalPlies,
    offers,
    canGoBack,
    canGoForward,
    onTogglePlay,
    onRestart,
    onPrev,
    onNext,
    onOpenSheet,
  } = props;
  const botPlayClasses = isPlaying
    ? `${ACTION_BTN_BASE} bg-brand-cinnabar hover:bg-brand-cinnabar-end border-brand-cinnabar text-white`
    : `${ACTION_BTN_BASE} bg-surface-success hover:bg-surface-success-hover border-border-success text-text-success`;

  return (
    <>
      <button
        type="button"
        data-testid="btn-play-pause"
        onClick={onTogglePlay}
        disabled={playDisabled}
        className={botPlayClasses}
        title={isPlaying ? t('gameControls.pause') : t('gameControls.play')}
      >
        {isPlaying ? (
          <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
          {isPlaying ? t('gameControls.pause') : t('gameControls.play')}
        </span>
      </button>
      {offers('restart') && (
        <button
          type="button"
          data-testid="btn-restart-game"
          onClick={onRestart}
          className={ACTION_BTN_NEUTRAL}
          title={t('soloGame.restart')}
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={`max-w-full truncate ${LABEL_SMALL_HIDDEN}`}>
            {t('ui.board.shortRestart')}
          </span>
        </button>
      )}
      <button
        type="button"
        data-testid="btn-prev-move"
        onClick={onPrev}
        disabled={!canGoBack}
        className={ICON_BTN_NEUTRAL}
        aria-label={t('gameControls.prevMove')}
        title={t('gameControls.prevMove')}
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        data-testid="btn-next-move"
        onClick={onNext}
        disabled={!canGoForward}
        className={ICON_BTN_NEUTRAL}
        aria-label={t('gameControls.nextMove')}
        title={t('gameControls.nextMove')}
      >
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
      <BarSettingsButton className={ACTION_BTN_NEUTRAL} onOpenSheet={onOpenSheet} />
      <MovesButton totalPlies={totalPlies} onOpenSheet={onOpenSheet} />
    </>
  );
}
