/**
 * Start-of-game choice against a bot that already holds a saved game (PMB-07, D4).
 *
 * @remarks
 * Shown when a new humanVsBot game is about to start against a preset persona with a
 * suspended match in its slot: the player either resumes that game (same
 * position, same remaining time) or starts fresh, leaving that bot's save
 * untouched (only the next save for that bot, at 2+ plies, overwrites it).
 * The bot's name and the time control share one header line; the details below
 * line up the player's camp, whose turn it is, both remaining times for timed
 * controls (issue #362), the move count and the localized save date (`savedAt`
 * slot metadata; saves
 * whose slot carries no readable date omit it).
 * On phones it rises as a `BottomSheetDialog` drawer (square bottom corners
 * flush with the screen bottom); on wider viewports it centers as a
 * `ModalShell` card.
 *
 * @packageDocumentation
 */
import React from 'react';
import {
  describeLocalizedControl,
  formatClockTime,
  isUnlimitedTimeControl,
} from '@xiangqi-forge/core/time-control';
import { snapshotProgress } from '@xiangqi-forge/core/game-mode';
import { BottomSheetDialog, Button, ModalShell } from '@xiangqi-forge/ui';
import { useIsSmallViewport } from '../board-ui/useBoardViewport';
import { useI18n } from '../i18n';
import type { SuspendedHumanVsBotMatch } from '../solo-game/human-vs-bot-match-storage';

export interface HumanVsBotResumeChoiceDialogProps {
  suspended: SuspendedHumanVsBotMatch;
  onContinue: () => void;
  onNewGame: () => void;
  onCancel: () => void;
}

/** Formats the save instant in the interface language, or null when unknown. */
function formatSavedAt(savedAt: number, language: string): string | null {
  if (!Number.isFinite(savedAt) || savedAt <= 0) return null;
  try {
    return new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short' }).format(
      savedAt,
    );
  } catch {
    return null;
  }
}

/** Choice dialog between resuming the saved game and starting a new one. */
export const HumanVsBotResumeChoiceDialog: React.FC<HumanVsBotResumeChoiceDialogProps> = ({
  suspended,
  onContinue,
  onNewGame,
  onCancel,
}) => {
  const { t, language, formatNumber } = useI18n();
  const { snapshot, savedAt } = suspended;
  const persona = snapshot.opponent.persona;
  const progress = snapshotProgress(snapshot);
  const savedDate = formatSavedAt(savedAt, language);
  const isSmallViewport = useIsSmallViewport();
  const { control, remainingMs } = snapshot.clock;
  const showRemainingTimes =
    !isUnlimitedTimeControl(control) &&
    Number.isFinite(remainingMs.red) &&
    Number.isFinite(remainingMs.black) &&
    remainingMs.red >= 0 &&
    remainingMs.black >= 0;
  const botColor = snapshot.humanColor === 'red' ? 'black' : 'red';

  const content = (
    <div className="flex flex-col gap-4">
      <h2 id="humanVsBot-resume-choice-title" className="text-base font-bold text-text-primary">
        {t('ui.home.resumeChoiceTitle')}
      </h2>
      <p
        data-testid="humanVsBot-resume-choice-summary"
        className="text-sm font-bold text-text-primary"
      >
        {t(`soloGame.bots.${persona}.name`)}
        <span className="font-medium text-text-secondary">
          {' — '}
          {describeLocalizedControl(control, t)}
        </span>
      </p>
      <dl className="flex flex-col gap-1 text-sm text-text-secondary">
        <div className="flex justify-between gap-3">
          <dt>{t('ui.home.resumeChoiceSide')}</dt>
          <dd className="font-bold text-text-primary">{t(`moveHistory.${snapshot.humanColor}`)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>{t('ui.timeControl.toMove')}</dt>
          <dd className="font-bold text-text-primary">
            {t(`moveHistory.${progress?.turn ?? 'red'}`)}
          </dd>
        </div>
        {showRemainingTimes && (
          <>
            <div className="flex justify-between gap-3">
              <dt>{t('ui.home.resumeChoicePlayerTime')}</dt>
              <dd
                data-testid="humanVsBot-resume-choice-your-time"
                className="font-bold text-text-primary"
              >
                {formatClockTime(remainingMs[snapshot.humanColor])}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{t('ui.home.resumeChoiceBotTime')}</dt>
              <dd
                data-testid="humanVsBot-resume-choice-bot-time"
                className="font-bold text-text-primary"
              >
                {formatClockTime(remainingMs[botColor])}
              </dd>
            </div>
          </>
        )}
        <div className="flex justify-between gap-3">
          <dt>{t('ui.home.resumeChoiceMoves')}</dt>
          <dd className="font-bold text-text-primary">{formatNumber(progress?.plies ?? 0)}</dd>
        </div>
        {savedDate && (
          <div className="flex justify-between gap-3">
            <dt>{t('ui.home.resumeChoiceSavedLabel')}</dt>
            <dd className="font-bold text-text-primary">{savedDate}</dd>
          </div>
        )}
      </dl>
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="primary"
          autoFocus
          data-testid="humanVsBot-resume-choice-continue"
          onClick={onContinue}
          className="w-full"
        >
          {t('ui.home.resumeChoiceContinue')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          data-testid="humanVsBot-resume-choice-new"
          onClick={onNewGame}
          className="w-full"
        >
          {t('ui.home.resumeChoiceNewGame')}
        </Button>
      </div>
    </div>
  );

  if (isSmallViewport) {
    return (
      <BottomSheetDialog
        isOpen
        onClose={onCancel}
        testId="humanVsBot-resume-choice-dialog"
        labelledBy="humanVsBot-resume-choice-title"
        panelClassName="border-t border-border-warm-strong bg-surface-sheet p-5 pb-[calc(1.25rem+var(--safe-bottom))] shadow-xl max-h-[90dvh] overflow-y-auto modal-scroll"
      >
        {content}
      </BottomSheetDialog>
    );
  }

  return (
    <ModalShell
      isOpen
      align="center"
      onClose={onCancel}
      testId="humanVsBot-resume-choice-dialog"
      labelledBy="humanVsBot-resume-choice-title"
      panelClassName="w-full max-w-sm rounded-3xl bg-surface-sheet border border-border-warm-strong p-5 shadow-xl max-h-[90dvh] overflow-y-auto modal-scroll"
    >
      {content}
    </ModalShell>
  );
};
