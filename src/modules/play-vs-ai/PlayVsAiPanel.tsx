import React from 'react';
import { Flag, Handshake, Play, Download, SlidersHorizontal, Info, RefreshCw, Sparkles } from 'lucide-react';
import { AiDifficultyLevel, PlayerSideChoice, AiCustomSettings } from './types';
import { getDifficultyConfig } from './constants';

interface PlayVsAiPanelProps {
  playerSide: PlayerSideChoice;
  onSideChange: (side: PlayerSideChoice) => void;
  difficulty: AiDifficultyLevel;
  onDifficultyChange: (diff: AiDifficultyLevel) => void;
  customSettings: AiCustomSettings;
  onOpenCustomSettings: () => void;
  onResign: () => void;
  onOfferDraw: () => void;
  onStartNewGame: () => void;
  onDownloadPgn: () => void;
  isAiThinking: boolean;
  gameInProgress: boolean;
  drawNotification: string | null;
  hasEndedGame?: boolean;
  onStartGameReview?: () => void;
}

export const PlayVsAiPanel: React.FC<PlayVsAiPanelProps> = ({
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
  isAiThinking,
  gameInProgress,
  drawNotification,
  hasEndedGame = false,
  onStartGameReview,
}) => {
  const diffConfig = getDifficultyConfig(difficulty, customSettings);

  const handleDifficultyClick = (diff: AiDifficultyLevel) => {
    onDifficultyChange(diff);
    if (diff === 'custom') {
      onOpenCustomSettings();
    }
  };

  return (
    <div data-testid="pve-panel" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-md dark:shadow-xl flex flex-col gap-3.5 text-slate-800 dark:text-slate-100 transition-colors">
      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
            Nouvelle Partie vs IA
          </h2>
        </div>
        <button
          data-testid="pve-download-pgn-btn"
          onClick={onDownloadPgn}
          disabled={!gameInProgress && !hasEndedGame}
          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          title="Télécharger la partie en PGN"
        >
          <Download className="w-3.5 h-3.5" />
          <span>PGN</span>
        </button>
      </div>

      {/* 1. Choisir son camp */}
      <div className="space-y-1.5">
        <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
          Choisir son camp
        </div>
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80">
          <button
            data-testid="pve-side-red"
            type="button"
            onClick={() => onSideChange('red')}
            className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              playerSide === 'red'
                ? 'bg-red-500 text-white shadow-sm shadow-red-900/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-red-200 border border-white" />
            <span>Rouge</span>
          </button>

          <button
            data-testid="pve-side-black"
            type="button"
            onClick={() => onSideChange('black')}
            className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              playerSide === 'black'
                ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 border border-white" />
            <span>Noir</span>
          </button>

          <button
            data-testid="pve-side-random"
            type="button"
            onClick={() => onSideChange('random')}
            className={`py-1.5 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              playerSide === 'random'
                ? 'bg-amber-600 text-white shadow-sm shadow-amber-900/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>🎲</span>
            <span>Aléatoire</span>
          </button>
        </div>
      </div>

      {/* 2. Difficulté */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
          <span>Difficulté</span>
          <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-bold">
            ~{diffConfig.elo} Elo
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80 text-[11px]">
          {(['easy', 'medium', 'hard', 'expert', 'custom'] as AiDifficultyLevel[]).map((level) => {
            const isSelected = difficulty === level;
            const labels: Record<AiDifficultyLevel, string> = {
              easy: 'Facile',
              medium: 'Moyen',
              hard: 'Difficile',
              expert: 'Expert',
              custom: 'Perso',
            };
            return (
              <button
                key={level}
                type="button"
                data-testid={`pve-diff-${level}`}
                onClick={() => handleDifficultyClick(level)}
                className={`py-1.5 px-1 rounded-lg font-bold text-center transition-all truncate ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-950/20'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
                title={level === 'custom' ? 'Ajuster les paramètres sur-mesure' : diffConfig.description}
              >
                {labels[level]}
              </button>
            );
          })}
        </div>
        {difficulty === 'custom' && (
          <button
            onClick={onOpenCustomSettings}
            className="w-full text-[11px] text-amber-600 dark:text-amber-400 hover:underline flex items-center justify-center gap-1 pt-0.5"
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Modifier les réglages du niveau Personnalisé</span>
          </button>
        )}
      </div>

      {/* Active Game Info Badge */}
      <div className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <Info className="w-3.5 h-3.5 text-amber-500" />
          <span>Niveau {diffConfig.skillLevel} (Prof: {diffConfig.depth})</span>
        </div>
        <span className="font-mono text-slate-500 dark:text-slate-400">
          {(diffConfig.movetimeMs / 1000).toFixed(1)}s / coup
        </span>
      </div>

      {/* Draw Notification banner if any */}
      {drawNotification && (
        <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-200 animate-in fade-in">
          {drawNotification}
        </div>
      )}

      {/* End of game banner with Game Review & PGN actions */}
      {hasEndedGame && (
        <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-blue-500/10 to-amber-500/10 border border-blue-300 dark:border-blue-700/80 flex flex-col gap-2.5 animate-in fade-in">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Partie terminée</span>
            </span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Analyse disponible
            </span>
          </div>

          {onStartGameReview && (
            <button
              type="button"
              onClick={onStartGameReview}
              className="w-full py-2.5 px-3 rounded-xl font-extrabold text-xs bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-600 hover:from-blue-500 hover:to-sky-500 text-white shadow-md shadow-blue-950/20 flex items-center justify-center gap-2 transition-all active:scale-95"
              title="Lancer la Game Review et basculer en mode analyse"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Lancer la Game Review / Analyser</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onDownloadPgn}
              className="py-2 px-2.5 rounded-lg text-xs font-bold bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger PGN</span>
            </button>
            <button
              type="button"
              onClick={onStartNewGame}
              className="py-2 px-2.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Nouvelle partie</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. In-Game Emergency Actions: Abandonner & Proposer Nulle */}
      <div className="flex flex-col gap-2 pt-1">
        <div className="grid grid-cols-2 gap-2">
          {/* Abandonner (Red) */}
          <button
            data-testid="pve-resign-btn"
            type="button"
            onClick={onResign}
            disabled={!gameInProgress || isAiThinking}
            className="py-2.5 px-3 rounded-xl font-extrabold text-xs bg-red-600 hover:bg-red-500 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-white shadow-md shadow-red-950/30 flex items-center justify-center gap-1.5 transition-all"
            title="Déclarer forfait et concéder la victoire à l'ordinateur"
          >
            <Flag className="w-4 h-4 fill-white" />
            <span>Abandonner</span>
          </button>

          {/* Proposer Nulle (Blue) */}
          <button
            data-testid="pve-draw-btn"
            type="button"
            onClick={onOfferDraw}
            disabled={!gameInProgress || isAiThinking}
            className="py-2.5 px-3 rounded-xl font-extrabold text-xs bg-sky-600 hover:bg-sky-500 active:scale-95 disabled:opacity-40 disabled:pointer-events-none text-white shadow-md shadow-sky-950/30 flex items-center justify-center gap-1.5 transition-all"
            title="Proposer une partie nulle à Fairy-Stockfish"
          >
            <Handshake className="w-4 h-4" />
            <span>Proposer Nulle</span>
          </button>
        </div>

        {/* Start / Restart Game Button */}
        <button
          data-testid="pve-start-btn"
          type="button"
          onClick={onStartNewGame}
          className="w-full py-2.5 px-3 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
        >
          {gameInProgress ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
              <span>Relancer une nouvelle partie</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current text-emerald-600 dark:text-emerald-400" />
              <span>Démarrer la partie</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
