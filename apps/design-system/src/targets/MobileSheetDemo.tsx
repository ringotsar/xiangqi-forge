/**
 * Target tabbed mobile board sheet prototype (`§6.5.24 #comp-feuille-mobile`).
 *
 * @packageDocumentation
 */
import React, { useRef, useState } from 'react';

type SheetTabId = 'moves' | 'analysis' | 'options';

const SHEET_TABS: readonly { readonly id: SheetTabId; readonly label: string }[] = [
  { id: 'moves', label: 'Coups' },
  { id: 'analysis', label: 'Analyse' },
  { id: 'options', label: 'Options' },
];

/** Renders the target mobile bottom-sheet dialog with arrow-key tablist navigation. */
export const MobileSheetDemo: React.FC = () => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SheetTabId>('moves');
  const [status, setStatus] = useState('Feuille fermée — raccourcis clavier du plateau actifs.');

  const selectTab = (
    tab: { readonly id: SheetTabId; readonly label: string },
    focusIndex?: number,
  ): void => {
    setActiveTab(tab.id);
    if (focusIndex !== undefined) tabRefs.current[focusIndex]?.focus();
    if (dialogRef.current?.open) {
      setStatus(
        `Feuille ouverte (onglet ${tab.label}) — raccourcis clavier du plateau neutralisés.`,
      );
    }
  };

  const openSheet = (): void => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    setOpen(true);
    const activeIndex = Math.max(
      0,
      SHEET_TABS.findIndex((item) => item.id === activeTab),
    );
    const current = SHEET_TABS[activeIndex] ?? SHEET_TABS[0];
    if (current) selectTab(current, activeIndex);
  };

  const closeSheet = (): void => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="sample-button"
        id="demo-sheet-open"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="demo-mobile-sheet"
        onClick={openSheet}
      >
        Ouvrir la feuille du plateau
      </button>
      <span className="small" role="status" aria-live="polite" id="demo-sheet-status">
        {status}
      </span>
      <dialog
        ref={dialogRef}
        id="demo-mobile-sheet"
        className="demo-mobile-sheet"
        aria-labelledby="demo-sheet-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeSheet();
        }}
        onClose={() => {
          setOpen(false);
          setStatus('Feuille fermée — raccourcis clavier du plateau actifs.');
          triggerRef.current?.focus();
        }}
      >
        <button
          type="button"
          className="demo-sheet-handle"
          id="demo-sheet-handle"
          aria-label="Fermer la feuille par la poignée"
          onClick={closeSheet}
        >
          <span aria-hidden="true" />
        </button>
        <div className="demo-sheet-header">
          <div className="demo-sheet-title-wrap">
            <span className="demo-sheet-accent" aria-hidden="true" />
            <h4 id="demo-sheet-title">Panneaux du plateau</h4>
            <span className="demo-sheet-ply">12/44</span>
          </div>
          <button
            type="button"
            className="demo-sheet-close"
            id="demo-sheet-close"
            aria-label="Fermer la feuille mobile"
            onClick={closeSheet}
          >
            ×
          </button>
        </div>
        <div
          className="demo-sheet-tablist"
          role="tablist"
          aria-label="Panneaux de la feuille mobile"
          id="demo-sheet-tablist"
        >
          {SHEET_TABS.map((tab, index) => {
            const selected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                className="demo-sheet-tab"
                role="tab"
                id={`demo-sheet-tab-${tab.id}`}
                data-sheet-tab={tab.id}
                data-sheet-label={tab.label}
                aria-selected={selected}
                aria-controls={`demo-sheet-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectTab(tab)}
                onKeyDown={(event) => {
                  let next = -1;
                  if (event.key === 'ArrowRight') next = (index + 1) % SHEET_TABS.length;
                  else if (event.key === 'ArrowLeft')
                    next = (index - 1 + SHEET_TABS.length) % SHEET_TABS.length;
                  else if (event.key === 'Home') next = 0;
                  else if (event.key === 'End') next = SHEET_TABS.length - 1;
                  if (next >= 0) {
                    event.preventDefault();
                    const target = SHEET_TABS[next];
                    if (target) selectTab(target, next);
                  }
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <div className="demo-sheet-body">
          <div
            className="demo-sheet-panel"
            role="tabpanel"
            id="demo-sheet-panel-moves"
            aria-labelledby="demo-sheet-tab-moves"
            hidden={activeTab !== 'moves'}
          >
            <div className="demo-sheet-card">
              <strong>Historique des coups</strong>
              <p className="demo-sheet-moves">1. C2=5 H8+7 · 2. H2+3 R9=8 · 3. R1=2 C8=6</p>
            </div>
          </div>
          <div
            className="demo-sheet-panel"
            role="tabpanel"
            id="demo-sheet-panel-analysis"
            aria-labelledby="demo-sheet-tab-analysis"
            hidden={activeTab !== 'analysis'}
          >
            <div className="demo-sheet-card">
              <strong>Analyse moteur (Multi-PV)</strong>
              <p className="demo-sheet-moves">+0.45 · P7+1 R8+4 H8+7 (profondeur 18)</p>
            </div>
          </div>
          <div
            className="demo-sheet-panel"
            role="tabpanel"
            id="demo-sheet-panel-options"
            aria-labelledby="demo-sheet-tab-options"
            hidden={activeTab !== 'options'}
          >
            <div className="demo-sheet-card">
              <strong>Options d&apos;affichage</strong>
              <p className="small">
                Retourner le plateau, activer les coordonnées et régler les effets sonores sans
                quitter la partie.
              </p>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
};
