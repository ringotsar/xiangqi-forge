/**
 * Renders the active game title and header-level actions.
 *
 * @remarks
 * The header is presentational; settings, import, and language actions are
 * supplied by its parent.
 *
 * @packageDocumentation
 */
import React from 'react';
import { PgnMetadata } from '../xiangqi-core/types';
import { EngineEvaluation, EngineStatus } from '../engine/types';
import { EngineSettings, ENGINE_MODELS_INFO, ENGINE_MODES_INFO } from '../engine/settings';
import { Cpu, Activity, Zap, Award, Settings, Cloud, Laptop, Bot, User, Globe, Brain } from 'lucide-react';
import { useI18n } from '../i18n';
import { GameMode, isSoloMode } from '../game-mode/types';

interface GameHeaderProps {
  metadata: PgnMetadata;
  evaluation: EngineEvaluation | null;
  engineStatus: EngineStatus;
  currentTurn: 'red' | 'black';
  settings?: EngineSettings;
  onOpenSettings?: () => void;
  showContext?: boolean;
  showPlayers?: boolean;
  // Game Mode extensions
  gameMode?: GameMode;
  isSoloGame?: boolean;
  botColor?: 'red' | 'black';
  botName?: string;
  botElo?: number;
  isBotThinking?: boolean;
  botDifficultyName?: string;
  botSkillLevel?: number;
  botMovetimeSeconds?: number;
}

/** Shows the current game title and header actions. */
export const GameHeader: React.FC<GameHeaderProps> = ({
  metadata,
  evaluation,
  engineStatus,
  currentTurn,
  settings,
  onOpenSettings,
  showContext = true,
  showPlayers = true,
  gameMode,
  isSoloGame = false,
  botColor = 'black',
  botName = 'Fairy-Stockfish 14 (Robot)',
  botElo = 1500,
  isBotThinking = false,
  botDifficultyName = 'Moyen',
  botSkillLevel = 10,
  botMovetimeSeconds = 2,
}) => {
  const { t, translations, formatEvaluationScore, formatDecimal } = useI18n();
  const isRedTurn = currentTurn === 'red';
  const modeInfo = settings?.engineMode ? ENGINE_MODES_INFO[settings.engineMode] : null;
  const modelInfo = settings?.model ? ENGINE_MODELS_INFO[settings.model] : null;
  const localizedModel = settings?.model ? translations.engineModal.model.models[settings.model] : null;
  const modelDisplayName = modeInfo?.name ?? localizedModel?.name ?? (modelInfo ? modelInfo.name : 'Fairy-Stockfish HCE');

  // Resolved active game mode
  const activeMode: GameMode = gameMode ?? (isSoloGame ? 'humanVsBot' : 'analysis');
  const isSolo = isSoloMode(activeMode);
  const isHumanVsHumanLocal = activeMode === 'humanVsHumanLocal';
  const isBotVsBot = activeMode === 'botVsBot';

  // Red Player details
  const isRedBot = (isSolo && botColor === 'red') || isBotVsBot;
  const isRedHuman = (isSolo && botColor === 'black') || isHumanVsHumanLocal;

  let redDisplayName = metadata.red;
  if (isSolo) {
    redDisplayName = botColor === 'red' ? botName : 'Joueur Humain';
  } else if (isHumanVsHumanLocal) {
    redDisplayName = metadata.red && metadata.red !== '?' ? metadata.red : 'Joueur 1 (Rouge)';
  } else if (isBotVsBot) {
    redDisplayName = `${botName} (Rouge)`;
  }

  let redSubtitle = metadata.redElo ? `Elo ${metadata.redElo}` : t('gameHeader.redCamp', 'Camp Rouge');
  if (isSolo) {
    redSubtitle = botColor === 'red' ? `Elo ${botElo}` : 'Elo ?';
  } else if (isHumanVsHumanLocal) {
    redSubtitle = t('gameHeader.redCamp', 'Camp Rouge');
  } else if (isBotVsBot) {
    redSubtitle = `Elo ${botElo}`;
  }

  // Black Player details
  const isBlackBot = (isSolo && botColor === 'black') || isBotVsBot;
  const isBlackHuman = (isSolo && botColor === 'red') || isHumanVsHumanLocal;

  let blackDisplayName = metadata.black;
  if (isSolo) {
    blackDisplayName = botColor === 'black' ? botName : 'Joueur Humain';
  } else if (isHumanVsHumanLocal) {
    blackDisplayName = metadata.black && metadata.black !== '?' ? metadata.black : 'Joueur 2 (Noir)';
  } else if (isBotVsBot) {
    blackDisplayName = `${botName} (Noir)`;
  }

  let blackSubtitle = metadata.blackElo ? `Elo ${metadata.blackElo}` : t('gameHeader.blackCamp', 'Camp Noir');
  if (isSolo) {
    blackSubtitle = botColor === 'black' ? `Elo ${botElo}` : 'Elo ?';
  } else if (isHumanVsHumanLocal) {
    blackSubtitle = t('gameHeader.blackCamp', 'Camp Noir');
  } else if (isBotVsBot) {
    blackSubtitle = `Elo ${botElo}`;
  }

  return (
    <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-md dark:shadow-lg flex flex-col gap-2.5 transition-colors">
      {/* Top Event & Site details */}
      {showContext && (
        <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">{metadata.event}</span>
            {metadata.site && <span>• {metadata.site}</span>}
            {metadata.round && metadata.round !== '?' && (
              <span>({t('gameHeader.round', 'Ronde')} {metadata.round})</span>
            )}
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px]">
            <span>{metadata.date}</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700">
              {metadata.result}
            </span>
          </div>
        </div>
      )}

      {/* Players Row */}
      {showPlayers && (
        <div className="grid grid-cols-2 gap-3 items-center">
          {/* Red Player */}
          <div
            className={`flex items-center justify-between p-2 rounded-lg transition-all border ${
              isRedTurn
                ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-700/60 shadow-sm shadow-red-200 dark:shadow-red-950'
                : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {isRedBot ? (
                <div className="p-1 rounded-md bg-red-100 dark:bg-red-950/80 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 flex-shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              ) : isRedHuman ? (
                <div className="p-1 rounded-md bg-red-100 dark:bg-red-950/80 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 flex-shrink-0">
                  <User className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-3.5 h-3.5 rounded-full bg-red-600 border border-red-400 flex-shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-red-700 dark:text-red-200 truncate">
                  {redDisplayName}
                </div>
                <div className="text-[11px] text-red-600/80 dark:text-red-400/80 font-mono">
                  {redSubtitle}
                </div>
              </div>
            </div>
            {isRedTurn && (
              isRedBot && isBotThinking ? (
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/90 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-700 animate-pulse flex items-center gap-1 shadow-xs">
                  <Cpu className="w-3 h-3 animate-spin text-amber-600 dark:text-amber-400" />
                  <span>{t('ui.common.thinking')}</span>
                </span>
              ) : (
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400 bg-red-100 dark:bg-red-950 px-1.5 py-0.5 rounded border border-red-300 dark:border-red-800 animate-pulse">
                  {t('gameHeader.toMove', 'Au trait')}
                </span>
              )
            )}
          </div>

          {/* Black Player */}
          <div
            className={`flex items-center justify-between p-2 rounded-lg transition-all border ${
              !isRedTurn
                ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-600/60 shadow-sm shadow-sky-100 dark:shadow-sky-950'
                : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {isBlackBot ? (
                <div className="p-1 rounded-md bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 flex-shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              ) : isBlackHuman ? (
                <div className="p-1 rounded-md bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 flex-shrink-0">
                  <User className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-3.5 h-3.5 rounded-full bg-slate-800 border border-slate-500 flex-shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                  {blackDisplayName}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {blackSubtitle}
                </div>
              </div>
            </div>
            {!isRedTurn && (
              isBlackBot && isBotThinking ? (
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/90 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-700 animate-pulse flex items-center gap-1 shadow-xs">
                  <Cpu className="w-3 h-3 animate-spin text-amber-600 dark:text-amber-400" />
                  <span>{t('ui.common.thinking')}</span>
                </span>
              ) : (
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950 px-1.5 py-0.5 rounded border border-sky-300 dark:border-sky-800 animate-pulse">
                  {t('gameHeader.toMove', 'Au trait')}
                </span>
              )
            )}
          </div>
        </div>
      )}

      {/* Engine Live Status Bar */}
      <div
        data-testid="engine-status-bar"
        data-engine-status={engineStatus}
        data-searching={evaluation?.isSearching ? 'true' : 'false'}
        className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-xs transition-colors"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <Cpu className={`w-4 h-4 ${engineStatus === 'loading' ? 'text-amber-500 animate-spin' : 'text-emerald-500 dark:text-emerald-400'}`} />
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
                  <span>{t('gameHeader.remote', 'Distant Cloud')}</span>
                </>
              ) : settings.engineMode === 'fairy-nnue' ? (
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

          {(isSolo || isBotVsBot) && (
            <>
              <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold text-[10px] border border-amber-200 dark:border-amber-800/60">
                {t('ui.customDifficulty.botDifficulty')} {botDifficultyName} ({t('ui.common.level')} {botSkillLevel})
              </span>
              <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-mono font-bold text-[10px] border border-amber-200 dark:border-amber-800/60">
                {t('ui.common.strength')} {botElo} Elo
              </span>
              <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px]">
                {`${t('ui.common.time')} ${formatDecimal(botMovetimeSeconds, { minDecimals: 0, maxDecimals: 1 })}s`}
              </span>
            </>
          )}

          <span className="text-slate-400 dark:text-slate-500">•</span>
          <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
            {evaluation?.isSearching ? (
              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
                <Activity className="w-3 h-3 animate-pulse" />
                {t('gameHeader.calculating', 'Calcul en cours...')}
              </span>
            ) : (
              t('gameHeader.idle', 'En attente')
            )}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {evaluation && (
              <>
                <span title={t('engineModal.depth.title', "Profondeur d'analyse")}>
                  {t('gameHeader.depth', 'Prof:')} <strong className="text-slate-800 dark:text-slate-200">{evaluation.depth}</strong>
                  {evaluation.seldepth ? `/${evaluation.seldepth}` : ''}
                </span>
                <span title={t('gameHeader.nps', 'Nœuds par seconde')}>
                  {t('gameHeader.nps', 'Nps:')} <strong className="text-slate-800 dark:text-slate-200">{(evaluation.nps / 1000).toFixed(0)}k</strong>
                </span>
              </>
            )}
          </div>

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              title={t('gameHeader.configureEngine', 'Configurer les paramètres du moteur Stockfish')}
              aria-label={t('gameHeader.configureEngine', 'Configurer les paramètres du moteur Stockfish')}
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
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
              <Zap className="w-3.5 h-3.5" />
              {t('gameHeader.altLines', "Lignes d'analyse alternatives")} (MultiPV : {evaluation.lines.length})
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
                    <span key={`line_${line.multipv}_${idx}`} className="bg-slate-100 dark:bg-slate-800/70 px-1 rounded text-[10px]">
                      {m.chinese || m.wxf || m.uci}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        evaluation?.pvMoves && evaluation.pvMoves.length > 0 && (
          <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-xs flex items-center gap-2 transition-colors">
            <Zap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span className="text-emerald-800 dark:text-emerald-300 font-medium">{t('gameHeader.bestLine', 'Meilleure ligne (PV):')}</span>
            <div className="flex items-center gap-1.5 overflow-x-auto font-mono text-emerald-900 dark:text-emerald-200">
              {evaluation.pvMoves.slice(0, 6).map((m, idx) => (
                <span key={`pv_${idx}`} className="bg-emerald-100 dark:bg-emerald-900/50 px-1 rounded text-[11px]">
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
