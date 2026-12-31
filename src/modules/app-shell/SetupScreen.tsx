/**
 * Renders the boardless, zero-scroll pre-game configuration screen (roadmap D11 / W-16).
 *
 * @remarks
 * Displayed on mobile (portrait from 320×568 and landscape 844×390) and desktop while
 * `matchStatus === MatchStatus.SETUP` for the three configurable modes:
 * `humanVsBot`, `humanVsHumanLocal`, and `lab` (`WA-UX-005`). The `humanVsBot`
 * setup runs in two steps (user decision, 2026-12-30): bot choice first with a
 * single continue button, then side/time-control/pace settings. Keeps the Xiangqi board
 * hidden until the player launches the match, holds custom time-control editing inside
 * a focus-trapped `ModalShell` so the screen never scrolls, and enforces ≥44 px touch
 * targets throughout.
 *
 * @packageDocumentation
 */
import { SimulationSetupFields } from '../board-ui/SimulationSetupFields';
import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@xiangqi-forge/ui';
import { ArrowLeft, ArrowRight, Bot, FlaskConical, Play, Users } from 'lucide-react';
import type { EngineMode } from '@xiangqi-forge/core/engine';
import {
  createSimulationSetup,
  type AnalysisAid,
  type AnalysisAidSwitches,
  type SetupMode,
  type SimulationSetup,
} from '@xiangqi-forge/core/game-mode';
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
import { CadencePicker, CustomCadenceModal } from '../board-ui/SetupCadencePicker';
import { BotPersonaPicker } from '../board-ui/SetupBotPersonaPicker';
import { LabAnalysisCard, LabOpponentCard } from '../board-ui/SetupLabCards';
import { useIsDesktopViewport } from '../board-ui/useBoardViewport';

/** Steps of the two-step `humanVsBot` setup: bot choice, then game settings. */
export type HumanVsBotSetupStep = 'bot' | 'settings';

/** Props governing the unified boardless setup screen across all three configurable modes. */
export interface SetupScreenProps {
  /** Active configurable mode (`humanVsBot`, `humanVsHumanLocal`, or `lab`). */
  readonly mode: SetupMode;
  /** Returns to the landing screen (`home`). */
  readonly draftingHumanVsBot?: boolean;
  readonly humanVsBotSaveNotice?: 'save' | 'replace' | 'failed';
  readonly onGoHome: () => void;
  /** Current side preference for solo modes. */
  readonly playerSide: PlayerSideChoice;
  /** Updates the side preference for solo modes. */
  readonly onSideChange: (side: PlayerSideChoice) => void;
  /** Active opponent difficulty (`custom` in `lab`, preset in `humanVsBot`). */
  readonly difficulty: BotDifficulty;
  /** Selects one of the four built-in bot personas (`humanVsBot`). */
  readonly onDifficultyChange: (difficulty: BotPresetDifficulty) => void;
  /** Current `humanVsBot` setup step (internal state when omitted). */
  readonly humanVsBotStep?: HumanVsBotSetupStep | undefined;
  /** Moves between the `humanVsBot` setup steps (controlled mode). */
  readonly onHumanVsBotStepChange?: ((step: HumanVsBotSetupStep) => void) | undefined;
  /**
   * Step-1 continue button (`humanVsBot`): the route confirms the bot choice —
   * saved-game choice dialog when the bot holds a save, settings step otherwise.
   * Defaults to switching straight to the settings step.
   */
  readonly onConfirmBotChoice?: (() => void) | undefined;
  /** Personas holding a suspended `humanVsBot` match (play badges in the picker). */
  readonly suspendedHumanVsBotPersonas?: readonly BotPresetDifficulty[] | undefined;
  /** Current custom-bot search settings (`lab`). */
  readonly customSettings: BotCustomSettings;
  /** Minimum response delay of the next solo game in milliseconds (`1000` by default). */
  readonly soloPaceMs?: number | null;
  /** Sets the minimum response delay of the next solo game. */
  readonly onSoloPaceChange?: (ms: number | null) => void;
  /** Opens the custom-bot search parameters dialog (`lab`). */
  readonly onOpenCustomSettings: () => void;
  /** Selected time control for the upcoming game. */
  readonly timeControl: TimeControl;
  /** Updates the time control for the upcoming game. */
  readonly onTimeControlChange: (control: TimeControl) => void;
  /** Active analysis engine identifier (`lab`). */
  readonly engineMode: EngineMode;
  /** Opens the analysis engine settings modal (`lab`). */
  readonly onOpenAnalysisSettings: () => void;
  /** Laboratory analysis-aid switches preserved across the session. */
  readonly labAids: AnalysisAidSwitches;
  /** Flips one laboratory analysis-aid switch. */
  readonly onLabAidChange: (aid: AnalysisAid, enabled: boolean) => void;
  /** Whether the local engine fell back to the 1-ply heuristic evaluator. */
  readonly isFallbackActive: boolean;
  /** Starts the configured match and transitions straight to `board`. */
  readonly onStartSimulation?: (draft: SimulationSetup) => void;
  readonly onStartGame: () => void;
  /** Optional read-only board preview rendered left of the `humanVsBot` setup card on desktop. */
  readonly boardPreview?: React.ReactNode;
}

const HUMAN_VS_BOT_SAVE_NOTICE_KEYS = {
  failed: 'interruptModal.suspendHumanVsBotError',
  replace: 'interruptModal.replaceSuspendedHumanVsBot',
  save: 'interruptModal.suspendHumanVsBot',
} as const;

export const SetupScreen: React.FC<SetupScreenProps> = ({
  mode,
  onGoHome,
  draftingHumanVsBot,
  humanVsBotSaveNotice,
  playerSide,
  onSideChange,
  humanVsBotStep,
  onHumanVsBotStepChange,
  onConfirmBotChoice,
  difficulty,
  onDifficultyChange,
  suspendedHumanVsBotPersonas,
  customSettings,
  onOpenCustomSettings,
  soloPaceMs = null,
  onSoloPaceChange,
  timeControl,
  onTimeControlChange,
  engineMode,
  onOpenAnalysisSettings,
  labAids,
  onLabAidChange,
  isFallbackActive,
  onStartGame,
  onStartSimulation,
  boardPreview,
}) => {
  const { t } = useI18n();
  const isDesktopViewport = useIsDesktopViewport();
  const [isCustomCadenceOpen, setIsCustomCadenceOpen] = useState(false);
  const [simulation, setSimulation] = useState(createSimulationSetup);
  const [customModalKey, setCustomModalKey] = useState(0);
  const [internalHumanVsBotStep, setInternalHumanVsBotStep] = useState<HumanVsBotSetupStep>('bot');
  const humanVsBotSetupStep = humanVsBotStep ?? internalHumanVsBotStep;
  const setHumanVsBotSetupStep = onHumanVsBotStepChange ?? setInternalHumanVsBotStep;

  // Step flips come from a tap on the previous step's footer button (or the
  // resume dialog's), at (nearly) the same spot as this footer's buttons:
  // the freshly mounted button inherits the tap's pressed visuals — mobile
  // browsers latch :active at the tap point on mount, before any effect
  // runs (user report, 2026-12-30). Block the footer during render (first
  // paint included) until the gesture tail ends; the timeout covers
  // keyboard-only step changes (no pointerup). The blur drops any focus a
  // browser may have transferred to a surviving element.
  const [blockedStep, setBlockedStep] = useState<HumanVsBotSetupStep | null>(null);
  const [prevHumanVsBotStep, setPrevHumanVsBotStep] = useState(humanVsBotSetupStep);
  if (prevHumanVsBotStep !== humanVsBotSetupStep) {
    setPrevHumanVsBotStep(humanVsBotSetupStep);
    setBlockedStep(humanVsBotSetupStep);
  }
  const footerPointerBlocked = blockedStep !== null && blockedStep === humanVsBotSetupStep;
  // Pointer-only blur (review M5): keyboard step changes keep the
  // browser's own focus handling instead of being defocused here.
  const lastPointerDownAtRef = useRef(0);
  useEffect(() => {
    const markPointer = () => {
      lastPointerDownAtRef.current = Date.now();
    };
    window.addEventListener('pointerdown', markPointer, { passive: true });
    return () => window.removeEventListener('pointerdown', markPointer);
  }, []);
  useEffect(() => {
    if (!footerPointerBlocked) return;
    if (
      Date.now() - lastPointerDownAtRef.current < 1000 &&
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }
    const restore = () => setBlockedStep(null);
    const timer = window.setTimeout(restore, 150);
    window.addEventListener('pointerup', restore, { once: true });
    window.addEventListener('pointercancel', restore, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerup', restore);
      window.removeEventListener('pointercancel', restore);
    };
  }, [footerPointerBlocked]);

  const openCustomCadenceModal = () => {
    setCustomModalKey((prev) => prev + 1);
    setIsCustomCadenceOpen(true);
  };

  const modeMeta: Record<
    SetupMode,
    {
      readonly title: string;
      readonly icon: React.ReactNode;
      readonly badgeClass: string;
      readonly startTestId: string;
      readonly startLabel: string;
      readonly startBtnClass: string;
    }
  > = {
    humanVsBot: {
      title: t('soloGame.title'),
      icon: <Bot aria-hidden="true" className="w-4 h-4" />,
      badgeClass:
        'bg-surface-badge-warm border border-border-badge-warm text-brand-ink dark:text-slate-950',
      startTestId: 'solo-start-btn',
      startLabel: t('soloGame.startGame'),
      startBtnClass: '',
    },
    humanVsHumanLocal: {
      title: t('humanVsHumanLocal.title'),
      icon: <Users aria-hidden="true" className="w-4 h-4" />,
      badgeClass: 'bg-red-700 text-white',
      startTestId: 'human-vs-human-local-start-btn',
      startLabel: t('humanVsHumanLocal.startGame'),
      startBtnClass:
        'bg-none bg-red-700 hover:bg-red-800 dark:bg-red-700 dark:hover:bg-red-600 text-white shadow-red-950/20',
    },
    botVsBot: {
      title: t('ui.sidebar.modeBotVsBot'),
      icon: <Bot aria-hidden="true" className="w-4 h-4" />,
      badgeClass: 'bg-teal-500 text-slate-950',
      startTestId: 'simulation-start',
      startLabel: t('ui.setup.startSimulation'),
      startBtnClass: 'bg-none bg-emerald-700 hover:bg-emerald-800 text-white',
    },
    lab: {
      title: t('ui.lab.title'),
      icon: <FlaskConical aria-hidden="true" className="w-4 h-4" />,
      badgeClass: 'bg-teal-500 text-slate-950',
      startTestId: 'solo-start-btn',
      startLabel: t('soloGame.startGame'),
      startBtnClass:
        'bg-none bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white shadow-emerald-950/20',
    },
  };

  const current = modeMeta[mode];

  const startButton = (
    <Button
      data-testid={current.startTestId}
      type="button"
      variant="primary"
      onClick={mode === 'botVsBot' ? () => onStartSimulation?.(simulation) : onStartGame}
      aria-describedby={humanVsBotSaveNotice ? 'setup-humanVsBot-save-notice' : undefined}
      className={`setup-start-btn w-full min-h-12 px-5 py-3 text-sm font-bold gap-3 active:scale-[0.99] ${current.startBtnClass}`}
    >
      <Play aria-hidden="true" className="w-4 h-4 fill-current shrink-0" />
      <span className="truncate">{current.startLabel}</span>
    </Button>
  );

  const renderSetupBody = (): React.ReactNode => {
    if (mode === 'botVsBot') {
      return (
        <div className="flex min-h-0 max-h-full w-full max-w-2xl flex-col gap-2">
          <div className="min-h-0 overflow-y-auto overscroll-contain">
            <SimulationSetupFields draft={simulation} onChange={setSimulation} />
          </div>
          <div className="shrink-0">{startButton}</div>
        </div>
      );
    }
    if (mode === 'humanVsHumanLocal') {
      return (
        <div
          data-testid="human-vs-human-local-panel"
          className="setup-card w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg dark:shadow-black/40 flex flex-col gap-3.5"
        >
          <div className="setup-col-primary p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <span
                aria-hidden="true"
                className="w-3 h-3 rounded-full bg-red-600 border border-red-200 shrink-0"
              />
              <span className="truncate">{t('ui.setup.localRedFirst')}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              {t('ui.setup.localSummary')}
            </p>
          </div>

          <div className="setup-col-secondary flex flex-col gap-3">
            <CadencePicker
              timeControl={timeControl}
              onTimeControlChange={onTimeControlChange}
              onOpenCustomModal={openCustomCadenceModal}
              showNextHint
            />
            {startButton}
          </div>
        </div>
      );
    }

    if (mode === 'humanVsBot') {
      const showSplitPreview = isDesktopViewport && Boolean(boardPreview);
      const isBotStep = humanVsBotSetupStep === 'bot';
      const card = (
        <div
          data-testid="solo-panel"
          className="setup-card w-full max-w-lg max-h-full bg-surface-card border border-border-warm rounded-3xl p-4 sm:p-6 shadow-[0_8px_28px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.4)] flex flex-col gap-3 sm:gap-4"
        >
          <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-visible overscroll-contain flex flex-col gap-3.5 sm:gap-4">
            {isBotStep ? (
              <div className="setup-col-primary">
                <BotPersonaPicker
                  difficulty={difficulty}
                  customSettings={customSettings}
                  onDifficultyChange={onDifficultyChange}
                  isFallbackActive={isFallbackActive}
                  suspendedPersonas={suspendedHumanVsBotPersonas}
                />
              </div>
            ) : (
              <div className="setup-col-secondary flex flex-col gap-3.5">
                <SidePicker playerSide={playerSide} onSideChange={onSideChange} />
                <CadencePicker
                  timeControl={timeControl}
                  onTimeControlChange={onTimeControlChange}
                  onOpenCustomModal={openCustomCadenceModal}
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
          <div
            className="shrink-0 flex flex-col gap-2"
            style={footerPointerBlocked ? { pointerEvents: 'none' } : undefined}
          >
            {isBotStep ? (
              <Button
                data-testid="solo-continue-btn"
                type="button"
                variant="primary"
                onClick={() => {
                  if (onConfirmBotChoice) onConfirmBotChoice();
                  else setHumanVsBotSetupStep('settings');
                }}
                aria-describedby={humanVsBotSaveNotice ? 'setup-humanVsBot-save-notice' : undefined}
                className="setup-start-btn w-full min-h-12 px-5 py-3 text-sm font-bold gap-3 active:scale-[0.99]"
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
                  onClick={() => setHumanVsBotSetupStep('bot')}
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
    }

    return (
      <div
        data-testid="solo-panel"
        className="setup-card w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-3 sm:p-5 shadow-lg dark:shadow-black/40 flex flex-col gap-2 sm:gap-3"
      >
        <div className="setup-col-primary flex flex-col gap-2 sm:gap-2.5">
          <LabOpponentCard
            customSettings={customSettings}
            onOpenCustomSettings={onOpenCustomSettings}
            isFallbackActive={isFallbackActive}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
            <SidePicker playerSide={playerSide} onSideChange={onSideChange} compactLabel />
            <CadencePicker
              timeControl={timeControl}
              onTimeControlChange={onTimeControlChange}
              onOpenCustomModal={openCustomCadenceModal}
              compactLabel
            />
          </div>
        </div>

        <div className="setup-col-secondary flex flex-col gap-2 sm:gap-3">
          <LabAnalysisCard
            engineMode={engineMode}
            onOpenAnalysisSettings={onOpenAnalysisSettings}
            aids={labAids}
            onAidChange={onLabAidChange}
          />
          {startButton}
        </div>
      </div>
    );
  };

  return (
    <div
      data-testid="setup-screen"
      data-screen="setup"
      data-mode={mode}
      className="setup-screen relative w-full h-dvh flex flex-col bg-surface-canvas text-text-primary font-sans selection:bg-red-800 selection:text-white pt-[var(--safe-top)] pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)] select-none transition-colors duration-150"
    >
      {/* Subtle decorative radial accent (CSS gradient avoids blur-3xl filter cost) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[44rem] h-[26rem] bg-[radial-gradient(ellipse_50%_50%_at_50%_50%,rgba(239,68,68,0.08)_0%,rgba(239,68,68,0.03)_45%,rgba(239,68,68,0)_75%)] dark:bg-[radial-gradient(ellipse_50%_50%_at_50%_50%,rgba(239,68,68,0.13)_0%,rgba(239,68,68,0.05)_45%,rgba(239,68,68,0)_75%)]" />
      </div>

      {humanVsBotSaveNotice && (
        <p
          id="setup-humanVsBot-save-notice"
          role={humanVsBotSaveNotice === 'failed' ? 'alert' : undefined}
          className="px-3 pb-1 text-center text-xs text-slate-700 dark:text-slate-200"
        >
          {t(HUMAN_VS_BOT_SAVE_NOTICE_KEYS[humanVsBotSaveNotice])}
        </p>
      )}
      {/* Compact zero-scroll top bar: ← Home and mode title */}
      <header className="setup-header relative z-20 shrink-0 px-3 sm:px-5 py-2 flex items-center justify-between gap-2 max-w-6xl w-full mx-auto">
        <Button
          data-testid="setup-back-home"
          variant="discreet"
          onClick={onGoHome}
          aria-label={t(
            draftingHumanVsBot ? 'ui.setup.cancelHumanVsBotDraft' : 'ui.home.returnToHome',
          )}
          title={t(draftingHumanVsBot ? 'ui.setup.cancelHumanVsBotDraft' : 'ui.home.returnToHome')}
          className="min-w-11 min-h-11 px-3 text-xs font-bold gap-1.5 shrink-0"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4 shrink-0" />
          <span className="hidden min-[400px]:inline truncate max-w-[6rem]">
            {t(draftingHumanVsBot ? 'ui.setup.cancelHumanVsBotDraft' : 'ui.home.navLabel')}
          </span>
        </Button>

        <div className="flex items-center justify-center gap-2 min-w-0 flex-1">
          <span
            className={`hidden min-[360px]:flex w-7 h-7 rounded-full items-center justify-center shrink-0 shadow-2xs ${current.badgeClass}`}
          >
            {current.icon}
          </span>
          <h1 className="text-sm sm:text-base font-bold tracking-tight text-text-primary truncate">
            {current.title}
          </h1>
        </div>
      </header>

      {/* Main setup area: safe centering keeps the top reachable when content overflows short portrait screens */}
      <main className="relative flex-1 min-h-0 flex flex-col px-3 sm:px-6 pb-4 overflow-y-auto">
        <div className="m-auto w-full max-h-full min-h-0 flex justify-center">
          {renderSetupBody()}
        </div>
      </main>

      <CustomCadenceModal
        key={customModalKey}
        isOpen={isCustomCadenceOpen}
        initialControl={timeControl}
        onClose={() => setIsCustomCadenceOpen(false)}
        onApply={onTimeControlChange}
      />
    </div>
  );
};
