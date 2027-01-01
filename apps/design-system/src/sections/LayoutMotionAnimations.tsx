/**
 * §7.3 of the layout charter: animations and motion design, with the live
 * dropdown/segmented motion previews.
 *
 * @remarks
 * Extracted from `LayoutMotionSection.tsx` (issue #347, lot 11); markup
 * and demo state unchanged, rendered by the section in the same place.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** Renders §7.3 (animations and motion). */
export const LayoutMotionAnimations: React.FC = () => {
  const [motionOpen, setMotionOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  return (
    <>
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
    </>
  );
};
