/**
 * Single-line compact mobile evaluation strip for the zero-scroll board shell (D11 / W-17).
 *
 * Rendered exclusively when `aids.engineBanner` is enabled (`analysis`, `botVsBot`, or `lab`
 * with the engine banner aid toggled on). Exposes the live evaluation score, leading PV move
 * (or engine status), and >=44px triggers for the MultiPV/graph sheet and engine settings.
 *
 * @packageDocumentation
 */

import React from 'react';
import type { EngineEvaluation, EngineStatus } from '@xiangqi-forge/core/engine';
import { Cpu, Settings, TrendingUp } from 'lucide-react';
import { useI18n } from '../i18n';

export interface CompactEvalStripProps {
  evaluation: EngineEvaluation | null;
  engineStatus: EngineStatus;
  onOpenDetails: () => void;
  onOpenSettings: () => void;
}

function getScoreBadgeClasses(evaluation: EngineEvaluation | null): string {
  const score = evaluation?.score;
  if (!score) {
    return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700';
  }
  const threshold = score.type === 'mate' ? 0 : 0.25;
  if (score.scoreRed > threshold) {
    return 'bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800/70';
  }
  if (score.scoreRed < -threshold) {
    return 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-800/70';
  }
  return 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700';
}

function getCpuIconClasses(engineStatus: EngineStatus, isSearching: boolean): string {
  if (engineStatus === 'error') {
    return 'text-red-600 dark:text-red-400';
  }
  if (engineStatus === 'loading' || engineStatus === 'evaluating' || isSearching) {
    return 'text-amber-600 dark:text-amber-400 animate-spin';
  }
  return 'text-emerald-600 dark:text-emerald-400';
}

function getLeadingMoveLabel(evaluation: EngineEvaluation | null): string | null {
  const firstMove = evaluation?.pvMoves?.[0] ?? evaluation?.lines?.[0]?.pvMoves?.[0];
  if (!firstMove) {
    return null;
  }
  return firstMove.chinese || firstMove.wxf || firstMove.uci || null;
}

/**
 * Compact 1-line engine evaluation strip pinned between the mobile header and board stage.
 */
export const CompactEvalStrip: React.FC<CompactEvalStripProps> = ({
  evaluation,
  engineStatus,
  onOpenDetails,
  onOpenSettings,
}) => {
  const { t, formatEvaluationScore } = useI18n();
  const isSearching = Boolean(evaluation?.isSearching);
  const leadingMove = getLeadingMoveLabel(evaluation);

  let scoreLabel = '…';
  if (evaluation?.score) {
    scoreLabel = formatEvaluationScore(evaluation.score);
  } else if (engineStatus === 'error') {
    scoreLabel = '—';
  }

  let detailLabel = t('ui.board.evalWaiting');
  if (leadingMove) {
    detailLabel = leadingMove;
  } else if (engineStatus === 'loading' || engineStatus === 'evaluating' || isSearching) {
    detailLabel = t('engineBanner.calculating');
  } else if (engineStatus === 'error') {
    detailLabel = t('soloGame.fallbackAlertTitle');
  } else if (engineStatus === 'ready') {
    detailLabel = t('engineBanner.idle');
  }

  return (
    <div
      data-testid="engine-status-bar"
      data-engine-status={engineStatus}
      data-searching={isSearching ? 'true' : 'false'}
      className="board-mobile-eval h-11 px-2 flex items-center justify-between gap-1.5 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200/80 dark:border-slate-800/80 min-w-0 shrink-0 select-none"
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <Cpu
          className={`w-3.5 h-3.5 shrink-0 ${getCpuIconClasses(engineStatus, isSearching)}`}
          aria-hidden="true"
        />
        <span
          data-testid="compact-eval-score"
          className={`px-1.5 py-0.5 rounded-md border font-mono text-xs font-extrabold tabular-nums shrink-0 ${getScoreBadgeClasses(evaluation)}`}
        >
          {scoreLabel}
        </span>
        <span
          data-testid="compact-eval-move"
          className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate min-w-0"
        >
          {detailLabel}
        </span>
        {evaluation && evaluation.depth > 0 && (
          <span className="hidden min-[360px]:inline text-[10px] font-mono text-slate-600 dark:text-slate-400 shrink-0 tabular-nums">
            d{evaluation.depth}
          </span>
        )}
      </div>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          data-testid="btn-mobile-eval-details"
          onClick={onOpenDetails}
          className="w-11 h-11 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label={t('ui.board.openAnalysisSheet')}
          title={t('ui.board.openAnalysisSheet')}
        >
          <TrendingUp className="w-4 h-4" />
        </button>
        <button
          type="button"
          data-testid="btn-mobile-engine-settings"
          onClick={onOpenSettings}
          className="w-11 h-11 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label={t('engineBanner.configureEngine')}
          title={t('engineBanner.configureEngine')}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
