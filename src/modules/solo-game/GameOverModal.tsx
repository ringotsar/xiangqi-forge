/**
 * Presents the outcome of a bot match and its follow-up actions.
 *
 * @remarks
 * Result calculation and game transitions are supplied by the owning session;
 * the modal only renders and dispatches user actions.
 *
 * @packageDocumentation
 */
import React, { useEffect } from 'react';
import { Trophy, Frown, Handshake, Download, RotateCcw, Sparkles, X } from 'lucide-react';
import type { GameResult } from './types';
import { downloadPgnFile } from '../pgn-export';
import { useI18n } from '../i18n';

interface GameOverModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: GameResult;
  pgnText: string;
  onRestart: () => void;
  onAnalyze: () => void;
  onStartGameReview?: () => void;
}

/** Draw codes whose localized sentence may name the bot that was involved. */
const PLAYER_AWARE_CODES: ReadonlySet<string> = new Set(['draw_agreed', 'draw_claim_60']);

/** Presents a finished game and the actions its result allows. */
export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  onClose,
  result,
  pgnText,
  onRestart,
  onAnalyze,
  onStartGameReview,
}) => {
  const { t } = useI18n();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isVictory =
    result.winner === 'human' || result.winner === 'red' || result.winner === 'black';
  const isDraw = result.resultScore === '1/2-1/2';

  const reasonPlayer = result.terminationParams?.['player'];
  const reasonText =
    reasonPlayer && PLAYER_AWARE_CODES.has(result.terminationCode)
      ? t(`ui.gameOver.reasons.${result.terminationCode}_bot`).replace('{player}', reasonPlayer)
      : t(`ui.gameOver.reasons.${result.terminationCode}`);

  const handleDownload = () => {
    const filename = `xiangqi_vs_stockfish_${result.date || 'match'}.pgn`;
    downloadPgnFile(filename, pgnText);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="game-over-modal"
      data-winner={result.winner}
      data-reason={result.reason}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-5 text-slate-800 dark:text-slate-100 text-center relative overflow-hidden">
        {/* Close Button */}
        <button
          data-testid="game-over-close-btn"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          title={t('ui.common.close')}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Big Icon Banner */}
        <div className="flex flex-col items-center justify-center pt-2">
          {isVictory ? (
            <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-lg shadow-amber-500/20 animate-bounce">
              <Trophy className="w-9 h-9" />
            </div>
          ) : isDraw ? (
            <div className="w-16 h-16 rounded-2xl bg-sky-100 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-700/60 flex items-center justify-center text-sky-600 dark:text-sky-400 shadow-lg shadow-sky-500/20">
              <Handshake className="w-9 h-9" />
            </div>
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/60 border border-red-300 dark:border-red-700/60 flex items-center justify-center text-red-600 dark:text-red-400 shadow-lg shadow-red-500/20">
              <Frown className="w-9 h-9" />
            </div>
          )}

          <h2
            data-testid="game-over-title"
            className="text-2xl font-black mt-3 tracking-tight text-slate-900 dark:text-white"
          >
            {result.winner === 'red' || result.winner === 'black'
              ? t(result.winner === 'red' ? 'ui.gameOver.redVictory' : 'ui.gameOver.blackVictory')
              : isVictory
                ? t('ui.gameOver.humanVictory')
                : isDraw
                  ? t('ui.gameOver.draw')
                  : t('ui.gameOver.engineVictory')}
          </h2>

          <div className="inline-flex items-center gap-2 mt-1 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <span>
              {t('ui.gameOver.score')} {result.resultScore}
            </span>
            <span>•</span>
            <span>{reasonText}</span>
          </div>
        </div>

        {/* Match Statistics Card */}
        <div className="grid grid-cols-2 gap-2 text-left p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">{t('ui.gameOver.endReason')}</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
              {result.reason === 'checkmate'
                ? t('ui.gameOver.checkmate')
                : result.reason === 'resignation'
                  ? t('ui.gameOver.resignation')
                  : result.reason === 'draw_agreement'
                    ? t('ui.gameOver.drawAgreement')
                    : result.reason === 'rule_60_moves'
                      ? t('ui.gameOver.sixtyMoves')
                      : result.reason === 'repetition'
                        ? t('ui.gameOver.repetition')
                        : result.reason === 'timeout'
                          ? t('ui.gameOver.timeout')
                          : t('ui.gameOver.stalemate')}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">{t('ui.gameOver.movesPlayed')}</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
              {t('ui.gameOver.moveCount')
                .replace('{moves}', String(Math.ceil(result.totalPlies / 2)))
                .replace('{plies}', String(result.totalPlies))}
            </span>
          </div>
        </div>

        {/* Primary Action: Game Review & Mode Analyse */}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => {
              onClose();
              if (onStartGameReview) {
                onStartGameReview();
              } else {
                onAnalyze();
              }
            }}
            className="w-full py-3 px-4 rounded-xl font-extrabold text-sm bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white shadow-lg shadow-blue-950/30 flex items-center justify-center gap-2 transition-transform active:scale-95"
            title={t('ui.gameOver.reviewTooltip')}
          >
            <Sparkles className="w-5 h-5 text-amber-300" />
            <span>{t('ui.gameOver.reviewTitle')}</span>
          </button>

          {/* Secondary Actions: Télécharger PGN & Rejouer */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={handleDownload}
              className="py-2.5 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors"
              title={t('ui.common.downloadPgnTitle')}
            >
              <Download className="w-4 h-4" />
              <span>{t('ui.common.downloadPgn')}</span>
            </button>

            <button
              onClick={() => {
                onClose();
                onRestart();
              }}
              className="py-2.5 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors"
              title={t('ui.common.restartTitle')}
            >
              <RotateCcw className="w-4 h-4 text-amber-500" />
              <span>{t('ui.common.replay')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
