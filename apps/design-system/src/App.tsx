/**
 * Root shell for the compiled Xiangqi Forge design system application.
 *
 * @remarks
 * Renders the complete editorial foundations (§1–§5, §6.1–§6.3, §7, §8),
 * palette driven by `@xiangqi-forge/design`, interactive layout/motion/comparison
 * labs, the live App ↔ Charter parity registry, the target board lab
 * (`§6.4 #echiquier`), and the 25 component usage sheets (§6.5.1–§6.5.25)
 * (`ADR-030`).
 *
 * @packageDocumentation
 */
import React from 'react';
import { CharterSidebar, type TocGroup, type TocItem } from './components/CharterSidebar';
import { ThemeFab } from './components/ThemeFab';
import { BrandSection } from './sections/BrandSection';
import { CommandStatesSection } from './sections/CommandStatesSection';
import { ActionsSheets } from './sections/components/ActionsSheets';
import { AppTargetSheets } from './sections/components/AppTargetSheets';
import { FeedbackListSheets } from './sections/components/FeedbackListSheets';
import { FormSheets } from './sections/components/FormSheets';
import { OverlayDisclosureSheets } from './sections/components/OverlayDisclosureSheets';
import { DecorSection } from './sections/DecorSection';
import { GovernanceSection } from './sections/GovernanceSection';
import { IconsShadowsSection } from './sections/IconsShadowsSection';
import { LayoutMotionSection } from './sections/LayoutMotionSection';
import { PaletteSection } from './sections/PaletteSection';
import { TypographySection } from './sections/TypographySection';
import { BoardLabSection } from './targets/board-lab/BoardLabSection';

const TOC_GROUPS: readonly TocGroup[] = [
  { id: '1-direction-artistique-positionnement', label: '1. Direction artistique' },
  {
    id: '2-identite-de-marque-logotype',
    label: '2. Identité et logo',
    panelId: 'toc-sub-2',
    children: [
      { id: '21-nom-et-signature', label: '2.1 Nom et signature' },
      { id: '22-symbole-officiel-medaillon-du-cavalier', label: '2.2 Médaillon du Cavalier' },
      { id: '23-fichiers-et-declinaisons-public', label: '2.3 Fichiers et déclinaisons' },
      { id: '24-regles-dutilisation-du-logo', label: '2.4 Utilisation du logo' },
    ],
  },
  {
    id: '3-palette-de-couleurs-tokens',
    label: '3. Couleurs',
    panelId: 'toc-sub-3',
    children: [
      {
        id: '31-couleurs-de-marque-daccentuation-existant-sur-laccueil',
        label: '3.1 Marque et accentuation',
      },
      {
        id: '32-surfaces-neutres-mode-clair-reference-maquette',
        label: '3.2 Surfaces mode clair',
      },
      { id: '33-mode-sombre-dark-mode', label: '3.3 Mode sombre' },
      {
        id: '34-palette-du-plateau-par-defaut-srcindexcss-theme',
        label: '3.4 Palette du plateau',
      },
      {
        id: '35-palette-par-usage-pour-une-nouvelle-maquette-choix-valides',
        label: '3.5 Palette par usage',
      },
      { id: '36-accessibilite-contraste', label: '3.6 Accessibilité et contraste' },
    ],
  },
  {
    id: '4-typographie',
    label: '4. Typographie',
    panelId: 'toc-sub-4',
    children: [
      { id: '41-polices-et-usages-dans-lapplication', label: '4.1 Polices et usages' },
      { id: '42-tailles-de-laccueil-existant', label: "4.2 Tailles de l'accueil" },
      {
        id: '43-styles-pour-un-nouvel-ecran-choix-valides',
        label: '4.3 Styles pour nouvel écran',
      },
    ],
  },
  {
    id: '5-elements-decoratifs-motifs-graphiques',
    label: '5. Décor',
    panelId: 'toc-sub-5',
    children: [
      { id: '51-accueil-existant', label: '5.1 Accueil' },
      { id: '52-reutilisation', label: '5.2 Réutilisation' },
    ],
  },
  {
    id: '6-composants-hierarchie-dinterface',
    label: '6. Composants',
    panelId: 'toc-sub-6',
    children: [
      { id: '61-accueil-existant', label: '6.1 Accueil' },
      { id: '62-iconographie-existant-et-choix-valides', label: '6.2 Iconographie' },
      { id: '63-ombres-choix-valides', label: '6.3 Ombres' },
      { id: '64-echiquier-et-calques', label: '6.4 Échiquier et calques' },
      {
        id: '65-fiches-usage-composants',
        label: '6.5 Fiches composants',
        panelId: 'toc-sub-6-5',
        children: [
          { id: 'comp-bouton', label: '6.5.1 Bouton' },
          { id: 'comp-carte', label: "6.5.2 Carte d'action" },
          { id: 'comp-panneau', label: '6.5.3 Panneau de contenu' },
          { id: 'comp-champ', label: '6.5.4 Champ de saisie' },
          { id: 'comp-liste', label: '6.5.5 Liste déroulante' },
          { id: 'comp-segmente', label: '6.5.6 Sélecteur segmenté' },
          { id: 'comp-interrupteur', label: '6.5.7 Interrupteur' },
          { id: 'comp-curseur', label: '6.5.8 Curseur de réglage' },
          { id: 'comp-accordeon', label: '6.5.9 Accordéon' },
          { id: 'comp-progression', label: '6.5.10 Barre de progression' },
          { id: 'comp-dialogue', label: '6.5.11 Dialogue et feuille' },
          { id: 'comp-checkbox', label: '6.5.12 Case à cocher' },
          { id: 'comp-onglets', label: '6.5.13 Onglets' },
          { id: 'comp-alerte', label: '6.5.14 Alerte et toast' },
          { id: 'comp-badge', label: '6.5.15 Badge et puce' },
          { id: 'comp-infobulle', label: '6.5.16 Infobulle' },
          { id: 'comp-vide', label: '6.5.17 État vide' },
          { id: 'comp-pagination', label: '6.5.18 Pagination' },
          { id: 'comp-tableau', label: '6.5.19 Tableau et liste' },
          { id: 'comp-barre-outils', label: "6.5.20 Barre d'outils" },
          { id: 'comp-bandeau', label: '6.5.21 Bandeau moteur' },
          { id: 'comp-depot', label: '6.5.22 Zone de dépôt PGN' },
          { id: 'comp-navigation', label: '6.5.23 Navigation' },
          { id: 'comp-feuille-mobile', label: '6.5.24 Feuille mobile' },
          { id: 'comp-evaluation', label: '6.5.25 Évaluation' },
        ],
      },
    ],
  },
  {
    id: '7-ergonomie-responsive-motion-design',
    label: '7. Composition et animations',
    panelId: 'toc-sub-7',
    children: [
      {
        id: '71-espacements-et-composition-choix-valides',
        label: '7.1 Espacements et composition',
      },
      { id: '72-adaptation-aux-ecrans-existant', label: '7.2 Adaptation aux écrans' },
      { id: '73-animations-et-mouvement', label: '7.3 Animations et mouvement' },
      {
        id: '74-exemple-une-page-de-reglages-fictive-proposition',
        label: '7.4 Exemple de page',
      },
    ],
  },
  {
    id: '8-gouvernance-correspondance-avec-le-code',
    label: '8. Gouvernance',
    panelId: 'toc-sub-8',
    children: [
      { id: 'regle-de-mise-a-jour', label: 'Règle de mise à jour' },
      { id: 'gouvernance-divergences', label: 'Matrice de parité App ↔ Charte' },
    ],
  },
];

const TOC_EXAMPLES: readonly TocItem[] = [
  { id: 'marque', label: 'Logo' },
  { id: 'decor', label: 'Décor' },
  { id: 'couleurs', label: 'Couleurs' },
  { id: 'typographie', label: 'Typographie' },
  { id: 'etats', label: 'États' },
  { id: 'icones', label: 'Icônes et ombres' },
  { id: 'echiquier', label: 'Échiquier et calques' },
  { id: 'composition', label: 'Composition' },
  { id: 'comparaisons', label: 'Comparaisons initiales' },
  { id: 'mouvement', label: 'Animations' },
];

/** Main layout of the standalone compiled design system SPA. */
export default function App(): React.ReactElement {
  return (
    <>
      <div className="charter-layout">
        <CharterSidebar groups={TOC_GROUPS} examples={TOC_EXAMPLES} />

        <main className="charter">
          <header className="charter-header">
            <div className="brand-heading">
              {/* `?v=` mirrors LOGO_SVG_URL (src/modules/app-shell/brand-assets.ts), unimportable from here — bump together. */}
              <img src="/images/logo_circle.svg?v=20261226" alt="" />
              <span>Xiangqi Forge</span>
            </div>
            <h1>Charte graphique</h1>
            <p>
              <strong>
                Cette charte décrit une cible de conception et ne reflète pas nécessairement l’état
                actuel de l’application.
              </strong>
            </p>
            <p>
              Référence interactive de l&apos;identité visuelle, des couleurs clair/sombre, de la
              typographie, des décors, des composants d&apos;interface, de l&apos;échiquier et de
              ses calques d&apos;analyse, ainsi que des règles de composition et d&apos;animation.
            </p>
            <p className="small">
              Les polices Outfit, Inter, JetBrains Mono, Cinzel et Noto Serif SC sont servies
              localement depuis <code>/fonts/</code> (aucune requête vers Google Fonts).
            </p>
          </header>

          <section id="reference" className="reference">
            <BrandSection />
            <PaletteSection />
            <TypographySection />
            <DecorSection />
            <IconsShadowsSection />
            <BoardLabSection />
            <CommandStatesSection />
            <div className="comp-sheets">
              <ActionsSheets />
              <FormSheets />
              <OverlayDisclosureSheets />
              <FeedbackListSheets />
              <AppTargetSheets />
            </div>

            <LayoutMotionSection />
            <GovernanceSection />
          </section>
        </main>
      </div>

      <ThemeFab />
    </>
  );
}
