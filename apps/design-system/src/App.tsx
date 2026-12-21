/**
 * Root shell for the compiled Xiangqi Forge design system application.
 *
 * @remarks
 * Lot 2 renders the complete editorial foundations (§1–§5, §6.1–§6.3, §7, §8),
 * palette driven by `@xiangqi-forge/design`, interactive layout/motion/comparison
 * labs, and the live App ↔ Charter parity registry. Lots 3 and 4 replace the
 * `#echiquier` and `#65-fiches-usage-composants` placeholders with the target
 * board lab and 25 component sheets (`ADR-030`).
 *
 * @packageDocumentation
 */
import React from 'react';
import { CharterSidebar, type TocGroup, type TocItem } from './components/CharterSidebar';
import { ThemeFab } from './components/ThemeFab';
import { BrandSection } from './sections/BrandSection';
import { DecorSection } from './sections/DecorSection';
import { GovernanceSection } from './sections/GovernanceSection';
import { IconsShadowsSection } from './sections/IconsShadowsSection';
import { LayoutMotionSection } from './sections/LayoutMotionSection';
import { PaletteSection } from './sections/PaletteSection';
import { TypographySection } from './sections/TypographySection';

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
        children: [{ id: 'etats', label: 'États de commande (Lot 4)' }],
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
    children: [{ id: 'regle-de-mise-a-jour', label: 'Règle de mise à jour' }],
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
              <img src="/logo_circle.svg" alt="" />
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
              Les polices Outfit et JetBrains Mono sont chargées depuis Google Fonts ; sans
              connexion, des polices de remplacement s’affichent.
            </p>
          </header>

          <section id="reference" className="reference">
            <BrandSection />
            <PaletteSection />
            <TypographySection />
            <DecorSection />
            <IconsShadowsSection />

            <h3 id="64-echiquier-et-calques">
              6.4 Échiquier et calques — existant, choix validés et feuille de route
            </h3>
            <section id="echiquier" className="example">
              <h4>Laboratoire échiquier cible (Lot 3)</h4>
              <p className="small">
                La migration du laboratoire interactif de l&apos;échiquier cible et de son calcul de
                contraste est prévue au Lot 3.
              </p>
            </section>

            <h3 id="65-fiches-usage-composants">6.5 Fiches d&apos;usage des composants</h3>
            <section id="etats" className="example">
              <h4>États de commande et 25 fiches composants (Lot 4)</h4>
              <p className="small">
                Les 25 fiches composants et le laboratoire d&apos;états seront migrés au Lot 4 sans
                écraser les rendus cibles.
              </p>
            </section>

            <LayoutMotionSection />
            <GovernanceSection />
          </section>
        </main>
      </div>

      <ThemeFab />
    </>
  );
}
