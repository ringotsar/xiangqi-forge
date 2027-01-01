/**
 * Documentation tables of §6.4: layer stacking order, game-layer choices
 * and analysis trajectory aids.
 *
 * @remarks
 * Extracted from `BoardLabSection.tsx` (issue #347, lot 11); markup
 * unchanged, rendered by the section between its heading and the live lab.
 *
 * @packageDocumentation
 */
import React from 'react';
import { HexSwatch } from '../../components/HexSwatch';
import { repoFileUrl } from '../../lib/repo-links';

/** Renders the §6.4 documentation tables (stacking order, game layers, trajectories). */
export const BoardLabDocTables: React.FC = () => (
  <>
    <p>
      L&apos;échiquier cible est présenté ici comme référence de refonte : il consomme{' '}
      <code>@xiangqi-forge/design</code> (<code>BOARD_THEMES</code>, <code>PIECE_THEMES</code>,
      calcul de contraste WCAG) et <code>@xiangqi-forge/core</code> (<code>isMoveLegal</code>), sans
      écraser son rendu par l&apos;ancien{' '}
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
        Une pièce posée ne recouvre jamais une coordonnée ; seule la pièce en cours de glisser peut
        le faire.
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
        <code>5 px</code> à <code>75 %</code>, troisième <code>4 px</code> à <code>60 %</code> (80 %
        de la deuxième).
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
  </>
);
