/**
 * Component usage sheets §6.18 (Tabs) and §6.19 (Alert & Toast).
 *
 * @remarks
 * Extracted from `OverlayDisclosureSheets.tsx` (issue #347, lot 11);
 * markup and demo state unchanged, rendered in the same order.
 *
 * @packageDocumentation
 */
import React, { useRef, useState } from 'react';
import { ComponentSheet } from '../../components/ComponentSheet';

const TAB_ITEMS = [
  { label: 'Coups', panel: 'Coups : liste chronologique des demi-coups joués.' },
  {
    label: 'Analyse',
    panel: 'Analyse : meilleures variantes Multi-PV et menaces détectées.',
  },
  {
    label: 'Ouvertures',
    panel: 'Ouvertures : fréquences statistiques des suites de référence.',
  },
] as const;

/** Renders §6.18 and §6.19. */
export const TabsAlertSheets: React.FC = () => {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [activeTab, setActiveTab] = useState(0);
  const [alertState, setAlertState] = useState<'warning' | 'hidden' | 'toast'>('warning');

  return (
    <>
      <ComponentSheet
        id="comp-onglets"
        number="6.18"
        title="Onglets (role=tablist)"
        demo={
          <>
            <div
              className="demo-tabs"
              role="tablist"
              aria-label="Vues du panneau d'analyse"
              id="demo-tabs"
            >
              {TAB_ITEMS.map((item, idx) => (
                <button
                  key={item.label}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  id={`demo-tab-${idx}`}
                  role="tab"
                  aria-selected={activeTab === idx}
                  aria-controls="demo-tab-panel"
                  tabIndex={activeTab === idx ? 0 : -1}
                  data-label={item.label}
                  onClick={() => setActiveTab(idx)}
                  onKeyDown={(event) => {
                    let next = -1;
                    if (event.key === 'ArrowRight') next = (idx + 1) % TAB_ITEMS.length;
                    else if (event.key === 'ArrowLeft')
                      next = (idx - 1 + TAB_ITEMS.length) % TAB_ITEMS.length;
                    else if (event.key === 'Home') next = 0;
                    else if (event.key === 'End') next = TAB_ITEMS.length - 1;
                    if (next >= 0) {
                      event.preventDefault();
                      setActiveTab(next);
                      tabRefs.current[next]?.focus();
                    }
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div
              className="demo-tab-panel"
              role="tabpanel"
              id="demo-tab-panel"
              aria-labelledby={`demo-tab-${activeTab}`}
            >
              {TAB_ITEMS[activeTab]?.panel}
            </div>
          </>
        }
        whenToUse={
          <p>
            Pour alterner entre 2 à 4 vues complémentaires d&apos;un même écran sans changer de
            page.
          </p>
        }
        howToUse={
          <p>
            Barre horizontale avec <code>role=&quot;tablist&quot;</code>, boutons{' '}
            <code>role=&quot;tab&quot;</code> (<code>aria-selected</code>) et panneau{' '}
            <code>role=&quot;tabpanel&quot;</code>.
          </p>
        }
        doItems={[
          "Limiter chaque libellé d'onglet à 1 ou 2 mots.",
          'Permettre la navigation au clavier entre onglets.',
        ]}
        dontItems={[
          "Empiler deux rangées d'onglets l'une sur l'autre.",
          'Utiliser des onglets pour un parcours séquentiel par étapes.',
        ]}
      />

      <ComponentSheet
        id="comp-alerte"
        number="6.19"
        title="Bandeau d'alerte et notification temporaire (toast)"
        demo={
          <>
            <div
              className={alertState === 'toast' ? 'demo-toast' : 'demo-alert'}
              role="status"
              id="demo-component-alert"
              hidden={alertState === 'hidden'}
            >
              {alertState === 'toast' ? (
                'Confirmation : FEN copié.'
              ) : (
                <>
                  <strong>Avertissement :</strong> le fournisseur distant est indisponible ;
                  l&apos;analyse poursuit avec le moteur local hors-ligne.
                </>
              )}
            </div>
            <button
              type="button"
              className="sample-button discreet"
              id="demo-component-alert-dismiss"
              onClick={() => setAlertState('hidden')}
            >
              Masquer l&apos;avertissement
            </button>
            <button
              type="button"
              className="sample-button"
              id="demo-component-alert-show"
              onClick={() => setAlertState('toast')}
            >
              Afficher une confirmation
            </button>
          </>
        }
        whenToUse={
          <p>
            <strong>Bandeau d&apos;alerte ponctuel</strong> pour un avertissement ou erreur
            refermable.{' '}
            <strong>
              Notification temporaire (toast) — cible non implémentée dans l&apos;application
            </strong>{' '}
            (seul un bandeau intégré de 3,5 s existe dans <code>EngineSettingsModal.tsx</code>).
          </p>
        }
        howToUse={
          <p>
            Bordure latérale colorée, icône sémantique et message court. Utiliser{' '}
            <code>role=&quot;status&quot;</code> pour une information et{' '}
            <code>role=&quot;alert&quot;</code> uniquement pour une erreur urgente.
          </p>
        }
        doItems={[
          "Laisser un message d'erreur affiché jusqu'à correction ou fermeture volontaire.",
          "Placer une notification temporaire hors de l'échiquier.",
        ]}
        dontItems={[
          "Faire disparaître automatiquement un message d'erreur.",
          'Empiler plusieurs notifications simultanées couvrant la barre mobile.',
        ]}
      />
    </>
  );
};
