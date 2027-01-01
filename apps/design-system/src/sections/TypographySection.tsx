/**
 * §4 Typography specification and `#typographie` interactive specimen.
 *
 * @packageDocumentation
 */
import React from 'react';
import { TypographyFontsInApp } from './TypographyFontsInApp';

/** Renders §4.1 through §4.3 plus the `#typographie` scale specimen. */
export const TypographySection: React.FC = () => (
  <>
    <h2 id="4-typographie">4. Typographie</h2>
    <TypographyFontsInApp />

    <h3 id="42-tailles-de-laccueil-existant">4.2 Tailles de l&apos;accueil — existant</h3>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Élément</th>
            <th>Taille</th>
            <th>Graisse</th>
            <th>Interlignage / Approche</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              Nom de marque (<code>Xiangqi Forge</code>)
            </td>
            <td>
              Hauteur <code>28 px</code>, puis <code>30 px</code> à partir de <code>sm</code>
            </td>
            <td>
              Contours de <code>Noto Sans ExtraBold 800</code>
            </td>
            <td>Dessin vectoriel, points des « i » rouges</td>
          </tr>
          <tr>
            <td>Sous-titre d&apos;accroche</td>
            <td>
              <code>12 px</code>, puis <code>14 px</code> à <code>sm</code>
            </td>
            <td>
              <code>400</code>
            </td>
            <td>
              Interlignage <code>1,375</code>
            </td>
          </tr>
          <tr>
            <td>Titre de carte d&apos;action</td>
            <td>
              <code>18 px</code>
            </td>
            <td>
              <code>700</code>
            </td>
            <td>
              Une ligne (<code>leading-snug</code>)
            </td>
          </tr>
          <tr>
            <td>Description de carte</td>
            <td>
              <code>12 px</code>
            </td>
            <td>
              <code>400</code>
            </td>
            <td>
              Masquée en paysage de hauteur <code>&lt;= 520 px</code>
            </td>
          </tr>
          <tr>
            <td>
              Bouton <code>Plus</code>
            </td>
            <td>
              <code>12 px</code>, puis <code>14 px</code> à <code>sm</code>
            </td>
            <td>
              <code>700</code>
            </td>
            <td>
              Centré avec l&apos;icône <code>Ellipsis</code>
            </td>
          </tr>
          <tr>
            <td>Champs de saisie tactiles</td>
            <td>
              <code>16 px</code>
            </td>
            <td>Selon le champ</td>
            <td>
              Sous <code>@media (pointer: coarse)</code> pour éviter le zoom iOS
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3 id="43-styles-pour-un-nouvel-ecran-choix-valides">
      4.3 Styles pour un nouvel écran — choix validés
    </h3>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Style</th>
            <th>Taille / hauteur de ligne</th>
            <th>Graisse</th>
            <th>Utilisation</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Titre de page</td>
            <td>
              <code>28 / 34 px</code>
            </td>
            <td>
              <code>700</code>
            </td>
            <td>Un titre principal ; ne pas remplacer le nom de marque dessiné</td>
          </tr>
          <tr>
            <td>Titre de section</td>
            <td>
              <code>20 / 26 px</code>
            </td>
            <td>
              <code>700</code>
            </td>
            <td>Séparer les groupes de contenu</td>
          </tr>
          <tr>
            <td>Titre de carte</td>
            <td>
              <code>16 / 22 px</code>
            </td>
            <td>
              <code>700</code>
            </td>
            <td>Nom d&apos;une action ou d&apos;un groupe</td>
          </tr>
          <tr>
            <td>Texte courant</td>
            <td>
              <code>16 / 24 px</code>
            </td>
            <td>
              <code>400</code>
            </td>
            <td>Explications et contenu à lire</td>
          </tr>
          <tr>
            <td>Libellé de commande</td>
            <td>
              <code>14 / 20 px</code>
            </td>
            <td>
              <code>700</code>
            </td>
            <td>Bouton, champ ou choix</td>
          </tr>
          <tr>
            <td>Aide et texte secondaire</td>
            <td>
              <code>14 / 20 px</code>
            </td>
            <td>
              <code>400</code>
            </td>
            <td>Description ou consigne</td>
          </tr>
          <tr>
            <td>Donnée compacte</td>
            <td>
              <code>12 / 16 px</code>
            </td>
            <td>
              <code>500</code>
            </td>
            <td>Valeur courte, avec JetBrains Mono pour les données de §4.1</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      Privilégier un retour à la ligne pour les textes traduits plutôt qu&apos;une troncature qui
      cacherait une information nécessaire. Ne pas réduire un champ de saisie tactile sous{' '}
      <code>16 px</code>.
    </p>
    <hr />

    <section id="typographie" className="example">
      <h4>Aperçu : styles typographiques</h4>
      <div className="preview preview-inner type-sample">
        <div>
          <span className="type-page">Titre de page</span>
          <br />
          <span className="mini">28 px / ligne 34 px · graisse 700</span>
        </div>
        <div>
          <span className="type-section">Titre de section</span>
          <br />
          <span className="mini">20 / 26 px · graisse 700</span>
        </div>
        <div>
          <span className="type-card">Titre de carte</span>
          <br />
          <span className="mini">16 / 22 px · graisse 700</span>
        </div>
        <div>
          <span className="type-body">Un texte courant qui explique une action.</span>
          <br />
          <span className="mini">16 / 24 px · graisse 400</span>
        </div>
        <div>
          <span className="type-label">Libellé d’une commande</span>
          <br />
          <span className="mini">14 / 20 px · graisse 700</span>
        </div>
        <div>
          <span className="type-help">Une aide ou une description de carte.</span>
          <br />
          <span className="mini">14 / 20 px · graisse 400</span>
        </div>
        <div>
          <span className="type-mono">12:34 · +1.25</span>
          <br />
          <span className="mini">12 / 16 px · graisse 500 · JetBrains Mono</span>
        </div>
      </div>
      <p className="small">
        Règle validée : laisser les traductions revenir à la ligne plutôt que cacher une information
        nécessaire ; conserver 16 px minimum dans les champs tactiles.
      </p>
    </section>
  </>
);
