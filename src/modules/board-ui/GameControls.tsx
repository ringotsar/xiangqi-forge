/**
 * Groups move playback, navigation, and board-level toolbar controls.
 *
 * @remarks
 * Actions are delegated to callbacks so this UI layer does not own replay or
 * board state.
 *
 * @packageDocumentation
 */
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
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PieceStyleMode } from './types';
import { useBoardPieceTheme } from './board-theme-context';
import { getPreset } from './themes';
import { useI18n } from '../i18n';
import { GameMode } from '../game-mode';
import { useXiangqiAudio } from '../audio';

// ---------------------------------------------------------------------------
// 1. PlaybackControls (Navigation Buttons: |<  <  ▶  >  >|)
// ---------------------------------------------------------------------------

export interface PlaybackControlsProps {
  currentPly: number;
  totalPlies: number;
  isPlaying: boolean;
  onFirst: () => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onLast: () => void;
  className?: string;
}

/** Provides controls for navigating and playing through a move sequence. */
export const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  currentPly,
  totalPlies,
  isPlaying,
  onFirst,
  onPrev,
  onTogglePlay,
  onNext,
  onLast,
  className = '',
}) => {
  const { t } = useI18n();

  // Keyboard navigation shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNext, onPrev, onFirst, onLast, onTogglePlay]);

  return (
    <div
      className={`flex items-center justify-center gap-1.5 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs transition-colors ${className}`}
    >
      <button
        type="button"
        data-testid="btn-first-move"
        onClick={onFirst}
        disabled={currentPly <= 0}
        title={t('gameControls.firstMove', 'Premier coup (Flèche Haut)')}
        className="flex-1 max-w-[48px] h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center"
      >
        <ChevronFirst className="w-4 h-4" />
      </button>

      <button
        type="button"
        data-testid="btn-prev-move"
        onClick={onPrev}
        disabled={currentPly <= 0}
        title={t('gameControls.prevMove', 'Coup précédent (Flèche Gauche)')}
        className="flex-1 max-w-[48px] h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <button
        type="button"
        data-testid="btn-play-pause"
        onClick={onTogglePlay}
        title={
          isPlaying
            ? t('gameControls.pause', 'Pause (Espace)')
            : t('gameControls.play', 'Lecture automatique (Espace)')
        }
        className={`flex-1 max-w-[64px] h-8 rounded-lg transition-colors font-semibold flex items-center justify-center gap-1.5 ${
          isPlaying
            ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-xs shadow-amber-900/40'
            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs shadow-emerald-900/40'
        }`}
      >
        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>

      <button
        type="button"
        data-testid="btn-next-move"
        onClick={onNext}
        disabled={currentPly >= totalPlies}
        title={t('gameControls.nextMove', 'Coup suivant (Flèche Droite)')}
        className="flex-1 max-w-[48px] h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      <button
        type="button"
        data-testid="btn-last-move"
        onClick={onLast}
        disabled={currentPly >= totalPlies}
        title={t('gameControls.lastMove', 'Dernier coup (Flèche Bas)')}
        className="flex-1 max-w-[48px] h-8 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center"
      >
        <ChevronLast className="w-4 h-4" />
      </button>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. BoardToolbar (Speed, Flip Board, Coordinates, Theme, Live Undo/Restart)
// ---------------------------------------------------------------------------

export interface BoardToolbarProps {
  isFlipped: boolean;
  onFlip: () => void;
  playbackSpeed?: number | undefined;
  onSpeedChange?: ((ms: number) => void) | undefined;
  onOpenThemeSelector?: (() => void) | undefined;
  styleMode?: PieceStyleMode | undefined;
  onUndo?: (() => void) | undefined;
  onRestart?: (() => void) | undefined;
  canUndo?: boolean | undefined;
  isVsAiMode?: boolean | undefined;
  gameMode?: GameMode | undefined;
  className?: string | undefined;
}

/** Provides board actions such as flipping, themes, and coordinate visibility. */
export const BoardToolbar: React.FC<BoardToolbarProps> = ({
  isFlipped,
  onFlip,
  playbackSpeed = 1200,
  onSpeedChange,
  onOpenThemeSelector,
  styleMode,
  onUndo,
  onRestart,
  canUndo = true,
  isVsAiMode,
  gameMode,
  className = '',
}) => {
  const { t } = useI18n();
  const { openPopover, themeState, showCoordinates, toggleCoordinates } = useBoardPieceTheme();
  const { soundEnabled, toggleSound } = useXiangqiAudio();
  const [localSpeed, setLocalSpeed] = useState<number>(playbackSpeed);
  const isLive = gameMode ? gameMode !== 'analysis' : Boolean(isVsAiMode);
  const canFlipBoard = gameMode
    ? gameMode === 'analysis' || gameMode === 'ai_vs_ai'
    : !isVsAiMode;

  useEffect(() => {
    setLocalSpeed(playbackSpeed);
  }, [playbackSpeed]);

  const handleOpenTheme = () => {
    if (onOpenThemeSelector) {
      onOpenThemeSelector();
    } else if (openPopover) {
      openPopover();
    }
  };

  // Keyboard shortcut: 'f' or 'F' to flip board
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (canFlipBoard && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        onFlip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canFlipBoard, onFlip]);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-1.5 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs transition-colors ${className}`}
    >
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* Playback speed selector */}
        <select
          id="playback-speed"
          name="playbackSpeed"
          value={localSpeed}
          onChange={(e) => {
            const val = Number.parseInt(e.target.value, 10);
            setLocalSpeed(val);
            if (onSpeedChange) onSpeedChange(val);
          }}
          className="h-8 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded-lg px-2 focus:outline-none focus:ring-1 focus:ring-red-500 font-medium shrink-0"
          title={t('gameControls.speedTooltip', 'Vitesse du défilement automatique')}
        >
          <option value="600">{t('gameControls.speedFast', '0,6s (Rapide)')}</option>
          <option value="1200">{t('gameControls.speedNormal', '1,2s (Normal)')}</option>
          <option value="2000">{t('gameControls.speedSlow', '2,0s (Lent)')}</option>
          <option value="3000">{t('gameControls.speedAnalysis', '3,0s (Analyse)')}</option>
        </select>

        {/* Flip Board View — available only when no human is playing. */}
        {canFlipBoard && (
          <button
            type="button"
            data-testid="btn-flip-board"
            data-view={isFlipped ? 'black' : 'red'}
            data-flipped={isFlipped ? 'true' : 'false'}
            onClick={onFlip}
            title={t('gameControls.flipTooltip', 'Inverser le plateau (Raccourci: F)')}
            className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
              isFlipped
                ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-600/70 text-amber-800 dark:text-amber-300'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <RotateCcw
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-300 ${
                isFlipped ? '-rotate-180' : 'rotate-0'
              }`}
            />
            <span className="truncate">
              {isFlipped
                ? t('gameControls.flipViewBlack', 'Vue Noir')
                : t('gameControls.flipViewRed', 'Vue Rouge')}
            </span>
          </button>
        )}

        {/* Toggle Board Coordinates */}
        <button
          type="button"
          data-testid="btn-toggle-coordinates"
          onClick={toggleCoordinates}
          title={
            showCoordinates
              ? t('gameControls.hideCoordinates', 'Masquer les coordonnées (lignes/colonnes)')
              : t('gameControls.showCoordinates', 'Afficher les coordonnées (lignes/colonnes)')
          }
          className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
            showCoordinates
              ? 'bg-red-50 dark:bg-red-950/60 border-red-300 dark:border-red-700/70 text-red-800 dark:text-red-300'
              : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Hash className="w-3.5 h-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
          <span className="truncate">{t('gameControls.coordinatesLabel', 'Coordonnées')}</span>
        </button>

        {/* Toggle Sound (Mute / Unmute) */}
        <button
          type="button"
          data-testid="btn-toggle-sound"
          data-sound-enabled={soundEnabled ? 'true' : 'false'}
          onClick={toggleSound}
          title={
            soundEnabled
              ? t('gameControls.soundEnabled', 'Sons activés (Cliquer pour couper le son)')
              : t('gameControls.soundMuted', 'Sons coupés (Cliquer pour activer le son)')
          }
          className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
            soundEnabled
              ? 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              : 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700/70 text-amber-800 dark:text-amber-300'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <span className="truncate">
            {soundEnabled
              ? t('gameControls.soundOn', 'Son')
              : t('gameControls.soundOff', 'Muet')}
          </span>
        </button>

        {/* Theme modal trigger */}
        <button
          type="button"
          onClick={handleOpenTheme}
          title={t(
            'gameControls.themeTooltip',
            'Changer le thème du plateau et des pièces (Chinois, Occidental, Fantaisie, Personnalisé)'
          )}
          className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors group shrink-0"
        >
          <Palette className="w-3.5 h-3.5 shrink-0 text-amber-500 dark:text-amber-400 group-hover:scale-110 transition-transform" />
          <span className="truncate max-w-[150px]">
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

      {/* Live play helpers: Undo & Restart */}
      {isLive && (
        <div className="flex items-center gap-1.5 shrink-0">
          {onUndo && (
            <button
              type="button"
              data-testid="btn-undo-move"
              onClick={onUndo}
              disabled={!canUndo}
              title={t('ui.common.undoTitle')}
              className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-30 disabled:pointer-events-none border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <Undo2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{t('ui.common.undo')}</span>
            </button>
          )}

          {onRestart && (
            <button
              type="button"
              data-testid="btn-restart-game"
              onClick={onRestart}
              title={t('ui.common.restartTitle')}
              className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{t('ui.common.restart')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Composite GameControls (for full backward-compatibility with tests)
// ---------------------------------------------------------------------------

export interface GameControlsProps {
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

/** Groups the game's move navigation and board action controls. */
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
  onOpenThemeSelector,
  onSpeedChange,
  onUndo,
  onRestart,
  canUndo = true,
  isVsAiMode,
  gameMode,
}) => {
  return (
    <div className="flex flex-col gap-2">
      <PlaybackControls
        currentPly={currentPly}
        totalPlies={totalPlies}
        isPlaying={isPlaying}
        onFirst={onFirst}
        onPrev={onPrev}
        onTogglePlay={onTogglePlay}
        onNext={onNext}
        onLast={onLast}
      />
      <BoardToolbar
        isFlipped={isFlipped}
        onFlip={onFlip}
        onOpenThemeSelector={onOpenThemeSelector}
        onSpeedChange={onSpeedChange}
        styleMode={styleMode}
        onUndo={onUndo}
        onRestart={onRestart}
        canUndo={canUndo}
        isVsAiMode={isVsAiMode}
        gameMode={gameMode}
      />
    </div>
  );
};
