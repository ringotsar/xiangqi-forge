/**
 * Target persistent engine status banner prototype (`§6.5.21 #comp-bandeau`).
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';

type BannerState = 'loading' | 'ready' | 'analyzing' | 'offline' | 'error';

const BANNER_CHIPS: readonly { readonly key: BannerState; readonly label: string }[] = [
  { key: 'loading', label: 'Chargement' },
  { key: 'ready', label: 'Prêt' },
  { key: 'analyzing', label: 'Analyse' },
  { key: 'offline', label: 'Hors-ligne' },
  { key: 'error', label: 'Erreur' },
];

/** Renders the non-blocking 5-state engine banner target prototype. */
export const EngineBannerDemo: React.FC = () => {
  const [bannerState, setBannerState] = useState<BannerState>('ready');
  const [actionNote, setActionNote] = useState(
    'Le bouton « Réglages » reste actif dans tous les états, y compris dégradé ou erreur.',
  );

  const isBusy = bannerState === 'loading' || bannerState === 'analyzing';

  return (
    <>
      <div className="demo-banner-controls" role="group" aria-label="État du bandeau moteur">
        {BANNER_CHIPS.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className="state-chip demo-banner-chip"
            data-banner-state={chip.key}
            aria-pressed={bannerState === chip.key}
            onClick={() => setBannerState(chip.key)}
          >
            {chip.label}
          </button>
        ))}
      </div>
      <div
        className="demo-banner"
        id="demo-component-banner"
        role="status"
        aria-live="polite"
        data-banner-state={bannerState}
        {...(isBusy ? { 'aria-busy': true } : {})}
      >
        <div className="demo-banner-states">
          <div className="demo-banner-item" data-state-panel="loading">
            <span className="demo-banner-spinner" aria-hidden="true" />
            <strong>Fairy-Stockfish — Chargement…</strong>
            <span>Initialisation du moteur local en cours.</span>
          </div>
          <div className="demo-banner-item" data-state-panel="ready">
            <span aria-hidden="true">✓</span>
            <strong>Fairy-Stockfish — Prêt</strong>
            <span>Moteur local disponible, en attente d&apos;une position.</span>
          </div>
          <div className="demo-banner-item" data-state-panel="analyzing">
            <span className="demo-banner-spinner" aria-hidden="true" />
            <strong>Fairy-Stockfish — Analyse en cours</strong>
            <span className="demo-banner-metric">d18 · 420k n/s</span>
          </div>
          <div className="demo-banner-item" data-state-panel="offline">
            <span aria-hidden="true">⚠</span>
            <strong>Hors-ligne — Moteur de secours (~500 Elo)</strong>
            <span>Fournisseur distant indisponible ; analyse locale active.</span>
          </div>
          <div className="demo-banner-item" data-state-panel="error">
            <span aria-hidden="true">✕</span>
            <strong>Erreur moteur</strong>
            <span>Échec du chargement WASM ; choisissez un autre moteur dans les réglages.</span>
          </div>
        </div>
        <button
          type="button"
          className="sample-button discreet"
          id="demo-banner-settings"
          onClick={() =>
            setActionNote(`Réglages ouverts depuis l'état « ${bannerState} » (action non bloquée).`)
          }
        >
          Réglages
        </button>
      </div>
      <span className="small" role="status" id="demo-banner-action-note">
        {actionNote}
      </span>
    </>
  );
};
