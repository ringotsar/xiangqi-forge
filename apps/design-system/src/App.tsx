/**
 * Root shell for the compiled Xiangqi Forge design system application.
 *
 * @remarks
 * Lot 1 delivers the workspace foundation: shared `@xiangqi-forge/ui`
 * primitives, `@xiangqi-forge/design` tokens, collapsible navigation, theme
 * toggle, and the live App ↔ Charter parity registry. Full §§1–8 content, the
 * target board lab, and the 25 component sheets migrate in Lots 2–4 without
 * overwriting any target design with older application UI (`ADR-030`).
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { UI_INTERFACE_TOKENS } from '@xiangqi-forge/design';
import { Button, SegmentedControl } from '@xiangqi-forge/ui';
import { CharterSidebar, type TocGroup } from './components/CharterSidebar';
import { ParitySummaryTable } from './components/ParitySummaryTable';
import { ThemeFab } from './components/ThemeFab';
import { repoFileUrl } from './lib/repo-links';

const TOC_GROUPS: readonly TocGroup[] = [
  {
    id: 'fondations',
    label: 'Socle partagé (Lot 1)',
    panelId: 'toc-sub-fondations',
    children: [
      { id: 'socle-primitives', label: 'Primitives @xiangqi-forge/ui' },
      { id: 'socle-jetons', label: 'Jetons @xiangqi-forge/design' },
    ],
  },
  {
    id: 'gouvernance',
    label: 'Divergences App ↔ Charte',
    panelId: 'toc-sub-gouvernance',
  },
];

type PreviewMode = 'primary' | 'secondary' | 'discreet';

/** Main layout of the standalone compiled design system SPA. */
export default function App(): React.ReactElement {
  const [previewMode, setPreviewMode] = useState<PreviewMode>('primary');

  return (
    <>
      <div className="charter-layout">
        <CharterSidebar groups={TOC_GROUPS} />

        <main className="charter-main space-y-10">
          <header className="space-y-2 border-b border-border-warm pb-6">
            <p className="font-mono text-xs uppercase tracking-wider text-text-secondary">
              ADR-030 · Application compilée · Cible de refonte
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-text-primary">
              Charte graphique Xiangqi Forge
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-text-secondary">
              Cette application remplace progressivement la page HTML statique tout en préservant
              les rendus cibles validés pour la refonte graphique de l’application. Les briques déjà
              alignées proviennent directement de{' '}
              <a
                href={repoFileUrl('packages/ui/src/index.ts')}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-brand-accent underline-offset-2 hover:underline"
              >
                @xiangqi-forge/ui
              </a>{' '}
              et{' '}
              <a
                href={repoFileUrl('packages/design/src/ui-tokens.ts')}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-brand-accent underline-offset-2 hover:underline"
              >
                @xiangqi-forge/design
              </a>
              .
            </p>
          </header>

          <section id="fondations" className="space-y-6">
            <h2 className="text-xl font-bold text-text-primary">Socle partagé (Lot 1)</h2>

            <div
              id="socle-primitives"
              className="rounded-2xl border border-border-warm bg-surface-card p-5 space-y-4"
            >
              <h3 className="text-base font-semibold text-text-primary">
                Primitives partagées (@xiangqi-forge/ui)
              </h3>
              <SegmentedControl<PreviewMode>
                ariaLabel="Variante de bouton prévisualisée"
                value={previewMode}
                onValueChange={setPreviewMode}
                options={[
                  { value: 'primary', label: 'Principal' },
                  { value: 'secondary', label: 'Secondaire' },
                  { value: 'discreet', label: 'Discret' },
                ]}
              />
              <div className="flex flex-wrap items-center gap-3">
                <Button variant={previewMode}>Action d’exemple</Button>
                <Button variant={previewMode} disabled>
                  Désactivé
                </Button>
              </div>
            </div>

            <div
              id="socle-jetons"
              className="rounded-2xl border border-border-warm bg-surface-card p-5 space-y-2"
            >
              <h3 className="text-base font-semibold text-text-primary">
                Jetons sémantiques (@xiangqi-forge/design)
              </h3>
              <p className="text-sm text-text-secondary">
                <strong className="text-text-primary">{UI_INTERFACE_TOKENS.length}</strong> jetons
                d’interface synchronisés avec{' '}
                <code className="font-mono text-xs">packages/ui/src/styles.css</code>.
              </p>
            </div>
          </section>

          <section id="gouvernance" className="space-y-4">
            <h2 className="text-xl font-bold text-text-primary">
              Matrice des divergences App ↔ Charte
            </h2>
            <p className="max-w-3xl text-sm text-text-secondary">
              Aucun rendu cible n’est écrasé par l’implémentation actuelle de l’application. Chaque
              entrée ci-dessous indique si elle est partagée à l’identique (<em>Aligné</em>),
              partagée avec écarts documentés (<em>Partiel</em>) ou conservée comme référence de
              refonte (<em>Cible charte</em>).
            </p>
            <ParitySummaryTable />
          </section>
        </main>
      </div>

      <ThemeFab />
    </>
  );
}
