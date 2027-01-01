/**
 * §4.1 of the typography charter: fonts and where each is used in the
 * application.
 *
 * @remarks
 * Extracted from `TypographySection.tsx` (issue #347, lot 11); markup
 * unchanged, rendered by the section in the same place.
 *
 * @packageDocumentation
 */
import React from 'react';
import { repoFileUrl } from '../lib/repo-links';

/** Renders §4.1 (fonts in use in the application). */
export const TypographyFontsInApp: React.FC = () => (
  <>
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
      <a href={repoFileUrl('packages/ui/src/PieceArtwork.tsx')} target="_blank" rel="noreferrer">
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
  </>
);
