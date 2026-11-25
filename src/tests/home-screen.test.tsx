// @vitest-environment happy-dom
/**
 * Unit and DOM integration coverage for the D11 / W-15 landing screen (`HomeScreen`),
 * pure `app-screen` navigation helpers, deferred engine activation, 8-locale i18n,
 * and Return-to-Home live-match protection.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  HOME_MORE_MODES,
  HOME_PRIMARY_MODES,
  MatchStatus,
  modeUsesSetupScreen,
  resolveAppScreen,
  shouldRunEngineOnScreen,
  type GameMode,
} from '@xiangqi-forge/core/game-mode';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n';
import App from '../App';
import { audioService } from '../modules/audio';
import { engineService } from '../modules/engine/engine-service';
import { opponentEngine } from '../modules/engine/opponent-engine';
import { SAMPLE_GAMES } from '../modules/game-database';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('app-screen pure navigation rules (D11 / W-15)', () => {
  it('partitions the five game modes between primary home actions and the More sheet', () => {
    expect(HOME_PRIMARY_MODES).toEqual(['humanVsBot', 'lab', 'analysis']);
    expect(HOME_MORE_MODES).toEqual(['humanVsHumanLocal', 'botVsBot']);
    expect([...HOME_PRIMARY_MODES, ...HOME_MORE_MODES]).toHaveLength(5);
  });

  it('identifies the four modes that open a pre-game setup screen', () => {
    expect(modeUsesSetupScreen('humanVsBot')).toBe(true);
    expect(modeUsesSetupScreen('humanVsHumanLocal')).toBe(true);
    expect(modeUsesSetupScreen('lab')).toBe(true);
    expect(modeUsesSetupScreen('analysis')).toBe(false);
    expect(modeUsesSetupScreen('botVsBot')).toBe(true);
  });

  it('projects isAtHome, mode, and matchStatus onto home | setup | board', () => {
    const allModes: readonly GameMode[] = [
      'analysis',
      'humanVsBot',
      'humanVsHumanLocal',
      'botVsBot',
      'lab',
    ];
    const allStatuses = Object.values(MatchStatus);

    for (const mode of allModes) {
      for (const status of allStatuses) {
        expect(resolveAppScreen(true, mode, status)).toBe('home');
      }
    }

    expect(resolveAppScreen(false, 'humanVsBot', MatchStatus.SETUP)).toBe('setup');
    expect(resolveAppScreen(false, 'humanVsHumanLocal', MatchStatus.SETUP)).toBe('setup');
    expect(resolveAppScreen(false, 'lab', MatchStatus.SETUP)).toBe('setup');

    expect(resolveAppScreen(false, 'humanVsBot', MatchStatus.PLAYING)).toBe('board');
    expect(resolveAppScreen(false, 'humanVsBot', MatchStatus.ENDED)).toBe('board');
    expect(resolveAppScreen(false, 'humanVsHumanLocal', MatchStatus.PLAYING)).toBe('board');
    expect(resolveAppScreen(false, 'lab', MatchStatus.PLAYING)).toBe('board');
    expect(resolveAppScreen(false, 'analysis', MatchStatus.IDLE)).toBe('board');
    expect(resolveAppScreen(false, 'analysis', MatchStatus.SETUP)).toBe('board');
    expect(resolveAppScreen(false, 'botVsBot', MatchStatus.PLAYING)).toBe('board');
  });

  it('enables background engine evaluation only on the board screen', () => {
    expect(shouldRunEngineOnScreen('home')).toBe(false);
    expect(shouldRunEngineOnScreen('setup')).toBe(false);
    expect(shouldRunEngineOnScreen('board')).toBe(true);
  });

  it('provides non-empty home translations across all supported locales', () => {
    const entries = Object.entries(TRANSLATIONS);
    expect(entries).toHaveLength(8);
    for (const [code, dictionary] of entries) {
      for (const [key, value] of Object.entries(dictionary.ui.home)) {
        expect(value.trim().length, `${code}.ui.home.${key} must be non-empty`).toBeGreaterThan(0);
      }
    }
  });
});

describe('HomeScreen & shell integration (D11 / W-15)', () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.spyOn(audioService, 'play').mockImplementation(() => {});
    vi.spyOn(audioService, 'playMoveOutcome').mockImplementation(() => {});
    vi.spyOn(opponentEngine, 'requestMove').mockImplementation(() => new Promise(() => {}));
    vi.spyOn(opponentEngine, 'cancel').mockImplementation(() => {});
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
  });

  function byTestId(id: string): HTMLElement | null {
    return document.querySelector(`[data-testid="${id}"]`);
  }

  function clickTestId(id: string): void {
    const el = byTestId(id);
    if (!el) {
      throw new Error(`element not found: [data-testid="${id}"]`);
    }
    act(() => {
      el.click();
    });
  }

  function setTextareaValue(textarea: HTMLTextAreaElement, value: string): void {
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      'value',
    )?.set;
    if (!setter) {
      throw new Error('textarea value setter not found');
    }
    act(() => {
      setter.call(textarea, value);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  it('boots on HomeScreen without mounting the board or starting the engine worker', () => {
    const initSpy = vi.spyOn(engineService, 'init').mockResolvedValue();
    const evalSpy = vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const pauseSpy = vi.spyOn(engineService, 'pause');

    act(() => {
      root.render(<App />);
    });

    expect(byTestId('home-screen')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(byTestId('home-action-humanVsBot')).not.toBeNull();
    expect(byTestId('home-action-lab')).not.toBeNull();
    expect(byTestId('home-action-analysis')).not.toBeNull();
    expect(byTestId('home-btn-more')).not.toBeNull();

    const homeTitle = document.querySelector('h1');
    expect(homeTitle?.textContent).toBe('Xiangqi Forge');
    expect(homeTitle?.querySelectorAll('svg path')).toHaveLength(2);
    expect(homeTitle?.querySelector('svg path:nth-child(2)')?.getAttribute('class')).toContain(
      'fill-[#C81D24]',
    );

    // Deferred engine startup (WA-UX-003): zero worker init, search, or pause calls on Home
    expect(initSpy).not.toHaveBeenCalled();
    expect(evalSpy).not.toHaveBeenCalled();
    expect(pauseSpy).not.toHaveBeenCalled();

    // Entering Analysis mounts the board, initializes the engine once, and starts evaluation
    clickTestId('home-action-analysis');
    expect(byTestId('home-screen')).toBeNull();
    expect(document.querySelector('[data-screen="board"]')).not.toBeNull();
    expect(byTestId('board-area')).not.toBeNull();
    expect(initSpy).toHaveBeenCalledTimes(1);
    expect(evalSpy).toHaveBeenCalledTimes(1);

    // Returning to Home unmounts the board and pauses the engine without re-initializing
    clickTestId('sidebar-go-home');
    expect(byTestId('home-screen')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(initSpy).toHaveBeenCalledTimes(1);
    expect(pauseSpy).toHaveBeenCalledTimes(1);
  });

  it('enters humanVsBot and lab setup screens without rendering the board and returns home directly', () => {
    const initSpy = vi.spyOn(engineService, 'init').mockResolvedValue();
    const evaluateSpy = vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});

    act(() => {
      root.render(<App />);
    });

    clickTestId('home-action-humanVsBot');
    expect(document.querySelector('[data-screen="setup"]')).not.toBeNull();
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsBot');
    expect(byTestId('solo-panel')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(byTestId('xiangqi-board-svg')).toBeNull();
    expect(initSpy).not.toHaveBeenCalled();
    expect(evaluateSpy).not.toHaveBeenCalled();

    clickTestId('setup-back-home');
    expect(byTestId('home-screen')).not.toBeNull();
    expect(byTestId('interrupt-game-modal')).toBeNull();

    clickTestId('home-action-lab');
    expect(document.querySelector('[data-screen="setup"]')).not.toBeNull();
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('lab');
    expect(byTestId('lab-analysis')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(initSpy).not.toHaveBeenCalled();
    expect(evaluateSpy).not.toHaveBeenCalled();

    clickTestId('setup-back-home');
    expect(byTestId('home-screen')).not.toBeNull();
  });

  it('opens the More sheet and routes to Local 2-Player and Bot vs Bot', () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});

    act(() => {
      root.render(<App />);
    });

    clickTestId('home-btn-more');
    expect(byTestId('home-more-modal')).not.toBeNull();
    expect(byTestId('home-more-humanVsHumanLocal')).not.toBeNull();
    expect(byTestId('home-more-botVsBot')).not.toBeNull();
    expect(byTestId('home-more-database')).not.toBeNull();
    expect(byTestId('home-more-import')).not.toBeNull();

    // Closing via Escape and via the close button both keep the user on Home
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(byTestId('home-more-modal')).toBeNull();
    expect(byTestId('home-screen')).not.toBeNull();

    clickTestId('home-btn-more');
    clickTestId('home-more-close');
    expect(byTestId('home-more-modal')).toBeNull();
    expect(byTestId('home-screen')).not.toBeNull();

    // Local 2-Player opens the boardless setup screen
    clickTestId('home-btn-more');
    clickTestId('home-more-humanVsHumanLocal');
    expect(document.querySelector('[data-screen="setup"]')).not.toBeNull();
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsHumanLocal');
    expect(byTestId('human-vs-human-local-panel')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();

    clickTestId('setup-back-home');
    expect(byTestId('home-screen')).not.toBeNull();

    // Bot vs Bot stays boardless until its dedicated preparation is launched
    clickTestId('home-btn-more');
    clickTestId('home-more-botVsBot');
    expect(byTestId('simulation-setup-fields')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(opponentEngine.requestMove).not.toHaveBeenCalled();
    clickTestId('simulation-start');
    expect(opponentEngine.requestMove).toHaveBeenCalledWith(
      expect.objectContaining({ engine: 'fairy-stockfish-hce', nodes: 20_000 }),
    );
    expect(document.querySelector('[data-screen="board"]')).not.toBeNull();
    expect(byTestId('board-area')).not.toBeNull();
  });

  it('stays on Home when closing the famous-games modal and enters Analysis when loading a game or PGN', () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});

    act(() => {
      root.render(<App />);
    });

    // Open database modal from More and close without picking -> remains on Home
    clickTestId('home-btn-more');
    clickTestId('home-more-database');
    expect(byTestId('pgn-modal')).not.toBeNull();
    clickTestId('pgn-modal-close');
    expect(byTestId('pgn-modal')).toBeNull();
    expect(byTestId('home-screen')).not.toBeNull();

    // Pick a famous game -> leaves Home and enters Analysis board
    clickTestId('home-btn-more');
    clickTestId('home-more-database');
    const firstLoadBtn = document.querySelector(
      '[data-testid="btn-load-database-game"]',
    ) as HTMLElement | null;
    expect(firstLoadBtn).not.toBeNull();
    act(() => {
      firstLoadBtn!.click();
    });
    expect(byTestId('home-screen')).toBeNull();
    expect(document.querySelector('[data-screen="board"]')).not.toBeNull();

    // Return home, then paste & import a PGN directly into Analysis
    clickTestId('sidebar-go-home');
    expect(byTestId('home-screen')).not.toBeNull();

    clickTestId('home-btn-more');
    clickTestId('home-more-import');
    const textarea = byTestId('pgn-textarea') as HTMLTextAreaElement | null;
    const sample = SAMPLE_GAMES[1];
    expect(textarea).not.toBeNull();
    expect(sample).toBeDefined();
    setTextareaValue(textarea!, sample!.pgn);
    clickTestId('btn-submit-pgn');
    expect(byTestId('home-screen')).toBeNull();
    expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('0');
  });

  it('guards Return-to-Home with InterruptGameModal during an active live game', () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});

    // Also exercises collapsed sidebar home button variant
    localStorage.setItem('xiangqi_sidebar_collapsed', 'true');

    act(() => {
      root.render(<App />);
    });

    clickTestId('home-btn-more');
    clickTestId('home-more-humanVsHumanLocal');
    clickTestId('human-vs-human-local-start-btn');

    // Request going home mid-match -> confirmation modal surfaces Home as target
    clickTestId('sidebar-go-home');
    const badge = byTestId('interrupt-game-target-badge');
    expect(badge).not.toBeNull();
    expect(badge?.textContent).toContain(TRANSLATIONS.fr.ui.home.navLabel);

    // Cancel preserves the live match
    clickTestId('interrupt-game-cancel-btn');
    expect(byTestId('home-screen')).toBeNull();
    expect(byTestId('board-area')).not.toBeNull();

    // Confirm interrupts the live match and returns to Home
    clickTestId('sidebar-go-home');
    clickTestId('interrupt-game-confirm-btn');
    expect(byTestId('home-screen')).not.toBeNull();
  });

  it('resumes a solo match from the home menu after remounting the app', () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    act(() => root.render(<App />));
    clickTestId('home-action-humanVsBot');
    clickTestId('solo-difficulty-easy');
    clickTestId('solo-side-red');
    clickTestId('solo-start-btn');
    const fen = byTestId('board-area')?.getAttribute('data-fen');
    expect(fen).toBeTruthy();
    clickTestId('sidebar-go-home');
    clickTestId('interrupt-game-cancel-btn');
    expect(byTestId('board-area')?.getAttribute('data-fen')).toBe(fen);
    clickTestId('sidebar-go-home');
    clickTestId('interrupt-game-confirm-btn');
    expect(byTestId('home-screen')).not.toBeNull();

    act(() => root.render(<App key="reloaded" />));
    clickTestId('home-btn-more');
    clickTestId('home-resume-solo');
    expect(byTestId('board-area')?.getAttribute('data-fen')).toBe(fen);
    expect(byTestId('setup-screen')).toBeNull();
    expect(opponentEngine.requestMove).not.toHaveBeenCalled();
    act(() => root.render(<App key="reloaded-again" />));
    clickTestId('home-btn-more');
    expect(byTestId('home-resume-solo')).toBeNull();
  });

  it('keeps the detailed analysis banner opt-in and out of mobile and Laboratory', () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1280);
    const resize = (nextWidth: number) => {
      width.mockReturnValue(nextWidth);
      act(() => window.dispatchEvent(new Event('resize')));
    };
    const closeSettings = () => {
      act(() =>
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
      );
    };

    act(() => root.render(<App />));
    clickTestId('home-action-analysis');
    expect(byTestId('engine-status-bar')).toBeNull();
    clickTestId('btn-open-engine-settings');
    expect(byTestId('settings-analysis-banner')?.getAttribute('aria-checked')).toBe('false');
    clickTestId('settings-analysis-banner');
    closeSettings();
    expect(byTestId('engine-status-bar')).not.toBeNull();
    expect(localStorage.getItem('xiangqi-forge_analysis_banner_v1')).toBe('true');

    resize(390);
    expect(byTestId('compact-eval-score')).not.toBeNull();
    clickTestId('btn-mobile-sheet-options');
    clickTestId('mobile-open-general-settings');
    expect(byTestId('settings-analysis-banner')).toBeNull();
    closeSettings();

    resize(1280);
    expect(byTestId('engine-status-bar')).not.toBeNull();
    clickTestId('sidebar-go-home');
    clickTestId('home-action-lab');
    expect(byTestId('lab-aid-engineBanner')).toBeNull();
    clickTestId('lab-analysis-settings-btn');
    expect(byTestId('settings-analysis-banner')).toBeNull();
    closeSettings();
    clickTestId('solo-start-btn');
    expect(byTestId('engine-status-bar')).toBeNull();
  });

  it('keeps theme and language in the header and opens other utilities from More', () => {
    act(() => {
      root.render(<App />);
    });

    expect(byTestId('theme-selector-chevron')?.classList.contains('rotate-180')).toBe(false);
    clickTestId('dark-mode-toggle');
    expect(byTestId('theme-selector-chevron')?.classList.contains('rotate-180')).toBe(true);
    expect(byTestId('theme-option-system')?.textContent).toContain(
      TRANSLATIONS.fr.header.themeSystem,
    );
    expect(byTestId('theme-option-light')?.textContent).toContain(
      TRANSLATIONS.fr.header.themeLight,
    );
    expect(byTestId('theme-option-dark')?.textContent).toContain(TRANSLATIONS.fr.header.themeDark);
    clickTestId('theme-option-light');
    expect(byTestId('theme-selector-chevron')?.classList.contains('rotate-180')).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    clickTestId('dark-mode-toggle');
    clickTestId('theme-option-dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    const headerControls = byTestId('home-screen')?.querySelectorAll('header button');
    expect(
      Array.from(headerControls ?? [], (button) => button.getAttribute('data-testid')),
    ).toEqual(['dark-mode-toggle', 'language-selector-trigger']);

    // Language selector switches Home text in real time
    clickTestId('language-selector-trigger');
    clickTestId('language-option-en');
    expect(byTestId('home-action-humanVsBot')?.textContent).toContain(
      TRANSLATIONS.en.ui.home.playBot,
    );
    clickTestId('dark-mode-toggle');
    expect(byTestId('theme-option-dark')?.getAttribute('aria-selected')).toBe('true');
    expect(byTestId('theme-option-system')?.textContent).toContain(
      TRANSLATIONS.en.header.themeSystem,
    );
    clickTestId('theme-option-system');

    // General settings is the only entry point to the engine form from Home.
    clickTestId('home-btn-more');
    clickTestId('home-more-settings');
    expect(byTestId('general-settings-dialog')).not.toBeNull();
    expect(byTestId('engine-choice')).toBeNull();
    const coordinates = byTestId('settings-coordinates')?.getAttribute('aria-checked');
    clickTestId('settings-coordinates');
    expect(byTestId('settings-coordinates')?.getAttribute('aria-checked')).not.toBe(coordinates);
    clickTestId('settings-coordinates');
    const sound = byTestId('settings-sound')?.getAttribute('aria-checked');
    clickTestId('settings-sound');
    expect(byTestId('settings-sound')?.getAttribute('aria-checked')).not.toBe(sound);
    clickTestId('settings-sound');
    clickTestId('settings-analysis-engine');
    expect(byTestId('general-settings-dialog')).toBeNull();
    expect(byTestId('engine-choice')).not.toBeNull();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(byTestId('home-screen')).not.toBeNull();

    // License modal opens over Home
    expect(byTestId('home-more-license')).toBeNull();
    clickTestId('home-btn-more');
    clickTestId('home-more-license');
    expect(byTestId('license-modal')).not.toBeNull();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(byTestId('home-screen')).not.toBeNull();
  });

  it('reserves the selection mark in both compact preference menus', () => {
    act(() => root.render(<App />));

    clickTestId('language-selector-trigger');
    const languageOptions = document.querySelectorAll('[data-testid^="language-option-"]');
    expect(languageOptions).toHaveLength(8);
    expect(languageOptions[0]?.querySelector(':scope > svg')?.classList.contains('invisible')).toBe(
      false,
    );
    expect(languageOptions[1]?.querySelector(':scope > svg')?.classList.contains('invisible')).toBe(
      true,
    );
    clickTestId('language-option-en');

    clickTestId('dark-mode-toggle');
    expect(byTestId('theme-option-system')?.querySelector(':scope > svg')).not.toBeNull();
    expect(
      byTestId('theme-option-light')
        ?.querySelector(':scope > svg')
        ?.classList.contains('invisible'),
    ).toBe(true);
    clickTestId('theme-option-light');
    clickTestId('dark-mode-toggle');
    expect(
      byTestId('theme-option-light')
        ?.querySelector(':scope > svg')
        ?.classList.contains('invisible'),
    ).toBe(false);
  });
});
