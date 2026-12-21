/**
 * §8 Governance, source-file correspondence, update rules, and parity matrix.
 *
 * @packageDocumentation
 */
import React from 'react';
import { ParitySummaryTable } from '../components/ParitySummaryTable';
import { repoFileUrl } from '../lib/repo-links';

/** Renders §8 and the live App ↔ Charter parity registry table. */
export const GovernanceSection: React.FC = () => (
  <>
    <h2 id="8-gouvernance-correspondance-avec-le-code">
      8. Gouvernance &amp; Correspondance avec le code
    </h2>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Domaine de la charte</th>
            <th>Fichier(s) source(s)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              Polices, <code>&lt;title&gt;</code>, <code>theme-color</code>, script anti-flash
            </td>
            <td>
              <a href={repoFileUrl('index.html')} target="_blank" rel="noreferrer">
                <code>index.html</code>
              </a>
            </td>
          </tr>
          <tr>
            <td>
              Tokens <code>@theme</code>, safe areas, primitives partagées, animations
            </td>
            <td>
              <a href={repoFileUrl('packages/ui/src/styles.css')} target="_blank" rel="noreferrer">
                <code>packages/ui/src/styles.css</code>
              </a>
              ,{' '}
              <a
                href={repoFileUrl('packages/design/src/ui-tokens.ts')}
                target="_blank"
                rel="noreferrer"
              >
                <code>packages/design/src/ui-tokens.ts</code>
              </a>
            </td>
          </tr>
          <tr>
            <td>Logo et favicons</td>
            <td>
              <code>public/logo_circle.svg</code>, <code>public/logo_circle.png</code>,{' '}
              <code>public/favicon.*</code>, <code>public/apple-touch-icon.png</code>
            </td>
          </tr>
          <tr>
            <td>Écran d&apos;accueil de référence</td>
            <td>
              <a
                href={repoFileUrl('src/modules/app-shell/HomeScreen.tsx')}
                target="_blank"
                rel="noreferrer"
              >
                <code>src/modules/app-shell/HomeScreen.tsx</code>
              </a>
            </td>
          </tr>
          <tr>
            <td>Contexte Clair / Sombre</td>
            <td>
              <a
                href={repoFileUrl('src/modules/theme/theme-context.tsx')}
                target="_blank"
                rel="noreferrer"
              >
                <code>src/modules/theme/theme-context.tsx</code>
              </a>
            </td>
          </tr>
          <tr>
            <td>Thèmes plateau &amp; pièces</td>
            <td>
              <a
                href={repoFileUrl('packages/design/src/themes.ts')}
                target="_blank"
                rel="noreferrer"
              >
                <code>packages/design/src/themes.ts</code>
              </a>
            </td>
          </tr>
          <tr>
            <td>Échiquier, calques, coordonnées et flèches</td>
            <td>
              <code>src/modules/board-ui/XiangqiBoard.tsx</code>, <code>BoardHighlights.tsx</code>,{' '}
              <code>BoardCoordinates.tsx</code>, <code>pv-arrow.ts</code>
            </td>
          </tr>
          <tr>
            <td>Validation visuelle mobile</td>
            <td>
              <code>e2e/mobile-visual.spec.ts</code>, <code>e2e/mobile-layout.spec.ts</code>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3 id="regle-de-mise-a-jour">Règle de mise à jour</h3>
    <ol>
      <li>
        Toute évolution de couleur de marque, typographie ou hiérarchie d&apos;écran doit mettre à
        jour <strong>cette application</strong> et les jetons correspondants dans{' '}
        <code>packages/design/src/ui-tokens.ts</code> / <code>packages/ui/src/styles.css</code>.
      </li>
      <li>
        Tout ajout de thème de plateau dans <code>packages/design/src/themes.ts</code> doit garantir
        la lisibilité des sinogrammes à petite taille (mobile <code>320 px</code>) et passer les
        contrôles <code>lint</code>, <code>format:check</code>, <code>test</code> et{' '}
        <code>test:e2e:mobile</code>.
      </li>
      <li>
        Tout code hexadécimal ajouté ou modifié dans la charte garde un échantillon correspondant.
      </li>
      <li>
        <strong>Auto-conformité :</strong> la charte graphique interactive doit elle-même respecter
        toutes ses propres règles (palette, typographie, listes déroulantes, états, cibles tactiles,
        contrastes et accessibilité), vérifiées par <code>e2e/design-system.spec.ts</code>.
      </li>
    </ol>

    <h3 id="gouvernance-divergences">Matrice de parité App ↔ Charte</h3>
    <p>
      Aucun rendu cible validé pour la refonte graphique n&apos;est écrasé par l&apos;implémentation
      actuelle de l&apos;application. Chaque entrée ci-dessous documente son statut réel :{' '}
      <em>Aligné</em> (partagé à l&apos;identique), <em>Partiel</em> (primitive partagée avec écarts
      documentés) ou <em>Cible charte</em> (prototype conservé comme référence de refonte).
    </p>
    <ParitySummaryTable />
  </>
);
