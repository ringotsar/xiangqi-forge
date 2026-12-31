/**
 * §3.5 Danger/success semantic tokens (PMB-05) driven by @xiangqi-forge/design.
 *
 * @packageDocumentation
 */
import React from 'react';
import { HexSwatch } from '../../components/HexSwatch';
import { tokenHex } from './palette-tables';

/** One danger/success token row: light value, then dark value in the usage cell. */
interface StateTokenRow {
  token: Parameters<typeof tokenHex>[0];
  usage: string;
}

const STATE_TOKEN_ROWS: readonly StateTokenRow[] = [
  {
    token: 'surface.danger',
    usage:
      "Fond des états danger (variante danger du bouton, alertes d'erreur) ; survol : surface.danger.hover ; variable CSS --color-surface-danger.",
  },
  {
    token: 'surface.danger.hover',
    usage: 'Fond au survol des surfaces danger ; variable CSS --color-surface-danger-hover.',
  },
  {
    token: 'surface.success',
    usage:
      'Fond des confirmations (alertes de succès, nulle réclamable) ; survol : surface.success.hover ; variable CSS --color-surface-success.',
  },
  {
    token: 'surface.success.hover',
    usage: 'Fond au survol des surfaces succès ; variable CSS --color-surface-success-hover.',
  },
  {
    token: 'border.danger',
    usage: 'Bordure des surfaces danger ; variable CSS --color-border-danger.',
  },
  {
    token: 'border.success',
    usage: 'Bordure des surfaces succès ; variable CSS --color-border-success.',
  },
  {
    token: 'text.danger',
    usage: 'Texte danger sur surface.danger ; variable CSS --color-text-danger.',
  },
  {
    token: 'text.success',
    usage: 'Texte succès sur surface.success ; variable CSS --color-text-success.',
  },
  {
    token: 'text.badge.warm',
    usage:
      'Texte du badge chaud sur surface.badge.warm, sombre dans les deux apparences (la surface reste crème) ; variable CSS --color-text-badge-warm.',
  },
];

/** §3.5 Danger/success state tokens, light and dark values side by side. */
export const StateTokensTable: React.FC = () => (
  <div className="table-scroll">
    <table>
      <thead>
        <tr>
          <th>Token sémantique</th>
          <th>Valeur (clair)</th>
          <th>Usage (clair / sombre)</th>
        </tr>
      </thead>
      <tbody>
        {STATE_TOKEN_ROWS.map((row) => (
          <tr key={row.token}>
            <td>
              <code>{row.token}</code>
            </td>
            <td>
              <code>
                <HexSwatch hex={tokenHex(row.token, 'light')} />
              </code>
            </td>
            <td>
              {row.usage} Sombre : <HexSwatch hex={tokenHex(row.token, 'dark')} />.
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
