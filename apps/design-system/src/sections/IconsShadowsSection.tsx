/**
 * §6.1 Home components, §6.2 Iconography, §6.3 Shadows, and `#icones` preview.
 *
 * @packageDocumentation
 */
import React from 'react';
import { BookOpen, X } from 'lucide-react';
import { Button, IconButton } from '@xiangqi-forge/ui';
import { HexSwatch } from '../components/HexSwatch';
import { repoFileUrl } from '../lib/repo-links';

/** Renders §6.1 through §6.3 plus the `#icones` interactive preview. */
export const IconsShadowsSection: React.FC = () => (
  <>
    <h2 id="6-composants-hierarchie-dinterface">6. Composants &amp; Hiérarchie d&apos;interface</h2>
    <p>
      Chaque fiche de composant (§6.6–§6.31) décrit un composant du système, indépendamment de son
      implémentation : <strong>quand l&apos;utiliser</strong>,{' '}
      <strong>comment l&apos;utiliser</strong>, puis les règles <strong>à faire</strong> et{' '}
      <strong>à ne pas faire</strong>. Les dimensions sont en pixels CSS ; les couleurs d&apos;état
      renvoient au tableau §3.5 et les règles communes des commandes à la section §6.5.
    </p>
    <h3 id="61-accueil-existant">6.1 Accueil — existant</h3>
    <p>
      L&apos;en-tête contient <strong>deux commandes en pilule alignées à droite</strong>, espacées
      de <code>8 px</code> : d&apos;abord le sélecteur segmenté de thème (norme §6.11 en pilule
      complète <code>9999 px</code>), puis la capsule de langue. Le sélecteur de thème mesure{' '}
      <code>44 px</code> de haut et regroupe trois boutons radio en icônes (Système, Clair, Sombre)
      de cible <code>44 × 44 px</code> avec infobulle localisée, couleurs sobres sans accent rouge
      (piste{' '}
      <code>
        <HexSwatch hex="#F4EDE0" />
      </code>{' '}
      /{' '}
      <code>
        <HexSwatch hex="#1D293A" />
      </code>
      , pastille active{' '}
      <code>
        <HexSwatch hex="#FFFDF9" />
      </code>{' '}
      /{' '}
      <code>
        <HexSwatch hex="#F5EFE4" />
      </code>
      ) et pastille coulissante de <code>280 ms</code>. La capsule de langue mesure{' '}
      <code>62 × 44 px</code>, affiche un drapeau et un chevron qui tourne à l&apos;ouverture de sa
      liste localisée.
    </p>
    <p>
      L&apos;accroche réserve la hauteur de deux lignes pour que le changement de langue ne déplace
      pas les cartes lorsque sa traduction passe sur une deuxième ligne.
    </p>
    <p>
      Les trois cartes sont empilées avec un écart de <code>10 px</code> en portrait mobile standard
      (<code>8 px</code> compact, <code>12 px</code> à partir de <code>640 px</code>). Leurs coins
      ont un rayon de <code>16 px</code> ; hauteur minimale <code>56 px</code> et pastille
      d&apos;icône de <code>40 × 40 px</code>. En mode clair, « Laboratoire » et « Analyse »
      utilisent une surface claire, une pastille crème{' '}
      <code>
        <HexSwatch hex="#FDF0DA" />
      </code>{' '}
      et une icône sombre. « Plus » utilise la surface sable, une hauteur minimale de{' '}
      <code>44 px</code> et un texte centré.
    </p>
    <p>
      Le menu « Plus » applique le panneau dégradé de <a href="#comp-panneau">§6.8</a> avec des
      entrées{' '}
      <a href={repoFileUrl('packages/ui/src/Button.tsx')} target="_blank" rel="noreferrer">
        <code>Button.tsx</code>
      </a>{' '}
      (<code>variant=&quot;secondary&quot;</code>, <code>shape=&quot;card&quot;</code>) et un bouton
      fermer{' '}
      <a href={repoFileUrl('packages/ui/src/IconButton.tsx')} target="_blank" rel="noreferrer">
        <code>IconButton.tsx</code>
      </a>{' '}
      (<code>variant=&quot;ghost&quot;</code>).
    </p>

    <h3 id="62-iconographie-existant-et-choix-valides">
      6.2 Iconographie — existant et choix validés
    </h3>
    <p>
      Les commandes de l&apos;accueil utilisent les icônes de <code>lucide-react</code> :{' '}
      <code>20 px</code> dans les cartes, <code>16 px</code> pour les trois icônes du sélecteur de
      thème et <code>14 px</code> pour le chevron de langue.
    </p>
    <p>
      <strong>Choix validé :</strong> pour les nouveaux composants, utiliser les mêmes icônes
      linéaires, à <code>20 px</code> dans les actions (et <code>16 px</code> pour le chevron des
      listes déroulantes) ; ne pas leur donner une cible interactive plus petite que{' '}
      <code>44 × 44 px</code>. Une icône seule doit avoir un nom accessible ; une icône décorative
      ne doit pas être annoncée comme une commande.
    </p>

    <section id="icones" className="example">
      <h4>Aperçu : icônes et ombres</h4>
      <div className="preview preview-inner">
        <div className="buttons">
          <IconButton aria-label="Fermer" variant="neutral">
            <X className="h-5 w-5" aria-hidden="true" />
          </IconButton>
          <Button variant="primary">Action principale</Button>
        </div>
        <div className="demo-card">
          <span className="badge">
            <BookOpen aria-hidden="true" />
          </span>
          <span className="card-main card-title">Carte avec ombre douce</span>
        </div>
      </div>
      <p className="small">
        L’ombre de fenêtre est visible dans la fiche dialogue (§6.16). Une icône décorative ne doit
        pas être annoncée comme une commande.
      </p>
    </section>

    <h3 id="63-ombres-choix-valides">6.3 Ombres — choix validés</h3>
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Élément</th>
            <th>Ombre</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Carte secondaire claire</td>
            <td>
              <code>0 4 px 14 px rgba(15, 23, 42, 0.05)</code>
            </td>
          </tr>
          <tr>
            <td>Action principale</td>
            <td>
              <code>0 10 px 24 px -6 px rgba(185, 28, 28, 0.38)</code>
            </td>
          </tr>
          <tr>
            <td>Fenêtre ou liste ouverte</td>
            <td>
              <code>0 12 px 28 px rgba(15, 23, 42, 0.25)</code> ; voile derrière la fenêtre
              uniquement
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      Une ombre suggère une élévation ; elle ne remplace pas une bordure ou un contour de sélection
      visible. Les deux premières valeurs reprennent celles des cartes de l&apos;accueil.
    </p>
  </>
);
