/**
 * §7 Responsive layout, spacing scale, motion design, and interactive previews.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { ComparisonsLab } from './ComparisonsLab';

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
  const [motionOpen, setMotionOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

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
          <a href="#comp-liste">§6.5.5</a>
          ).
        </li>
      </ul>

      <h3 id="73-animations-et-mouvement">7.3 Animations et mouvement</h3>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Interaction</th>
              <th>Durée &amp; Courbe</th>
              <th>Règle</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Chevron des choix de thème et de langue</td>
              <td>
                <code>200 ms</code>
              </td>
              <td>
                Rotation de 180° autour de son centre à l&apos;ouverture ; retour à la fermeture
              </td>
            </tr>
            <tr>
              <td>Apparition et fermeture des listes déroulantes</td>
              <td>
                <code>280 ms cubic-bezier(0.16, 1, 0.3, 1)</code> (opacité <code>168 ms ease</code>)
              </td>
              <td>
                Bureau : glissement <code>6 px</code> et échelle depuis <code>0,98</code> ; Mobile
                (3–15 options) : tiroir bas + voile ; neutralisé sous{' '}
                <code>prefers-reduced-motion</code>
              </td>
            </tr>
            <tr>
              <td>Changement de choix dans un sélecteur segmenté</td>
              <td>
                <code>280 ms cubic-bezier(0.22, 1.22, 0.36, 1)</code> (taille{' '}
                <code>250 ms cubic-bezier(0.16, 1, 0.3, 1)</code>)
              </td>
              <td>
                Pastille glissante à léger rebond et contraction organique en vol (appui bouton{' '}
                <code>scale(0.96)</code>)
              </td>
            </tr>
            <tr>
              <td>Couleurs de l&apos;accueil</td>
              <td>
                <code>150 ms</code>
              </td>
              <td>
                Neutralisées pendant une image lors du changement de thème (
                <code>.theme-switching</code>)
              </td>
            </tr>
            <tr>
              <td>Glissement standard d&apos;une pièce</td>
              <td>
                <code>280 ms cubic-bezier(0.35, 0, 0.15, 1)</code>
              </td>
              <td>
                <code>.xiangqi-piece</code>
              </td>
            </tr>
            <tr>
              <td>Mouvement en L du Cavalier</td>
              <td>
                <code>310 ms cubic-bezier(0.35, 0, 0.15, 1)</code>
              </td>
              <td>Décomposition orthogonale puis diagonale</td>
            </tr>
            <tr>
              <td>Retournement du plateau</td>
              <td>
                <code>660 ms</code> (<code>--flip-duration</code>)
              </td>
              <td>
                <code>.xiangqi-piece-flipping</code>
              </td>
            </tr>
            <tr>
              <td>Préférence système réduite</td>
              <td>
                <code>1 ms</code> pour les pièces ; <code>0,01 ms</code> dans le plateau
              </td>
              <td>Neutralise les transitions lorsque demandé par le système</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h4 id="animation-menu-deroulant">Comment est animé un menu déroulant</h4>
      <ol>
        <li>
          <strong>
            Rotation du chevron (<code>200 ms ease</code>) :
          </strong>{' '}
          pivote de <code>180°</code> autour de son centre sans décaler sa position dans le bouton.
        </li>
        <li>
          <strong>Trajectoire selon le format d&apos;écran :</strong> panneau flottant (
          <code>translateY(±6px) scale(0.98)</code>) sur écran large ; tiroir bas pleine largeur (
          <code>translateY(100%)</code> → <code>0</code>) sur mobile pour 3–15 options.
        </li>
        <li>
          <strong>Découplage temporel :</strong> déplacement sur <code>280 ms</code>, opacité sur{' '}
          <code>168 ms ease</code> (60 %) pour éviter les panneaux fantômes.
        </li>
        <li>
          <strong>Synchronisation DOM :</strong> <code>useAnimatedPresence</code> garde le panneau
          monté <code>280 ms</code> à la fermeture puis le démonte proprement.
        </li>
        <li>
          <strong>Réduction des mouvements :</strong> bascule instantanée sous{' '}
          <code>prefers-reduced-motion: reduce</code>.
        </li>
      </ol>

      <h4 id="animation-selecteur-segmente">Comment est animé un sélecteur segmenté</h4>
      <ol>
        <li>
          <strong>Pastille à deux couches :</strong> translation/taille sur le conteneur externe,
          surface/bordure/déformation sur l&apos;enveloppe interne.
        </li>
        <li>
          <strong>Glissement et léger rebond :</strong> <code>280 ms</code> avec léger dépassement,
          redimensionnement sans rebond en <code>250 ms</code>.
        </li>
        <li>
          <strong>Contraction organique :</strong> compression <code>scale(0.94, 0.87)</code> à 36
          %, relâchement <code>1.018 × 1.015</code> à 76 %, repos <code>1</code>.
        </li>
        <li>
          <strong>Recalage sans animation :</strong> immédiat au chargement et au{' '}
          <code>ResizeObserver</code> ; désactivé sous <code>prefers-reduced-motion</code>.
        </li>
      </ol>

      <section id="mouvement" className="example">
        <h4>Aperçu : animations</h4>
        <div
          className={`preview preview-inner motion-zone${reducedMotion ? ' reduced' : ''}`}
          id="motion-zone"
        >
          <div className="buttons">
            <button
              type="button"
              className="state-chip"
              id="motion-toggle"
              aria-expanded={motionOpen}
              onClick={() => setMotionOpen((prev) => !prev)}
            >
              Ouvrir l’exemple{' '}
              <ChevronDown
                id="motion-chevron"
                className={`motion-chevron${motionOpen ? ' open' : ''}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              className="state-chip"
              id="reduce-toggle"
              aria-pressed={reducedMotion}
              onClick={() => setReducedMotion((prev) => !prev)}
            >
              Mouvements réduits : {reducedMotion ? 'oui' : 'non'}
            </button>
          </div>
          <div className={`motion-box${motionOpen ? ' open' : ''}`} id="motion-box">
            <p>Contenu apparu par variation d’opacité.</p>
          </div>
        </div>
        <p className="small">
          Le bloc sert à montrer la rotation et l’opacité, pas à reproduire une fenêtre entière. Le
          survol des boutons illustre aussi leur état visuel ; sa durée peut être difficile à
          percevoir.
        </p>
      </section>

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
