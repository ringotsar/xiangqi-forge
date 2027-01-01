/**
 * Lobby view of the solo panel: opponent, side and time control before launch.
 *
 * @remarks
 * Sub-view of `SoloGamePanel`, rendered while the match is in setup. The
 * custom cadence form state is local to this view; match lifecycle and the
 * in-game view stay in the parent panel.
 *
 * @packageDocumentation
 */
import React from 'react';
import { AlertTriangle, Bot, Download, FlaskConical, Play, SlidersHorizontal } from 'lucide-react';
import {
  getDifficultyConfig,
  BOT_PRESET_DIFFICULTIES,
  BOT_PERSONAS,
} from '@xiangqi-forge/core/solo-game';

import { useI18n } from '../i18n';
import { SoloLobbyCadenceSection } from './SoloLobbyCadenceSection';
import type { SoloGamePanelProps } from './SoloGamePanel';

/** Opponent, side and time-control setup shown before a solo game starts. */
export function SoloGameLobby({
  opponentChoice = 'difficulties',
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
  timeControl,
  onTimeControlChange,
  onClaim60MovesDraw,
  isFallbackActive = false,
}: SoloGamePanelProps) {
  const { t, language, formatNumber, formatDecimal } = useI18n();
  const currentBotName = t(`soloGame.bots.${difficulty}.name`);
  const opponentIsSet = opponentChoice === 'settings';

  const diffConfig = getDifficultyConfig(difficulty, customSettings, language);
  const persona = BOT_PERSONAS[difficulty];

  const currentBotTitle = t(`soloGame.bots.${difficulty}.title`);
  const currentBotDesc = t(`soloGame.bots.${difficulty}.description`);

  const seconds = (value: number): string =>
    `${formatDecimal(value, { minDecimals: 0, maxDecimals: 1 })}s`;
  // The custom bot's search settings, named as its settings dialog names them.
  const opponentSettingRows: ReadonlyArray<{ id: string; label: string; value: string }> = [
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
      data-testid="solo-fallback-alert"
      className="mt-1 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2 animate-in fade-in"
    >
      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
      <div className="flex flex-col gap-0.5">
        <span className="font-bold">{t('soloGame.fallbackAlertTitle')}</span>
        <span className="text-[11px] text-amber-800/90 dark:text-amber-300/80 leading-normal">
          {t('soloGame.fallbackAlertDesc')}
        </span>
      </div>
    </div>
  ) : null;

  return (
    <div
      data-testid="solo-panel"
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
              {opponentIsSet ? t('ui.lab.title') : t('soloGame.title')}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {opponentIsSet ? t('ui.lab.subtitle') : t('soloGame.botSelectionTitle')}
            </p>
          </div>
        </div>
        <button
          data-testid="solo-download-pgn-btn"
          onClick={onDownloadPgn}
          disabled={true}
          className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          title={t('ui.common.downloadPgnTitle')}
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t('ui.common.pgn')}</span>
        </button>
      </div>

      {/* 1. Opponent: the built-in bots, one per difficulty, or the custom bot and its settings */}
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
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {currentBotTitle}
                </div>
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
            <span>{t('soloGame.botSelectionTitle')}</span>
            <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-bold">
              ~{diffConfig.elo} Elo
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80 text-[11px]">
            {BOT_PRESET_DIFFICULTIES.map((preset) => {
              const isSelected = difficulty === preset;
              const p = BOT_PERSONAS[preset];
              const botName = t(`soloGame.bots.${preset}.name`);
              const botTitle = t(`soloGame.bots.${preset}.title`);
              const botDescription = t(`soloGame.bots.${preset}.description`);
              return (
                <button
                  key={preset}
                  type="button"
                  data-testid={`solo-difficulty-${preset}`}
                  onClick={() => onDifficultyChange(preset)}
                  className={`py-2 px-1 rounded-lg font-bold flex flex-col items-center gap-0.5 transition-all truncate ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-950/20 font-black'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700/60'
                  }`}
                  title={`${botName} (${botTitle}) - ${botDescription}`}
                >
                  <span className="text-base leading-none select-none">{p.avatar}</span>
                  <span className="truncate w-full text-center text-[10px]">{botTitle}</span>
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

            {fallbackAlert}
          </div>
        </div>
      )}

      {/* 2. Side Choice */}
      <div className="space-y-1.5">
        <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
          {t('soloGame.chooseSide')}
        </div>
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80">
          <button
            data-testid="solo-side-red"
            type="button"
            onClick={() => onSideChange('red')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              playerSide === 'red'
                ? 'bg-red-500 text-white shadow-sm shadow-red-900/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-red-200 border border-white" />
            <span>{t('soloGame.sideRed')}</span>
          </button>

          <button
            data-testid="solo-side-random"
            type="button"
            onClick={() => onSideChange('random')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              playerSide === 'random'
                ? 'bg-amber-600 text-white shadow-sm shadow-amber-900/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="text-sm">🎲</span>
            <span>{t('soloGame.sideRandom')}</span>
          </button>

          <button
            data-testid="solo-side-black"
            type="button"
            onClick={() => onSideChange('black')}
            className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              playerSide === 'black'
                ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 border border-white" />
            <span>{t('soloGame.sideBlack')}</span>
          </button>
        </div>
      </div>

      <SoloLobbyCadenceSection
        timeControl={timeControl}
        onTimeControlChange={onTimeControlChange}
      />

      {/* 4. Large Action Start Button (Jouer) */}
      <button
        data-testid="solo-start-btn"
        type="button"
        onClick={onStartNewGame}
        className="w-full py-3.5 px-4 rounded-xl font-extrabold text-sm bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white shadow-lg shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
      >
        <Play className="w-5 h-5 fill-white" />
        <span>{t('soloGame.startGame')}</span>
      </button>

      {/* Emergency Actions for testid contract preservation while disabled */}
      <div className="hidden" aria-hidden="true">
        <button data-testid="solo-resign-btn" type="button" disabled={true} onClick={onResign} />
        <button data-testid="solo-draw-btn" type="button" disabled={true} onClick={onOfferDraw} />
        <button
          data-testid="solo-claim-draw-60-btn"
          type="button"
          disabled={true}
          onClick={onClaim60MovesDraw}
        />
      </div>
    </div>
  );
}
