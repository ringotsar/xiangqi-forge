/**
 * Introduction, §1 Artistic direction, §2 Brand identity, and `#marque` preview.
 *
 * @packageDocumentation
 */
import React from 'react';
import { HexSwatch } from '../components/HexSwatch';
import { repoFileUrl } from '../lib/repo-links';

/** Renders the editorial preamble, §1, §2, and the logo exclusion zone preview. */
export const BrandSection: React.FC = () => (
  <>
    <blockquote>
      <p>
        <strong>À quoi sert cette charte ?</strong> Elle aide à concevoir, décliner ou vérifier un
        écran et ses composants en restant cohérent avec l&apos;identité de Xiangqi Forge :
        parchemin chaud, paysage à l&apos;encre, bleu nuit et rouge cinabre. Elle rassemble
        l&apos;existant vérifié dans le code, les choix validés pour les nouveaux écrans, les
        évolutions prévues en feuille de route (notamment sur l&apos;échiquier et ses aides
        d&apos;analyse) et des aperçus interactifs.{' '}
        <strong>La charte graphique interactive doit elle-même respecter ses propres règles</strong>{' '}
        : ses commandes, ses listes déroulantes, ses contrastes et sa navigation appliquent
        directement les principes qu&apos;elle décrit.
      </p>
    </blockquote>

    <p>
      <strong>Comment lire les tableaux :</strong> « Existant » désigne une valeur vérifiée dans
      l&apos;application ; « Choix validé » désigne une direction retenue pour les nouvelles
      maquettes, sans prétendre qu&apos;elle est appliquée partout ; « Proposition » désigne une
      règle encore à valider. Ces directions n&apos;imposent aucune modification du code. Les noms
      comme <code>surface.card</code> sont des jetons sémantiques issus de{' '}
      <a href={repoFileUrl('packages/design/src/ui-tokens.ts')} target="_blank" rel="noreferrer">
        <code>@xiangqi-forge/design</code>
      </a>
      .
    </p>

    <p>
      La capture de référence montre l&apos;accueil clair sur un écran vertical. Elle ne permet pas
      de déduire à elle seule les couleurs exactes, le mode sombre ou les mouvements : les valeurs
      existantes ci-dessous proviennent des fichiers cités.
    </p>

    <hr />

    <h2 id="1-direction-artistique-positionnement">1. Direction artistique &amp; Positionnement</h2>
    <p>
      Xiangqi Forge marie l&apos;
      <strong>esthétique traditionnelle du Xiangqi (象棋, Chinese chess / échecs chinois)</strong> —
      papier de riz, encre de Chine, sceau rouge cinabre, gravure sur bois — à la{' '}
      <strong>clarté fonctionnelle d&apos;un outil d&apos;analyse moderne</strong> :
    </p>
    <ul>
      <li>
        <strong>Chaleur éditoriale</strong> : surfaces ivoire/parchemin plutôt qu&apos;un blanc
        clinique, ponctuées d&apos;accents rouge cinabre.
      </li>
      <li>
        <strong>Lisible d&apos;un coup d&apos;œil</strong> : hiérarchie stricte à trois niveaux sur
        l&apos;accueil (1 action vedette, 2 actions primaires secondaires, 1 accès groupé{' '}
        <code>Plus</code>).
      </li>
      <li>
        <strong>Zéro distraction en jeu</strong> : les ornements calligraphiques et paysagers (
        <em>Shan Shui</em>) sont réservés à l&apos;accueil et aux écrans d&apos;entrée ;
        l&apos;échiquier et la réflexion tactique conservent la priorité absolue dès l&apos;entrée
        dans une partie.
      </li>
      <li>
        <strong>Multi-surface</strong> : conçu nativement pour Desktop, Mobile Web (Chrome Android,
        Safari iOS) et futures déclinaisons natives, sans défilement sur les écrans principaux (
        <code>100dvh</code>).
      </li>
    </ul>
    <p>
      <strong>Application à une nouvelle maquette — choix validés :</strong> utiliser une palette
      chaude et le dégradé rouge de l&apos;accueil pour l&apos;action principale. Le paysage peut
      aussi apparaître sur les écrans d&apos;entrée, sans être placé derrière le plateau ou les
      formulaires. Les écrans privilégient la lisibilité ; les accents de marque ne doivent pas
      concurrencer le plateau.
    </p>

    <hr />

    <h2 id="2-identite-de-marque-logotype">2. Identité de marque &amp; Logotype</h2>
    <h3 id="21-nom-et-signature">2.1 Nom et signature</h3>
    <ul>
      <li>
        <strong>Nom officiel</strong> : <code>Xiangqi Forge</code> (associé au caractère{' '}
        <code>象棋</code> dans les titres documentaires et métadonnées <code>&lt;title&gt;</code>).
      </li>
      <li>
        <strong>Accroche d&apos;accueil</strong> :{' '}
        <em>« Jouez, étudiez et progressez au Xiangqi »</em> (localisée via{' '}
        <code>src/modules/i18n</code>).
      </li>
      <li>
        <strong>Nom dessiné de l&apos;accueil — existant</strong> : lettres bleu nuit en thème
        clair, avec les deux points des « i » en rouge. Ce dessin est distinct du médaillon et des
        textes en Outfit ; ses contours sont dans{' '}
        <a
          href={repoFileUrl('src/modules/board-ui/HomeWordmark.tsx')}
          target="_blank"
          rel="noreferrer"
        >
          <code>HomeWordmark.tsx</code>
        </a>
        . Ils proviennent de Noto Sans ExtraBold 800, sans chargement de cette police pour le nom.
      </li>
    </ul>

    <h3 id="22-symbole-officiel-medaillon-du-cavalier">
      2.2 Symbole officiel (Médaillon du Cavalier)
    </h3>
    <p>
      Le logotype principal est un <strong>médaillon circulaire</strong> inspiré d&apos;une pièce de
      Xiangqi en ivoire/bois clair :
    </p>
    <ul>
      <li>
        <strong>Disque</strong> : cercle crème/ivoire (
        <code>
          <HexSwatch hex="#FBF4E1" />
        </code>
        ) doté d&apos;une ombre ambiante douce.
      </li>
      <li>
        <strong>Emblème central</strong> : silhouette de Cavalier (<em>Mǎ</em>) en encre noire
        profonde (
        <code>
          <HexSwatch hex="#0F0D0E" />
        </code>
        ), orientée vers la gauche.
      </li>
      <li>
        <strong>Trait cinabre</strong> : arc de cercle calligraphique rouge cinabre (
        <code>
          <HexSwatch hex="#C6020B" />
        </code>
        ) épousant le flanc droit à l&apos;intérieur du disque.
      </li>
    </ul>

    <h3 id="23-fichiers-et-declinaisons-public">
      2.3 Fichiers et déclinaisons (<code>public/</code>)
    </h3>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Asset</th>
            <th>Rôle</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>public/logo_circle.svg</code>
            </td>
            <td>Source vectorielle principale du médaillon</td>
          </tr>
          <tr>
            <td>
              <code>public/logo_circle.png</code>
            </td>
            <td>Déclinaison raster haute définition</td>
          </tr>
          <tr>
            <td>
              <code>public/apple-touch-icon.png</code>
            </td>
            <td>
              Icône d&apos;écran d&apos;accueil iOS (<code>180×180 px</code>)
            </td>
          </tr>
          <tr>
            <td>
              <code>public/favicon.png</code> / <code>public/favicon.ico</code>
            </td>
            <td>
              Icônes d&apos;onglet navigateur (<code>32×32 px</code> et multi-tailles)
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      Pour la maquette, utiliser le{' '}
      <a href="/logo_circle.svg" target="_blank" rel="noreferrer">
        médaillon vectoriel
      </a>
      . Le nom dessiné est actuellement intégré au composant cité ci-dessus : aucun fichier
      vectoriel autonome du nom n&apos;est fourni par cette charte. Ne pas remplacer ses points
      rouges par une couleur uniforme.
    </p>

    <h3 id="24-regles-dutilisation-du-logo">2.4 Utilisation du logo</h3>
    <ul>
      <li>
        <strong>Choix validé — zone d&apos;exclusion</strong> : conserver une marge libre autour du
        disque au moins égale à <strong>15 % du diamètre</strong>.
      </li>
      <li>
        <strong>Existant — accueil</strong> : <code>64 px</code> de diamètre, <code>72 px</code> à
        partir de <code>640 px</code> de largeur CSS, et <code>48 px</code> en paysage de faible
        hauteur ou en portrait compact.
      </li>
      <li>
        <strong>Choix validé — autres usages</strong> : ne pas étirer ni rogner le cercle, modifier
        la couleur du croissant hors déclinaison monochrome, ni apposer le disque sur un fond de
        même couleur sans ombre ou bordure qui le distingue.
      </li>
    </ul>

    <hr />

    <section id="marque" className="example">
      <h4>Aperçu : marge du logo</h4>
      <div className="preview preview-inner split">
        <div className="frame">
          <div className="exclusion">
            <img src="/logo_circle.svg" alt="Médaillon du cavalier" />
          </div>
        </div>
        <div>
          <h3>Espace libre</h3>
          <p>
            Le carré en pointillés montre la marge de référence : environ <strong>9,6 px</strong>{' '}
            autour d’un médaillon de <strong>64 px</strong>.
          </p>
          <p className="small">
            Le pointillé sert à visualiser l’espace ; il n’apparaîtrait pas dans l’interface.
          </p>
        </div>
      </div>
    </section>
  </>
);
