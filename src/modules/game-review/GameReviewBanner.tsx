/**
 * Renders the compact review summary and navigation to important moves.
 *
 * @remarks
 * This component presents supplied review data and delegates navigation to its
 * callbacks; it does not compute engine evaluations.
 *
 * @packageDocumentation
 */
import React from 'react';
import {
  Sparkles,
  AlertTriangle,
  Flame,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  BarChart2,
  X,
} from 'lucide-react';
import { GameReviewData, MoveClassification } from '@xiangqi-forge/core/game-review';
import { useI18n } from '../i18n';
import { BLACK_PLAYER_COLOR } from '../board-ui/constants';

interface GameReviewBannerProps {
  review: GameReviewData;
  currentPly: number;
  totalPlies: number;
  onSelectPly: (ply: number) => void;
  onOpenFullSummary: () => void;
  onDismiss?: () => void;
  redName: string;
  blackName: string;
}

/** Summarizes the active review and navigates to critical moments. */
export const GameReviewBanner: React.FC<GameReviewBannerProps> = ({
  review,
  currentPly,
  totalPlies,
  onSelectPly,
  onOpenFullSummary,
  onDismiss,
  redName,
  blackName,
}) => {
  const { formatPercentage, t } = useI18n();
  const currentMove = review.reviewedMoves.find((m) => m.ply === currentPly);

  // Find next critical moment (mistake / blunder / inaccuracy) after current ply
  const handleNextMistake = () => {
    const next = review.criticalMoments.find((m) => m.ply > currentPly);
    if (next) {
      onSelectPly(next.ply);
    } else if (review.criticalMoments.length > 0) {
      onSelectPly(review.criticalMoments[0]!.ply);
    }
  };

  const getClassificationBadge = (classification: MoveClassification) => {
    switch (classification) {
      case 'brilliant':
        return (
          <span className="px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950/80 border border-cyan-300 dark:border-cyan-700 text-cyan-800 dark:text-cyan-200 font-bold text-[11px] flex items-center gap-1 shadow-xs">
            <Sparkles className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
            <span>{t('ui.review.brilliantBadge')}</span>
          </span>
        );
      case 'best':
        return (
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 font-bold text-[11px] flex items-center gap-1 shadow-xs">
            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span>{t('ui.review.bestBadge')}</span>
          </span>
        );
      case 'excellent':
        return (
          <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            <span>{t('ui.review.excellent')}</span>
          </span>
        );
      case 'good':
        return (
          <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-bold text-[11px]">
            {t('ui.review.good')}
          </span>
        );
      case 'inaccuracy':
        return (
          <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 font-bold text-[11px] flex items-center gap-1 shadow-xs">
            <AlertTriangle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            <span>{t('ui.review.inaccuracyBadge')}</span>
          </span>
        );
      case 'mistake':
        return (
          <span className="px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/80 border border-orange-300 dark:border-orange-700 text-orange-800 dark:text-orange-200 font-bold text-[11px] flex items-center gap-1 shadow-xs">
            <AlertTriangle className="w-3 h-3 text-orange-600 dark:text-orange-400" />
            <span>{t('ui.review.mistakeBadge')}</span>
          </span>
        );
      case 'blunder':
        return (
          <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/80 border border-red-300 dark:border-red-700 text-red-800 dark:text-red-200 font-bold text-[11px] flex items-center gap-1 shadow-xs animate-pulse">
            <Flame className="w-3 h-3 text-red-600 dark:text-red-400" />
            <span>{t('ui.review.blunderBadge')}</span>
          </span>
        );
    }
  };

  return (
    <div className="w-full bg-gradient-to-r from-blue-50 via-indigo-50 to-slate-50 dark:from-slate-900 dark:via-indigo-950/40 dark:to-slate-900 border border-blue-200 dark:border-blue-800/80 rounded-2xl p-3 shadow-md flex flex-col gap-2.5 transition-colors">
      {/* Top Banner Row */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div className="font-extrabold text-slate-800 dark:text-slate-100">
            {t('ui.review.bannerTitle')}
          </div>
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono">
            <span className="text-red-700 dark:text-red-300 font-bold">
              {redName} : {formatPercentage(review.accuracyRed)}%
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span style={{ color: BLACK_PLAYER_COLOR.hex }} className="font-bold">
              {blackName} : {formatPercentage(review.accuracyBlack)}%
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenFullSummary}
            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1 shadow-xs transition-colors"
            title={t('ui.review.fullSummaryTitle')}
          >
            <BarChart2 className="w-3 h-3" />
            <span>{t('ui.review.fullSummary')}</span>
          </button>

          {onDismiss && (
            <button
              onClick={onDismiss}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800"
              title={t('ui.review.dismiss')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Move Evaluation Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-white/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono font-bold text-slate-400 dark:text-slate-500 text-[11px]">
            {t('ui.review.move')}{' '}
            {currentPly === 0
              ? '0'
              : `${Math.ceil(currentPly / 2)} (${currentPly % 2 === 1 ? t('moveHistory.red') : t('moveHistory.black')})`}
          </span>

          {currentMove && getClassificationBadge(currentMove.classification)}

          {currentMove?.explanation && (
            <span className="text-[11px] text-slate-600 dark:text-slate-300 truncate hidden md:inline">
              {currentMove.explanation}
            </span>
          )}

          {currentMove?.bestMoveWxf &&
            currentMove.classification !== 'best' &&
            currentMove.classification !== 'brilliant' && (
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold truncate hidden lg:inline">
                {t('ui.review.bestMove')} {currentMove.bestMoveWxf}
              </span>
            )}
        </div>

        {/* Step Navigation Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectPly(Math.max(0, currentPly - 1))}
            disabled={currentPly <= 0}
            className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 text-slate-700 dark:text-slate-200 transition-colors"
            title={t('ui.review.previousMove')}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={() => onSelectPly(Math.min(totalPlies, currentPly + 1))}
            disabled={currentPly >= totalPlies}
            className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 text-slate-700 dark:text-slate-200 transition-colors"
            title={t('ui.review.nextMove')}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {review.criticalMoments.length > 0 && (
            <button
              onClick={handleNextMistake}
              className="ml-1 px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 shadow-xs transition-colors"
              title={t('ui.review.nextErrorTitle')}
            >
              <AlertTriangle className="w-3 h-3" />
              <span>{t('ui.review.nextError')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
