import React, { useEffect, useState } from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Palette,
  Undo2,
  RefreshCw,
  Hash,
} from 'lucide-react';
import { PieceStyleMode } from './types';
import { useBoardPieceTheme } from './board-theme-context';
import { getPreset } from './themes';
import { useI18n } from '../i18n';
import { GameMode } from '../game-mode';

interface GameControlsProps {
  currentPly: number;
  totalPlies: number;
  isPlaying: boolean;
  isFlipped: boolean;
  styleMode: PieceStyleMode;
  onFirst: () => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onLast: () => void;
  onFlip: () => void;
  onToggleTheme?: () => void;
  onToggleStyle?: () => void;
  onOpenThemeSelector?: () => void;
  onSpeedChange?: (ms: number) => void;
  onUndo?: (() => void) | undefined;
  onRestart?: (() => void) | undefined;
  canUndo?: boolean | undefined;
  isVsAiMode?: boolean | undefined;
  gameMode?: GameMode | undefined;
}

export const GameControls: React.FC<GameControlsProps> = ({
  currentPly,
  totalPlies,
  isPlaying,
  isFlipped,
  styleMode,
  onFirst,
  onPrev,
  onTogglePlay,
  onNext,
  onLast,
  onFlip,
  onToggleTheme,
  onToggleStyle,
  onOpenThemeSelector,
  onUndo,
  onRestart,
  canUndo = true,
  isVsAiMode,
  gameMode,
}) => {
  const { t } = useI18n();
  const { openPopover, themeState, showCoordinates, toggleCoordinates } = useBoardPieceTheme();
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1200);
  const isLive = gameMode ? gameMode !== 'analysis' : Boolean(isVsAiMode);

  const handleOpenTheme = () => {
    if (onOpenThemeSelector) {
      onOpenThemeSelector();
    } else if (openPopover) {
      openPopover();
    } else if (onToggleTheme || onToggleStyle) {
      (onToggleTheme || onToggleStyle)!();
    }
  };

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if typing in an input or textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key) {
        case 'ArrowRight':
          e.preventDefault();
          onNext();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          onPrev();
          break;
        case 'ArrowUp':
          e.preventDefault();
          onFirst();
          break;
        case 'ArrowDown':
          e.preventDefault();
          onLast();
          break;
        case ' ':
          e.preventDefault();
          onTogglePlay();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          onFlip();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNext, onPrev, onFirst, onLast, onTogglePlay, onFlip]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-md dark:shadow-lg transition-colors">
      {/* Navigation Buttons Group */}
      <div className="flex items-center gap-1">
        <button
          data-testid="btn-first-move"
          onClick={onFirst}
          disabled={currentPly <= 0}
          title={t('gameControls.firstMove', 'Premier coup (Flèche Haut)')}
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
        >
          <ChevronFirst className="w-5 h-5" />
        </button>

        <button
          data-testid="btn-prev-move"
          onClick={onPrev}
          disabled={currentPly <= 0}
          title={t('gameControls.prevMove', 'Coup précédent (Flèche Gauche)')}
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          data-testid="btn-play-pause"
          onClick={onTogglePlay}
          title={
            isPlaying
              ? t('gameControls.pause', 'Pause (Espace)')
              : t('gameControls.play', 'Lecture automatique (Espace)')
          }
          className={`p-2 rounded-lg transition-colors font-semibold flex items-center gap-1.5 ${
            isPlaying
              ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-md shadow-amber-900/40'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-900/40'
          }`}
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </button>

        <button
          data-testid="btn-next-move"
          onClick={onNext}
          disabled={currentPly >= totalPlies}
          title={t('gameControls.nextMove', 'Coup suivant (Flèche Droite)')}
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <button
          data-testid="btn-last-move"
          onClick={onLast}
          disabled={currentPly >= totalPlies}
          title={t('gameControls.lastMove', 'Dernier coup (Flèche Bas)')}
          className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
        >
          <ChevronLast className="w-5 h-5" />
        </button>
      </div>

      {/* Speed & Toggles */}
      <div className="flex items-center gap-2">
        {/* Playback speed selector */}
        <select
          value={playbackSpeed}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10);
            setPlaybackSpeed(val);
          }}
          className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-red-500"
          title={t('gameControls.speedTooltip', 'Vitesse du défilement automatique')}
        >
          <option value="600">{t('gameControls.speedFast', '0.6s (Rapide)')}</option>
          <option value="1200">{t('gameControls.speedNormal', '1.2s (Normal)')}</option>
          <option value="2000">{t('gameControls.speedSlow', '2.0s (Lent)')}</option>
          <option value="3000">{t('gameControls.speedAnalysis', '3.0s (Analyse)')}</option>
        </select>

        {/* Live play helpers: Reprendre un coup (Undo) & Recommencer (Restart) */}
        {onUndo && isLive && (
          <button
            data-testid="btn-undo-move"
            onClick={onUndo}
            disabled={!canUndo || currentPly <= 0}
            title="Annuler le dernier coup et revenir en arrière (Reprendre un coup)"
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Undo2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Reprendre un coup</span>
          </button>
        )}

        {onRestart && isLive && (
          <button
            data-testid="btn-restart-game"
            onClick={onRestart}
            title="Recommencer une nouvelle partie rapidement"
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Recommencer</span>
          </button>
        )}

        {/* Flip Board */}
        <button
          data-testid="btn-flip-board"
          onClick={onFlip}
          title={t('gameControls.flipTooltip', 'Inverser le plateau (Raccourci: F)')}
          className={`w-28 h-8 px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
            isFlipped
              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-600/70 text-amber-800 dark:text-amber-300'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <RotateCcw className={`w-3.5 h-3.5 shrink-0 transition-transform duration-300 ${isFlipped ? '-rotate-180' : 'rotate-0'}`} />
          <span className="truncate">
            {isFlipped
              ? t('gameControls.flipViewBlack', 'Vue Noir')
              : t('gameControls.flipViewRed', 'Vue Rouge')}
          </span>
        </button>

        {/* Toggle Board Coordinates (Rows 1-10 & Columns 1-9) */}
        <button
          data-testid="btn-toggle-coordinates"
          onClick={toggleCoordinates}
          title={
            showCoordinates
              ? t('gameControls.hideCoordinates', 'Masquer les coordonnées (lignes/colonnes)')
              : t('gameControls.showCoordinates', 'Afficher les coordonnées (lignes/colonnes)')
          }
          className={`w-[116px] h-8 px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
            showCoordinates
              ? 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-700/70 text-red-800 dark:text-red-300 font-semibold'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Hash className="w-3.5 h-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
          <span className="truncate">{t('gameControls.coordinatesLabel', 'Coordonnées')}</span>
        </button>

        {/* Theme mode button: opens board & piece theme popover screen */}
        <button
          onClick={handleOpenTheme}
          title={t('gameControls.themeTooltip', 'Changer le thème du plateau et des pièces (Chinois, Occidental, Fantaisie, Personnalisé)')}
          className="min-w-[160px] h-8 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors group shrink-0"
        >
          <Palette className="w-3.5 h-3.5 shrink-0 text-amber-500 dark:text-amber-400 group-hover:scale-110 transition-transform" />
          <span className="truncate">
            {t('gameControls.themeLabel', 'Thème')} :{' '}
            {themeState?.category === 'personalized'
              ? t('themeModal.personalized', 'Personnalisé')
              : themeState?.presetId
              ? t(
                  `themeModal.presets.${themeState.presetId}.name`,
                  getPreset(themeState.presetId)?.name ?? t('gameControls.themeChinese', 'Chinois')
                )
              : styleMode === 'traditional'
              ? t('gameControls.themeChinese', 'Chinois')
              : styleMode === 'western'
              ? t('gameControls.themeWxf', 'WXF')
              : t('gameControls.themeIcons', 'Icônes')}
          </span>
        </button>
      </div>
    </div>
  );
};
