/**
 * §7 Responsive layout, spacing scale, motion design, and interactive previews.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { ComparisonsLab } from './ComparisonsLab';
import { LayoutMotionAnimations } from './LayoutMotionAnimations';

const SPACING_SCALE = [
  { px: 4, usage: 'valeur et unité' },
  { px: 8, usage: 'libellé et champ' },
  { px: 12, usage: 'icône et texte' },
  { px: 16, usage: 'intérieur d’un panneau' },
  { px: 24, usage: 'grandes sections' },
  { px: 32, usage: 'zones principales' },
] as const;

/** Renders §7.1 through §7.4 plus `#composition`, `#comparaisons`, and `#mouvement`. */
export const LayoutMotionSection: React.FC = () => {
  const [layoutMode, setLayoutMode] = useState<'phone' | 'wide'>('wide');

  return (
    <>
      <hr />
      <h2 id="7-ergonomie-responsive-motion-design">
        7. Ergonomie, Responsive &amp; Motion Design
      </h2>
      <p>
        <strong>Principe de conception :</strong> l&apos;interface doit s&apos;adapter aux
        différentes tailles d&apos;écran et être conçue d&apos;abord pour les petits écrans mobiles,
        puis adaptée aux écrans plus larges. Les contenus et commandes restent lisibles et
        utilisables à chaque taille.
      </p>

      <h3 id="71-espacements-et-composition-choix-valides">
        7.1 Espacements et composition — choix validés
      </h3>
      <p>
        <strong>Choix validé — cartes compactes :</strong> <code>12 px</code> à l&apos;intérieur
        d&apos;une carte, <code>10 px</code> entre les cartes et <code>16 px</code> entre les
        groupes. L&apos;échelle et les règles de composition ci-dessous sont également validées pour
        les nouvelles maquettes.
      </p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Espace</th>
              <th>Valeur</th>
              <th>Usage</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Très petit</td>
              <td>
                <code>4 px</code>
              </td>
              <td>Éléments visuellement liés, par exemple une valeur et son unité</td>
            </tr>
            <tr>
              <td>Petit</td>
              <td>
                <code>8 px</code>
              </td>
              <td>Libellé et champ ; icône et libellé d&apos;un bouton</td>
            </tr>
            <tr>
              <td>Moyen</td>
              <td>
                <code>12 px</code>
              </td>
              <td>Icône et texte d&apos;une carte ; lignes d&apos;un groupe compact</td>
            </tr>
            <tr>
              <td>Grand</td>
              <td>
                <code>16 px</code>
              </td>
              <td>Marge intérieure d&apos;un panneau ou espace entre groupes de cartes</td>
            </tr>
            <tr>
              <td>Section</td>
              <td>
                <code>24 px</code>
              </td>
              <td>Séparation entre grandes sections</td>
            </tr>
            <tr>
              <td>Grande section</td>
              <td>
                <code>32 px</code>
              </td>
              <td>Séparation des zones principales</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Pour une page mobile, prévoir <code>16 px</code> de marge de chaque côté et une colonne de
        contenu. Pour une page large, centrer le contenu dans une largeur maximale de{' '}
        <code>1024 px</code>, conserver <code>24 px</code> de marge extérieure minimale et utiliser
        jusqu&apos;à deux colonnes espacées de <code>24 px</code> lorsque chacune reste lisible.
      </p>

      <section id="composition" className="example">
        <h4>Aperçu : espacements et composition</h4>
        <div className="preview preview-inner spacing-bars">
          {SPACING_SCALE.map((item) => (
            <div key={item.px} className="spacing-item">
              <span style={{ width: 46 }}>{item.px} px</span>
              <span className="bar" style={{ width: item.px }} />
              <span>{item.usage}</span>
            </div>
          ))}
        </div>
        <div className="status-tools">
          <button
            type="button"
            className="state-chip layout-toggle"
            data-layout="phone"
            aria-pressed={layoutMode === 'phone'}
            onClick={() => setLayoutMode('phone')}
          >
            Téléphone
          </button>
          <button
            type="button"
            className="state-chip layout-toggle"
            data-layout="wide"
            aria-pressed={layoutMode === 'wide'}
            onClick={() => setLayoutMode('wide')}
          >
            Écran large
          </button>
        </div>
        <div className="preview layout-stage">
          <div
            className={`layout-screen${layoutMode === 'phone' ? ' phone-width' : ''}`}
            id="layout-screen"
          >
            <div className="layout-content">
              <div className="layout-block">
                <strong>Groupe A</strong>
                <p>Du contenu lisible.</p>
              </div>
              <div className="layout-block">
                <strong>Groupe B</strong>
                <p>Un second groupe.</p>
              </div>
            </div>
          </div>
        </div>
        <p className="small">
          La largeur affichée est une représentation dans cette page, pas une simulation de toutes
          les tailles d’écran. La limite exacte à laquelle les colonnes basculent reste à définir
          selon leur contenu.
        </p>
      </section>

      <ComparisonsLab />

      <h3 id="72-adaptation-aux-ecrans-existant">7.2 Adaptation aux écrans — existant</h3>
      <ul>
        <li>
          <strong>Zéro scroll obligatoire</strong> : <code>.home-screen</code>,{' '}
          <code>.setup-screen</code> et <code>.app-shell</code> utilisent{' '}
          <code>height: 100dvh; overflow: hidden; overscroll-behavior: none;</code>.
        </li>
        <li>
          <strong>
            Portrait compact (<code>max-height: 600 px</code>, ex. <code>320×568</code>)
          </strong>{' '}
          : réduction de la taille du médaillon (<code>3rem</code>), resserrement des espacements
          verticaux et hauteur minimale des cartes ramenée à <code>50 px</code>.
        </li>
        <li>
          <strong>
            Paysage mobile (<code>orientation: landscape</code> et <code>max-height: 520 px</code>,
            ex. <code>844×390</code>)
          </strong>{' '}
          : bascule automatique en <strong>2 colonnes</strong> (identité à gauche, grille
          d&apos;actions <code>2×2</code> à droite, descriptions masquées).
        </li>
        <li>
          <strong>
            Zones sûres (<code>env(safe-area-inset-*)</code>)
          </strong>{' '}
          : appliquées sur les 4 bords via <code>--safe-top</code>, <code>--safe-right</code>,{' '}
          <code>--safe-bottom</code>, <code>--safe-left</code>.
        </li>
        <li>
          <strong>Cibles tactiles</strong> : minimum <code>44 × 44 px</code> pour toutes les
          commandes interactives.
        </li>
        <li>
          <strong>
            Tiroir adaptatif des listes (<code>&lt; 640 px</code>)
          </strong>{' '}
          : toute liste déroulante comportant de <strong>3 à 15 options</strong> passe
          automatiquement en tiroir ancré en bas d&apos;écran sur mobile (
          <a href="#comp-liste">§6.10</a>
          ).
        </li>
      </ul>

      <LayoutMotionAnimations />

      <h3 id="74-exemple-une-page-de-reglages-fictive-proposition">
        7.4 Exemple : une page de réglages fictive — proposition
      </h3>
      <p>
        Sur téléphone, composer une page à une colonne avec <code>16 px</code> de marges latérales :
        un titre « Préférences », puis, à <code>16 px</code>, un panneau de surface contenant un
        titre de section et un champ « Nom affiché ». Espacer le titre et le champ de{' '}
        <code>16 px</code>, puis placer sous le panneau, à <code>16 px</code>, un bouton principal «
        Enregistrer » de <code>44 px</code> minimum. Sur écran large, centrer le contenu et limiter
        le panneau à <code>448 px</code>.
      </p>
      <hr />
    </>
  );
};
