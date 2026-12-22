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
import { repoFileUrl } from '../../lib/repo-links';
import { BoardLabControls } from './BoardLabControls';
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
      <p>
        L&apos;échiquier cible est présenté ici comme référence de refonte : il consomme{' '}
        <code>@xiangqi-forge/design</code> (<code>BOARD_THEMES</code>, <code>PIECE_THEMES</code>,
        calcul de contraste WCAG) et <code>@xiangqi-forge/core</code> (<code>isMoveLegal</code>),
        sans écraser son rendu par l&apos;ancien{' '}
        <a
          href={repoFileUrl('src/modules/board-ui/XiangqiBoard.tsx')}
          target="_blank"
          rel="noreferrer"
        >
          <code>XiangqiBoard.tsx</code>
        </a>
        . Géométrie : marge <code>68 px</code>, pas <code>56 px</code>, rayon de pièce{' '}
        <code>24 px</code>, coordonnées à <code>y = 35 px</code> (haut) et <code>y = 611 px</code>{' '}
        (bas).
      </p>

      <h4>Ordre d&apos;empilement des calques — choix validé</h4>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Niveau (bas → haut)</th>
              <th>Calque</th>
              <th>Rôle</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td>Fond, grille, rivière et palais</td>
              <td>Plateau thématisé sans état de partie</td>
              <td>
                <code>BoardGrid.tsx</code>
              </td>
            </tr>
            <tr>
              <td>2</td>
              <td>Surlignages de jeu et flèches d&apos;analyse</td>
              <td>Dernier coup, aura d&apos;échec, sélection, coups légaux, flèches</td>
              <td>
                <code>BoardHighlights.tsx</code>, <code>pv-arrow.ts</code>
              </td>
            </tr>
            <tr>
              <td>3</td>
              <td>Zones tactiles d&apos;intersection</td>
              <td>Cibles transparentes de clic et de toucher</td>
              <td>
                <code>XiangqiBoard.tsx</code>
              </td>
            </tr>
            <tr>
              <td>4</td>
              <td>Pièces posées</td>
              <td>Disques et caractères / pictogrammes thématisés</td>
              <td>
                <code>PieceView.tsx</code>, <code>PieceArtwork.tsx</code>
              </td>
            </tr>
            <tr>
              <td>5</td>
              <td>Pastilles d&apos;analyse et coordonnées</td>
              <td>Repères de colonnes et badges ponctuels</td>
              <td>
                <code>BoardCoordinates.tsx</code>
              </td>
            </tr>
            <tr>
              <td>6</td>
              <td>Glisser-déposer actif</td>
              <td>Aperçu magnétique et pièce flottante en cours de déplacement</td>
              <td>
                <code>XiangqiBoard.tsx</code>, <code>useBoardDrag.ts</code>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        <strong>Règle des coordonnées — choix validé :</strong>{' '}
        <em>
          Une pièce posée ne recouvre jamais une coordonnée ; seule la pièce en cours de glisser
          peut le faire.
        </em>
      </p>

      <h4>Calques de jeu — choix du système de design</h4>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Calque de jeu</th>
              <th>Statut</th>
              <th>Couleur</th>
              <th>Forme</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Dernier coup — départ</td>
              <td>Validé, à appliquer</td>
              <td>
                <code>
                  <HexSwatch hex="#007F9A" />
                </code>{' '}
                (contour et fond 12 %)
              </td>
              <td>Copie de la pièce à 35 %, cercle pointillé (4 3), rayon R + 1</td>
            </tr>
            <tr>
              <td>Dernier coup — arrivée</td>
              <td>Validé, à appliquer</td>
              <td>
                <code>
                  <HexSwatch hex="#10B981" />
                </code>
              </td>
              <td>Anneau plein rayon R + 1, halo à 25 % rayon R + 3</td>
            </tr>
            <tr>
              <td>Dernier coup — arrivée (capture)</td>
              <td>Validé, à appliquer</td>
              <td>
                <code>
                  <HexSwatch hex="#F59E0B" />
                </code>
              </td>
              <td>Anneau plein, halo à 28 %, quatre éclats arrondis (±28°)</td>
            </tr>
            <tr>
              <td>Trajet du dernier coup</td>
              <td>Validé, à appliquer</td>
              <td>
                <code>
                  <HexSwatch hex="#FFF9E6" />
                </code>{' '}
                /{' '}
                <code>
                  <HexSwatch hex="#007F9A" />
                </code>
              </td>
              <td>Points bordés et pointe triangulaire à l&apos;arrivée</td>
            </tr>
            <tr>
              <td>Aura d&apos;échec (général)</td>
              <td>Existant</td>
              <td>
                <code>
                  <HexSwatch hex="#EF4444" />
                </code>{' '}
                (fond 35 %)
              </td>
              <td>Double anneau plein autour du général</td>
            </tr>
            <tr>
              <td>Pièce sélectionnée</td>
              <td>Validé, à appliquer</td>
              <td>
                <code>
                  <HexSwatch hex="#334155" />
                </code>{' '}
                /{' '}
                <code>
                  <HexSwatch hex="#FFF9E6" />
                </code>
              </td>
              <td>Anneau plein bordé de clair, rayon R + 8</td>
            </tr>
            <tr>
              <td>Coup légal — case vide</td>
              <td>Existant</td>
              <td>
                <code>
                  <HexSwatch hex="#0284C7" />
                </code>{' '}
                (fond 25 %)
              </td>
              <td>Pastille pointillée (3 3), rayon 12 px</td>
            </tr>
            <tr>
              <td>Coup légal — capture</td>
              <td>Existant</td>
              <td>
                <code>
                  <HexSwatch hex="#EF4444" />
                </code>{' '}
                (fond 20 %)
              </td>
              <td>Cercle plein, rayon R + 4</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h4>Trajectoires et aides visuelles d&apos;analyse — existant et feuille de route</h4>
      <ul>
        <li>
          <strong>Meilleur coup (variante principale)</strong> : trait plein <code>6 px</code>,{' '}
          <code>
            <HexSwatch hex="#06B6D4" />
          </code>{' '}
          à <code>90 %</code>, pastille <code>1</code>.
        </li>
        <li>
          <strong>Variantes secondaires Multi-PV</strong> : même couleur sans numéro ; deuxième{' '}
          <code>5 px</code> à <code>75 %</code>, troisième <code>4 px</code> à <code>60 %</code> (80
          % de la deuxième).
        </li>
        <li>
          <strong>Flèche de menace adverse</strong> :{' '}
          <code>
            <HexSwatch hex="#E11D48" />
          </code>
          , tirets <code>10 7</code>, pointe en chevron ouvert.
        </li>
        <li>
          <strong>Réponse attendue</strong> : double flèche <code>1</code> → <code>2</code> en{' '}
          <code>
            <HexSwatch hex="#8B5CF6" />
          </code>
          .
        </li>
        <li>
          <strong>Suite d&apos;ouverture</strong> :{' '}
          <code>
            <HexSwatch hex="#059669" />
          </code>
          , épaisseur et opacité proportionnelles à la fréquence.
        </li>
        <li>
          <strong>Pièces menacées / en prise</strong> : anneau pointillé{' '}
          <code>
            <HexSwatch hex="#F97316" />
          </code>{' '}
          et réticule de cible.
        </li>
      </ul>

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
