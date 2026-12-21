/**
 * Control cards for the target interactive board lab (`§6.4 #echiquier`):
 * theme selectors (`@xiangqi-forge/ui Select`), casing toggle, scenarios, and
 * layer contrast tables.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Select } from '@xiangqi-forge/ui';
import type { BoardTheme, PieceTheme } from '@xiangqi-forge/design';
import { BoardLabContrastTable } from './BoardLabContrastTable';
import {
  ANALYSIS_LAYERS,
  BOARD_THEME_LIST,
  GAME_LAYERS,
  PIECE_THEME_LIST,
  SCENARIO_OPTIONS,
  type BoardLabState,
  type BoardScenarioKey,
  type HighlightSource,
  type LayerKey,
} from './board-lab-data';

const BOARD_THEME_OPTIONS = BOARD_THEME_LIST.map((theme) => ({
  value: theme.id,
  label: theme.name,
}));

const PIECE_THEME_OPTIONS = PIECE_THEME_LIST.map((theme) => ({
  value: theme.id,
  label: theme.name,
}));

const HIGHLIGHT_SOURCE_OPTIONS: readonly {
  readonly value: HighlightSource;
  readonly label: string;
}[] = [
  { value: 'code', label: 'Système de design (couleurs fixes)' },
  { value: 'theme', label: 'Essai : couleurs des champs themes.ts du plateau actif' },
];

/** Props accepted by {@link BoardLabControls}. */
export interface BoardLabControlsProps {
  readonly boardTheme: BoardTheme;
  readonly pieceTheme: PieceTheme;
  readonly hlSource: HighlightSource;
  readonly useCasing: boolean;
  readonly activeScenario: BoardScenarioKey | null;
  readonly state: BoardLabState;
  readonly onBoardThemeChange: (id: string) => void;
  readonly onPieceThemeChange: (id: string) => void;
  readonly onHlSourceChange: (source: HighlightSource) => void;
  readonly onUseCasingChange: (value: boolean) => void;
  readonly onScenarioSelect: (scenario: BoardScenarioKey) => void;
  readonly onToggleLayer: (key: LayerKey, on: boolean) => void;
  readonly onLayerColorChange: (key: LayerKey, color: string) => void;
  readonly onLayerAlphaChange: (key: LayerKey, alpha: number) => void;
}

/** Right-column control panel for `#echiquier`. */
export const BoardLabControls: React.FC<BoardLabControlsProps> = ({
  boardTheme,
  pieceTheme,
  hlSource,
  useCasing,
  activeScenario,
  state,
  onBoardThemeChange,
  onPieceThemeChange,
  onHlSourceChange,
  onUseCasingChange,
  onScenarioSelect,
  onToggleLayer,
  onLayerColorChange,
  onLayerAlphaChange,
}) => (
  <div className="board-lab-controls">
    <div className="board-lab-card">
      <h5>Thèmes et lisibilité</h5>
      <div className="board-lab-row">
        <div id="board-lab-board-theme" data-value={boardTheme.id}>
          <span id="board-lab-board-theme-label">Thème de plateau</span>
          <div className="board-lab-dropdown">
            <Select
              options={BOARD_THEME_OPTIONS}
              value={boardTheme.id}
              onValueChange={onBoardThemeChange}
              aria-labelledby="board-lab-board-theme-label"
            />
          </div>
        </div>
        <div id="board-lab-piece-theme" data-value={pieceTheme.id}>
          <span id="board-lab-piece-theme-label">Thème de pièces</span>
          <div className="board-lab-dropdown">
            <Select
              options={PIECE_THEME_OPTIONS}
              value={pieceTheme.id}
              onValueChange={onPieceThemeChange}
              aria-labelledby="board-lab-piece-theme-label"
            />
          </div>
        </div>
      </div>
      <div id="board-lab-hl-source" data-value={hlSource}>
        <span id="board-lab-hl-source-label">Source des calques de jeu</span>
        <div className="board-lab-dropdown">
          <Select<HighlightSource>
            options={HIGHLIGHT_SOURCE_OPTIONS}
            value={hlSource}
            onValueChange={onHlSourceChange}
            aria-labelledby="board-lab-hl-source-label"
          />
        </div>
      </div>
      <label className="board-lab-check">
        <input
          type="checkbox"
          id="board-lab-arrow-casing"
          checked={useCasing}
          onChange={(event) => onUseCasingChange(event.target.checked)}
        />
        <span>Contour de lisibilité sous les flèches (adapté au fond clair ou sombre)</span>
      </label>
    </div>

    <div className="board-lab-card">
      <h5>Scénarios d&apos;aides d&apos;analyse</h5>
      <div className="status-tools" id="board-lab-scenarios">
        {SCENARIO_OPTIONS.map((scenario) => (
          <button
            key={scenario.key}
            type="button"
            className="state-chip"
            data-board-scenario={scenario.key}
            aria-pressed={activeScenario === scenario.key}
            onClick={() => onScenarioSelect(scenario.key)}
          >
            {scenario.label}
          </button>
        ))}
      </div>
    </div>

    <div className="board-lab-card">
      <h5>Aides visuelles d&apos;analyse (existant + feuille de route)</h5>
      <BoardLabContrastTable
        tbodyId="board-lab-analysis-layers"
        headingLabel="Aide"
        layers={ANALYSIS_LAYERS}
        state={state}
        boardBg={boardTheme.boardBg}
        useCasing={useCasing}
        onToggle={onToggleLayer}
        onColorChange={onLayerColorChange}
        onAlphaChange={onLayerAlphaChange}
      />
      <p className="small">
        Seuil WCAG indicatif : <strong>3,0 : 1</strong> pour un élément graphique sur le fond du
        plateau.
      </p>
    </div>

    <div className="board-lab-card">
      <h5>
        Calques de jeu (<code>BoardHighlights.tsx</code>)
      </h5>
      <BoardLabContrastTable
        tbodyId="board-lab-game-layers"
        headingLabel="Calque"
        layers={GAME_LAYERS}
        state={state}
        boardBg={boardTheme.boardBg}
        useCasing={useCasing}
        onToggle={onToggleLayer}
        onColorChange={onLayerColorChange}
        onAlphaChange={onLayerAlphaChange}
      />
    </div>
  </div>
);
