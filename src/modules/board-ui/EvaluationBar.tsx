/**
 * Visualizes engine advantage beside the current board position.
 *
 * @remarks
 * The component renders supplied evaluation data and does not start or interpret
 * engine searches.
 *
 * @packageDocumentation
 */
import React from 'react';
import { EngineEvaluation } from '@xiangqi-forge/core/engine';
import { useI18n } from '../i18n';
import { BLACK_PLAYER_COLOR } from '@xiangqi-forge/ui';

interface EvaluationBarProps {
  evaluation: EngineEvaluation | null;
  isFlipped?: boolean;
}

/** Visualizes the engine's current evaluation as a board-side advantage bar. */
export const EvaluationBar: React.FC<EvaluationBarProps> = ({ evaluation, isFlipped = false }) => {
  const { t, formatEvaluationScore } = useI18n();
  // Compute percentage from Red's perspective (0% = totally Black advantage, 100% = totally Red advantage)
  let redPercentage = 50;

  if (evaluation && evaluation.score) {
    const { type, scoreRed } = evaluation.score;

    if (type === 'mate') {
      redPercentage = scoreRed > 0 ? 98 : 2;
    } else {
      // Convert pawns / centipawns to percentage using sigmoid
      const cp = scoreRed * 100;
      // Classic chess win probability formula
      const winProb = 1 / (1 + Math.pow(10, -cp / 400));
      redPercentage = Math.min(96, Math.max(4, winProb * 100));
    }
  }

  // If board is flipped (Black perspective), invert orientation
  const bottomFillPercentage = isFlipped ? 100 - redPercentage : redPercentage;
  const scoreText = formatEvaluationScore(evaluation?.score);
  const isRedFavored = (evaluation?.score?.scoreRed ?? 0) >= 0;

  return (
    <div
      data-testid="evaluation-bar"
      data-evaluated-fen={evaluation?.fen ?? ''}
      data-score-red={evaluation?.score?.scoreRed ?? ''}
      className="flex flex-col items-center h-full max-h-[640px] py-2"
    >
      {/* Dynamic Vertical Bar Container */}
      <div className="relative w-8 flex-1 bg-slate-200 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-lg overflow-hidden shadow-inner flex flex-col justify-between transition-colors">
        {/* Black side fill (top by default) */}
        <div
          className="w-full bg-slate-800 transition-all duration-300 ease-out"
          style={{ height: `${100 - bottomFillPercentage}%` }}
        />

        {/* Red side fill (bottom by default) */}
        <div
          className="w-full bg-red-600 dark:bg-red-700 transition-all duration-300 ease-out"
          style={{ height: `${bottomFillPercentage}%` }}
        />

        {/* Center zero line indicator */}
        <div className="absolute top-1/2 left-0 right-0 h-[1.5px] bg-amber-400 pointer-events-none -translate-y-1/2 shadow-xs" />

        {/* Score pill badge pinned to the favored side */}
        <div
          className={`absolute left-0 right-0 flex justify-center pointer-events-none transition-all duration-300 ${
            bottomFillPercentage > 50 ? 'bottom-2' : 'top-2'
          }`}
        >
          <span
            className={`text-[10px] font-bold px-1 py-0.5 rounded shadow-md tracking-tighter ${
              bottomFillPercentage > 50
                ? 'bg-red-900/90 dark:bg-red-950/90 text-red-100 border border-red-500/40'
                : 'bg-slate-900/90 dark:bg-slate-950/90 text-slate-100 border border-slate-500/40'
            }`}
          >
            {scoreText}
          </span>
        </div>
      </div>

      {/* Numerical score label under bar */}
      <div className="mt-1.5 text-center">
        <span
          style={!isRedFavored ? BLACK_PLAYER_COLOR.activeStyle : undefined}
          className={`text-[11px] font-mono font-bold px-1 py-0.5 rounded ${
            isRedFavored
              ? 'text-red-700 dark:text-red-400 bg-red-100 dark:bg-red-950/40 border border-red-300 dark:border-red-800/30'
              : 'text-slate-900 dark:text-slate-100 border'
          }`}
          title={t('evaluation.advantageTooltip')}
        >
          {scoreText}
        </span>
      </div>
    </div>
  );
};
