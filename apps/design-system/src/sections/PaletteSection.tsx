/**
 * §3 Colour palette & semantic tokens driven directly by `@xiangqi-forge/design`.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { HexSwatch } from '../components/HexSwatch';
import { repoFileUrl } from '../lib/repo-links';
import { DarkPaletteSubsection } from './palette/DarkPaletteSubsection';
import { StateTokensTable } from './palette/StateTokensTable';
import { BOARD_DEFAULT_PALETTE, BrandColorsTable, tokenHex } from './palette/palette-tables';
import { LightSurfacesTable } from './palette/palette-surfaces-table';
import { BoardPaletteTable, UsagePaletteTable } from './palette/palette-board-usage-tables';

export { BOARD_DEFAULT_PALETTE };

/** Renders §3.1 through §3.6 plus the interactive light/dark `#couleurs` preview. */
export const PaletteSection: React.FC = () => {
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>('light');

  return (
    <>
      <h2 id="3-palette-de-couleurs-tokens">3. Palette de couleurs &amp; Tokens</h2>
      <p>
        Chaque code hexadécimal est accompagné d&apos;un échantillon de la couleur opaque
        correspondante. Lorsque le texte précise une transparence, l&apos;échantillon montre la
        couleur avant cette transparence. Les valeurs sémantiques sont lues directement depuis{' '}
        <a href={repoFileUrl('packages/design/src/ui-tokens.ts')} target="_blank" rel="noreferrer">
          <code>UI_INTERFACE_TOKENS</code>
        </a>
        .
      </p>

      <h3 id="31-couleurs-de-marque-daccentuation-existant-sur-laccueil">
        3.1 Couleurs de marque &amp; d&apos;accentuation — existant sur l&apos;accueil
      </h3>
      <BrandColorsTable />

      <h3 id="32-surfaces-neutres-mode-clair-reference-maquette">
        3.2 Surfaces &amp; Neutres — Mode Clair (Référence maquette)
      </h3>
      <LightSurfacesTable />
      <p>
        Le paysage et les rubans sont inclus dans une image : leurs couleurs varient et ne sont pas
        des aplats reproductibles à partir d&apos;une seule valeur. Le dégradé{' '}
        <code>surface.paper</code> est un fond de repli derrière cette image. La préparation et le
        plateau utilisent aussi des gris froids : la palette chaude ci-dessus ne décrit donc pas
        tous les écrans existants.
      </p>

      <DarkPaletteSubsection />

      <h3 id="34-palette-du-plateau-par-defaut-srcindexcss-theme">
        3.4 Palette du plateau par défaut (<code>packages/ui/src/styles.css</code>{' '}
        <code>@theme</code>)
      </h3>
      <BoardPaletteTable />

      <h3 id="35-palette-par-usage-pour-une-nouvelle-maquette-choix-valides">
        3.5 Palette par usage pour une nouvelle maquette — choix validés
      </h3>
      <p>
        Ces associations prolongent l&apos;accueil ; elles ne remplacent pas les couleurs des écrans
        existants. Un fond à 100 % évite qu&apos;un paysage modifie le contraste sous le texte.
      </p>
      <UsagePaletteTable />
      <p>
        Les états danger et succès disposent de leurs propres jetons sémantiques (fond, survol,
        bordure, texte), lus depuis <code>UI_INTERFACE_TOKENS</code> comme le reste de la palette :
      </p>
      <StateTokensTable />
      <p>
        Ne pas transmettre un état par la couleur seule : ajouter un libellé et, si utile, une
        icône. Pour le détail des états, voir §6.5.
      </p>

      <section id="couleurs" className="example">
        <h4>Aperçu : couleurs en clair et en sombre</h4>
        <div className="status-tools">
          <button
            className="state-chip palette-toggle"
            type="button"
            data-theme="light"
            aria-pressed={previewTheme === 'light'}
            onClick={() => setPreviewTheme('light')}
          >
            Clair
          </button>
          <button
            className="state-chip palette-toggle"
            type="button"
            data-theme="dark"
            aria-pressed={previewTheme === 'dark'}
            onClick={() => setPreviewTheme('dark')}
          >
            Sombre
          </button>
        </div>
        <div className={`preview theme-${previewTheme}`} id="palette-preview">
          <div className="preview-inner">
            <h3>Texte principal</h3>
            <p className="muted">Texte secondaire et explication.</p>
            <p className="dark-error">Erreur : un renseignement manque.</p>
            <p className="success">✓ Confirmation : modification enregistrée.</p>
            <p className="small" id="palette-values-light" hidden={previewTheme !== 'light'}>
              Clair : texte <HexSwatch hex={tokenHex('text.primary', 'light')} /> / fond{' '}
              <HexSwatch hex={tokenHex('surface.card', 'light')} /> ; secondaire{' '}
              <HexSwatch hex={tokenHex('text.secondary', 'light')} /> ; discret{' '}
              <HexSwatch hex={tokenHex('surface.card.muted', 'light')} /> ; erreur{' '}
              <HexSwatch hex={tokenHex('focus.ring', 'light')} /> ; confirmation{' '}
              <HexSwatch hex="#166534" /> ; anneau du trait{' '}
              <HexSwatch hex={tokenHex('turn.ring', 'light')} />.
            </p>
            <p className="small" id="palette-values-dark" hidden={previewTheme !== 'dark'}>
              Sombre : texte <HexSwatch hex={tokenHex('text.primary', 'dark')} /> / fond{' '}
              <HexSwatch hex={tokenHex('surface.card', 'dark')} /> ; secondaire{' '}
              <HexSwatch hex={tokenHex('text.secondary', 'dark')} /> ; discret{' '}
              <HexSwatch hex={tokenHex('surface.card.muted', 'dark')} /> ; erreur{' '}
              <HexSwatch hex={tokenHex('focus.ring', 'dark')} /> ; confirmation{' '}
              <HexSwatch hex={tokenHex('text.secondary', 'dark')} /> ; anneau du trait{' '}
              <HexSwatch hex={tokenHex('turn.ring', 'dark')} />.
            </p>
          </div>
        </div>
        <p className="small">
          La couleur seule ne doit pas transmettre une erreur ou une confirmation. Les couleurs
          exactes des états et de la sélection au clavier sont montrées dans la section §6.5.
        </p>
      </section>

      <h3 id="36-accessibilite-contraste">3.6 Accessibilité &amp; contraste</h3>
      <ul>
        <li>
          Respecter un ratio minimum <strong>WCAG AA</strong> (<code>&gt;= 4.5:1</code> pour les
          textes courants et descriptions, <code>&gt;= 3:1</code> pour les grands titres, icônes
          fonctionnelles et bordures de focus).
        </li>
        <li>
          <strong>Choix validé :</strong> conserver un contour de sélection au clavier de{' '}
          <code>2 px</code>, séparé de <code>2 px</code> du composant ; utiliser{' '}
          <code>
            <HexSwatch hex={tokenHex('focus.ring', 'light')} />
          </code>{' '}
          sur fond clair et{' '}
          <code>
            <HexSwatch hex={tokenHex('focus.ring', 'dark')} />
          </code>{' '}
          sur fond sombre. Vérifier son contraste avec les couleurs réellement adjacentes, notamment
          sur une image.
        </li>
      </ul>
      <p>
        Les rapports suivants ont été calculés pour des couleurs <strong>opaques</strong> : texte
        principal clair <code>17,57:1</code>, texte secondaire clair <code>7,46:1</code>, texte
        principal sombre <code>16,31:1</code>, texte secondaire sombre <code>11,49:1</code> ; blanc
        sur les trois étapes du dégradé rouge de gauche à droite <code>4,83:1</code>,{' '}
        <code>5,74:1</code> et <code>6,76:1</code>. Les calculs sur fonds opaques ne garantissent
        pas le contraste d&apos;une couleur transparente sur le paysage : vérifier le rendu effectif
        et chaque état de la maquette.
      </p>
      <hr />
    </>
  );
};
