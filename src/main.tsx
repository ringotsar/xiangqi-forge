/**
 * Mounts the React application and installs top-level browser error handling.
 *
 * @remarks
 * This is the browser entry point: global event listeners and DOM mounting live
 * here, while application composition is delegated to `App`.
 *
 * @packageDocumentation
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './modules/board-ui/ErrorBoundary';
import { DEFAULT_LANGUAGE } from '@xiangqi-forge/core/i18n';
import { resolveBootLanguage } from './modules/i18n/boot-language';
import { loadDictionary } from './modules/i18n/dictionary-loader';
import './index.css';

/**
 * Longest wait tolerated before mounting without the boot language.
 *
 * @remarks
 * A ceiling, not a target: the download is one small chunk, but a request that hangs
 * must not leave the visitor in front of a blank page. Past this delay the application
 * mounts in the default language, and the provider swaps as soon as the dictionary
 * lands.
 */
const BOOT_DICTIONARY_TIMEOUT_MS = 1200;

// In production, suppress uncaught error traces from leaking into browser dialogs or overlays
if (import.meta.env.PROD && typeof window !== 'undefined') {
  window.addEventListener('error', (event: ErrorEvent) => {
    // Prevent default browser banner or third-party overlay leaking technical stack details
    event.preventDefault();
  });

  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    // Prevent unhandled promise rejection popups
    event.preventDefault();
  });
}

function mount(): void {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>,
  );
}

const bootLanguage = resolveBootLanguage();

if (bootLanguage === DEFAULT_LANGUAGE) {
  // The default dictionary is in the entry chunk: nothing to wait for.
  mount();
} else {
  // Someone reads a language we no longer bundle. Fetch that one chunk before the
  // first paint, so the interface never appears in a language they did not ask for.
  void Promise.race([
    loadDictionary(bootLanguage).catch(() => undefined),
    new Promise((resolve) => {
      setTimeout(resolve, BOOT_DICTIONARY_TIMEOUT_MS);
    }),
  ]).then(mount);
}
