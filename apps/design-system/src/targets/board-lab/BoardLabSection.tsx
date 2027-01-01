/**
 * `§6.4` documentation tables and live interactive `#echiquier` target lab.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import {
  BOARD_THEMES,
  PIECE_THEMES,
  type BoardTheme,
  type PieceTheme,
} from '@xiangqi-forge/design';
import { Button } from '@xiangqi-forge/ui';
import { HexSwatch } from '../../components/HexSwatch';
import { ParityBadge } from '../../components/ParityBadge';
import { parityStatusForId } from '../../content/parity-registry';
import { BoardLabControls } from './BoardLabControls';
import { BoardLabDocTables } from './BoardLabDocTables';
import { BoardLabSvg } from './BoardLabSvg';
import {
  ANALYSIS_LAYERS,
  DEFAULT_BOARD_THEME,
  DEFAULT_LAB_STATE,
  DEFAULT_PIECE_THEME,
  PIECES_START,
  SCENARIO_OPTIONS,
  applyHighlightSource,
  findCoordinateOverlaps,
  type BoardLabState,
  type BoardScenarioKey,
  type HighlightSource,
  type LabPiece,
  type LayerKey,
} from './board-lab-data';

const ANALYSIS_LAYER_KEYS: ReadonlySet<LayerKey> = new Set(
  ANALYSIS_LAYERS.map((layer) => layer.key),
);

/** Complete §6.4 section hosting the preserved target interactive board lab. */
export const BoardLabSection: React.FC = () => {
  const [state, setState] = useState<BoardLabState>(DEFAULT_LAB_STATE);
  const [pieces, setPieces] = useState<readonly LabPiece[]>(PIECES_START);
  const [boardTheme, setBoardTheme] = useState<BoardTheme>(DEFAULT_BOARD_THEME);
  const [pieceTheme, setPieceTheme] = useState<PieceTheme>(DEFAULT_PIECE_THEME);
  const [hlSource, setHlSource] = useState<HighlightSource>('code');
  const [useCasing, setUseCasing] = useState<boolean>(true);
  const [activeScenario, setActiveScenario] = useState<BoardScenarioKey | null>('all');

  const overlaps = findCoordinateOverlaps(pieces);

  const handleBoardThemeChange = (id: string): void => {
    const next = BOARD_THEMES[id] ?? DEFAULT_BOARD_THEME;
    setBoardTheme(next);
    setState((prev) => applyHighlightSource(prev, hlSource, next));
  };

  const handlePieceThemeChange = (id: string): void => {
    setPieceTheme(PIECE_THEMES[id] ?? DEFAULT_PIECE_THEME);
  };

  const handleHlSourceChange = (source: HighlightSource): void => {
    setHlSource(source);
    setState((prev) => applyHighlightSource(prev, source, boardTheme));
  };

  const handleScenarioSelect = (scenario: BoardScenarioKey): void => {
    const preset = SCENARIO_OPTIONS.find((item) => item.key === scenario);
    const active = new Set(preset?.activeLayers ?? []);
    setActiveScenario(scenario);
    setState((prev) => {
      const next = { ...prev };
      for (const layer of ANALYSIS_LAYERS) {
        next[layer.key] = { ...prev[layer.key], on: active.has(layer.key) };
      }
      return next;
    });
  };

  const handleToggleLayer = (key: LayerKey, on: boolean): void => {
    if (ANALYSIS_LAYER_KEYS.has(key)) {
      setActiveScenario(null);
    }
    setState((prev) => ({ ...prev, [key]: { ...prev[key], on } }));
  };

  const handleLayerColorChange = (key: LayerKey, color: string): void => {
    setState((prev) => {
      if (key === 'bestMove' || key === 'multiPv') {
        return {
          ...prev,
          bestMove: { ...prev.bestMove, color },
          multiPv: { ...prev.multiPv, color },
        };
      }
      return { ...prev, [key]: { ...prev[key], color } };
    });
  };

  const handleLayerAlphaChange = (key: LayerKey, alpha: number): void => {
    setState((prev) => ({ ...prev, [key]: { ...prev[key], alpha } }));
  };

  const handleMovePiece = (pieceId: string, col: number, row: number): void => {
    setPieces((prev) =>
      prev
        .filter((p) => p.id === pieceId || p.c !== col || p.r !== row)
        .map((p) => (p.id === pieceId ? { ...p, c: col, r: row } : p)),
    );
  };

  const handleResetAll = (): void => {
    setState(DEFAULT_LAB_STATE);
    setPieces(PIECES_START);
    setBoardTheme(DEFAULT_BOARD_THEME);
    setPieceTheme(DEFAULT_PIECE_THEME);
    setHlSource('code');
    setUseCasing(true);
    setActiveScenario('all');
  };

  return (
    <>
      <h3 id="64-echiquier-et-calques">
        6.4 Échiquier et calques — existant, choix validés et feuille de route{' '}
        <ParityBadge status={parityStatusForId('echiquier')} />
      </h3>
      <BoardLabDocTables />

      <section id="echiquier" className="example">
        <h4>Aperçu vivant : échiquier, thèmes, contraste et aides d&apos;analyse</h4>
        <p className="small">
          Changez le thème de plateau ou de pièces, activez chaque calque ou aide d&apos;analyse,
          ajustez les couleurs et opacités, ou faites glisser une pièce pour vérifier le contraste
          et la règle des coordonnées. Les règles de <code>@xiangqi-forge/core</code> déterminent
          les coups légaux ; les deux couleurs restent déplaçables sans alternance des tours.
        </p>
        <div className="board-lab-grid">
          <div className="board-lab-stage">
            <BoardLabSvg
              pieces={pieces}
              boardTheme={boardTheme}
              pieceTheme={pieceTheme}
              state={state}
              useCasing={useCasing}
              onMovePiece={handleMovePiece}
            />
            <p className="small" id="board-lab-bg-info">
              Fond mesuré :{' '}
              <code>
                <HexSwatch hex={boardTheme.boardBg.toUpperCase()} />
              </code>{' '}
              ({boardTheme.name}) · opacité{useCasing ? ' et contour de lisibilité' : ''} pris en
              compte.
            </p>
            <p id="board-lab-overlap" className={overlaps.length > 0 ? 'overlap-ko' : 'overlap-ok'}>
              {overlaps.length > 0
                ? `Recouvrement : ${overlaps.join(', ')}`
                : 'Aucune pièce posée ne recouvre une coordonnée.'}
            </p>
            <div className="buttons">
              <Button variant="secondary" id="board-lab-reset-all" onClick={handleResetAll}>
                Tout remettre à zéro
              </Button>
              <Button
                variant="discreet"
                id="board-lab-reset-pieces"
                onClick={() => setPieces(PIECES_START)}
              >
                Replacer les pièces
              </Button>
            </div>
          </div>

          <BoardLabControls
            boardTheme={boardTheme}
            pieceTheme={pieceTheme}
            hlSource={hlSource}
            useCasing={useCasing}
            activeScenario={activeScenario}
            state={state}
            onBoardThemeChange={handleBoardThemeChange}
            onPieceThemeChange={handlePieceThemeChange}
            onHlSourceChange={handleHlSourceChange}
            onUseCasingChange={setUseCasing}
            onScenarioSelect={handleScenarioSelect}
            onToggleLayer={handleToggleLayer}
            onLayerColorChange={handleLayerColorChange}
            onLayerAlphaChange={handleLayerAlphaChange}
          />
        </div>
      </section>
    </>
  );
};
