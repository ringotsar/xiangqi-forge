/**
 * Data-driven colour tables for §3.1, §3.2, §3.4, and §3.5 powered by `@xiangqi-forge/design`.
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

/** §3.2 Light mode warm surfaces and neutral tokens table. */
export const LightSurfacesTable: React.FC = () => (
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
            <code>surface.canvas</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('surface.canvas', 'light')} />
            </code>
          </td>
          <td>
            Fond sur lequel sont dessinés les composants (clair :{' '}
            <HexSwatch hex={tokenHex('surface.canvas', 'light')} />, sombre :{' '}
            <HexSwatch hex={tokenHex('surface.canvas', 'dark')} /> ; variable CSS{' '}
            <code>--color-surface-canvas</code>)
          </td>
        </tr>
        <tr>
          <td>
            <code>surface.paper</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('surface.paper', 'light')} />
            </code>{' '}
            →{' '}
            <code>
              <HexSwatch hex={tokenHex('surface.paper.end', 'light')} />
            </code>
          </td>
          <td>Fond général parchemin / papier de riz (dégradé subtil)</td>
        </tr>
        <tr>
          <td>
            <code>surface.card</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('surface.card', 'light')} />
            </code>{' '}
            à 95 %
          </td>
          <td>
            Cartes d&apos;actions secondaires et capsule de langue ;{' '}
            <code>
              <HexSwatch hex={tokenHex('surface.card.hover', 'light')} />
            </code>{' '}
            au survol ; pastille active du sélecteur segmenté de thème (sur piste{' '}
            <code>
              <HexSwatch hex={tokenHex('surface.paper.end', 'light')} />
            </code>
            )
          </td>
        </tr>
        <tr>
          <td>
            <code>surface.card.muted</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('surface.card.muted', 'light')} />
            </code>{' '}
            à 90 %
          </td>
          <td>
            Bouton tertiaire (<code>••• Plus</code>)
          </td>
        </tr>
        <tr>
          <td>
            <code>surface.card.muted.hover</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('surface.card.muted.hover', 'light')} />
            </code>
          </td>
          <td>
            Fond au survol du bouton tertiaire (<code>••• Plus</code>)
          </td>
        </tr>
        <tr>
          <td>
            <code>surface.badge.warm</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('surface.badge.warm', 'light')} />
            </code>
          </td>
          <td>Pastille circulaire des icônes des cartes secondaires</td>
        </tr>
        <tr>
          <td>
            <code>border.warm</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('border.warm', 'light')} />
            </code>
          </td>
          <td>
            Bordures fines des cartes secondaires et des capsules (<code>1 px</code>)
          </td>
        </tr>
        <tr>
          <td>
            <code>border.warm.muted</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('border.warm.muted', 'light')} />
            </code>
          </td>
          <td>
            Bordure du bouton <code>Plus</code> (<code>1 px</code>)
          </td>
        </tr>
        <tr>
          <td>
            <code>border.badge.warm</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('border.badge.warm', 'light')} />
            </code>
          </td>
          <td>Bordure de la pastille d&apos;icône des cartes secondaires</td>
        </tr>
        <tr>
          <td>
            <code>text.primary</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('text.primary', 'light')} />
            </code>
          </td>
          <td>Titres de cartes, nom de l&apos;application</td>
        </tr>
        <tr>
          <td>
            <code>text.secondary</code>
          </td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('text.secondary', 'light')} />
            </code>
          </td>
          <td>Descriptions des cartes secondaires</td>
        </tr>
        <tr>
          <td>Accroche</td>
          <td>
            <code>
              <HexSwatch hex={tokenHex('text.accroche', 'light')} />
            </code>
          </td>
          <td>Texte sous le nom de marque</td>
        </tr>
      </tbody>
    </table>
  </div>
);

/** §3.4 Default board CSS `@theme` palette table. */
export const BoardPaletteTable: React.FC = () => (
  <div className="table-scroll">
    <table>
      <thead>
        <tr>
          <th>Variable CSS</th>
          <th>Valeur Hex</th>
          <th>Élément</th>
        </tr>
      </thead>
      <tbody>
        {BOARD_DEFAULT_PALETTE.map((entry) => (
          <tr key={entry.variable}>
            <td>
              <code>{entry.variable}</code>
            </td>
            <td>
              <code>
                <HexSwatch hex={entry.hex} />
              </code>
            </td>
            <td>{entry.label}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const HexPair: React.FC<{ readonly fg: string; readonly bg: string }> = ({ fg, bg }) => (
  <>
    <code>
      <HexSwatch hex={fg} />
    </code>{' '}
    /{' '}
    <code>
      <HexSwatch hex={bg} />
    </code>
  </>
);

/** §3.5 Usage-based foreground/background pairs for new mockups. */
export const UsagePaletteTable: React.FC = () => (
  <div className="table-scroll">
    <table>
      <thead>
        <tr>
          <th>Usage</th>
          <th>Clair : texte / fond</th>
          <th>Sombre : texte / fond</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Texte principal sur surface</td>
          <td>
            <HexPair
              fg={tokenHex('text.primary', 'light')}
              bg={tokenHex('surface.card', 'light')}
            />
          </td>
          <td>
            <HexPair fg={tokenHex('text.primary', 'dark')} bg={tokenHex('surface.card', 'dark')} />
          </td>
        </tr>
        <tr>
          <td>Texte secondaire sur surface</td>
          <td>
            <HexPair
              fg={tokenHex('text.secondary', 'light')}
              bg={tokenHex('surface.card', 'light')}
            />
          </td>
          <td>
            <HexPair
              fg={tokenHex('text.secondary', 'dark')}
              bg={tokenHex('surface.card', 'dark')}
            />
          </td>
        </tr>
        <tr>
          <td>Action principale, au repos</td>
          <td>
            <code>
              <HexSwatch hex="#FFFFFF" />
            </code>{' '}
            / dégradé{' '}
            <code>
              <HexSwatch hex={tokenHex('brand.cinnabar.start', 'light')} />
            </code>{' '}
            →{' '}
            <code>
              <HexSwatch hex={tokenHex('brand.cinnabar', 'light')} />
            </code>{' '}
            →{' '}
            <code>
              <HexSwatch hex={tokenHex('brand.cinnabar.end', 'light')} />
            </code>
          </td>
          <td>Même dégradé et texte blanc</td>
        </tr>
        <tr>
          <td>Action secondaire, au repos</td>
          <td>
            <HexPair
              fg={tokenHex('text.primary', 'light')}
              bg={tokenHex('surface.card', 'light')}
            />
          </td>
          <td>
            <HexPair fg={tokenHex('text.primary', 'dark')} bg={tokenHex('surface.card', 'dark')} />
          </td>
        </tr>
        <tr>
          <td>Action discrète ou indisponible</td>
          <td>
            <HexPair
              fg={tokenHex('text.secondary', 'light')}
              bg={tokenHex('surface.card.muted', 'light')}
            />
          </td>
          <td>
            <HexPair
              fg={tokenHex('text.secondary', 'dark')}
              bg={tokenHex('surface.card.muted', 'dark')}
            />
          </td>
        </tr>
        <tr>
          <td>Erreur, sur surface</td>
          <td>
            <HexPair fg={tokenHex('focus.ring', 'light')} bg={tokenHex('surface.card', 'light')} />
          </td>
          <td>
            <HexPair fg={tokenHex('focus.ring', 'dark')} bg={tokenHex('surface.card', 'dark')} />
          </td>
        </tr>
        <tr>
          <td>Confirmation, sur surface</td>
          <td>
            <HexPair fg="#166534" bg={tokenHex('surface.card', 'light')} />
          </td>
          <td>
            <HexPair
              fg={tokenHex('text.secondary', 'dark')}
              bg={tokenHex('surface.card', 'dark')}
            />
            , accompagnée d&apos;une icône et d&apos;un texte
          </td>
        </tr>
      </tbody>
    </table>
  </div>
);
