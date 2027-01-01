/**
 * Data-driven board palette (§3.4) and usage pairs (§3.5) colour tables, powered by `@xiangqi-forge/design`.
 *
 * @remarks
 * Extracted from `palette-tables.tsx` (issue #347, lot 11); markup unchanged.
 *
 * @packageDocumentation
 */
import React from 'react';
import { HexSwatch } from '../../components/HexSwatch';
import { BOARD_DEFAULT_PALETTE, tokenHex } from './palette-tables';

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
