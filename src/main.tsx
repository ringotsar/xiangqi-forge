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
import './index.css';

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

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);
