/**
 * Component usage sheets §6.25 (Replay Toolbar), §6.26 (Engine Banner),
 * §6.27 (PGN Dropzone), §6.28 (Sidebar Nav), §6.29 (Mobile Board Sheet),
 * §6.30 (Evaluation Visualizations), and §6.31 (Player Compartment).
 *
 * @remarks
 * Composite: §6.25–§6.28 render here, §6.29–§6.31 live in
 * `BoardSurroundSheets.tsx` (issue #347, lot 11), in the original order.
 *
 * @packageDocumentation
 */
import React from 'react';
import { ComponentSheet } from '../../components/ComponentSheet';
import { EngineBannerDemo } from '../../targets/EngineBannerDemo';
import { PgnDropzoneDemo } from '../../targets/PgnDropzoneDemo';
import { ReplayToolbarDemo } from '../../targets/ReplayToolbarDemo';
import { SidebarNavDemo } from '../../targets/SidebarNavDemo';
import { BoardSurroundSheets } from './BoardSurroundSheets';

/** Renders §6.25 through §6.31. */
export const AppTargetSheets: React.FC = () => (
  <>
    <ComponentSheet
      id="comp-barre-outils"
      number="6.25"
      title="Barre d'outils d'icônes (transport de relecture, barre d'actions du plateau)"
      demo={<ReplayToolbarDemo />}
      whenToUse={
        <p>
          Pour regrouper 3 à 6 actions fréquentes (<code>BoardToolbar.tsx</code>,{' '}
          <code>PlaybackControls.tsx</code>, <code>MobileBoardActionBar.tsx</code>) dans un espace
          contraint.
        </p>
      }
      howToUse={
        <>
          <p>
            Conteneur <code>role=&quot;toolbar&quot;</code>, cibles ≥ <code>44 × 44 px</code>,
            espacement <code>8 px</code>, <code>aria-label</code> explicites,{' '}
            <code>aria-pressed</code> sur lecture / pause et infobulles accessibles au focus.
          </p>
          <p>
            <strong>
              Écart actuel dans le code (décision <code>DS-03</code>) :
            </strong>{' '}
            <code>BoardToolbar.tsx</code> et <code>PlaybackControls.tsx</code> utilisent des
            attributs natifs <code>title=</code>, une hauteur <code>32 px</code> sur bureau et
            omettent <code>aria-pressed</code>.
          </p>
        </>
      }
      doItems={[
        "Conserver une largeur constante pour chaque emplacement d'icône.",
        'Ignorer les raccourcis clavier globaux quand un champ ou une modale est actif.',
      ]}
      dontItems={[
        'Masquer un bouton arrivé en butée au lieu de le désactiver.',
        'Compter uniquement sur title= pour décrire une commande.',
      ]}
    />

    <ComponentSheet
      id="comp-bandeau"
      number="6.26"
      title="Bandeau d'état persistant (moteur d'analyse)"
      demo={<EngineBannerDemo />}
      whenToUse={
        <p>
          Pour afficher en continu l&apos;état du moteur (<code>EngineBanner.tsx</code>,{' '}
          <code>CompactEvalStrip.tsx</code>). Distinct d&apos;un toast ponctuel.
        </p>
      }
      howToUse={
        <>
          <p>
            Cinq états sur place (chargement, prêt, analyse, hors-ligne, erreur) dans une région{' '}
            <code>role=&quot;status&quot;</code> / <code>aria-live=&quot;polite&quot;</code> avec
            bordure latérale <code>4 px</code>.
          </p>
          <p>
            <strong>
              Écarts actuels dans le code (décision <code>DS-04</code>) :
            </strong>{' '}
            <code>EngineBanner.tsx</code> et <code>CompactEvalStrip.tsx</code> n&apos;exposent pas
            encore <code>role=&quot;status&quot;</code> ni <code>aria-live=&quot;polite&quot;</code>
            .
          </p>
        </>
      }
      doItems={[
        'Réserver la hauteur du bandeau pour éviter tout décalage du plateau.',
        "Garder l'action de récupération (« Réglages ») active en hors-ligne et en erreur.",
      ]}
      dontItems={[
        'Ajouter un bouton « Fermer » sur un bandeau persistant.',
        'Utiliser role="alert" sur chaque mise à jour de profondeur.',
      ]}
    />

    <ComponentSheet
      id="comp-depot"
      number="6.27"
      title="Zone de dépôt de fichier (import PGN)"
      demo={<PgnDropzoneDemo />}
      whenToUse={
        <p>
          Pour l&apos;import de parties PGN (<code>PgnImportTab.tsx</code>) en complément du bouton
          « Parcourir » et du collage de texte.
        </p>
      }
      howToUse={
        <>
          <p>
            <strong>Existant :</strong> glisser-déposer, input fichier <code>.pgn,.txt</code> et
            collage texte. <strong>Proposition :</strong> 6 états sur place (repos, survol accepté,
            survol refusé, lecture, succès, erreur), validation type/taille avant lecture.
          </p>
          <p>
            <strong>
              Écart actuel dans le code (décision <code>DS-05</code>) :
            </strong>{' '}
            <code>PgnImportTab.tsx</code> ne distingue pas encore survol accepté et refusé et ne
            vérifie pas la taille avant <code>FileReader.readAsText</code>.
          </p>
        </>
      }
      doItems={[
        'Indiquer dès le repos les formats (.pgn, .txt) et la taille maximale (1 Mo).',
        'Garder Parcourir et Coller toujours accessibles au clavier.',
      ]}
      dontItems={[
        "Faire du glisser-déposer le seul moyen d'importer un fichier.",
        'Signaler un refus par une bordure rouge seule sans motif textuel.',
      ]}
    />

    <ComponentSheet
      id="comp-navigation"
      number="6.28"
      title="Élément de navigation (barre latérale et tiroir mobile)"
      demo={<SidebarNavDemo />}
      whenToUse={
        <p>
          Pour changer de destination principale (modes de jeu) et accéder aux outils transverses
          depuis <code>Sidebar.tsx</code>.
        </p>
      }
      howToUse={
        <>
          <p>
            Encapsuler dans <code>&lt;nav&gt;</code>, séparer modes (
            <code>aria-current=&quot;page&quot;</code>) et outils (
            <code>role=&quot;group&quot;</code>). En mode replié (<code>68 px</code>), cibles{' '}
            <code>44 × 44 px</code>, <code>aria-label</code> et infobulle au focus.
          </p>
          <p>
            <strong>
              Écart actuel dans le code (décision <code>DS-06</code>) :
            </strong>{' '}
            <code>Sidebar.tsx</code> n&apos;expose pas encore <code>&lt;nav&gt;</code> ni{' '}
            <code>aria-current=&quot;page&quot;</code> et utilise <code>w-10 h-10</code> replié.
          </p>
        </>
      }
      doItems={[
        'Associer aria-current="page", un filet latéral et un marqueur géométrique.',
        'Fournir un aria-label et une infobulle au focus sur chaque icône repliée.',
      ]}
      dontItems={[
        'Indiquer le mode actif par une couleur de fond seule.',
        'Appliquer aria-current aux actions secondaires qui ouvrent une modale.',
      ]}
    />
    <BoardSurroundSheets />
  </>
);
