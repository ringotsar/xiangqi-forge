/**
 * Component usage sheets §6.14 (Accordion) and §6.15 (Progress/Loading).
 *
 * @remarks
 * Extracted from `OverlayDisclosureSheets.tsx` (issue #347, lot 11);
 * markup and demo state unchanged, rendered in the same order.
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { ComponentSheet } from '../../components/ComponentSheet';

/** Renders §6.14 and §6.15. */
export const AccordionProgressSheets: React.FC = () => {
  const [progressMode, setProgressMode] = useState<'determinate' | 'indeterminate'>('determinate');
  const [progressVal, setProgressVal] = useState(65);
  const isIndeterminate = progressMode === 'indeterminate';

  return (
    <>
      <ComponentSheet
        id="comp-accordeon"
        number="6.14"
        title="Accordéon / bloc dépliable (<details>)"
        demo={
          <details id="demo-component-accordion">
            <summary>Paramètres avancés</summary>
            <p>Profondeur : 16 demi-coups · Mémoire : 512 Mo</p>
          </details>
        }
        whenToUse={
          <p>
            Pour garder une vue principale simple en repliant des paramètres avancés ou des groupes
            de navigation secondaires.
          </p>
        }
        howToUse={
          <p>
            Utiliser un élément natif <code>&lt;details&gt;</code> / <code>&lt;summary&gt;</code>{' '}
            (ou <code>aria-expanded</code> + <code>aria-controls</code>), muni d&apos;un chevron
            pivotant en <code>200 ms</code>.
          </p>
        }
        doItems={[
          "Garder les réglages avancés repliés par défaut à l'ouverture d'une fenêtre.",
          'Nommer précisément ce qui est masqué (« Paramètres avancés »).',
        ]}
        dontItems={[
          "Imbriquer un lien cliquable ou un bouton à l'intérieur d'un <summary>.",
          'Cacher une action indispensable ou un message d’erreur bloquant dans un bloc replié.',
        ]}
      />

      <ComponentSheet
        id="comp-progression"
        number="6.15"
        title="Barre de progression et état de chargement"
        demo={
          <>
            <div className="demo-progress-controls" role="group" aria-label="Mode de progression">
              <button
                type="button"
                className="state-chip demo-progress-chip"
                data-progress-mode="determinate"
                aria-pressed={!isIndeterminate}
                onClick={() => setProgressMode('determinate')}
              >
                Déterminée (%)
              </button>
              <button
                type="button"
                className="state-chip demo-progress-chip"
                data-progress-mode="indeterminate"
                aria-pressed={isIndeterminate}
                onClick={() => setProgressMode('indeterminate')}
              >
                Indéterminée (plein écran)
              </button>
            </div>
            <div
              className="demo-progress-stage"
              id="demo-progress-stage"
              data-progress-mode={progressMode}
            >
              <div className="demo-progress-panel" data-progress-panel="determinate">
                <div className="demo-progress-wrap">
                  <div className="small demo-progress-header">
                    <span>Revue de partie en cours</span>
                    <code id="demo-progress-text">{progressVal} %</code>
                  </div>
                  <div
                    className="demo-progress-bar"
                    role="progressbar"
                    aria-label="Avancement de la revue de partie"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progressVal}
                    id="demo-progress"
                  >
                    <div
                      className="demo-progress-fill"
                      id="demo-progress-fill"
                      style={{ width: `${progressVal}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="sample-button discreet"
                  id="demo-progress-step"
                  disabled={isIndeterminate}
                  onClick={() =>
                    setProgressVal((prev) => (prev >= 100 ? 20 : Math.min(100, prev + 15)))
                  }
                >
                  Avancer (+15 %)
                </button>
              </div>
              <div
                className="demo-progress-panel demo-fullscreen-loader"
                id="demo-fullscreen-loader"
                data-progress-panel="indeterminate"
                {...(isIndeterminate ? { 'aria-busy': true } : {})}
              >
                <div className="demo-fullscreen-head">
                  <span className="demo-loader-spinner" aria-hidden="true" />
                  <strong>Chargement de l&apos;écran de jeu…</strong>
                  <span className="demo-loader-badge">Durée inconnue</span>
                </div>
                <div
                  className="demo-progress-bar"
                  role="progressbar"
                  aria-label="Chargement de l'écran de jeu"
                  id="demo-progress-indeterminate"
                >
                  <div className="demo-progress-fill-indeterminate" />
                </div>
                <span className="small">
                  Aperçu miniature d&apos;un écran de chargement plein écran : fond neutre sans
                  flash de thème, aucun faux pourcentage, lisible même sans animation.
                </span>
              </div>
            </div>
            <span className="small" role="status" aria-live="polite" id="demo-progress-status">
              {isIndeterminate
                ? 'Mode indéterminé (plein écran) : aria-busy="true", aucun faux pourcentage (aria-valuenow absent).'
                : `Mode déterminé : ${progressVal} % (aria-valuenow renseigné).`}
            </span>
          </>
        }
        whenToUse={
          <p>
            Pour indiquer une opération longue mesurable ou couvrir une attente de durée inconnue (
            <code>ScreenFallback.tsx</code>, démarrage WASM).
          </p>
        }
        howToUse={
          <>
            <p>
              <strong>Déterminée :</strong> <code>role=&quot;progressbar&quot;</code> avec{' '}
              <code>aria-valuenow</code>. <strong>Indéterminée :</strong>{' '}
              <code>aria-busy=&quot;true&quot;</code> et <code>role=&quot;progressbar&quot;</code>{' '}
              sans <code>aria-valuenow</code>.
            </p>
            <p>
              <strong>
                Écart actuel dans le code (décision <code>DS-08</code>) :
              </strong>{' '}
              aucun composant de <code>src/</code> n&apos;expose encore{' '}
              <code>role=&quot;progressbar&quot;</code>.
            </p>
          </>
        }
        doItems={[
          'Afficher aria-valuenow uniquement si la progression est mesurable.',
          'Garantir une lecture statique sous prefers-reduced-motion.',
        ]}
        dontItems={[
          'Inventer un faux pourcentage ou laisser une barre bloquée à 99 %.',
          "Rendre l'attente illisible sans animation.",
        ]}
      />
    </>
  );
};
