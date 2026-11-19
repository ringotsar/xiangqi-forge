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
import { SimulationSetupFields } from './SimulationSetupFields';
import { createSimulationSetup, type SimulationSetup } from '@xiangqi-forge/core/game-mode';
import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bot,
  Clock3,
  FlaskConical,
  Play,
  Settings,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import type { EngineMode } from '@xiangqi-forge/core/engine';
import {
  ANALYSIS_AID_DEFINITIONS,
  type AnalysisAid,
  type AnalysisAidSwitches,
  type SetupMode,
} from '@xiangqi-forge/core/game-mode';
import {
  BOT_PERSONAS,
  BOT_PRESET_DIFFICULTIES,
  getDifficultyConfig,
  type BotCustomSettings,
  type BotDifficulty,
  type BotPresetDifficulty,
  type PlayerSideChoice,
} from '@xiangqi-forge/core/solo-game';
import {
  TIME_CONTROLS,
  TimeControlSchema,
  describeLocalizedControl,
  type TimeControl,
} from '@xiangqi-forge/core/time-control';
import { useI18n } from '../i18n';
import { DarkModeToggle } from './DarkModeToggle';
import { LanguageSelector } from './LanguageSelector';
import { ModalShell } from './ModalShell';
import { ResponsePaceSelect } from './ResponsePaceSelect';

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

interface SidePickerProps {
  readonly playerSide: PlayerSideChoice;
  readonly onSideChange: (side: PlayerSideChoice) => void;
  readonly compactLabel?: boolean;
}

const SidePicker: React.FC<SidePickerProps> = ({
  playerSide,
  onSideChange,
  compactLabel = false,
}) => {
  const { t } = useI18n();
  const options: ReadonlyArray<{
    readonly id: PlayerSideChoice;
    readonly testId: string;
    readonly label: string;
    readonly activeClass: string;
    readonly marker: React.ReactNode;
  }> = [
    {
      id: 'red',
      testId: 'solo-side-red',
      label: t('soloGame.sideRed'),
      activeClass: 'bg-red-700 text-white shadow-sm',
      marker: (
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-full bg-red-200 border border-white shrink-0"
        />
      ),
    },
    {
      id: 'random',
      testId: 'solo-side-random',
      label: t('soloGame.sideRandom'),
      activeClass: 'bg-amber-500 text-slate-950 shadow-sm',
      marker: (
        <span aria-hidden="true" className="text-xs leading-none shrink-0">
          🎲
        </span>
      ),
    },
    {
      id: 'black',
      testId: 'solo-side-black',
      label: t('soloGame.sideBlack'),
      activeClass: 'bg-slate-900 dark:bg-slate-700 text-white shadow-sm',
      marker: (
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-full bg-slate-400 border border-white shrink-0"
        />
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-1">
      <span
        className={`text-xs font-bold text-slate-700 dark:text-slate-300 truncate ${
          compactLabel ? 'setup-compact-label' : ''
        }`}
      >
        {t('soloGame.chooseSide')}
      </span>
      <div
        role="group"
        aria-label={t('soloGame.chooseSide')}
        className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80"
      >
        {options.map((opt) => {
          const isActive = playerSide === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={opt.testId}
              aria-pressed={isActive}
              onClick={() => onSideChange(opt.id)}
              className={`min-h-11 px-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
                isActive
                  ? opt.activeClass
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700/60'
              }`}
            >
              {opt.marker}
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface CadencePickerProps {
  readonly timeControl: TimeControl;
  readonly onTimeControlChange: (control: TimeControl) => void;
  readonly onOpenCustomModal: () => void;
  readonly showNextHint?: boolean;
  readonly compactLabel?: boolean;
}

const CadencePicker: React.FC<CadencePickerProps> = ({
  timeControl,
  onTimeControlChange,
  onOpenCustomModal,
  showNextHint = false,
  compactLabel = false,
}) => {
  const { t } = useI18n();

  const handleSelectChange = (nextId: TimeControl['id']) => {
    if (nextId === 'custom') {
      onOpenCustomModal();
      return;
    }
    const preset = TIME_CONTROLS.find((ctrl) => ctrl.id === nextId);
    if (preset) {
      onTimeControlChange(preset);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div
        className={`flex items-center justify-between gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 ${
          compactLabel ? 'setup-compact-label' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Clock3
            aria-hidden="true"
            className="w-3.5 h-3.5 text-red-700 dark:text-red-400 shrink-0"
          />
          <label htmlFor="time-control" className="truncate">
            {t('ui.timeControl.title')}
          </label>
        </div>
        <span
          data-testid="active-time-control"
          className="text-[11px] text-slate-600 dark:text-slate-300 font-mono truncate"
        >
          {describeLocalizedControl(timeControl, t)}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <select
          id="time-control"
          aria-label={t('ui.timeControl.nextGameLabel')}
          value={timeControl.id}
          onChange={(e) => handleSelectChange(e.target.value as TimeControl['id'])}
          className="flex-1 min-w-0 min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
        >
          {TIME_CONTROLS.map((ctrl) => (
            <option key={ctrl.id} value={ctrl.id}>
              {describeLocalizedControl(ctrl, t)}
            </option>
          ))}
          <option value="custom">{t('ui.timeControl.custom')}</option>
        </select>

        {timeControl.id === 'custom' && (
          <button
            type="button"
            data-testid="btn-edit-custom-cadence"
            onClick={onOpenCustomModal}
            aria-label={t('ui.setup.editCustomCadence')}
            title={t('ui.setup.editCustomCadence')}
            className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 flex items-center justify-center shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        )}
      </div>

      {showNextHint && (
        <p
          data-testid="next-time-control"
          className="setup-optional-hint text-[11px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2"
        >
          {t('ui.timeControl.nextGame')} {describeLocalizedControl(timeControl, t)}.
        </p>
      )}
    </div>
  );
};

interface CustomCadenceModalProps {
  readonly isOpen: boolean;
  readonly initialControl: TimeControl;
  readonly onClose: () => void;
  readonly onApply: (control: TimeControl) => void;
}

const CustomCadenceModal: React.FC<CustomCadenceModalProps> = ({
  isOpen,
  initialControl,
  onClose,
  onApply,
}) => {
  const { t } = useI18n();
  const defaultMinutes = String(Math.floor(initialControl.initialSeconds / 60));
  const defaultSeconds = String(initialControl.initialSeconds % 60);
  const defaultIncrement = String(initialControl.incrementSeconds);

  const [minutes, setMinutes] = useState<string>(defaultMinutes);
  const [seconds, setSeconds] = useState<string>(defaultSeconds);
  const [increment, setIncrement] = useState<string>(defaultIncrement);
  const [error, setError] = useState<string>('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const minVal = Number(minutes);
    const secVal = Number(seconds);
    const incVal = Number(increment);
    const hasValidDigits =
      minutes.trim() !== '' &&
      seconds.trim() !== '' &&
      increment.trim() !== '' &&
      Number.isInteger(minVal) &&
      minVal >= 0 &&
      Number.isInteger(secVal) &&
      secVal >= 0 &&
      secVal <= 59;

    const parsed = TimeControlSchema.safeParse({
      id: 'custom',
      initialSeconds: minVal * 60 + secVal,
      incrementSeconds: incVal,
    });

    if (!hasValidDigits || !parsed.success) {
      setError(t('ui.timeControl.validationError'));
      return;
    }

    setError('');
    onApply(parsed.data);
    onClose();
  };

  const fields = [
    {
      id: 'custom-minutes',
      label: t('ui.timeControl.minutes'),
      value: minutes,
      set: setMinutes,
      max: 180,
    },
    {
      id: 'custom-seconds',
      label: t('ui.timeControl.seconds'),
      value: seconds,
      set: setSeconds,
      max: 59,
    },
    {
      id: 'custom-increment',
      label: t('ui.timeControl.increment'),
      value: increment,
      set: setIncrement,
      max: 600,
    },
  ];

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      testId="custom-cadence-modal"
      labelledBy="custom-cadence-title"
      align="responsive"
      panelClassName="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl max-w-md w-full p-4 sm:p-5 pb-[calc(1rem+var(--safe-bottom))] sm:pb-5 shadow-2xl flex flex-col gap-3.5 text-slate-800 dark:text-slate-100 max-h-[90dvh] overflow-y-auto modal-scroll"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="custom-cadence-title"
          className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white"
        >
          {t('ui.setup.customCadenceTitle')}
        </h2>
        <button
          type="button"
          data-testid="custom-cadence-close"
          onClick={onClose}
          aria-label={t('ui.common.close')}
          title={t('ui.common.close')}
          className="w-11 h-11 -my-1 -mr-1 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          {fields.map((field) => (
            <label
              key={field.id}
              htmlFor={field.id}
              className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex flex-col gap-1"
            >
              <span className="truncate">{field.label}</span>
              <input
                id={field.id}
                type="number"
                min="0"
                max={field.max}
                step="1"
                required
                value={field.value}
                onChange={(e) => field.set(e.target.value)}
                className="w-full min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </label>
          ))}
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          data-testid="custom-cadence-submit"
          className="w-full min-h-11 rounded-xl bg-red-700 hover:bg-red-800 dark:bg-red-700 dark:hover:bg-red-600 text-white px-4 py-2.5 text-xs font-extrabold transition-colors shadow-sm"
        >
          {t('ui.timeControl.submitCustom')}
        </button>
      </form>
    </ModalShell>
  );
};

interface BotPersonaPickerProps {
  readonly difficulty: BotDifficulty;
  readonly customSettings: BotCustomSettings;
  readonly onDifficultyChange: (difficulty: BotPresetDifficulty) => void;
  readonly isFallbackActive: boolean;
}

const BotPersonaPicker: React.FC<BotPersonaPickerProps> = ({
  difficulty,
  customSettings,
  onDifficultyChange,
  isFallbackActive,
}) => {
  const { t, language } = useI18n();
  const activeConfig = getDifficultyConfig(difficulty, customSettings, language);
  const activeDesc = t(`soloGame.bots.${difficulty}.description`);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
        <span className="truncate">{t('soloGame.botSelectionTitle')}</span>
        <span className="text-[11px] font-mono text-amber-800 dark:text-amber-300 font-bold shrink-0">
          ~{activeConfig.elo} Elo
        </span>
      </div>

      <div
        role="group"
        aria-label={t('soloGame.botSelectionTitle')}
        className="grid grid-cols-2 gap-1.5 sm:gap-2"
      >
        {BOT_PRESET_DIFFICULTIES.map((preset) => {
          const isSelected = difficulty === preset;
          const persona = BOT_PERSONAS[preset];
          const presetConfig = getDifficultyConfig(preset, customSettings, language);
          const botName = t(`soloGame.bots.${preset}.name`);
          const botTitle = t(`soloGame.bots.${preset}.title`);
          return (
            <button
              key={preset}
              type="button"
              data-testid={`solo-difficulty-${preset}`}
              aria-pressed={isSelected}
              onClick={() => onDifficultyChange(preset)}
              className={`min-h-14 p-2.5 rounded-xl text-left flex items-center gap-2 transition-all min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 ${
                isSelected
                  ? 'bg-amber-500 text-slate-950 border border-amber-600 dark:border-amber-300 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950/70 dark:hover:bg-slate-800/80 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800'
              }`}
            >
              <span aria-hidden="true" className="text-lg leading-none shrink-0">
                {persona.avatar}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-xs font-extrabold leading-tight truncate">
                  {botName}
                </span>
                <span
                  className={`block text-[11px] leading-tight truncate mt-0.5 ${
                    isSelected
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {botTitle} · ~{presetConfig.elo}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="setup-optional-hint text-[11px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2 px-0.5">
        {activeDesc}
      </p>

      {isFallbackActive && (
        <div
          role="alert"
          data-testid="solo-fallback-alert"
          className="px-2.5 py-1.5 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 text-[11px] flex items-center gap-2"
        >
          <AlertTriangle aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
          <span className="font-semibold truncate">{t('soloGame.fallbackAlertTitle')}</span>
        </div>
      )}
    </div>
  );
};

interface LabOpponentCardProps {
  readonly customSettings: BotCustomSettings;
  readonly onOpenCustomSettings: () => void;
  readonly isFallbackActive: boolean;
}

const LabOpponentCard: React.FC<LabOpponentCardProps> = ({
  customSettings,
  onOpenCustomSettings,
  isFallbackActive,
}) => {
  const { t, formatNumber, formatDecimal } = useI18n();
  const persona = BOT_PERSONAS.custom;
  const formatSeconds = (value: number): string =>
    `${formatDecimal(value, { minDecimals: 0, maxDecimals: 1 })}s`;

  const settingRows: ReadonlyArray<{
    readonly id: string;
    readonly label: string;
    readonly value: string;
  }> = [
    {
      id: 'nodes',
      label: t('ui.customDifficulty.nodes'),
      value:
        customSettings.nodes > 0
          ? formatNumber(customSettings.nodes)
          : t('ui.customDifficulty.nodesUnlimited'),
    },
    {
      id: 'multiPv',
      label: t('ui.customDifficulty.candidateLines'),
      value: String(customSettings.multiPv),
    },
    {
      id: 'skillLevel',
      label: t('ui.customDifficulty.skillLevel'),
      value: `${customSettings.skillLevel} / 20`,
    },
    {
      id: 'depth',
      label: t('ui.customDifficulty.searchDepth'),
      value: `${customSettings.depth} ${t('engineModal.depth.unit')}`,
    },
    {
      id: 'movetime',
      label: t('ui.customDifficulty.maxThinkingTime'),
      value: formatSeconds(customSettings.movetimeSeconds),
    },
    {
      id: 'minMoveDelay',
      label: t('ui.customDifficulty.minMoveDelay'),
      value: formatSeconds(customSettings.minMoveDelaySeconds),
    },
  ];

  return (
    <div
      data-testid="lab-opponent"
      className="p-2.5 sm:p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-1.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span aria-hidden="true" className="text-lg leading-none shrink-0">
            {persona.avatar}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">
              {t('soloGame.bots.custom.name')}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-tight truncate">
              {t('ui.lab.opponentTitle')}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="lab-opponent-settings-btn"
          onClick={onOpenCustomSettings}
          className="min-h-11 px-2.5 rounded-xl text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center gap-1.5 shrink-0 transition-colors shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
        >
          <SlidersHorizontal aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate max-w-[9rem]">{t('ui.lab.opponentSettings')}</span>
        </button>
      </div>

      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-0.5 text-[11px]">
        {settingRows.map((row) => (
          <div key={row.id} className="flex items-baseline justify-between gap-1.5 min-w-0">
            <dt className="text-slate-600 dark:text-slate-300 truncate">{row.label}</dt>
            <dd
              data-testid={`lab-opponent-${row.id}`}
              className="font-mono font-bold text-slate-900 dark:text-slate-100 shrink-0"
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      {isFallbackActive && (
        <div
          role="alert"
          data-testid="solo-fallback-alert"
          className="px-2 py-1 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 text-[11px] truncate"
        >
          {t('soloGame.fallbackAlertTitle')}
        </div>
      )}
    </div>
  );
};

interface LabAnalysisCardProps {
  readonly engineMode: EngineMode;
  readonly onOpenAnalysisSettings: () => void;
  readonly aids: AnalysisAidSwitches;
  readonly onAidChange: (aid: AnalysisAid, enabled: boolean) => void;
}

const LabAnalysisCard: React.FC<LabAnalysisCardProps> = ({
  engineMode,
  onOpenAnalysisSettings,
  aids,
  onAidChange,
}) => {
  const { t, translations } = useI18n();
  const modes = translations.engineModal.modes;
  const engineNames: Record<EngineMode, string> = {
    'fairy-stockfish-hce': modes.fairyHceTitle,
    'fairy-stockfish-nnue': modes.fairyNnueTitle,
    chessdb: modes.chessDbTitle,
    'custom-api': modes.customApiTitle,
  };

  return (
    <div
      data-testid="lab-analysis"
      className="p-2.5 sm:p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded-lg bg-teal-500 text-slate-950 flex items-center justify-center shrink-0"
          >
            <Activity className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight truncate">
              {t('ui.lab.aidsTitle')}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-tight truncate">
              <strong
                data-testid="lab-analysis-engine"
                className="font-semibold text-slate-800 dark:text-slate-200"
              >
                {engineNames[engineMode]}
              </strong>
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="lab-analysis-settings-btn"
          onClick={onOpenAnalysisSettings}
          className="min-h-11 px-2.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 flex items-center gap-1.5 shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <Settings aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate max-w-[8.5rem]">{t('ui.lab.analysisSettings')}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {ANALYSIS_AID_DEFINITIONS.filter(({ id }) => id !== 'engineBanner').map(({ id: aid }) => {
          const on = aids[aid];
          return (
            <button
              key={aid}
              type="button"
              role="switch"
              data-testid={`lab-aid-${aid}`}
              aria-checked={on}
              onClick={() => onAidChange(aid, !on)}
              className={`min-h-11 px-2 py-1.5 rounded-xl border text-left flex items-center justify-between gap-1.5 min-w-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                on
                  ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 dark:border-teal-600 text-slate-900 dark:text-white'
                  : 'bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800/80 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
              }`}
            >
              <span className="text-[11px] font-semibold leading-tight line-clamp-2 min-w-0">
                {t(`ui.lab.aids.${aid}.label`)}
              </span>
              <span
                aria-hidden="true"
                className={`inline-flex h-4 w-7 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                  on ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                    on ? 'translate-x-3' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/** Full-screen zero-scroll pre-game configuration screen for `humanVsBot`, `humanVsHumanLocal`, and `lab`. */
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
      className={`setup-start-btn w-full min-h-12 px-4 py-2.5 rounded-2xl font-extrabold text-sm shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-red-600 dark:focus-visible:ring-offset-slate-950 ${current.startBtnClass}`}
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
      {/* Compact zero-scroll top bar: ← Home, mode title, language & theme (all ≥44 px, fits 320 px) */}
      <header className="setup-header relative z-20 shrink-0 px-3 sm:px-5 py-1.5 flex items-center justify-between gap-2 max-w-5xl w-full mx-auto">
        <button
          type="button"
          data-testid="setup-back-home"
          onClick={onGoHome}
          aria-label={t(draftingSolo ? 'ui.setup.cancelSoloDraft' : 'ui.home.returnToHome')}
          title={t(draftingSolo ? 'ui.setup.cancelSoloDraft' : 'ui.home.returnToHome')}
          className="min-w-11 min-h-11 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/90 dark:hover:bg-slate-700/90 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 transition-colors shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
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

        <div className="flex items-center gap-1.5 shrink-0">
          <LanguageSelector compact touchTarget dropDirection="down" dropdownAlign="right" />
          <DarkModeToggle className="w-11 h-11" />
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
