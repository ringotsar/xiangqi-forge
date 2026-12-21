/**
 * §5 Decorative elements, backdrop assets, and `#decor` preview.
 *
 * @packageDocumentation
 */
import React from 'react';
import { repoFileUrl } from '../lib/repo-links';

/** Renders §5.1, §5.2, and the `#decor` backdrop preview. */
export const DecorSection: React.FC = () => (
  <>
    <h2 id="5-elements-decoratifs-motifs-graphiques">
      5. Éléments décoratifs &amp; Motifs graphiques
    </h2>
    <h3 id="51-accueil-existant">5.1 Accueil — existant</h3>
    <p>
      Sur la capture claire, le trait de pinceau entre par l&apos;angle supérieur gauche ; la pagode
      et les montagnes occupent le côté droit ; des rubans rouges et bleu nuit ferment le bas de
      l&apos;écran. Le losange rouge entre l&apos;accroche et les cartes est, lui, un élément séparé
      : il mesure <code>8 px</code> de côté avant rotation et se trouve entre deux filets.
    </p>
    <p>
      Le paysage, le pinceau et les rubans constituent <strong>une seule image</strong>, pas trois
      éléments indépendants. Les images servies sont :
    </p>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Écran</th>
            <th>Clair</th>
            <th>Sombre</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              Largeur inférieure à <code>1024 px</code>
            </td>
            <td>
              <a
                href="/images/home-backdrop/xiangqi_forge_fond_clair_mobile_1080x1920.webp"
                target="_blank"
                rel="noreferrer"
              >
                Portrait clair
              </a>
            </td>
            <td>
              <a
                href="/images/home-backdrop/xiangqi_forge_fond_sombre_mobile_1080x1920.webp"
                target="_blank"
                rel="noreferrer"
              >
                Portrait sombre
              </a>
            </td>
          </tr>
          <tr>
            <td>
              À partir de <code>1024 px</code>
            </td>
            <td>
              <a
                href="/images/home-backdrop/xiangqi_forge_fond_clair_1920x1080.webp"
                target="_blank"
                rel="noreferrer"
              >
                Paysage clair
              </a>
            </td>
            <td>
              <a
                href="/images/home-backdrop/xiangqi_forge_fond_sombre_1920x1080.webp"
                target="_blank"
                rel="noreferrer"
              >
                Paysage sombre
              </a>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      L&apos;image est centrée et couvre tout l&apos;écran : selon ses proportions, une partie peut
      être rognée. Les sources PNG et leur provenance sont disponibles dans le{' '}
      <a href={repoFileUrl('assets-src/home-backdrop', 'tree')} target="_blank" rel="noreferrer">
        dossier des sources
      </a>{' '}
      et sa{' '}
      <a
        href={repoFileUrl('assets-src/home-backdrop/PROVENANCE.md')}
        target="_blank"
        rel="noreferrer"
      >
        fiche de provenance
      </a>
      .
    </p>

    <h3 id="52-reutilisation">5.2 Réutilisation</h3>
    <p>
      <strong>Choix validé :</strong> le fond illustré peut être utilisé à l&apos;accueil et sur
      d&apos;autres écrans d&apos;entrée, mais pas derrière un plateau ou un formulaire.
    </p>
    <ul>
      <li>
        Réutiliser ponctuellement le losange ou le rouge de marque comme accent, sans en faire un
        indicateur fonctionnel ambigu. Sur un nouvel écran, préférer une surface unie pour les
        textes et les commandes.
      </li>
      <li>
        Ne pas étirer une image pour remplir le cadre : la recadrer en conservant ses proportions et
        vérifier que les informations et commandes restent lisibles.
      </li>
      <li>
        Préférer des images statiques optimisées ou des éléments vectoriels simples ; éviter les
        filtres graphiques coûteux sur mobile.
      </li>
    </ul>
    <hr />

    <section id="decor" className="example">
      <h4>Aperçu : décor</h4>
      <div className="preview art">
        <span>
          <i className="diamond" />
          Un accent discret sur une surface unie
        </span>
      </div>
      <p className="small">
        La qualité du fichier et le coût des filtres ne sont pas visibles dans cette maquette : ils
        restent à lire dans la description.
      </p>
    </section>
  </>
);
