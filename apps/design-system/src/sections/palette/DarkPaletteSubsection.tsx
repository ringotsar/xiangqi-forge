/**
 * §3.3 Dark mode specification driven by `@xiangqi-forge/design`.
 *
 * @packageDocumentation
 */
import React from 'react';
import { HexSwatch } from '../../components/HexSwatch';
import { repoFileUrl } from '../../lib/repo-links';
import { tokenHex } from './palette-tables';

/** Renders §3.3 covering dark surfaces, dark home screen, and validated dark rules. */
export const DarkPaletteSubsection: React.FC = () => (
  <>
    <h3 id="33-mode-sombre-dark-mode">3.3 Mode Sombre (Dark Mode)</h3>
    <h4>Choix et application du thème — existant</h4>
    <p>
      Le choix de l&apos;apparence propose « Système », « Clair » et « Sombre ». Sans choix
      enregistré, « Système » suit l&apos;apparence de l&apos;appareil et réagit à ses changements ;
      un choix explicite reste en vigueur. Le code de{' '}
      <a href={repoFileUrl('src/modules/theme/theme-context.tsx')} target="_blank" rel="noreferrer">
        <code>theme-context.tsx</code>
      </a>{' '}
      applique la classe <code>.dark</code> et le schéma de couleurs du navigateur à{' '}
      <code>&lt;html&gt;</code> ;{' '}
      <a href={repoFileUrl('index.html')} target="_blank" rel="noreferrer">
        <code>index.html</code>
      </a>{' '}
      prépare l&apos;apparence avant le chargement pour éviter un flash au démarrage.
    </p>
    <p>
      En sombre, <code>&lt;meta name=&quot;theme-color&quot;&gt;</code> vaut{' '}
      <code>
        <HexSwatch hex="#020617" />
      </code>
      , comme le fond général de <code>.app-shell</code> dans <code>index.html</code>. Le bouton de
      thème de cette charte change uniquement l&apos;apparence de la charte ; il ne modifie pas la
      préférence de l&apos;application.
    </p>

    <h4>Surfaces générales — existant</h4>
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
              <code>dark.surface.base</code>
            </td>
            <td>
              <code>
                <HexSwatch hex="#020617" />
              </code>{' '}
              (<code>slate-950</code>)
            </td>
            <td>Fond principal de l&apos;application</td>
          </tr>
          <tr>
            <td>
              <code>dark.surface.card</code>
            </td>
            <td>
              <code>
                <HexSwatch hex={tokenHex('surface.sheet', 'dark')} />
              </code>{' '}
              (<code>slate-900</code>)
            </td>
            <td>Cartes d&apos;actions, modales, tiroirs</td>
          </tr>
          <tr>
            <td>
              <code>dark.surface.elevated</code>
            </td>
            <td>
              <code>
                <HexSwatch hex={tokenHex('surface.card.muted', 'dark')} />
              </code>{' '}
              (<code>slate-800</code>)
            </td>
            <td>Contrôles utilitaires et certains états survolés</td>
          </tr>
          <tr>
            <td>
              <code>dark.border</code>
            </td>
            <td>
              <code>
                <HexSwatch hex="#334155" />
              </code>{' '}
              (<code>slate-700</code>)
            </td>
            <td>Bordures des cartes et boutons</td>
          </tr>
          <tr>
            <td>
              <code>dark.text.primary</code>
            </td>
            <td>
              <code>
                <HexSwatch hex={tokenHex('text.primary', 'dark')} />
              </code>{' '}
              (<code>slate-50</code>)
            </td>
            <td>Titres et libellés principaux</td>
          </tr>
          <tr>
            <td>
              <code>dark.text.secondary</code>
            </td>
            <td>
              <code>
                <HexSwatch hex="#94A3B8" />
              </code>{' '}
              (<code>slate-400</code>)
            </td>
            <td>Descriptions et textes auxiliaires</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h4>Accueil sombre — existant</h4>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Élément</th>
            <th>Apparence en sombre</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Fond de repli</td>
            <td>
              Dégradé de <HexSwatch hex={tokenHex('surface.paper', 'dark')} /> à{' '}
              <HexSwatch hex={tokenHex('surface.paper.end', 'dark')} />, derrière une image sombre
              distincte ; voir <a href="#51-accueil-existant">§5.1</a>.
            </td>
          </tr>
          <tr>
            <td>Texte et décor</td>
            <td>
              Accroche <code>slate-300</code>, losange{' '}
              <HexSwatch hex={tokenHex('brand.accent', 'dark')} /> et filets <code>slate-600</code>.
            </td>
          </tr>
          <tr>
            <td>Action principale</td>
            <td>
              Texte blanc sur le même dégradé rouge que l&apos;accueil clair :{' '}
              <HexSwatch hex={tokenHex('brand.cinnabar.start', 'dark')} /> →{' '}
              <HexSwatch hex={tokenHex('brand.cinnabar', 'dark')} /> →{' '}
              <HexSwatch hex={tokenHex('brand.cinnabar.end', 'dark')} /> ; l&apos;ombre est
              renforcée en sombre.
            </td>
          </tr>
          <tr>
            <td>Cartes secondaires</td>
            <td>
              Fond <HexSwatch hex={tokenHex('surface.card', 'dark')} /> à 90 %, bordure{' '}
              <HexSwatch hex={tokenHex('border.warm', 'dark')} />, fond au survol{' '}
              <HexSwatch hex={tokenHex('surface.card.hover', 'dark')} /> ; titre blanc et
              description <code>slate-300</code>. Pastille claire{' '}
              <HexSwatch hex={tokenHex('surface.badge.warm', 'dark')} /> avec icône sombre.
            </td>
          </tr>
          <tr>
            <td>Bouton « Plus »</td>
            <td>
              Fond <HexSwatch hex={tokenHex('surface.card', 'dark')} /> à 85 %, bordure{' '}
              <HexSwatch hex={tokenHex('border.warm.muted', 'dark')} />, fond au survol{' '}
              <HexSwatch hex={tokenHex('surface.card.muted.hover', 'dark')} />.
            </td>
          </tr>
          <tr>
            <td>Commandes d&apos;en-tête (thème et langue)</td>
            <td>
              Sélecteur de thème : piste <HexSwatch hex="#1D293A" /> bordée{' '}
              <HexSwatch hex="#475569" />, pastille active <HexSwatch hex="#F5EFE4" /> (bordure{' '}
              <HexSwatch hex="#FFFDF9" />) avec icônes <HexSwatch hex="#94A3B8" /> /{' '}
              <HexSwatch hex="#0F172A" /> (
              <a
                href={repoFileUrl('packages/ui/src/SegmentedControl.tsx')}
                target="_blank"
                rel="noreferrer"
              >
                <code>SegmentedControl.tsx</code>
              </a>
              ). Capsule de langue : <HexSwatch hex={tokenHex('surface.card', 'dark')} /> à 90 %,
              bordure <HexSwatch hex={tokenHex('border.warm.strong', 'dark')} />.
            </td>
          </tr>
          <tr>
            <td>Fenêtre « Plus »</td>
            <td>
              Panneau dégradé <a href="#comp-panneau">§6.8</a> avec entrées <code>Button</code> et
              fermeture <code>IconButton</code>. Jetons historiques :{' '}
              <HexSwatch hex={tokenHex('surface.sheet', 'dark')} />, bordure{' '}
              <HexSwatch hex={tokenHex('border.warm', 'dark')} />, élément{' '}
              <HexSwatch hex={tokenHex('surface.sheet.item', 'dark')} /> à 80 %.
            </td>
          </tr>
          <tr>
            <td>
              Bordure de la pastille (<code>border.badge.warm</code>)
            </td>
            <td>
              <HexSwatch hex={tokenHex('border.badge.warm', 'dark')} /> ; pastille claire{' '}
              <HexSwatch hex={tokenHex('surface.badge.warm', 'dark')} /> avec icône sombre.
            </td>
          </tr>
          <tr>
            <td>
              Survol des éléments « Plus » (<code>surface.sheet.item.hover</code>)
            </td>
            <td>
              <HexSwatch hex={tokenHex('surface.sheet.item.hover', 'dark')} />.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <h4>Utiliser le sombre dans une nouvelle maquette — choix validés</h4>
    <ul>
      <li>
        <strong>
          Fond des composants (<code>surface.canvas</code>) :
        </strong>{' '}
        <HexSwatch hex={tokenHex('surface.canvas', 'dark')} /> en sombre (clair :{' '}
        <HexSwatch hex={tokenHex('surface.canvas', 'light')} />
        ).
      </li>
      <li>
        <strong>États et composants :</strong> détaillés dans les{' '}
        <a href="#comp-bouton">fiches composants (§6.6–§6.31)</a> — à commencer par les{' '}
        <a href="#comp-carte">cartes</a> et <a href="#comp-panneau">panneaux de contenu</a> — et les
        règles d&apos;état communes en <a href="#65-etats-des-commandes">§6.5</a>.
      </li>
      <li>
        <strong>Lisibilité :</strong> appliquer les seuils et le contour clavier de{' '}
        <a href="#36-accessibilite-contraste">§3.6</a>.
      </li>
      <li>
        <strong>Plateau et pièces :</strong> indépendants du thème de l&apos;interface (
        <a href="#64-echiquier-et-calques">§6.4</a>).
      </li>
    </ul>
  </>
);
