/**
 * Target dark/light home action cards preview (`§6.7`).
 *
 * @packageDocumentation
 */
import React, { useState } from 'react';
import { Bot, Cog, FlaskConical } from 'lucide-react';

/** Renders the dual-theme home action card stack preserved as redesign target. */
export const DarkHomeCardsDemo: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [status, setStatus] = useState('Aucun bouton activé.');

  return (
    <>
      <div className="status-tools" aria-label="Apparence des cartes d'accueil">
        <button
          className="state-chip card-theme-toggle"
          type="button"
          data-card-theme="light"
          aria-pressed={theme === 'light'}
          onClick={() => setTheme('light')}
        >
          Clair
        </button>
        <button
          className="state-chip card-theme-toggle"
          type="button"
          data-card-theme="dark"
          aria-pressed={theme === 'dark'}
          onClick={() => setTheme('dark')}
        >
          Sombre
        </button>
      </div>
      <div className={`preview theme-${theme}`} id="card-theme-preview">
        <div className="preview-inner">
          <div className="dark-home-demo">
            <div className="dark-home-actions">
              <button
                type="button"
                className="dark-home-button dark-home-primary"
                data-dark-home-action="Jouer vs Robot"
                onClick={() => setStatus('Bouton activé : Jouer vs Robot.')}
              >
                <span className="dark-home-icon" aria-hidden="true">
                  <Bot />
                </span>
                <span className="dark-home-text">
                  <span className="dark-home-title">Jouer vs Robot</span>
                  <span className="dark-home-detail">Partie contre l'ordinateur rapide</span>
                </span>
              </button>
              <button
                type="button"
                className="dark-home-button"
                data-dark-home-action="Laboratoire"
                onClick={() => setStatus('Bouton activé : Laboratoire.')}
              >
                <span className="dark-home-icon" aria-hidden="true">
                  <FlaskConical />
                </span>
                <span className="dark-home-text">
                  <span className="dark-home-title">Laboratoire</span>
                  <span className="dark-home-detail">Adversaire réglable</span>
                </span>
              </button>
              <button
                type="button"
                className="dark-home-button"
                data-dark-home-action="Analyse"
                onClick={() => setStatus('Bouton activé : Analyse.')}
              >
                <span className="dark-home-icon" aria-hidden="true">
                  <Cog />
                </span>
                <span className="dark-home-text">
                  <span className="dark-home-title">Analyse</span>
                  <span className="dark-home-detail">Explorer librement avec le moteur</span>
                </span>
              </button>
              <button
                type="button"
                className="dark-home-button dark-home-more"
                data-dark-home-action="Plus"
                onClick={() => setStatus('Bouton activé : Plus.')}
              >
                <span className="dark-home-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <span>Plus</span>
              </button>
            </div>
          </div>
          <p className="small" id="dark-home-status" role="status">
            {status}
          </p>
        </div>
      </div>
    </>
  );
};
