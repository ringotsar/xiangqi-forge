/**
 * Data-driven light surfaces colour table for §3.2, powered by `@xiangqi-forge/design`.
 *
 * @remarks
 * Extracted from `palette-tables.tsx` (issue #347, lot 11); markup unchanged.
 *
 * @packageDocumentation
 */
import React from 'react';
import { HexSwatch } from '../../components/HexSwatch';
import { tokenHex } from './palette-tables';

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
