/**
 * Presents complete game-review statistics and review actions in a dialog.
 *
 * @remarks
 * The modal is a presentation boundary: review calculations and game transitions
 * are provided through props.
 *
 * @packageDocumentation
 */
import React, { useEffect } from 'react';
import {
  Sparkles,
  Search,
  RotateCcw,
  Download,
  X,
  AlertTriangle,
  Flame,
  ThumbsUp,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';
import { GameReviewData, MoveClassification } from '@xiangqi-forge/core/game-review';
import { useI18n } from '../i18n';
import { BLACK_PLAYER_COLOR } from '../board-ui/constants';

interface GameReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  review: GameReviewData;
  redName: string;
  blackName: string;
  onSelectPly: (ply: number) => void;
  onEnterFreeAnalysis: () => void;
  onRestart: () => void;
  onDownloadPgn: () => void;
}

/** Presents game-wide review statistics and actions for reviewed moves. */
export const GameReviewModal: React.FC<GameReviewModalProps> = ({
  isOpen,
  onClose,
  review,
  redName,
  blackName,
  onSelectPly,
  onEnterFreeAnalysis,
  onRestart,
  onDownloadPgn,
}) => {
  const { formatPercentage, t } = useI18n();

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

  const firstBlunderOrMistake = review.criticalMoments.find(
    (m) => m.classification === 'blunder' || m.classification === 'mistake',
  );

  const rows: {
    label: string;
    glyphBadge?: string | undefined;
    icon: React.ReactNode;
    classKey: MoveClassification[];
    colorClass: string;
    badgeStyle: string;
  }[] = [
    {
      label: t('ui.review.best'),
      glyphBadge: '!',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />,
      classKey: ['best'],
      colorClass: 'text-emerald-600 dark:text-emerald-400',
      badgeStyle:
        'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700',
    },
    {
      label: t('ui.review.brilliant'),
      glyphBadge: '!!',
      icon: <Sparkles className="w-3.5 h-3.5 text-cyan-500" />,
      classKey: ['brilliant'],
      colorClass: 'text-cyan-600 dark:text-cyan-400',
      badgeStyle:
        'bg-cyan-100 dark:bg-cyan-950/80 text-cyan-800 dark:text-cyan-200 border-cyan-300 dark:border-cyan-700',
    },
    {
      label: t('ui.review.excellentGood'),
      icon: <ThumbsUp className="w-3.5 h-3.5 text-blue-500" />,
      classKey: ['excellent', 'good'],
      colorClass: 'text-blue-600 dark:text-blue-400',
      badgeStyle:
        'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-700',
    },
    {
      label: t('ui.review.inaccuracy'),
      glyphBadge: '?!',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />,
      classKey: ['inaccuracy'],
      colorClass: 'text-amber-600 dark:text-amber-400',
      badgeStyle:
        'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700',
    },
    {
      label: t('ui.review.mistake'),
      glyphBadge: '?',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />,
      classKey: ['mistake'],
      colorClass: 'text-orange-600 dark:text-orange-400',
      badgeStyle:
        'bg-orange-100 dark:bg-orange-950/80 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-700',
    },
    {
      label: t('ui.review.blunder'),
      glyphBadge: '??',
      icon: <Flame className="w-3.5 h-3.5 text-red-500" />,
      classKey: ['blunder'],
      colorClass: 'text-red-600 dark:text-red-400',
      badgeStyle:
        'bg-red-100 dark:bg-red-950/80 text-red-800 dark:text-red-200 border-red-300 dark:border-red-700',
    },
  ];

  const getAccuracyColor = (acc: number) => {
    if (acc >= 90) return 'text-emerald-500 dark:text-emerald-400 border-emerald-500';
    if (acc >= 75) return 'text-amber-500 dark:text-amber-400 border-amber-500';
    return 'text-orange-500 dark:text-orange-400 border-orange-500';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-800 dark:text-slate-100 relative overflow-hidden max-h-[90dvh] overflow-y-auto modal-scroll">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={t('ui.common.close')}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center pt-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-blue-500/10 to-indigo-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
            <span>{t('ui.review.modalTitle')}</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:white">
            {t('ui.review.title')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('ui.review.accuracyDescription').replace('{count}', String(review.totalPlies))}
          </p>
        </div>

        {/* Accuracy Comparison Cards */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          {/* Red Player Accuracy */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-b from-red-50 to-white dark:from-red-950/30 dark:to-slate-900 border border-red-200 dark:border-red-900/40 flex flex-col items-center text-center shadow-xs">
            <span className="text-[11px] font-bold text-red-700 dark:text-red-300 truncate max-w-full">
              {redName}
            </span>
            <div
              className={`text-3xl font-black my-1 font-mono ${getAccuracyColor(review.accuracyRed).split(' ')[0]}`}
            >
              {formatPercentage(review.accuracyRed)}%
            </div>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              {t('ui.review.accuracy')}
            </span>
          </div>

          {/* Black Player Accuracy */}
          <div
            style={{
              background: `linear-gradient(to bottom, ${BLACK_PLAYER_COLOR.rgba(0.15)}, transparent)`,
              borderColor: BLACK_PLAYER_COLOR.rgba(0.4),
            }}
            className="p-3.5 rounded-2xl border flex flex-col items-center text-center shadow-xs"
          >
            <span
              style={{ color: BLACK_PLAYER_COLOR.hex }}
              className="text-[11px] font-bold truncate max-w-full"
            >
              {blackName}
            </span>
            <div
              className={`text-3xl font-black my-1 font-mono ${getAccuracyColor(review.accuracyBlack).split(' ')[0]}`}
            >
              {formatPercentage(review.accuracyBlack)}%
            </div>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              {t('ui.review.accuracy')}
            </span>
          </div>
        </div>

        {/* Move Breakdown Matrix */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 flex flex-col divide-y divide-slate-200/60 dark:divide-slate-800/60 text-xs">
          <div className="flex items-center justify-between pb-1.5 font-bold text-[11px] text-slate-400 uppercase tracking-wider">
            <span className="text-red-600 dark:text-red-400 font-bold">{redName}</span>
            <span>{t('ui.review.moveQuality')}</span>
            <span style={{ color: BLACK_PLAYER_COLOR.hex }} className="font-bold">
              {blackName}
            </span>
          </div>

          {rows.map((row) => {
            const countRed = row.classKey.reduce((acc, k) => acc + (review.countsRed[k] || 0), 0);
            const countBlack = row.classKey.reduce(
              (acc, k) => acc + (review.countsBlack[k] || 0),
              0,
            );

            return (
              <div key={row.label} className="flex items-center justify-between py-1.5">
                <span className="font-mono font-bold text-sm w-8 text-center text-slate-800 dark:text-slate-200">
                  {countRed}
                </span>

                <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                  {row.icon}
                  {row.glyphBadge && (
                    <span
                      className={`px-1.5 py-0.2 rounded border font-mono font-black text-xs ${row.badgeStyle}`}
                    >
                      {row.glyphBadge}
                    </span>
                  )}
                  <span>{row.label}</span>
                </div>

                <span className="font-mono font-bold text-sm w-8 text-center text-slate-800 dark:text-slate-200">
                  {countBlack}
                </span>
              </div>
            );
          })}
        </div>

        {/* Annotation Glyphs Guide Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 text-xs flex flex-col gap-2">
          <div className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
            <span>{t('ui.review.annotationGuide')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] leading-tight">
            <div className="flex items-start gap-1.5 p-1.5 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
              <span className="font-mono font-black text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-950/80 px-1.5 py-0.5 rounded border border-red-300 dark:border-red-700 text-xs shrink-0">
                ??
              </span>
              <div>
                <strong className="text-red-700 dark:text-red-300">{t('ui.review.blunder')}</strong>{' '}
                {t('ui.review.blunderExplanation')}
              </div>
            </div>

            <div className="flex items-start gap-1.5 p-1.5 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
              <span className="font-mono font-black text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-950/80 px-1.5 py-0.5 rounded border border-orange-300 dark:border-orange-700 text-xs shrink-0">
                ?
              </span>
              <div>
                <strong className="text-orange-700 dark:text-orange-300">
                  {t('ui.review.mistake')}
                </strong>{' '}
                {t('ui.review.mistakeExplanation')}
              </div>
            </div>

            <div className="flex items-start gap-1.5 p-1.5 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
              <span className="font-mono font-black text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/80 px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-700 text-xs shrink-0">
                ?!
              </span>
              <div>
                <strong className="text-amber-700 dark:text-amber-300">
                  {t('ui.review.inaccuracy')}
                </strong>{' '}
                {t('ui.review.inaccuracyExplanation')}
              </div>
            </div>

            <div className="flex items-start gap-1.5 p-1.5 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
              <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700 text-xs shrink-0">
                !
              </span>
              <div>
                <strong className="text-emerald-700 dark:text-emerald-300">
                  {t('ui.review.best')}
                </strong>{' '}
                {t('ui.review.bestExplanation')}
              </div>
            </div>

            <div className="flex items-start gap-1.5 p-1.5 rounded-lg bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 sm:col-span-2">
              <span className="font-mono font-black text-cyan-600 dark:text-cyan-400 bg-cyan-100 dark:bg-cyan-950/80 px-1.5 py-0.5 rounded border border-cyan-300 dark:border-cyan-700 text-xs shrink-0">
                !!
              </span>
              <div>
                <strong className="text-cyan-700 dark:text-cyan-300">
                  {t('ui.review.brilliant')}
                </strong>{' '}
                {t('ui.review.brilliantExplanation')}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Review Navigation Actions */}
        <div className="flex flex-col gap-2 pt-1">
          {firstBlunderOrMistake && (
            <button
              onClick={() => {
                onClose();
                onEnterFreeAnalysis();
                onSelectPly(firstBlunderOrMistake.ply);
              }}
              className="w-full py-2.5 px-3 rounded-xl font-bold text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-950/20 flex items-center justify-center gap-1.5 transition-transform active:scale-95"
            >
              <AlertTriangle className="w-4 h-4 text-slate-950" />
              <span>
                {t('ui.review.firstMistake').replace(
                  '{move}',
                  String(Math.ceil(firstBlunderOrMistake.ply / 2)),
                )}
              </span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={() => {
              onClose();
              onEnterFreeAnalysis();
            }}
            className="w-full py-2.5 px-3 rounded-xl font-bold text-xs bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-950/30 flex items-center justify-center gap-1.5 transition-transform active:scale-95"
          >
            <Search className="w-4 h-4" />
            <span>{t('ui.review.freeAnalysis')}</span>
          </button>

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              onClick={() => {
                onClose();
                onRestart();
              }}
              className="py-2 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('ui.review.replayGame')}</span>
            </button>

            <button
              onClick={onDownloadPgn}
              className="py-2 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('ui.review.downloadPgn')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
