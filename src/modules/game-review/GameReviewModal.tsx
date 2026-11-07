import React from 'react';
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
} from 'lucide-react';
import { GameReviewData, MoveClassification } from './types';

interface GameReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  review: GameReviewData;
  redName?: string;
  blackName?: string;
  onSelectPly: (ply: number) => void;
  onEnterFreeAnalysis: () => void;
  onRestart: () => void;
  onDownloadPgn: () => void;
}

export const GameReviewModal: React.FC<GameReviewModalProps> = ({
  isOpen,
  onClose,
  review,
  redName = 'Camp Rouge',
  blackName = 'Camp Noir',
  onSelectPly,
  onEnterFreeAnalysis,
  onRestart,
  onDownloadPgn,
}) => {
  if (!isOpen) return null;

  const firstBlunderOrMistake = review.criticalMoments.find(
    (m) => m.classification === 'blunder' || m.classification === 'mistake'
  );

  const rows: {
    label: string;
    icon: React.ReactNode;
    classKey: MoveClassification[];
    colorClass: string;
  }[] = [
    {
      label: 'Brillants & Meilleurs',
      icon: <Sparkles className="w-3.5 h-3.5 text-cyan-500" />,
      classKey: ['brilliant', 'best'],
      colorClass: 'text-cyan-600 dark:text-cyan-400',
    },
    {
      label: 'Excellents',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />,
      classKey: ['excellent'],
      colorClass: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Bons coups',
      icon: <ThumbsUp className="w-3.5 h-3.5 text-blue-500" />,
      classKey: ['good'],
      colorClass: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Imprécisions',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />,
      classKey: ['inaccuracy'],
      colorClass: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Erreurs',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />,
      classKey: ['mistake'],
      colorClass: 'text-orange-600 dark:text-orange-400',
    },
    {
      label: 'Gaffes',
      icon: <Flame className="w-3.5 h-3.5 text-red-500" />,
      classKey: ['blunder'],
      colorClass: 'text-red-600 dark:text-red-400',
    },
  ];

  const getAccuracyColor = (acc: number) => {
    if (acc >= 90) return 'text-emerald-500 dark:text-emerald-400 border-emerald-500';
    if (acc >= 75) return 'text-amber-500 dark:text-amber-400 border-amber-500';
    return 'text-orange-500 dark:text-orange-400 border-orange-500';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-800 dark:text-slate-100 relative overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="Fermer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center pt-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-blue-500/10 to-indigo-500/10 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
            <span>Game Review & Bilan de Partie</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            Revue de Partie
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Évaluation de précision calculée sur {review.totalPlies} demi-coups
          </p>
        </div>

        {/* Accuracy Comparison Cards */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          {/* Red Player Accuracy */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-b from-red-50 to-white dark:from-red-950/30 dark:to-slate-900 border border-red-200 dark:border-red-900/40 flex flex-col items-center text-center shadow-xs">
            <span className="text-[11px] font-bold text-red-700 dark:text-red-300 truncate max-w-full">
              {redName}
            </span>
            <div className={`text-3xl font-black my-1 font-mono ${getAccuracyColor(review.accuracyRed).split(' ')[0]}`}>
              {review.accuracyRed}%
            </div>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              Précision
            </span>
          </div>

          {/* Black Player Accuracy */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-b from-sky-50 to-white dark:from-sky-950/30 dark:to-slate-900 border border-sky-200 dark:border-sky-900/40 flex flex-col items-center text-center shadow-xs">
            <span className="text-[11px] font-bold text-sky-800 dark:text-sky-300 truncate max-w-full">
              {blackName}
            </span>
            <div className={`text-3xl font-black my-1 font-mono ${getAccuracyColor(review.accuracyBlack).split(' ')[0]}`}>
              {review.accuracyBlack}%
            </div>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
              Précision
            </span>
          </div>
        </div>

        {/* Move Breakdown Matrix */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-3 flex flex-col divide-y divide-slate-200/60 dark:divide-slate-800/60 text-xs">
          <div className="flex items-center justify-between pb-1.5 font-bold text-[11px] text-slate-400 uppercase tracking-wider">
            <span className="text-red-600 dark:text-red-400 font-bold">{redName}</span>
            <span>Qualité du coup</span>
            <span className="text-sky-600 dark:text-sky-400 font-bold">{blackName}</span>
          </div>

          {rows.map((row) => {
            const countRed = row.classKey.reduce((acc, k) => acc + (review.countsRed[k] || 0), 0);
            const countBlack = row.classKey.reduce((acc, k) => acc + (review.countsBlack[k] || 0), 0);

            return (
              <div key={row.label} className="flex items-center justify-between py-1.5">
                <span className="font-mono font-bold text-sm w-8 text-center text-slate-800 dark:text-slate-200">
                  {countRed}
                </span>

                <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                  {row.icon}
                  <span>{row.label}</span>
                </div>

                <span className="font-mono font-bold text-sm w-8 text-center text-slate-800 dark:text-slate-200">
                  {countBlack}
                </span>
              </div>
            );
          })}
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
              <span>Examiner la 1ère erreur (coup {Math.ceil(firstBlunderOrMistake.ply / 2)})</span>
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
            <span>Passer en Mode Analyse libre (échiquier complet)</span>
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
              <span>Rejouer une partie</span>
            </button>

            <button
              onClick={onDownloadPgn}
              className="py-2 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger PGN</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
