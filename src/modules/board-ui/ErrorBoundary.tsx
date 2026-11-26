/**
 * Contains React render failures and presents the application's recovery options.
 *
 * @remarks
 * This boundary is limited to descendant rendering errors; asynchronous failures
 * and domain validation must be handled by their owning layers.
 *
 * @packageDocumentation
 */
import { Component, ErrorInfo, ReactNode } from 'react';
import { resolveBootLanguage } from '../i18n/i18n-context';
import { dictionaryFor } from '../i18n/dictionary-loader';
import {
  ENGINE_SETTINGS_PREFERENCE,
  LANGUAGE_PREFERENCE,
  SHOW_COORDINATES_PREFERENCE,
  THEME_CONFIGURATION_PREFERENCE,
  THEME_MODE_PREFERENCE,
} from '../preferences/registry';
import { removePreference } from '../preferences/preference-storage';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Production-safe Error Boundary:
 * Prevents any component crash from surfacing stack traces, source file paths,
 * or raw technical errors to the user in production.
 */
/** Catches descendant render errors and presents the application's recovery UI. */
export class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public override componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // In production, strictly suppress internal stack traces from UI rendering
  }

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleReset = (): void => {
    if (typeof window === 'undefined') return;
    // Forgetting the appearance and engine preferences lets the application
    // restart on defaults; the keys come from the registry, so a renamed
    // preference cannot silently survive the reset.
    for (const entry of [
      LANGUAGE_PREFERENCE,
      THEME_MODE_PREFERENCE,
      THEME_CONFIGURATION_PREFERENCE,
      SHOW_COORDINATES_PREFERENCE,
      ENGINE_SETTINGS_PREFERENCE,
    ]) {
      removePreference(entry);
    }
    window.location.reload();
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      // Synchronous by construction: the crash screen asks the cache, which always
      // answers — the stored language when its dictionary has already arrived, the
      // default dictionary otherwise. It never waits, never suspends and never fails.
      const { ui } = dictionaryFor(resolveBootLanguage());
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-red-950/60 border border-red-800/60 flex items-center justify-center text-red-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-white">{ui.common.unexpectedError}</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{ui.common.appInterrupted}</p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-all shadow-md"
              >
                {ui.common.reloadApp}
              </button>
              <button
                type="button"
                onClick={this.handleReset}
                className="w-full sm:w-auto px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-all"
              >
                {ui.common.resetData}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
