/**
 * Provides bot opponent, side, and time-control setup for a new game.
 *
 * @remarks
 * This panel collects setup choices; engine behavior and match lifecycle are
 * managed by their owning modules.
 *
 * @packageDocumentation
 */

import React from 'react';
import {
  AlertTriangle,
  Cpu,
  Download,
  Flag,
  Handshake,
  RefreshCw,
  Scale,
  Sparkles,
} from 'lucide-react';
import {
  BotDifficulty,
  BotPresetDifficulty,
  PlayerSideChoice,
  BotCustomSettings,
} from '@xiangqi-forge/core/solo-game';
import { type TimeControl } from '@xiangqi-forge/core/time-control';
import { useI18n } from '../i18n';
import type { MatchStatus } from '@xiangqi-forge/core/game-mode';
import { SoloGameLobby } from './SoloGameLobby';

/**
 * How the opponent is chosen in the panel: `difficulties` offers the four built-in
 * bots and nothing to adjust, `settings` shows the custom bot with its search
 * settings and the button that opens them (the laboratory).
 */
export type OpponentChoice = 'difficulties' | 'settings';

/** Player, difficulty, and game-start settings for a bot match. */
export interface SoloGamePanelProps {
  /** Defaults to `difficulties`. */
  opponentChoice?: OpponentChoice | undefined;
  playerSide: PlayerSideChoice;
  onSideChange: (side: PlayerSideChoice) => void;
  /** Difficulty of the opponent shown: one of the bots, or `custom` in the laboratory. */
  difficulty: BotDifficulty;
  /** Called with the bot the player picks; only the built-in bots can be picked. */
  onDifficultyChange: (diff: BotPresetDifficulty) => void;
  customSettings: BotCustomSettings;
  /** Opens the settings of the custom bot; only the laboratory offers it. */
  onOpenCustomSettings: () => void;
  onResign: () => void;
  onOfferDraw: () => void;
  /** Lobby start action only; the panel's own Nouvelle partie goes through onConfigureNewGame. */
  onStartNewGame: () => void;
  onDownloadPgn: () => void;
  isBotThinking: boolean;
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

/** Configures the bot opponent and starts a solo game. */

export const SoloGamePanel: React.FC<SoloGamePanelProps> = (props) => {
  const {
    matchStatus,
    hasEndedGame = false,
    isGameStarted = true,
    playerSide,
    difficulty,
    isBotThinking,
    gameInProgress,
    drawNotification,
    onStartGameReview,
    onDownloadPgn,
    onConfigureNewGame,
    onResign,
    onOfferDraw,
    canClaim60MovesDraw = false,
    onClaim60MovesDraw,
    isFallbackActive = false,
  } = props;

  const { t } = useI18n();
  const isSetup = matchStatus ? matchStatus === 'setup' : !isGameStarted;
  const isEnded = matchStatus ? matchStatus === 'ended' : Boolean(hasEndedGame);
  const currentBotName = t(`soloGame.bots.${difficulty}.name`);
  if (isSetup) {
    return <SoloGameLobby {...props} />;
  }

  // -------------------------------------------------------------
  // IN-GAME VIEW (Once game is launched)
  // -------------------------------------------------------------
  return (
    <div
      data-testid="solo-panel"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-md dark:shadow-xl flex flex-col gap-3.5 text-slate-800 dark:text-slate-100 transition-colors"
    >
      {/* Match Status & PGN Export Bar */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          {isBotThinking ? (
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/90 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-700 animate-pulse flex items-center gap-1 shadow-2xs">
              <Cpu className="w-3 h-3 animate-spin text-amber-600 dark:text-amber-400" />
              <span>{t('ui.common.thinking')}</span>
            </span>
          ) : (
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>
                {playerSide === 'red'
                  ? t('ui.soloGame.playingRed')
                  : playerSide === 'black'
                    ? t('ui.soloGame.playingBlack')
                    : t('ui.soloGame.randomSide')}
              </span>
            </span>
          )}
        </div>
        <button
          data-testid="solo-download-pgn-btn"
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
          data-testid="solo-fallback-alert-ingame"
          className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2 animate-in fade-in"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-0.5">
            <span className="font-bold">{t('soloGame.fallbackAlertTitle')}</span>
            <span className="text-[11px] text-amber-800/90 dark:text-amber-300/80 leading-normal">
              {t('soloGame.fallbackAlertDesc')}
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
              <span>{t('ui.soloGame.gameFinished')}</span>
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {t('ui.soloGame.analysisAvailable')}
            </span>
          </div>

          {onStartGameReview && (
            <button
              type="button"
              onClick={onStartGameReview}
              className="w-full py-2.5 px-3 rounded-xl font-extrabold text-xs bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white shadow-md shadow-blue-950/20 flex items-center justify-center gap-2 transition-all active:scale-95"
              title={t('ui.soloGame.startReviewTitle')}
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>{t('ui.soloGame.startReview')}</span>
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
              onClick={() => onConfigureNewGame()}
              className="py-2 px-2.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('soloGame.restart')}</span>
            </button>
          </div>
        </div>
      )}

      {/* In-Game Emergency Actions: Abandonner, Proposer Nulle & Revendiquer la nulle 60 coups */}
      <div className="flex flex-col gap-2 pt-1">
        {/* Revendiquer la nulle (60 coups sans prise - 自然限着) */}
        {canClaim60MovesDraw && onClaim60MovesDraw && (
          <button
            data-testid="solo-claim-draw-60-btn"
            type="button"
            onClick={onClaim60MovesDraw}
            disabled={!gameInProgress || isBotThinking}
            className="w-full py-2.5 px-3 rounded-xl font-black text-xs bg-amber-500 hover:bg-amber-400 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-slate-950 shadow-md shadow-amber-950/30 flex items-center justify-center gap-1.5 transition-all"
            title={t('soloGame.claimDrawTooltip')}
          >
            <Scale className="w-4 h-4 text-slate-950" />
            <span>{t('soloGame.claimDraw60')}</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          {/* Abandonner (Red) */}
          <button
            data-testid="solo-resign-btn"
            type="button"
            onClick={onResign}
            disabled={!gameInProgress || isBotThinking}
            className="py-2.5 px-3 rounded-xl font-extrabold text-xs bg-red-600 hover:bg-red-500 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-white shadow-md shadow-red-950/30 flex items-center justify-center gap-1.5 transition-all"
            title={t('ui.soloGame.forfeitTitle')}
          >
            <Flag className="w-4 h-4 fill-white" />
            <span>{t('soloGame.resign')}</span>
          </button>

          {/* Proposer Nulle (Blue) */}
          <button
            data-testid="solo-draw-btn"
            type="button"
            onClick={onOfferDraw}
            disabled={!gameInProgress || isBotThinking}
            className="py-2.5 px-3 rounded-xl font-extrabold text-xs bg-sky-600 hover:bg-sky-500 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-white shadow-md shadow-sky-950/30 flex items-center justify-center gap-1.5 transition-all"
            title={t('soloGame.offerDrawTooltip').replace('{bot}', currentBotName)}
          >
            <Handshake className="w-4 h-4" />
            <span>{t('soloGame.offerDraw')}</span>
          </button>
        </div>

        {/* Change bot / Setup new match button */}
        <button
          data-testid="solo-start-btn"
          type="button"
          onClick={() => onConfigureNewGame()}
          className="w-full py-2.5 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
          <span>{t('humanVsHumanLocal.newGame')}</span>
        </button>
      </div>
    </div>
  );
};
