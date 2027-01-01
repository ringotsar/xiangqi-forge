/**
 * Data-driven colour tables for §3.1, §3.2, §3.4, and §3.5 powered by `@xiangqi-forge/design`.
 *
 * @remarks
 * §3.2 lives in `palette-surfaces-table.tsx` and §3.4/§3.5 in
 * `palette-board-usage-tables.tsx` (issue #347, lot 11); this file keeps
 * the shared `tokenHex`/`BOARD_DEFAULT_PALETTE` data and the §3.1 table.
 *
 * @packageDocumentation
 */
import React from 'react';
import { UI_INTERFACE_TOKEN_MAP } from '@xiangqi-forge/design';
import { HexSwatch } from '../../components/HexSwatch';

/** Helper returning the uppercase hex string of a semantic token for the requested appearance. */
export const tokenHex = (
  name: keyof typeof UI_INTERFACE_TOKEN_MAP,
  appearance: 'light' | 'dark',
): string => UI_INTERFACE_TOKEN_MAP[name][appearance].toUpperCase();

/** Default board palette tokens matching `@theme --color-xiangqi-*` in `packages/ui/src/styles.css`. */
export const BOARD_DEFAULT_PALETTE: readonly {
  readonly variable: `--color-xiangqi-${string}`;
  readonly hex: string;
  readonly label: string;
}[] = [
  { variable: '--color-xiangqi-board', hex: '#E8C287', label: 'Fond bois classique du plateau' },
  { variable: '--color-xiangqi-board-border', hex: '#8C501E', label: 'Bordure du plateau' },
  {
    variable: '--color-xiangqi-board-line',
    hex: '#6B3A11',
    label: 'Lignes de la grille et rivière',
  },
  { variable: '--color-xiangqi-palace', hex: '#7E4215', label: 'Diagonales des palais' },
  { variable: '--color-xiangqi-red-piece', hex: '#C0262D', label: 'Pièces rouges' },
  { variable: '--color-xiangqi-black-piece', hex: '#1E293B', label: 'Pièces noires' },
  { variable: '--color-xiangqi-wood-light', hex: '#F4EDE2', label: 'Reflet bois clair' },
  { variable: '--color-xiangqi-wood-dark', hex: '#2A1A0F', label: 'Ombre bois foncé' },
] as const;

/** §3.1 Brand and accentuation table. */
export const BrandColorsTable: React.FC = () => (
  <div className="table-scroll">
    <table>
      <thead>
        <tr>
          <th>Token sémantique</th>
          <th>Valeur Hex</th>
          <th>Usage</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <code>brand.cinnabar</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('brand.cinnabar', 'light')} />
            </code>
          </td>
          <td>
            Losange et points du nom de marque ; étape centrale du dégradé de l&apos;action
            principale
          </td>
        </tr>
        <tr>
          <td>Croissant du médaillon</td>
          <td>
            <code>
              <HexSwatch hex="#C6020B" />
            </code>
          </td>
          <td>Arc rouge du symbole ; ne pas le confondre avec l&apos;accent des commandes</td>
        </tr>
        <tr>
          <td>
            <code>brand.cinnabar.start</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('brand.cinnabar.start', 'light')} />
            </code>
          </td>
          <td>
            Début de dégradé du CTA principal (<code>Jouer vs Robot</code>)
          </td>
        </tr>
        <tr>
          <td>
            <code>brand.cinnabar.end</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('brand.cinnabar.end', 'light')} />
            </code>
          </td>
          <td>Fin du dégradé de l&apos;action principale</td>
        </tr>
        <tr>
          <td>
            <code>brand.highlight</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('brand.highlight', 'light')} />
            </code>
          </td>
          <td>Début du dégradé de l&apos;action principale au survol</td>
        </tr>
        <tr>
          <td>
            <code>brand.ink</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('brand.ink', 'light')} />
            </code>
          </td>
          <td>Nom de marque et textes principaux de l&apos;accueil clair</td>
        </tr>
        <tr>
          <td>Encre du médaillon</td>
          <td>
            <code>
              <HexSwatch hex="#0F0D0E" />
            </code>
          </td>
          <td>Silhouette du cavalier ; distincte de l&apos;encre du texte</td>
        </tr>
      </tbody>
    </table>
  </div>
);
