/**
 * Provides AI opponent, side, and time-control setup for a new game.
 *
 * @remarks
 * This panel collects setup choices; engine behavior and match lifecycle are
 * managed by their owning modules.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import {
  Flag,
  Handshake,
  Play,
  Download,
  SlidersHorizontal,
  RefreshCw,
  Sparkles,
  Bot,
  Cpu,
  Clock3,
  Scale,
  AlertTriangle,
  FlaskConical,
} from 'lucide-react';
import { AiDifficultyLevel, PlayerSideChoice, AiCustomSettings } from './types';
import { getDifficultyConfig, BOT_PERSONAS } from './constants';
import {
  TIME_CONTROLS,
  TimeControlSchema,
  describeLocalizedControl,
  type TimeControl,
} from '../time-control/clock';
import { useI18n } from '../i18n';
import type { MatchStatus } from '../game-mode/types';

/**
 * How the opponent is chosen in the panel: `levels` offers the bots of the
 * built-in levels, `settings` shows the custom bot with its search settings
 * and the button that opens them (the laboratory).
 */
export type OpponentChoice = 'levels' | 'settings';

/** Player, difficulty, and game-start settings for an AI match. */
export interface PlayVsAiPanelProps {
  /** Defaults to `levels`. */
  opponentChoice?: OpponentChoice | undefined;
  playerSide: PlayerSideChoice;
  onSideChange: (side: PlayerSideChoice) => void;
  difficulty: AiDifficultyLevel;
  onDifficultyChange: (diff: AiDifficultyLevel) => void;
  customSettings: AiCustomSettings;
  onOpenCustomSettings: () => void;
  onResign: () => void;
  onOfferDraw: () => void;
  onStartNewGame: () => void;
  onDownloadPgn: () => void;
  isAiThinking: boolean;
  gameInProgress: boolean;
  drawNotification: string | null;
  hasEndedGame?: boolean | undefined;
  onStartGameReview?: (() => void) | undefined;
  isGameStarted?: boolean | undefined;
  matchStatus?: MatchStatus | undefined;
  timeControl: TimeControl;
  onTimeControlChange: (control: TimeControl) => void;
  onConfigureNewGame: () => void;
  canClaim60MovesDraw?: boolean | undefined;
  onClaim60MovesDraw?: (() => void) | undefined;
  isFallbackActive?: boolean | undefined;
}

/** Configures the AI opponent and starts a player-versus-AI game. */
export const PlayVsAiPanel: React.FC<PlayVsAiPanelProps> = ({
  opponentChoice = 'levels',
  playerSide,
  onSideChange,
  difficulty,
  onDifficultyChange,
  customSettings,
  onOpenCustomSettings,
  onResign,
  onOfferDraw,
  onStartNewGame,
  onDownloadPgn,
  isAiThinking,
  gameInProgress,
  drawNotification,
  hasEndedGame = false,
  onStartGameReview,
  isGameStarted = true,
  matchStatus,
  timeControl,
  onTimeControlChange,
  onConfigureNewGame,
  canClaim60MovesDraw = false,
  onClaim60MovesDraw,
  isFallbackActive = false,
}) => {
  const { t, language, formatNumber, formatDecimal } = useI18n();
  const opponentIsSet = opponentChoice === 'settings';

  const isSetup = matchStatus ? matchStatus === 'setup' : !isGameStarted;
  const isEnded = matchStatus ? matchStatus === 'ended' : Boolean(hasEndedGame);
  const diffConfig = getDifficultyConfig(difficulty, customSettings, language);
  const persona = BOT_PERSONAS[difficulty];

  const currentBotName = t(`playVsAi.bots.${difficulty}.name`, persona.name);
  const currentBotTitle = t(`playVsAi.bots.${difficulty}.title`, persona.title);
  const currentBotDesc = t(
    `playVsAi.bots.${difficulty}.description`,
    persona.description ?? diffConfig.description
  );

  // Custom cadence form state
  const [customMinutes, setCustomMinutes] = useState<string>('5');
  const [customSeconds, setCustomSeconds] = useState<string>('0');
  const [customIncrement, setCustomIncrement] = useState<string>('3');
  const [customError, setCustomError] = useState<string>('');

  const seconds = (value: number): string =>
    `${formatDecimal(value, { minDecimals: 0, maxDecimals: 1 })}s`;
  // The custom bot's search settings, named as its settings dialog names them.
  const opponentSettingRows: ReadonlyArray<{ id: string; label: string; value: string }> = [
    {
      id: 'nodes',
      label: t('ui.customDifficulty.nodes'),
      value: customSettings.nodes > 0
        ? formatNumber(customSettings.nodes)
        : t('ui.customDifficulty.nodesUnlimited'),
    },
    { id: 'multiPv', label: t('ui.customDifficulty.candidateLines'), value: String(customSettings.multiPv) },
    { id: 'skillLevel', label: t('ui.customDifficulty.skillLevel'), value: `${customSettings.skillLevel} / 20` },
    {
      id: 'depth',
      label: t('ui.customDifficulty.searchDepth'),
      value: `${customSettings.depth} ${t('engineModal.depth.unit')}`,
    },
    {
      id: 'movetime',
      label: t('ui.customDifficulty.maxThinkingTime'),
      value: seconds(customSettings.movetimeSeconds),
    },
    {
      id: 'minMoveDelay',
      label: t('ui.customDifficulty.minMoveDelay'),
      value: seconds(customSettings.minMoveDelaySeconds),
    },
  ];

  const fallbackAlert = isFallbackActive ? (
    <div
      role="alert"
      data-testid="pve-fallback-alert"
      className="mt-1 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2 animate-in fade-in"
    >
      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
      <div className="flex flex-col gap-0.5">
        <span className="font-bold">
          {t('playVsAi.fallbackAlertTitle', 'Moteur de secours actif (~500 Elo)')}
        </span>
        <span className="text-[11px] text-amber-800/90 dark:text-amber-300/80 leading-normal">
          {t('playVsAi.fallbackAlertDesc', 'Fairy-Stockfish WASM n’a pas pu démarrer (SharedArrayBuffer désactivé ou headers de sécurité absents). Les coups sont calculés par l’évaluateur heuristique à 1 coup.')}
        </span>
      </div>
    </div>
  ) : null;

  const handleDifficultyClick = (diff: AiDifficultyLevel) => {
    onDifficultyChange(diff);
    if (diff === 'custom') {
      onOpenCustomSettings();
    }
  };

  const handleCadenceChange = (id: TimeControl['id']) => {
    setCustomError('');
    const preset = TIME_CONTROLS.find((c) => c.id === id);
    if (preset) {
      onTimeControlChange(preset);
    }
  };

  const handleApplyCustomCadence = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = TimeControlSchema.safeParse({
      id: 'custom',
      initialSeconds: Number(customMinutes) * 60 + Number(customSeconds),
      incrementSeconds: Number(customIncrement),
    });
    if (
      !result.success ||
      customMinutes.trim() === '' ||
      customSeconds.trim() === '' ||
      customIncrement.trim() === '' ||
      !Number.isInteger(Number(customMinutes)) ||
      Number(customMinutes) < 0 ||
      !Number.isInteger(Number(customSeconds)) ||
      Number(customSeconds) < 0 ||
      Number(customSeconds) > 59
    ) {
      setCustomError('Durée : de 1 s à 180 min. Incrément : de 0 à 600 s.');
      return;
    }
    onTimeControlChange(result.data);
    setCustomError('');
  };

  // -------------------------------------------------------------
  // LOBBY VIEW (Before game is launched)
  // -------------------------------------------------------------
  if (isSetup) {
    return (
      <div
        data-testid="pve-panel"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-md dark:shadow-xl flex flex-col gap-4 text-slate-800 dark:text-slate-100 transition-colors"
      >
        {/* Lobby Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold shadow-sm">
              {opponentIsSet ? <FlaskConical className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
                {opponentIsSet ? t('ui.lab.title') : t('playVsAi.title', 'Jouer contre un robot')}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {opponentIsSet ? t('ui.lab.subtitle') : t('playVsAi.botSelectionTitle', 'Sélectionner un robot')}
              </p>
            </div>
          </div>
          <button
            data-testid="pve-download-pgn-btn"
            onClick={onDownloadPgn}
            disabled={true}
            className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 disabled:opacity-30 disabled:pointer-events-none transition-colors"
            title={t('ui.common.downloadPgnTitle')}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t('ui.common.pgn')}</span>
          </button>
        </div>

        {/* 1. Opponent: the bots of the levels, or the custom bot and its settings */}
        {opponentIsSet ? (
          <div className="space-y-2" data-testid="lab-opponent">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {t('ui.lab.opponentTitle')}
            </div>
            <div
              className={`p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border ${persona.color} flex flex-col gap-2 transition-colors`}
            >
              <div className="flex items-center gap-2">
                <span className="text-xl select-none">{persona.avatar}</span>
                <div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
                    {currentBotName}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">{currentBotTitle}</div>
                </div>
              </div>
              <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-[11px]">
                {opponentSettingRows.map((row) => (
                  <React.Fragment key={row.id}>
                    <dt className="text-slate-600 dark:text-slate-400">{row.label}</dt>
                    <dd
                      data-testid={`lab-opponent-${row.id}`}
                      className="font-mono font-bold text-slate-800 dark:text-slate-200 text-right"
                    >
                      {row.value}
                    </dd>
                  </React.Fragment>
                ))}
              </dl>
              <button
                type="button"
                data-testid="lab-opponent-settings-btn"
                onClick={onOpenCustomSettings}
                className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{t('ui.lab.opponentSettings')}</span>
              </button>
              {fallbackAlert}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>{t('playVsAi.botSelectionTitle', 'Sélectionner un robot')}</span>
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-bold">
                ~{diffConfig.elo} Elo
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80 text-[11px]">
              {(['easy', 'medium', 'hard', 'expert', 'custom'] as AiDifficultyLevel[]).map((level) => {
                const isSelected = difficulty === level;
                const p = BOT_PERSONAS[level];
                const levelName = t(`playVsAi.bots.${level}.name`, p.name);
                const levelTitle = t(`playVsAi.bots.${level}.title`, p.title);
                const levelDesc = t(`playVsAi.bots.${level}.description`, p.description ?? '');
                return (
                  <button
                    key={level}
                    type="button"
                    data-testid={`pve-diff-${level}`}
                    onClick={() => handleDifficultyClick(level)}
                    className={`py-2 px-1 rounded-lg font-bold flex flex-col items-center gap-0.5 transition-all truncate ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-950/20 font-black'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700/60'
                    }`}
                    title={level === 'custom' ? levelDesc : `${levelName} (${levelTitle}) - ${levelDesc}`}
                  >
                    <span className="text-base leading-none select-none">{p.avatar}</span>
                    <span className="truncate w-full text-center text-[10px]">
                      {levelTitle}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Bot Preview Card */}
            <div
              className={`p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border ${persona.color} flex flex-col gap-1.5 transition-colors`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl select-none">{persona.avatar}</span>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
                      {currentBotName}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {currentBotTitle} · ~{diffConfig.elo} Elo
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                  Niveau {diffConfig.skillLevel}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed pt-0.5">
                {currentBotDesc}
              </p>
              {difficulty === 'custom' && (
                <button
                  type="button"
                  onClick={onOpenCustomSettings}
                  className="text-[11px] text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 font-semibold pt-1"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{t('playVsAi.customSettingsLink', 'Modifier les réglages du niveau Personnalisé')}</span>
                </button>
              )}

              {fallbackAlert}
            </div>
          </div>
        )}

        {/* 2. Side Choice */}
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {t('playVsAi.chooseSide', 'Choisir son camp')}
          </div>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80">
            <button
              data-testid="pve-side-red"
              type="button"
              onClick={() => onSideChange('red')}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                playerSide === 'red'
                  ? 'bg-red-500 text-white shadow-sm shadow-red-900/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-red-200 border border-white" />
              <span>{t('playVsAi.sideRed', 'Rouge')}</span>
            </button>

            <button
              data-testid="pve-side-random"
              type="button"
              onClick={() => onSideChange('random')}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                playerSide === 'random'
                  ? 'bg-amber-600 text-white shadow-sm shadow-amber-900/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="text-sm">🎲</span>
              <span>{t('playVsAi.sideRandom', 'Aléatoire')}</span>
            </button>

            <button
              data-testid="pve-side-black"
              type="button"
              onClick={() => onSideChange('black')}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                playerSide === 'black'
                  ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400 border border-white" />
              <span>{t('playVsAi.sideBlack', 'Noir')}</span>
            </button>
          </div>
        </div>

        {/* 3. Format / Cadence de jeu */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-1.5">
              <Clock3 className="w-3.5 h-3.5 text-amber-500" />
              <label htmlFor="time-control">{t('playVsAi.timeControlTitle', 'Cadence de jeu')}</label>
            </div>
            <span data-testid="active-time-control" className="text-[11px] text-slate-500 font-mono">
              {describeLocalizedControl(timeControl, t)}
            </span>
          </div>

          <select
            id="time-control"
            aria-label={t('ui.timeControl.nextGameLabel')}
            value={timeControl.id}
            onChange={(e) => handleCadenceChange(e.target.value as TimeControl['id'])}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {TIME_CONTROLS.map((ctrl) => (
              <option key={ctrl.id} value={ctrl.id}>
                {describeLocalizedControl(ctrl, t)}
              </option>
            ))}
            <option value="custom">{t('ui.timeControl.custom')}</option>
          </select>

          {timeControl.id === 'custom' && (
            <form onSubmit={handleApplyCustomCadence} className="flex flex-col gap-2 pt-1">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'custom-minutes', label: t('ui.timeControl.minutes'), value: customMinutes, set: setCustomMinutes, max: 180 },
                  { id: 'custom-seconds', label: t('ui.timeControl.seconds'), value: customSeconds, set: setCustomSeconds, max: 59 },
                  { id: 'custom-increment', label: t('ui.timeControl.increment'), value: customIncrement, set: setCustomIncrement, max: 600 },
                ].map((field) => (
                  <label key={field.id} htmlFor={field.id} className="text-[11px] flex flex-col gap-1">
                    <span>{field.label}</span>
                    <input
                      id={field.id}
                      type="number"
                      min="0"
                      max={field.max}
                      step="1"
                      required
                      value={field.value}
                      onChange={(e) => field.set(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-1.5 text-xs"
                    />
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="rounded-lg bg-slate-800 dark:bg-slate-700 text-white px-3 py-1.5 text-xs font-semibold"
              >
                {t('ui.timeControl.submitCustom')}
              </button>
              {customError && <p role="alert" className="text-xs text-red-600">{customError}</p>}
            </form>
          )}
        </div>

        {/* 4. Large Action Start Button (Jouer) */}
        <button
          data-testid="pve-start-btn"
          type="button"
          onClick={onStartNewGame}
          className="w-full py-3.5 px-4 rounded-xl font-extrabold text-sm bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white shadow-lg shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <Play className="w-5 h-5 fill-white" />
          <span>{t('playVsAi.startGame', 'Démarrer la partie')}</span>
        </button>

        {/* Emergency Actions for testid contract preservation while disabled */}
        <div className="hidden" aria-hidden="true">
          <button data-testid="pve-resign-btn" type="button" disabled={true} onClick={onResign} />
          <button data-testid="pve-draw-btn" type="button" disabled={true} onClick={onOfferDraw} />
          <button data-testid="pve-claim-draw-60-btn" type="button" disabled={true} onClick={onClaim60MovesDraw} />
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // IN-GAME VIEW (Once game is launched)
  // -------------------------------------------------------------
  return (
    <div
      data-testid="pve-panel"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-md dark:shadow-xl flex flex-col gap-3.5 text-slate-800 dark:text-slate-100 transition-colors"
    >
      {/* Match Status & PGN Export Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          {isAiThinking ? (
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/90 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-700 animate-pulse flex items-center gap-1 shadow-2xs">
              <Cpu className="w-3 h-3 animate-spin text-amber-600 dark:text-amber-400" />
              <span>{t('ui.common.thinking')}</span>
            </span>
          ) : (
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{playerSide === 'red' ? t('ui.playVsAi.playingRed') : playerSide === 'black' ? t('ui.playVsAi.playingBlack') : t('ui.playVsAi.randomSide')}</span>
            </span>
          )}
        </div>
        <button
          data-testid="pve-download-pgn-btn"
          onClick={onDownloadPgn}
          disabled={!gameInProgress && !isEnded}
          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title={t('ui.common.downloadPgnTitle')}
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t('ui.common.pgn')}</span>
        </button>
      </div>

      {/* Fallback Active Warning */}
      {isFallbackActive && (
        <div
          role="alert"
          data-testid="pve-fallback-alert-ingame"
          className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2 animate-in fade-in"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-0.5">
            <span className="font-bold">
              {t('playVsAi.fallbackAlertTitle', 'Moteur de secours actif (~500 Elo)')}
            </span>
            <span className="text-[11px] text-amber-800/90 dark:text-amber-300/80 leading-normal">
              {t('playVsAi.fallbackAlertDesc', 'Fairy-Stockfish WASM n’a pas pu démarrer (SharedArrayBuffer désactivé ou headers de sécurité absents). Les coups sont calculés par l’évaluateur heuristique à 1 coup.')}
            </span>
          </div>
        </div>
      )}

      {/* Draw Notification banner if any */}
      {drawNotification && (
        <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-200 animate-in fade-in">
          {drawNotification}
        </div>
      )}

      {/* End of game banner with Game Review & PGN actions */}
      {isEnded && (
        <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-blue-500/10 to-amber-500/10 border border-blue-300 dark:border-blue-700/80 flex flex-col gap-2.5 animate-in fade-in">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>{t('ui.playVsAi.gameFinished')}</span>
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {t('ui.playVsAi.analysisAvailable')}
            </span>
          </div>

          {onStartGameReview && (
            <button
              type="button"
              onClick={onStartGameReview}
              className="w-full py-2.5 px-3 rounded-xl font-extrabold text-xs bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white shadow-md shadow-blue-950/20 flex items-center justify-center gap-2 transition-all active:scale-95"
              title={t('ui.playVsAi.startReviewTitle')}
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{t('ui.playVsAi.startReview')}</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onDownloadPgn}
              className="py-2 px-2.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('ui.common.downloadPgn')}</span>
            </button>
            <button
              type="button"
              onClick={onConfigureNewGame}
              className="py-2 px-2.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('playVsAi.restart', 'Nouvelle partie')}</span>
            </button>
          </div>
        </div>
      )}

      {/* In-Game Emergency Actions: Abandonner, Proposer Nulle & Revendiquer la nulle 60 coups */}
      <div className="flex flex-col gap-2 pt-1">
        {/* Revendiquer la nulle (60 coups sans prise - 自然限着) */}
        {canClaim60MovesDraw && onClaim60MovesDraw && (
          <button
            data-testid="pve-claim-draw-60-btn"
            type="button"
            onClick={onClaim60MovesDraw}
            disabled={!gameInProgress || isAiThinking}
            className="w-full py-2.5 px-3 rounded-xl font-black text-xs bg-amber-500 hover:bg-amber-400 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-slate-950 shadow-md shadow-amber-950/30 flex items-center justify-center gap-1.5 transition-all"
            title={t('playVsAi.claimDrawTooltip', '60 coups complets (120 demi-coups) sans capture (自然限着)')}
          >
            <Scale className="w-4 h-4 text-slate-950" />
            <span>{t('playVsAi.claimDraw60', 'Revendiquer la nulle (60 coups)')}</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          {/* Abandonner (Red) */}
          <button
            data-testid="pve-resign-btn"
            type="button"
            onClick={onResign}
            disabled={!gameInProgress || isAiThinking}
            className="py-2.5 px-3 rounded-xl font-extrabold text-xs bg-red-600 hover:bg-red-500 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-white shadow-md shadow-red-950/30 flex items-center justify-center gap-1.5 transition-all"
            title={t('ui.playVsAi.forfeitTitle')}
          >
            <Flag className="w-4 h-4 fill-white" />
            <span>{t('playVsAi.resign', 'Abandonner')}</span>
          </button>

          {/* Proposer Nulle (Blue) */}
          <button
            data-testid="pve-draw-btn"
            type="button"
            onClick={onOfferDraw}
            disabled={!gameInProgress || isAiThinking}
            className="py-2.5 px-3 rounded-xl font-extrabold text-xs bg-sky-600 hover:bg-sky-500 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-white shadow-md shadow-sky-950/30 flex items-center justify-center gap-1.5 transition-all"
            title={`Proposer une partie nulle à ${currentBotName}`}
          >
            <Handshake className="w-4 h-4" />
            <span>{t('playVsAi.offerDraw', 'Proposer Nulle')}</span>
          </button>
        </div>

        {/* Change bot / Setup new match button */}
        <button
          data-testid="pve-start-btn"
          type="button"
          onClick={onConfigureNewGame}
          className="w-full py-2.5 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
          <span>
            {opponentIsSet
              ? t('playVsAi.restart', 'Nouvelle partie')
              : `${t('playVsAi.changeBot', 'Changer de robot')} / ${t('playVsAi.restart', 'Nouvelle partie')}`}
          </span>
        </button>
      </div>
    </div>
  );
};
