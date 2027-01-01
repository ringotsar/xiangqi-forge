/**
 * Two-step `humanVsBot` setup body: bot choice, then game settings.
 *
 * @remarks
 * Extracted from `SetupScreen.tsx` (issue #356, lot 5). The step state
 * (controlled or internal) stays in the screen, which also owns the focus
 * management on step flips; this body only renders the current step and
 * reports step changes. The start button is shared with the other modes
 * and is passed in by the screen.
 *
 * @packageDocumentation
 */
import React, { type RefObject } from 'react';
import { Button } from '@xiangqi-forge/ui';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type {
  BotCustomSettings,
  BotDifficulty,
  BotPresetDifficulty,
  PlayerSideChoice,
} from '@xiangqi-forge/core/solo-game';
import { type TimeControl } from '@xiangqi-forge/core/time-control';
import { useI18n } from '../i18n';
import { ResponsePaceSelect } from '../board-ui/ResponsePaceSelect';
import { SidePicker } from '../board-ui/SetupSidePicker';
import { CadencePicker } from '../board-ui/SetupCadencePicker';
import { BotPersonaPicker } from '../board-ui/SetupBotPersonaPicker';
import { type HumanVsBotSetupStep } from './SetupScreen';

interface SetupHumanVsBotBodyProps {
  /** Current setup step. */
  readonly step: HumanVsBotSetupStep;
  /** Moves between the setup steps. */
  readonly onStepChange: (step: HumanVsBotSetupStep) => void;
  /**
   * Step-1 continue button: the route confirms the bot choice. Defaults to
   * switching straight to the settings step.
   */
  readonly onConfirmBotChoice?: (() => void) | undefined;
  /** Active opponent difficulty. */
  readonly difficulty: BotDifficulty;
  /** Selects one of the four built-in bot personas. */
  readonly onDifficultyChange: (difficulty: BotPresetDifficulty) => void;
  /** Current custom-bot search settings. */
  readonly customSettings: BotCustomSettings;
  /** Whether the local engine fell back to the 1-ply heuristic evaluator. */
  readonly isFallbackActive: boolean;
  /** Personas holding a suspended match (play badges in the picker). */
  readonly suspendedPersonas?: readonly BotPresetDifficulty[] | undefined;
  /** Current side preference. */
  readonly playerSide: PlayerSideChoice;
  /** Updates the side preference. */
  readonly onSideChange: (side: PlayerSideChoice) => void;
  /** Selected time control for the upcoming game. */
  readonly timeControl: TimeControl;
  /** Updates the time control for the upcoming game. */
  readonly onTimeControlChange: (control: TimeControl) => void;
  /** Opens the custom time-control editing modal. */
  readonly onOpenCustomCadenceModal: () => void;
  /** Minimum response delay of the next solo game in milliseconds. */
  readonly soloPaceMs?: number | null;
  /** Sets the minimum response delay of the next solo game. */
  readonly onSoloPaceChange?: ((ms: number | null) => void) | undefined;
  /** Suspended-match notice shown under the continue button. */
  readonly humanVsBotSaveNotice?: ('save' | 'replace' | 'failed') | undefined;
  /** Whether the viewport is desktop-sized (split preview layout). */
  readonly isDesktopViewport: boolean;
  /** Optional read-only board preview rendered left of the setup card on desktop. */
  readonly boardPreview?: React.ReactNode;
  /** Heading ref receiving focus on step flips (owned by the screen). */
  readonly stepHeadingRef: RefObject<HTMLHeadingElement | null>;
  /** Start button of the screen (shared with the other modes). */
  readonly startButton: React.ReactNode;
}

/** Bot-choice then settings steps of the `humanVsBot` setup, with optional split preview. */
export const SetupHumanVsBotBody: React.FC<SetupHumanVsBotBodyProps> = ({
  step,
  onStepChange,
  onConfirmBotChoice,
  difficulty,
  onDifficultyChange,
  customSettings,
  isFallbackActive,
  suspendedPersonas,
  playerSide,
  onSideChange,
  timeControl,
  onTimeControlChange,
  onOpenCustomCadenceModal,
  soloPaceMs,
  onSoloPaceChange,
  humanVsBotSaveNotice,
  isDesktopViewport,
  boardPreview,
  stepHeadingRef,
  startButton,
}) => {
  const { t } = useI18n();

  const showSplitPreview = isDesktopViewport && Boolean(boardPreview);
  const isBotStep = step === 'bot';
  const card = (
    <div
      data-testid="solo-panel"
      className="setup-card w-full max-w-lg max-h-full bg-surface-card border border-border-warm rounded-3xl p-4 sm:p-6 shadow-[0_8px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.4)] flex flex-col gap-3 sm:gap-4"
    >
      <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-visible overscroll-contain flex flex-col gap-3.5 sm:gap-4">
        {isBotStep ? (
          <div className="setup-col-primary">
            <h2
              ref={stepHeadingRef}
              tabIndex={-1}
              data-testid="setup-step-heading"
              className="sr-only"
            >
              {t('soloGame.botSelectionTitle')}
            </h2>
            <BotPersonaPicker
              difficulty={difficulty}
              customSettings={customSettings}
              onDifficultyChange={onDifficultyChange}
              isFallbackActive={isFallbackActive}
              suspendedPersonas={suspendedPersonas}
            />
          </div>
        ) : (
          <div className="setup-col-secondary flex flex-col gap-3.5">
            <h2
              ref={stepHeadingRef}
              tabIndex={-1}
              data-testid="setup-step-heading"
              className="sr-only"
            >
              {t('ui.setup.stepSettingsTitle')}
            </h2>
            <SidePicker playerSide={playerSide} onSideChange={onSideChange} />
            <CadencePicker
              timeControl={timeControl}
              onTimeControlChange={onTimeControlChange}
              onOpenCustomModal={onOpenCustomCadenceModal}
            />
            {onSoloPaceChange && (
              <ResponsePaceSelect
                id="solo-response-pace"
                selectTestId="solo-response-pace"
                label={t('ui.setup.paceLabel')}
                value={soloPaceMs ?? 1000}
                onChange={onSoloPaceChange}
                hint={t('ui.setup.paceHint')}
              />
            )}
          </div>
        )}
      </div>
      <div className="shrink-0 flex flex-col gap-2">
        {isBotStep ? (
          <Button
            data-testid="solo-continue-btn"
            type="button"
            variant="primary"
            onClick={() => {
              if (onConfirmBotChoice) onConfirmBotChoice();
              else onStepChange('settings');
            }}
            aria-describedby={humanVsBotSaveNotice ? 'setup-humanVsBot-save-notice' : undefined}
            className="setup-start-btn w-full min-h-12 px-5 py-3 text-sm font-bold gap-3 pointer-fine:active:scale-[0.99]"
          >
            <span className="truncate">{t('ui.setup.botChoiceContinue')}</span>
            <ArrowRight aria-hidden="true" className="w-4 h-4 shrink-0" />
          </Button>
        ) : (
          <>
            <Button
              data-testid="solo-settings-back-btn"
              type="button"
              variant="discreet"
              onClick={() => onStepChange('bot')}
              className="w-full min-h-11 px-3 text-xs font-bold gap-1.5"
            >
              <ArrowLeft aria-hidden="true" className="w-4 h-4 shrink-0" />
              <span className="truncate">{t('ui.setup.backToBotChoice')}</span>
            </Button>
            {startButton}
          </>
        )}
      </div>
    </div>
  );

  if (!showSplitPreview) {
    return card;
  }

  return (
    <div
      data-testid="setup-split-layout"
      className="w-full max-w-6xl mx-auto grid grid-cols-[minmax(0,1fr)_minmax(24rem,29rem)] gap-8 items-center"
    >
      <div
        data-testid="setup-board-preview"
        aria-hidden="true"
        className="pointer-events-none flex items-center justify-center min-w-0 max-h-[calc(100dvh-5.5rem)]"
      >
        <div className="w-full max-w-[min(100%,calc(100dvh-7rem),36rem)]">{boardPreview}</div>
      </div>
      <div className="flex justify-center min-w-0">{card}</div>
    </div>
  );
};
