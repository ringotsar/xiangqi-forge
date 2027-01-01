/**
 * Component usage sheets §6.29 (Mobile Board Sheet), §6.30 (Evaluation
 * Visualizations), and §6.31 (Player Compartment).
 *
 * @remarks
 * Extracted from `AppTargetSheets.tsx` (issue #347, lot 11); markup
 * unchanged, rendered by `AppTargetSheets` after §6.25–§6.28.
 *
 * @packageDocumentation
 */
import React from 'react';
import { ComponentSheet } from '../../components/ComponentSheet';
import { HexSwatch } from '../../components/HexSwatch';
import { PlayerCompartmentDemo } from '../../targets/PlayerCompartmentDemo';
import { EvaluationVizDemo } from '../../targets/EvaluationVizDemo';
import { MobileSheetDemo } from '../../targets/MobileSheetDemo';

/** Renders §6.29 through §6.31. */
export const BoardSurroundSheets: React.FC = () => (
  <>
    <ComponentSheet
      id="comp-feuille-mobile"
      number="6.29"
      title="Feuille mobile à onglets (MobileBoardSheet)"
      demo={<MobileSheetDemo />}
      whenToUse={
        <p>
          Sur téléphone (<code>390 px</code>) pour consulter les panneaux secondaires du plateau (
          <code>MobileBoardSheet.tsx</code>) en gardant la coque figée à <code>100dvh</code>.
        </p>
      }
      howToUse={
        <>
          <p>
            <strong>Existant :</strong> hauteur plafonnée à <code>78dvh</code>, barre{' '}
            <code>role=&quot;tablist&quot;</code>, fermeture <code>×</code> / <code>Échap</code> /
            voile. <strong>Proposition :</strong> poignée visuelle de fermeture en haut de feuille
            et flèches <code>Gauche</code>/<code>Droite</code>/<code>Début</code>/<code>Fin</code> (
            <strong>
              décision <code>DS-09</code>
            </strong>
            ).
          </p>
        </>
      }
      doItems={[
        'Restituer le focus au déclencheur et neutraliser les raccourcis plateau à l’ouverture.',
        "Conserver l'en-tête et la barre d'onglets fixes.",
      ]}
      dontItems={[
        'Laisser la feuille dépasser 78dvh ou provoquer un scroll de page.',
        'Empiler une seconde modale au-dessus de la feuille mobile.',
      ]}
    />

    <ComponentSheet
      id="comp-evaluation"
      number="6.30"
      title="Visualisations d'évaluation (barre latérale, bande compacte et graphe)"
      demo={<EvaluationVizDemo />}
      whenToUse={
        <p>
          Pour lire l&apos;évaluation moteur via <code>EvaluationBar.tsx</code>,{' '}
          <code>CompactEvalStrip.tsx</code> et <code>EvaluationGraph.tsx</code>.
        </p>
      }
      howToUse={
        <>
          <p>
            Rouge (<HexSwatch hex="#DC2626" /> / <HexSwatch hex="#EF4444" />) et Noir (
            <HexSwatch hex="#56799C" /> / <HexSwatch hex="#6C93B9" /> ; barre{' '}
            <HexSwatch hex="#334155" />
            ), ligne zéro ambre <HexSwatch hex="#D97706" />.
          </p>
          <p>
            Pastilles AA : clair Rouge <HexSwatch hex="#991B1B" /> / <HexSwatch hex="#FEF2F2" />,
            Égalité <HexSwatch hex="#334155" /> / <HexSwatch hex="#F1F5F9" />, Noir{' '}
            <HexSwatch hex="#1E3A5F" /> / <HexSwatch hex="#EEF4FA" /> ; sombre Rouge{' '}
            <HexSwatch hex="#FECACA" /> / <HexSwatch hex="#450A0A" />, Égalité{' '}
            <HexSwatch hex="#E2E8F0" /> / <HexSwatch hex="#1E293B" />, Noir{' '}
            <HexSwatch hex="#DBEAFE" /> / <HexSwatch hex="#172554" />.
          </p>
        </>
      }
      doItems={[
        'Doubler la couleur par un score signé en chasse fixe (+2.4, 0.0, -2.8, M3).',
        'Conserver une largeur fixe sur la pastille de score (tabular-nums).',
      ]}
      dontItems={[
        'Relier des demi-coups non évalués par un segment à zéro.',
        <>
          Employer <HexSwatch hex="#56799C" /> comme texte courant sur fond clair.
        </>,
      ]}
    />

    <ComponentSheet
      id="comp-joueur"
      number="6.31"
      title="Compartiment joueur (identité, horloge, captures)"
      demo={<PlayerCompartmentDemo />}
      whenToUse={
        <p>
          Pour le bloc d&apos;un camp autour du plateau (<code>PlayerCompartment.tsx</code>) :
          avatar, nom et Elo, horloge ou badge « réflexion », pièces capturées, avantage matériel et
          badge du moteur dégradé. Un seul composant, instancié en haut et en bas pour les deux
          camps — ou en colonne de droite quand la hauteur est limitée. La démonstration ci-dessus
          monte le <strong>composant partagé</strong> <code>@xiangqi-forge/ui</code> (
          <code>PlayerCompartment.tsx</code>) : l&apos;application le rend via son wrapper i18n de{' '}
          <code>board-ui</code>, la charte fournit des libellés français — même rendu des deux
          côtés, seuls les scénarios du sélecteur sont locaux à la charte.
        </p>
      }
      howToUse={
        <>
          <p>
            <strong>Un gabarit deux lignes à toutes les largeurs</strong> (mobile et desktop) :
            avatar rond à gauche sur les deux lignes, avec liseré ; ligne 1 à gauche = nom et Elo
            (sans bouton ⓘ) ; ligne 1 à droite = horloge ou badge « réflexion » ; ligne 2 à gauche =
            captures et pastille d&apos;avantage matériel ; ligne 2 à droite = badge du moteur
            dégradé. Hauteurs verrouillées identiques pour les deux camps : <code>56 px</code> en
            mobile (disque <code>42 px</code>, lignes de <code>20 px</code>), <code>66 px</code> à
            partir de <code>640 px</code> (disque <code>52 px</code>, lignes de <code>24 px</code>)
            ; captures sur une seule ligne à défilement interne masqué.
          </p>
          <p>
            <strong>Hauteur limitée : compartiments à droite.</strong> En paysage à hauteur limitée
            (téléphone ou tablette tournés, fenêtre desktop basse — <code>max-height: 900px</code>),
            les deux compartiments quittent le haut et le bas du plateau pour une colonne à sa
            droite (camp du haut en haut de colonne) : le plateau garde toute la hauteur du stage,
            le fit ne soustrait plus que la largeur de la colonne. Sur téléphone paysage, cette même
            colonne accueille aussi la barre d&apos;actions mobile et la bande d&apos;évaluation
            compacte : tout ce qui n&apos;est pas le plateau tient dans la seule colonne de droite
            (capture utilisateur, 2026-12-28), et le badge réflexion y garde son libellé.
          </p>
          <p>
            <strong>Badge « réflexion » à la place de l&apos;horloge.</strong> En partie sans
            horloge, il occupe le même emplacement que l&apos;horloge en cadence (ligne 1 à droite,
            à toutes les largeurs). En cadence, c&apos;est le CPU tournant et le liseré de
            l&apos;horloge qui portent la couleur pendant la réflexion du bot.
          </p>
          <p>
            <strong>Code couleur du moteur qui calcule, verrouillé.</strong> Vert{' '}
            <HexSwatch hex="#059669" /> moteur standard, rouge <HexSwatch hex="#DC2626" />{' '}
            évaluateur fallback, orange <HexSwatch hex="#EA580C" /> réservé au futur moteur Rust. Le
            statut vient du moteur <em>du bot du camp</em> (
            <code>OpponentEngine.lastMoveEngineKind(camp)</code> ('ok' | 'fallback' | 'rust'),
            verrouillé par camp, jamais de celui d&apos;analyse. Le badge « SECOURS » (rouge) ou «
            RUST » (orange) de la ligne 2 à droite signale en permanence le kind dégradé verrouillé
            — <strong>sauf en humanVsBot, où il est masqué</strong> (le badge réflexion et
            l&apos;horloge y portent déjà la couleur) ; en flex (2026-12-29) ses deux lignes ont des
            largeurs indépendantes, il ne taxe que la ligne 2. Après un échec du worker, il persiste
            entre les tours et pendant les tentatives de redémarrage aux tours suivants, et ne
            disparaît que lorsque la poignée de main <code>uciok</code> → <code>readyok</code>{' '}
            réussit (en plein tour) ou qu&apos;un coup est joué par le worker.
          </p>
        </>
      }
      doItems={[
        'Ne jamais modifier la bordure du compartiment au trait : seul l’anneau rotatif de l’avatar signale le tour — et il disparaît dès que la partie est terminée, quand plus aucun camp n’est au trait.',
        'Conserver les mêmes hauteurs verrouillées pour les deux camps à chaque largeur (56 px mobile, 66 px desktop), horloge et badges compris.',
        'En paysage à hauteur limitée, placer les compartiments en colonne à droite du plateau.',
        'Ancrer les captures en haut de leur ligne, scrollbar masquée en portrait.',
        'Tester le pire cas de fin de partie avec le scénario « Pire cas » de la démonstration (360 px, captures complètes des deux camps, avantage +24, horloge basse, badge moteur visible) : captures, avantage et badge moteur tiennent sur la ligne 2 sans rogner la dernière pièce ; en dessous de cette largeur, la ligne 2 défile en interne plutôt que de couper le layout.',
      ]}
      dontItems={[
        'Piloter la couleur du badge par l’état du moteur d’analyse.',
        'Réintroduire le bouton ⓘ dans la ligne d’identité, ou un profil une ligne sur desktop : le gabarit deux lignes est unique.',
        'Afficher le badge moteur de ligne 2 en humanVsBot.',
        'Centrer verticalement les jetons dans un conteneur défilant (clipping de la scrollbar).',
        'Afficher une mention « aucune prise » quand la liste est vide.',
      ]}
    />
  </>
);
