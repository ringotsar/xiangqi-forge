/**
 * Renders the banner of the analysis engine: its name, where it runs, its
 * state, the depth and speed of its search, and the lines it considers.
 *
 * @remarks
 * The banner describes the analysis engine only. It knows nothing of the game
 * being played, of its players or of the bot: those are shown by the player
 * rows around the board. Presentational; the evaluation, the engine settings
 * and the action that opens them are supplied by the parent.
 *
 * @packageDocumentation
 */
import React from 'react';
import { EngineEvaluation, EngineStatus } from '@xiangqi-forge/core/engine';
import { EngineSettings } from '@xiangqi-forge/core/engine';
import { Cpu, Activity, Zap, Settings, Cloud, Laptop, Globe, Brain } from 'lucide-react';
import { useI18n } from '../i18n';

interface EngineBannerProps {
  /** Evaluation of the displayed position; `null` before the first report. */
  evaluation: EngineEvaluation | null;
  engineStatus: EngineStatus;
  /** Settings of the analysis engine, to name it and say where it runs. */
  settings?: EngineSettings;
  /** Shows the button that opens the engine settings when given. */
  onOpenSettings?: () => void;
  /** Overrides `data-testid` on the inner status bar when shown inside a secondary sheet. */
  statusBarTestId?: string;
}

/** Shows the analysis engine's name, state, search figures and best lines. */
export const EngineBanner: React.FC<EngineBannerProps> = ({
  evaluation,
  engineStatus,
  settings,
  onOpenSettings,
  statusBarTestId = 'engine-status-bar',
}) => {
  const { t, translations, formatEvaluationScore } = useI18n();
  const modes = translations.engineModal.modes;
  const modeNames: Record<string, string> = {
    'fairy-stockfish-hce': modes.fairyHceTitle,
    'fairy-stockfish-nnue': modes.fairyNnueTitle,
    chessdb: modes.chessDbTitle,
    'custom-api': modes.customApiTitle,
  };
  const modeName = settings?.engineMode ? modeNames[settings.engineMode] : undefined;
  const localizedModel = settings?.model
    ? translations.engineModal.model.models[settings.model]
    : null;
  const modelDisplayName = modeName ?? localizedModel?.name ?? 'Fairy-Stockfish';

  return (
    <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-md dark:shadow-lg flex flex-col gap-2.5 transition-colors">
      {/* Engine Live Status Bar */}
      <div
        data-testid={statusBarTestId}
        data-engine-status={engineStatus}
        data-searching={evaluation?.isSearching ? 'true' : 'false'}
        className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-xs transition-colors"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <Cpu
            className={`w-4 h-4 ${engineStatus === 'loading' ? 'text-amber-500 animate-spin' : 'text-emerald-500 dark:text-emerald-400'}`}
          />
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {modelDisplayName}
          </span>

          {settings && (
            <span className="flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
              {settings.engineMode === 'chessdb' ? (
                <>
                  <Globe className="w-3 h-3 text-sky-500 dark:text-sky-400" />
                  <span>ChessDB Cloud</span>
                </>
              ) : settings.engineMode === 'custom-api' || settings.computeMode === 'remote' ? (
                <>
                  <Cloud className="w-3 h-3 text-indigo-500 dark:text-indigo-400" />
                  <span>{t('engineBanner.remote')}</span>
                </>
              ) : settings.engineMode === 'fairy-stockfish-nnue' ? (
                <>
                  <Brain className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                  <span>Fairy NNUE</span>
                </>
              ) : (
                <>
                  <Laptop className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  <span>Fairy HCE</span>
                </>
              )}
            </span>
          )}

          <span className="text-slate-400 dark:text-slate-500">•</span>
          <span className="text-slate-600 dark:text-slate-400 font-mono text-[11px]">
            {evaluation?.isSearching ? (
              <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1 font-medium">
                <Activity className="w-3 h-3 animate-pulse" />
                {t('engineBanner.calculating')}
              </span>
            ) : (
              t('engineBanner.idle')
            )}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
            {evaluation && (
              <>
                <span title={t('engineModal.depth.title')}>
                  {t('engineBanner.depth')}{' '}
                  <strong className="text-slate-800 dark:text-slate-200">{evaluation.depth}</strong>
                  {evaluation.seldepth ? `/${evaluation.seldepth}` : ''}
                </span>
                <span title={t('engineBanner.nps')}>
                  {t('engineBanner.nps')}{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {(evaluation.nps / 1000).toFixed(0)}k
                  </strong>
                </span>
              </>
            )}
          </div>

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              title={t('engineBanner.configureEngine')}
              aria-label={t('engineBanner.configureEngine')}
              className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors border border-slate-300 dark:border-slate-700/80"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* MultiPV Lines or Single PV Banner */}
      {evaluation?.lines && evaluation.lines.length > 1 ? (
        <div className="flex flex-col gap-1.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs transition-colors">
          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 font-medium">
            <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
              <Zap className="w-3.5 h-3.5" />
              {t('engineBanner.altLines')} (MultiPV : {evaluation.lines.length})
            </span>
          </div>
          <div className="flex flex-col gap-1">
            {evaluation.lines.map((line) => (
              <div
                key={`mpv_line_${line.multipv}`}
                className="flex items-center gap-2 p-1 rounded bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800/80 text-[11px] font-mono shadow-xs"
              >
                <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[10px]">
                  #{line.multipv}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded font-bold ${
                    line.score.scoreRed > 0
                      ? 'bg-red-50 dark:bg-red-950/80 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/60'
                      : line.score.scoreRed < 0
                        ? 'bg-sky-50 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {formatEvaluationScore(line.score)}
                </span>
                <div className="flex items-center gap-1 overflow-x-auto text-slate-700 dark:text-slate-300">
                  {line.pvMoves.slice(0, 5).map((m, idx) => (
                    <span
                      key={`line_${line.multipv}_${idx}`}
                      className="bg-slate-100 dark:bg-slate-800/70 px-1 rounded text-[10px]"
                    >
                      {m.chinese || m.wxf || m.uci}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        evaluation?.pvMoves &&
        evaluation.pvMoves.length > 0 && (
          <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-xs flex items-center gap-2 transition-colors">
            <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span className="text-emerald-800 dark:text-emerald-300 font-medium">
              {t('engineBanner.bestLine')}
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto font-mono text-emerald-900 dark:text-emerald-200">
              {evaluation.pvMoves.slice(0, 6).map((m, idx) => (
                <span
                  key={`pv_${idx}`}
                  className="bg-emerald-100 dark:bg-emerald-900/50 px-1 rounded text-[11px]"
                >
                  {m.chinese || m.wxf || m.uci}
                </span>
              ))}
            </div>
          </div>
        )
      )}
    </div>
  );
};
