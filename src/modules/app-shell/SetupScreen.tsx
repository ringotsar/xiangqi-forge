/**
 * Renders the boardless, zero-scroll pre-game configuration screen (roadmap D11 / W-16).
 *
 * @remarks
 * Displayed on mobile (portrait from 320×568 and landscape 844×390) and desktop while
 * `matchStatus === MatchStatus.SETUP` for the three configurable modes:
 * `humanVsBot`, `humanVsHumanLocal`, and `lab` (`WA-UX-005`). Keeps the Xiangqi board
 * hidden until the player launches the match, holds custom time-control editing inside
 * a focus-trapped `ModalShell` so the screen never scrolls, and enforces ≥44 px touch
 * targets throughout.
 *
 * @packageDocumentation
 */
import { SimulationSetupFields } from '../board-ui/SimulationSetupFields';
import { createSimulationSetup, type SimulationSetup } from '@xiangqi-forge/core/game-mode';
import React, { useState } from 'react';
import { ArrowLeft, Bot, FlaskConical, Play, Users } from 'lucide-react';
import type { EngineMode } from '@xiangqi-forge/core/engine';
import {
  type AnalysisAid,
  type AnalysisAidSwitches,
  type SetupMode,
} from '@xiangqi-forge/core/game-mode';
import {
  getDifficultyConfig,
  type BotCustomSettings,
  type BotDifficulty,
  type BotPresetDifficulty,
  type PlayerSideChoice,
} from '@xiangqi-forge/core/solo-game';
import { type TimeControl } from '@xiangqi-forge/core/time-control';
import { useI18n } from '../i18n';
import { ResponsePaceSelect } from '../board-ui/ResponsePaceSelect';
import { SidePicker } from '../board-ui/SetupSidePicker';
import { CadencePicker, CustomCadenceModal } from '../board-ui/SetupCadencePicker';
import { BotPersonaPicker } from '../board-ui/SetupBotPersonaPicker';
import { LabAnalysisCard, LabOpponentCard } from '../board-ui/SetupLabCards';

/** Props governing the unified boardless setup screen across all three configurable modes. */
export interface SetupScreenProps {
  /** Active configurable mode (`humanVsBot`, `humanVsHumanLocal`, or `lab`). */
  readonly mode: SetupMode;
  /** Returns to the landing screen (`home`). */
  readonly draftingSolo?: boolean;
  readonly soloSaveNotice?: 'save' | 'replace' | 'failed' | undefined;
  readonly onGoHome: () => void;
  /** Current side preference for solo modes. */
  readonly playerSide: PlayerSideChoice;
  /** Updates the side preference for solo modes. */
  readonly onSideChange: (side: PlayerSideChoice) => void;
  /** Active opponent difficulty (`custom` in `lab`, preset in `humanVsBot`). */
  readonly difficulty: BotDifficulty;
  /** Selects one of the four built-in bot personas (`humanVsBot`). */
  readonly onDifficultyChange: (difficulty: BotPresetDifficulty) => void;
  /** Current custom-bot search settings (`lab`). */
  readonly customSettings: BotCustomSettings;
  /** Minimum response delay of the next solo game; `null` keeps the persona's own. */
  readonly soloPaceMs?: number | null | undefined;
  /** Sets the minimum response delay of the next solo game. */
  readonly onSoloPaceChange?: ((ms: number | null) => void) | undefined;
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
  readonly onStartSimulation?: ((draft: SimulationSetup) => void) | undefined;
  readonly onStartGame: () => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  mode,
  onGoHome,
  draftingSolo,
  soloSaveNotice,
  playerSide,
  onSideChange,
  difficulty,
  onDifficultyChange,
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
}) => {
  const { t } = useI18n();
  const [isCustomCadenceOpen, setIsCustomCadenceOpen] = useState(false);
  const [simulation, setSimulation] = useState(createSimulationSetup);
  const [customModalKey, setCustomModalKey] = useState(0);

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
      badgeClass: 'bg-amber-500 text-slate-950',
      startTestId: 'solo-start-btn',
      startLabel: t('soloGame.startGame'),
      startBtnClass:
        'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white shadow-emerald-950/20',
    },
    humanVsHumanLocal: {
      title: t('humanVsHumanLocal.title'),
      icon: <Users aria-hidden="true" className="w-4 h-4" />,
      badgeClass: 'bg-red-700 text-white',
      startTestId: 'human-vs-human-local-start-btn',
      startLabel: t('humanVsHumanLocal.startGame'),
      startBtnClass:
        'bg-red-700 hover:bg-red-800 dark:bg-red-700 dark:hover:bg-red-600 text-white shadow-red-950/20',
    },
    botVsBot: {
      title: t('ui.sidebar.modeBotVsBot'),
      icon: <Bot aria-hidden="true" className="w-4 h-4" />,
      badgeClass: 'bg-teal-500 text-slate-950',
      startTestId: 'simulation-start',
      startLabel: t('ui.setup.startSimulation'),
      startBtnClass: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    },
    lab: {
      title: t('ui.lab.title'),
      icon: <FlaskConical aria-hidden="true" className="w-4 h-4" />,
      badgeClass: 'bg-teal-500 text-slate-950',
      startTestId: 'solo-start-btn',
      startLabel: t('soloGame.startGame'),
      startBtnClass:
        'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white shadow-emerald-950/20',
    },
  };

  const current = modeMeta[mode];

  const startButton = (
    <button
      data-testid={current.startTestId}
      type="button"
      onClick={mode === 'botVsBot' ? () => onStartSimulation?.(simulation) : onStartGame}
      aria-describedby={soloSaveNotice ? 'setup-solo-save-notice' : undefined}
      className={`setup-start-btn w-full min-h-12 px-4 py-2.5 rounded-2xl font-extrabold text-sm shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-focus-ring dark:focus-visible:ring-offset-slate-950 ${current.startBtnClass}`}
    >
      <Play aria-hidden="true" className="w-4 h-4 fill-current shrink-0" />
      <span className="truncate">{current.startLabel}</span>
    </button>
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
      return (
        <div
          data-testid="solo-panel"
          className="setup-card w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-3.5 sm:p-5 shadow-lg dark:shadow-black/40 flex flex-col gap-3"
        >
          <div className="setup-col-primary">
            <BotPersonaPicker
              difficulty={difficulty}
              customSettings={customSettings}
              onDifficultyChange={onDifficultyChange}
              isFallbackActive={isFallbackActive}
            />
          </div>

          <div className="setup-col-secondary flex flex-col gap-2.5 sm:gap-3">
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
                value={soloPaceMs}
                defaultMs={getDifficultyConfig(difficulty, customSettings).minMoveDelayMs}
                allowDefault
                onChange={onSoloPaceChange}
                hint={t('ui.setup.paceHint')}
              />
            )}
            {startButton}
          </div>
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
      className="setup-screen relative w-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans selection:bg-red-800 selection:text-white pt-[var(--safe-top)] pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)] select-none transition-colors duration-150"
    >
      {/* Subtle decorative radial accent */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[32rem] h-[18rem] rounded-full bg-red-500/[0.05] dark:bg-red-500/[0.08] blur-3xl" />
      </div>

      {soloSaveNotice && (
        <p
          id="setup-solo-save-notice"
          role={soloSaveNotice === 'failed' ? 'alert' : undefined}
          className="px-3 pb-1 text-center text-xs text-slate-700 dark:text-slate-200"
        >
          {t(
            soloSaveNotice === 'failed'
              ? 'interruptModal.suspendSoloError'
              : soloSaveNotice === 'replace'
                ? 'interruptModal.replaceSuspendedSolo'
                : 'interruptModal.suspendSolo',
          )}
        </p>
      )}
      {/* Compact zero-scroll top bar: ← Home and mode title */}
      <header className="setup-header relative z-20 shrink-0 px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 max-w-5xl w-full mx-auto">
        <button
          type="button"
          data-testid="setup-back-home"
          onClick={onGoHome}
          aria-label={t(draftingSolo ? 'ui.setup.cancelSoloDraft' : 'ui.home.returnToHome')}
          title={t(draftingSolo ? 'ui.setup.cancelSoloDraft' : 'ui.home.returnToHome')}
          className="min-w-11 min-h-11 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/90 dark:hover:bg-slate-700/90 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4 shrink-0" />
          <span className="hidden min-[400px]:inline truncate max-w-[6rem]">
            {t(draftingSolo ? 'ui.setup.cancelSoloDraft' : 'ui.home.navLabel')}
          </span>
        </button>

        <div className="flex items-center justify-center gap-2 min-w-0 flex-1">
          <span
            className={`hidden min-[360px]:flex w-7 h-7 rounded-lg items-center justify-center shrink-0 shadow-2xs ${current.badgeClass}`}
          >
            {current.icon}
          </span>
          <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
            {current.title}
          </h1>
        </div>
      </header>

      {/* Main setup card: boardless, vertically centered, single column in portrait/desktop & two columns in compact landscape */}
      <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-3 sm:px-6 pb-2.5">
        {renderSetupBody()}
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
