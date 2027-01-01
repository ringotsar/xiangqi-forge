/**
 * Groups move playback, navigation, and board-level toolbar controls.
 *
 * @remarks
 * Composite of `PlaybackControls` and `BoardToolbar`, which live in their own
 * files since the split of issue #347 (lot 2); callers of those two surfaces
 * import them from their canonical files, this module keeps only the composite.
 * Actions are delegated to callbacks and to the board command model, so this
 * UI layer does not own replay or board state.
 *
 * @packageDocumentation
 */
import React from 'react';
import type { PieceStyleMode } from './types';
import type { GameMode } from '../game-mode';
import { PlaybackControls } from './PlaybackControls';
import { BoardToolbar } from './BoardToolbar';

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
  playbackSpeed?: number | undefined;
  onSpeedChange?: (ms: number) => void;
  showSpeedSelector?: boolean | undefined;
  onUndo?: (() => void) | undefined;
  onRestart?: (() => void) | undefined;
  canUndo?: boolean | undefined;
  isSoloGame?: boolean | undefined;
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
  playbackSpeed,
  onSpeedChange,
  showSpeedSelector,
  onUndo,
  onRestart,
  canUndo = true,
  isSoloGame,
  gameMode,
}) => {
  const isSpeedVisible = showSpeedSelector ?? (gameMode ? gameMode === 'analysis' : true);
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
        playbackSpeed={playbackSpeed}
        onSpeedChange={onSpeedChange}
        showSpeedSelector={isSpeedVisible}
        gameMode={gameMode}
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
        isSoloGame={isSoloGame}
        gameMode={gameMode}
      />
    </div>
  );
};
