/**
 * §4 Typography specification and `#typographie` interactive specimen.
 *
 * @packageDocumentation
 */
import React from 'react';
import { repoFileUrl } from '../lib/repo-links';

/** Renders §4.1 through §4.3 plus the `#typographie` scale specimen. */
export const TypographySection: React.FC = () => (
  <>
    <h2 id="4-typographie">4. Typographie</h2>
    <h3 id="41-polices-et-usages-dans-lapplication">
      4.1 Polices et usages dans l&apos;application
    </h3>
    <p>
      L&apos;interface utilise <code>Outfit</code> pour le texte courant (<code>font-sans</code>) et{' '}
      <code>JetBrains Mono</code> pour le texte à chasse fixe (<code>font-mono</code>), dont les
      caractères ont la même largeur. Le navigateur choisit la première police disponible dans
      chaque liste ; le résultat peut donc varier selon l&apos;appareil et les caractères affichés.
    </p>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Police ou famille</th>
            <th>Où elle est utilisée</th>
            <th>Si elle n&apos;est pas disponible</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>Outfit</code> (<code>font-sans</code>)
            </td>
            <td>
              Textes courants de l&apos;accueil, de la préparation et du plateau : titres, boutons,
              descriptions et fenêtres de dialogue.
            </td>
            <td>
              Polices système sans empattement, puis <code>sans-serif</code>.
            </td>
          </tr>
          <tr>
            <td>
              <code>JetBrains Mono</code> (<code>font-mono</code>)
            </td>
            <td>
              Horloges, évaluations, historique des coups, réglages et champs de partie :
              emplacements détaillés ci-dessous.
            </td>
            <td>
              Polices système à chasse fixe, puis <code>monospace</code>.
            </td>
          </tr>
          <tr>
            <td>
              <code>Noto Serif SC</code>
            </td>
            <td>
              Inscriptions de la rivière, notation traditionnelle des coups, titres chinois de
              parties et caractères de certains thèmes de pièces.
            </td>
            <td>
              Pour <code>font-chinese</code> : <code>PingFang SC</code>,{' '}
              <code>Microsoft YaHei</code>, puis <code>serif</code>. Pour les pièces :{' '}
              <code>serif</code>.
            </td>
          </tr>
          <tr>
            <td>
              <code>Cinzel</code>
            </td>
            <td>
              Lettres de certains thèmes de pièces et rendu occidental des pièces lorsqu&apos;aucun
              thème ne fournit sa police.
            </td>
            <td>
              <code>Inter</code>, puis <code>sans-serif</code>.
            </td>
          </tr>
          <tr>
            <td>
              <code>Inter</code>
            </td>
            <td>
              Lettres de certains thèmes de pièces ou remplacement de <code>Cinzel</code>.
            </td>
            <td>
              Selon le thème : <code>-apple-system</code> puis <code>sans-serif</code>, ou
              directement <code>sans-serif</code>.
            </td>
          </tr>
          <tr>
            <td>
              <code>Comic Sans MS</code> et <code>Chalkboard SE</code>
            </td>
            <td>Chiffres des coordonnées du plateau dessiné à la main.</td>
            <td>
              <code>sans-serif</code>.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      <code>Outfit</code>, <code>Inter</code>, <code>JetBrains Mono</code>, <code>Cinzel</code> et{' '}
      <code>Noto Serif SC</code> sont servies localement depuis <code>/fonts/fonts.css</code>{' '}
      (OFL-1.1, fiche dans <code>assets-src/fonts/PROVENANCE.md</code>), chargée par{' '}
      <a href={repoFileUrl('index.html')} target="_blank" rel="noreferrer">
        <code>index.html</code>
      </a>
      . Leurs listes et usages sont définis dans{' '}
      <a href={repoFileUrl('packages/ui/src/styles.css')} target="_blank" rel="noreferrer">
        <code>packages/ui/src/styles.css</code>
      </a>
      ,{' '}
      <a href={repoFileUrl('packages/design/src/themes.ts')} target="_blank" rel="noreferrer">
        <code>packages/design/src/themes.ts</code>
      </a>
      ,{' '}
      <a
        href={repoFileUrl('src/modules/board-ui/PieceArtwork.tsx')}
        target="_blank"
        rel="noreferrer"
      >
        <code>PieceArtwork.tsx</code>
      </a>{' '}
      et{' '}
      <a
        href={repoFileUrl('src/modules/board-ui/BoardCoordinates.tsx')}
        target="_blank"
        rel="noreferrer"
      >
        <code>BoardCoordinates.tsx</code>
      </a>
      . Les inscriptions traditionnelles de la rivière forment <code>楚河漢界</code> (Chu River, Han
      Border / rivière Chu, frontière Han).
    </p>
    <p>
      Le nom <strong>Xiangqi Forge</strong> sur l&apos;accueil est dessiné en contours vectoriels à
      partir de <code>Noto Sans ExtraBold 800</code> (
      <a
        href={repoFileUrl('src/modules/board-ui/HomeWordmark.tsx')}
        target="_blank"
        rel="noreferrer"
      >
        <code>HomeWordmark.tsx</code>
      </a>
      ).
    </p>

    <h4 id="ou-apparait-outfit">
      Où apparaît <code>Outfit</code> ?
    </h4>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Écran ou fenêtre</th>
            <th>Éléments concernés</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Accueil</td>
            <td>
              Accroche, titres et descriptions des actions, choix de langue et de thème, contenu et
              commandes du menu « Plus ». Le nom dessiné <strong>Xiangqi Forge</strong> fait
              exception.
            </td>
          </tr>
          <tr>
            <td>Préparation des quatre modes</td>
            <td>
              Titres des modes, choix de l&apos;adversaire et de la couleur, libellés, descriptions,
              choix de cadence, aides d&apos;analyse et boutons de démarrage ou de retour.
            </td>
          </tr>
          <tr>
            <td>Plateau, tous modes</td>
            <td>
              Nom des joueurs, indications de tour et infobulles ; intitulés et boutons des panneaux
              de partie ; coordonnées ordinaires autour de la grille.
            </td>
          </tr>
          <tr>
            <td>Analyse et revue</td>
            <td>
              Titres et libellés de la barre et du graphique d&apos;évaluation, du bandeau moteur et
              de la revue ; libellé <code>ELO</code>.
            </td>
          </tr>
          <tr>
            <td>Mobile</td>
            <td>
              Titres et boutons de l&apos;en-tête, de la barre d&apos;actions et des panneaux des
              coups, de l&apos;analyse, des aides et des options.
            </td>
          </tr>
          <tr>
            <td>Fenêtres communes</td>
            <td>
              Réglages généraux, apparence du plateau et des pièces, moteur, adversaire
              personnalisé, bibliothèque, importation, licence et confirmations.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <h4 id="ou-apparait-jetbrains-mono">
      Où apparaît <code>JetBrains Mono</code> ?
    </h4>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Écran ou fenêtre</th>
            <th>Éléments concernés</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Préparation et panneaux de partie</td>
            <td>
              Résumé de la cadence, champs numériques personnalisés, estimation de la force et
              niveau de l&apos;adversaire.
            </td>
          </tr>
          <tr>
            <td>Plateau, au-dessus et au-dessous du jeu</td>
            <td>
              Temps restant de chaque joueur, estimation de classement, date et résultat de la
              partie.
            </td>
          </tr>
          <tr>
            <td>Plateau, historique des coups</td>
            <td>
              Numéros des coups, repère initial, notation occidentale et symboles d&apos;annotation
              (la notation chinoise conserve <code>Noto Serif SC</code>).
            </td>
          </tr>
          <tr>
            <td>Plateau d&apos;analyse et laboratoire</td>
            <td>
              Évaluation numérique, numéro du coup dans le graphique, profondeur, vitesse de
              recherche et variantes proposées.
            </td>
          </tr>
          <tr>
            <td>Revue et fin de partie</td>
            <td>
              Résultat, raison, nombre de coups, pourcentages de précision et compteurs
              d&apos;annotations.
            </td>
          </tr>
          <tr>
            <td>Bibliothèque et importation</td>
            <td>Année, résultat, aperçu PGN et champ d&apos;importation.</td>
          </tr>
        </tbody>
      </table>
    </div>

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
