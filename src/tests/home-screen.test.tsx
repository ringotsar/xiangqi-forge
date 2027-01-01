// @vitest-environment happy-dom
/**
 * Unit and DOM integration coverage for the D11 / W-15 landing screen (`HomeScreen`),
 * pure `app-screen` navigation helpers, deferred engine activation, 8-locale i18n,
 * and Return-to-Home live-match protection.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import {
  HOME_MORE_MODES,
  HOME_PRIMARY_MODES,
  MatchStatus,
  modeUsesSetupScreen,
  resolveAppScreen,
  shouldRunEngineOnScreen,
  movesToUciMovetext,
  restoreHumanVsBotMatch,
  snapshotProgress,
  type GameMode,
  type HumanVsBotMatchSnapshot,
} from '@xiangqi-forge/core/game-mode';
import App from '../App';
import { HumanVsBotResumeChoiceDialog } from '../modules/app-shell/HumanVsBotResumeChoiceDialog';
import { LanguageProvider } from '../modules/i18n';
import { audioService } from '../modules/audio';
import { engineService } from '../modules/engine/engine-service';
import {
  loadAllSuspendedHumanVsBotMatches,
  loadSuspendedHumanVsBotMatch,
  saveSuspendedHumanVsBotMatch,
  type SuspendedHumanVsBotMatch,
} from '../modules/solo-game/human-vs-bot-match-storage';

/** Restored FEN of a loaded suspended snapshot (position equality checks). */
function snapshotFen(snapshot: HumanVsBotMatchSnapshot): string | null {
  return (
    restoreHumanVsBotMatch(snapshot, {
      labels: {
        humanName: 'Vous',
        localRedName: 'Rouge',
        localBlackName: 'Noir',
        eventVsBot: 'Contre {bot}',
        eventLocal: 'Locale',
        eventSimulation: 'Simulation',
        sideRed: 'Rouge',
        sideBlack: 'Noir',
      },
      describeBot: (persona) => ({ name: persona, title: 'Robot', elo: 0 }),
      now: new Date(),
    })?.game.getFen() ?? null
  );
}

function loadedFen(persona: 'easy' | 'medium' | 'hard' | 'expert'): string | null {
  const loaded = loadSuspendedHumanVsBotMatch(persona);
  return loaded ? snapshotFen(loaded.snapshot) : null;
}

/** Seeds a one-ply suspended game (bot to move) for the given persona. */
function seedSuspendedSave(persona: 'easy' | 'medium' | 'hard' | 'expert'): void {
  const seeded: HumanVsBotMatchSnapshot = {
    version: 2,
    humanColor: 'red',
    opponent: {
      persona,
      nodes: 2000,
      depth: 4,
      movetimeMs: 1200,
      minMoveDelayMs: 600,
      multiPv: 4,
      skillLevel: 3,
      engine: 'fairy-stockfish-hce',
    },
    clock: { control: TIME_CONTROLS[0]!, remainingMs: { red: 60_000, black: 60_000 } },
    pgn: movesToUciMovetext([{ from: { col: 1, row: 0 }, to: { col: 2, row: 2 } }]),
  };
  expect(saveSuspendedHumanVsBotMatch(seeded)).toBe(true);
}
import {
  MatchClock,
  TIME_CONTROLS,
  UNLIMITED_TIME_CONTROL,
} from '@xiangqi-forge/core/time-control';
import { opponentEngine } from '../modules/engine/opponent-engine';
import { SAMPLE_GAMES } from '../modules/game-database';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

describe('app-screen pure navigation rules (D11 / W-15)', () => {
  it('partitions the five game modes between primary home actions and the More sheet', async () => {
    expect(HOME_PRIMARY_MODES).toEqual(['humanVsBot', 'lab', 'analysis']);
    expect(HOME_MORE_MODES).toEqual(['humanVsHumanLocal', 'botVsBot']);
    expect([...HOME_PRIMARY_MODES, ...HOME_MORE_MODES]).toHaveLength(5);
  });

  it('identifies the four modes that open a pre-game setup screen', async () => {
    expect(modeUsesSetupScreen('humanVsBot')).toBe(true);
    expect(modeUsesSetupScreen('humanVsHumanLocal')).toBe(true);
    expect(modeUsesSetupScreen('lab')).toBe(true);
    expect(modeUsesSetupScreen('analysis')).toBe(false);
    expect(modeUsesSetupScreen('botVsBot')).toBe(true);
  });

  it('projects isAtHome, mode, and matchStatus onto home | setup | board', async () => {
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

  it('enables background engine evaluation only on the board screen', async () => {
    expect(shouldRunEngineOnScreen('home')).toBe(false);
    expect(shouldRunEngineOnScreen('setup')).toBe(false);
    expect(shouldRunEngineOnScreen('board')).toBe(true);
  });

  it('provides non-empty home translations across all supported locales', async () => {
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

  /**
   * Waits until a on-demand screen has replaced its stand-in.
   *
   * @remarks
   * A `React.lazy` import resolves on the module runner's own tick, not in the
   * microtask queue that `act` flushes, so the click helper has to wait for the
   * stand-in to disappear before the assertions read the screen.
   */
  async function settleScreen(): Promise<void> {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (
        !document.querySelector('[data-testid="screen-loading"], [data-testid="windows-loading"]')
      )
        return;
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
      });
    }
  }

  /**
   * Clicks a control and lets whatever the click asks for finish arriving.
   *
   * @remarks
   * Screens and shared dialogs are fetched on demand, so a click that opens one
   * resolves a promise: without awaiting, the assertions below would read the
   * stand-in rather than the thing itself.
   */
  async function clickTestId(id: string): Promise<void> {
    const el = byTestId(id);
    if (!el) {
      throw new Error(`element not found: [data-testid="${id}"]`);
    }
    await act(async () => {
      el.click();
    });
    await settleScreen();
  }

  /**
   * Plays Red's cannon to the centre and waits for the mocked bot reply
   * (black cannon h8e8), so the game reaches 2 plies — the minimum a save
   * is written for (user decision, 2026-12-30).
   */
  async function clickIntersection(id: string): Promise<void> {
    const el = byTestId(id);
    if (!el) {
      throw new Error(`element not found: [data-testid="${id}"]`);
    }
    await act(async () => {
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await settleScreen();
  }

  async function playTwoPlies(): Promise<void> {
    vi.mocked(opponentEngine.requestMove).mockResolvedValue({ uci: 'h8e8' });
    await clickIntersection('intersection-1-2');
    await clickIntersection('intersection-4-2');
    for (let attempt = 0; attempt < 500; attempt += 1) {
      if (byTestId('board-area')?.getAttribute('data-ply') === '2') return;
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
    }
    throw new Error('bot reply never arrived: data-ply did not reach 2');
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

  it('boots on HomeScreen without mounting the board or starting the engine worker', async () => {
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
    await clickTestId('home-action-analysis');
    expect(byTestId('home-screen')).toBeNull();
    expect(document.querySelector('[data-screen="board"]')).not.toBeNull();
    expect(byTestId('board-area')).not.toBeNull();
    expect(initSpy).toHaveBeenCalledTimes(1);
    expect(evalSpy).toHaveBeenCalledTimes(1);

    // Returning to Home unmounts the board and pauses the engine without re-initializing
    await clickTestId('sidebar-go-home');
    expect(byTestId('home-screen')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(initSpy).toHaveBeenCalledTimes(1);
    expect(pauseSpy).toHaveBeenCalledTimes(1);
  });

  it('keeps the shared dialogs unmounted until one of them is opened', async () => {
    act(() => {
      root.render(<App />);
    });

    // Nothing is asked for on the landing screen, so nothing of the dialogs is
    // mounted — and nothing of their chunk is downloaded.
    expect(byTestId('general-settings-dialog')).toBeNull();
    expect(byTestId('settings-analysis-engine')).toBeNull();

    await clickTestId('home-btn-more');
    await clickTestId('home-more-settings');

    expect(byTestId('general-settings-dialog')).not.toBeNull();
    expect(byTestId('settings-analysis-engine')).not.toBeNull();
  });

  it('enters humanVsBot and lab setup screens without rendering the board and returns home directly', async () => {
    const initSpy = vi.spyOn(engineService, 'init').mockResolvedValue();
    const evaluateSpy = vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});

    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-action-humanVsBot');
    expect(document.querySelector('[data-screen="setup"]')).not.toBeNull();
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsBot');
    expect(byTestId('solo-panel')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(byTestId('setup-board-preview')).not.toBeNull();
    expect(initSpy).not.toHaveBeenCalled();
    expect(evaluateSpy).not.toHaveBeenCalled();

    await clickTestId('setup-back-home');
    expect(byTestId('home-screen')).not.toBeNull();
    expect(byTestId('interrupt-game-modal')).toBeNull();

    await clickTestId('home-action-lab');
    expect(document.querySelector('[data-screen="setup"]')).not.toBeNull();
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('lab');
    expect(byTestId('lab-analysis')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(initSpy).not.toHaveBeenCalled();
    expect(evaluateSpy).not.toHaveBeenCalled();

    await clickTestId('setup-back-home');
    expect(byTestId('home-screen')).not.toBeNull();
  });

  it('opens the More sheet and routes to Local 2-Player and Bot vs Bot', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});

    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-btn-more');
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

    await clickTestId('home-btn-more');
    await clickTestId('home-more-close');
    expect(byTestId('home-more-modal')).toBeNull();
    expect(byTestId('home-screen')).not.toBeNull();

    // Local 2-Player opens the boardless setup screen
    await clickTestId('home-btn-more');
    await clickTestId('home-more-humanVsHumanLocal');
    expect(document.querySelector('[data-screen="setup"]')).not.toBeNull();
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsHumanLocal');
    expect(byTestId('human-vs-human-local-panel')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();

    await clickTestId('setup-back-home');
    expect(byTestId('home-screen')).not.toBeNull();

    // Bot vs Bot stays boardless until its dedicated preparation is launched
    await clickTestId('home-btn-more');
    await clickTestId('home-more-botVsBot');
    expect(byTestId('simulation-setup-fields')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(opponentEngine.requestMove).not.toHaveBeenCalled();
    await clickTestId('simulation-start');
    expect(opponentEngine.requestMove).toHaveBeenCalledWith(
      expect.objectContaining({ engine: 'fairy-stockfish-hce', nodes: 20_000 }),
    );
    expect(document.querySelector('[data-screen="board"]')).not.toBeNull();
    expect(byTestId('board-area')).not.toBeNull();
  });

  it('stays on Home when closing the famous-games modal and enters Analysis when loading a game or PGN', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});

    act(() => {
      root.render(<App />);
    });

    // Open database modal from More and close without picking -> remains on Home
    await clickTestId('home-btn-more');
    await clickTestId('home-more-database');
    expect(byTestId('pgn-modal')).not.toBeNull();
    await clickTestId('pgn-modal-close');
    expect(byTestId('pgn-modal')).toBeNull();
    expect(byTestId('home-screen')).not.toBeNull();

    // Pick a famous game -> leaves Home and enters Analysis board
    await clickTestId('home-btn-more');
    await clickTestId('home-more-database');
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
    await clickTestId('sidebar-go-home');
    expect(byTestId('home-screen')).not.toBeNull();

    await clickTestId('home-btn-more');
    await clickTestId('home-more-import');
    const textarea = byTestId('pgn-textarea') as HTMLTextAreaElement | null;
    const sample = SAMPLE_GAMES[1];
    expect(textarea).not.toBeNull();
    expect(sample).toBeDefined();
    setTextareaValue(textarea!, sample!.pgn);
    await clickTestId('btn-submit-pgn');
    expect(byTestId('home-screen')).toBeNull();
    expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('0');
  });

  it('guards Return-to-Home with InterruptGameModal during an active live game', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});

    // Also exercises collapsed sidebar home button variant
    localStorage.setItem('xiangqi_sidebar_collapsed', 'true');

    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-btn-more');
    await clickTestId('home-more-humanVsHumanLocal');
    await clickTestId('human-vs-human-local-start-btn');

    // Request going home mid-match -> confirmation modal surfaces Home as target
    await clickTestId('sidebar-go-home');
    const badge = byTestId('interrupt-game-target-badge');
    expect(badge).not.toBeNull();
    expect(badge?.textContent).toContain(TRANSLATIONS.fr.ui.home.navLabel);

    // Cancel preserves the live match
    await clickTestId('interrupt-game-cancel-btn');
    expect(byTestId('home-screen')).toBeNull();
    expect(byTestId('board-area')).not.toBeNull();

    // Confirm interrupts the live match and returns to Home
    await clickTestId('sidebar-go-home');
    await clickTestId('interrupt-game-confirm-btn');
    expect(byTestId('home-screen')).not.toBeNull();
  });

  it('resumes a humanVsBot match via the start choice after remounting the app', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    await playTwoPlies();
    const fen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
    expect(fen).toBeTruthy();
    await clickTestId('sidebar-go-home');
    await clickTestId('interrupt-game-cancel-btn');
    expect(byTestId('board-area')?.getAttribute('data-fen')).toBe(fen);
    await clickTestId('sidebar-go-home');
    await clickTestId('interrupt-game-confirm-btn');
    expect(byTestId('home-screen')).not.toBeNull();

    act(() => root.render(<App key="reloaded" />));
    // The home More sheet no longer offers a resume entry (user decision,
    // 2026-12-30): resuming goes through the bot setup start choice.
    await clickTestId('home-btn-more');
    expect(byTestId('home-resume-humanVsBot-easy')).toBeNull();
    await clickTestId('home-more-close');
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    expect(byTestId('humanVsBot-resume-choice-dialog')).not.toBeNull();
    // Wider viewports (happy-dom default): centered modal card, not the mobile drawer.
    const resumeBackdropTokens = (byTestId('humanVsBot-resume-choice-dialog')?.className ?? '')
      .split(/\s+/)
      .filter(Boolean);
    expect(resumeBackdropTokens).toContain('items-center');
    const resumePanelTokens = (
      byTestId('humanVsBot-resume-choice-dialog')?.firstElementChild?.className ?? ''
    )
      .split(/\s+/)
      .filter(Boolean);
    expect(resumePanelTokens).toContain('rounded-3xl');
    expect(resumePanelTokens).toContain('max-w-sm');
    vi.mocked(opponentEngine.requestMove).mockClear();
    await clickTestId('humanVsBot-resume-choice-continue');
    expect(byTestId('board-area')?.getAttribute('data-fen')).toBe(fen);
    expect(byTestId('setup-screen')).toBeNull();
    // Turn is Red's again: resuming must not ask the bot for a move.
    expect(opponentEngine.requestMove).not.toHaveBeenCalled();
    act(() => root.render(<App key="reloaded-again" />));
    expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  });

  // PMB-07: Quitter on mobile saves into the bot's slot and lands home with a
  // toast; Supprimer discards the save without resuming (2026-12-30).
  it('leaves via Quitter, shows the saved toast and Supprimer discards the save', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await playTwoPlies();
      const fen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
      expect(fen).toBeTruthy();
      expect(byTestId('btn-humanVsBot-quit')).not.toBeNull();

      await clickTestId('btn-humanVsBot-quit');
      expect(byTestId('home-screen')).not.toBeNull();
      expect(byTestId('home-saved-toast')).not.toBeNull();
      expect(loadedFen('easy')).toBe(fen);

      await clickTestId('home-saved-toast-discard');
      // Discarding the save stays home: no board back, slot emptied, toast gone.
      expect(byTestId('home-screen')).not.toBeNull();
      expect(byTestId('board-area')).toBeNull();
      expect(byTestId('home-saved-toast')).toBeNull();
      expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();

      // The discarded save no longer badges the bot on the setup screen.
      await clickTestId('home-action-humanVsBot');
      expect(byTestId('solo-difficulty-easy-saved-badge')).toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  // Round-2 review B3: when clearing the slot fails, the toast stays so the
  // save is not silently lost; a retry after storage recovers discards it.
  it('keeps the saved toast when discarding the save fails storage-side', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await playTwoPlies();
      await clickTestId('btn-humanVsBot-quit');
      expect(byTestId('home-saved-toast')).not.toBeNull();

      const removeSpy = vi.spyOn(window.localStorage, 'removeItem').mockImplementation(() => {
        throw new Error('storage unavailable');
      });
      await clickTestId('home-saved-toast-discard');
      expect(byTestId('home-saved-toast')).not.toBeNull();
      removeSpy.mockRestore();
      expect(loadSuspendedHumanVsBotMatch('easy')).not.toBeNull();

      await clickTestId('home-saved-toast-discard');
      expect(byTestId('home-saved-toast')).toBeNull();
      expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  // Round-2 review M3: quitting from the veil while paused saves the frozen
  // clock; resuming from home restores the same ply and remaining time.
  it('saves the frozen clock when quitting while paused and resumes at the same ply and time', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      const cadence = document.querySelector<HTMLElement>('#time-control');
      expect(cadence).not.toBeNull();
      act(() => {
        cadence?.click();
      });
      const blitz = document.querySelector<HTMLElement>(
        `li[role="option"][data-value="${TIME_CONTROLS[1]!.id}"]`,
      );
      expect(blitz).not.toBeNull();
      act(() => {
        blitz?.click();
      });
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await playTwoPlies();
      const fen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
      expect(fen).toBeTruthy();
      expect(byTestId('clock-red')?.textContent).toMatch(/^03:0[012]$/);

      await clickTestId('btn-humanVsBot-pause');
      expect(byTestId('mobile-pause-veil')).not.toBeNull();
      await clickTestId('btn-pause-quit');
      expect(byTestId('home-screen')).not.toBeNull();
      const suspended = loadSuspendedHumanVsBotMatch('easy');
      expect(suspended ? snapshotFen(suspended.snapshot) : null).toBe(fen);
      expect(suspended ? snapshotProgress(suspended.snapshot)?.plies : undefined).toBe(2);
      // Frozen capture: Red carries the +2 s increment for the played move;
      // both clocks ticked only until the veil pause.
      const frozenRed = suspended?.snapshot.clock.remainingMs.red ?? 0;
      expect(frozenRed).toBeLessThanOrEqual(182_000);
      expect(frozenRed).toBeGreaterThan(179_000);
      const frozenBlack = suspended?.snapshot.clock.remainingMs.black ?? 0;
      expect(frozenBlack).toBeLessThanOrEqual(182_000);
      expect(frozenBlack).toBeGreaterThan(179_000);

      // Resume path since 2026-12-30: the setup start choice dialog (the
      // home More sheet resume entry was removed by user decision).
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      const dialogText = byTestId('humanVsBot-resume-choice-dialog')?.textContent ?? '';
      expect(dialogText).toContain('Au trait');
      expect(dialogText).toContain('Blitz');
      await clickTestId('humanVsBot-resume-choice-continue');
      expect(byTestId('board-area')?.getAttribute('data-fen')).toBe(fen);
      expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('2');
      expect(byTestId('clock-red')?.textContent).toMatch(/^03:0[012]$/);
    } finally {
      width.mockRestore();
    }
  });

  // Round-2 review M3: quitting against another bot never overwrites the
  // first bot's suspended game.
  it('keeps the first bot save intact when quitting against another bot', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await playTwoPlies();
      const easyFen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
      await clickTestId('btn-humanVsBot-quit');
      expect(byTestId('home-screen')).not.toBeNull();
      const easyBefore = loadSuspendedHumanVsBotMatch('easy');
      expect(easyBefore ? snapshotFen(easyBefore.snapshot) : null).toBe(easyFen);

      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-medium');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      expect(byTestId('board-area')).not.toBeNull();
      await playTwoPlies();
      await clickTestId('btn-humanVsBot-quit');
      expect(byTestId('home-screen')).not.toBeNull();

      expect(loadSuspendedHumanVsBotMatch('easy')).toEqual(easyBefore);
      expect(loadSuspendedHumanVsBotMatch('medium')).not.toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  /** Renders the resume choice dialog for a fabricated suspended match. */
  function renderResumeChoice(suspended: SuspendedHumanVsBotMatch): void {
    act(() => {
      root.render(
        <LanguageProvider>
          <HumanVsBotResumeChoiceDialog
            suspended={suspended}
            onContinue={vi.fn()}
            onNewGame={vi.fn()}
            onCancel={vi.fn()}
          />
        </LanguageProvider>,
      );
    });
  }

  // Round-2 review M1: an out-of-range savedAt must never crash the choice
  // dialog render; the date line simply disappears. The fabricated snapshot
  // also pins the turn (black to move), cadence (blitz) and both remaining times.
  it('renders the resume choice dialog with an out-of-range savedAt', () => {
    const suspended = {
      savedAt: Number.POSITIVE_INFINITY,
      snapshot: {
        opponent: { persona: 'easy' },
        humanColor: 'red',
        pgn: movesToUciMovetext([
          { from: { col: 1, row: 2 }, to: { col: 4, row: 2 } },
          { from: { col: 7, row: 7 }, to: { col: 4, row: 7 } },
          { from: { col: 4, row: 2 }, to: { col: 4, row: 1 } },
        ]),
        clock: {
          control: { id: 'blitz', initialSeconds: 180, incrementSeconds: 2 },
          remainingMs: { red: 170_000, black: 160_000 },
        },
      },
    } as unknown as SuspendedHumanVsBotMatch;
    renderResumeChoice(suspended);
    expect(byTestId('humanVsBot-resume-choice-dialog')).not.toBeNull();
    expect(byTestId('humanVsBot-resume-choice-continue')).not.toBeNull();
    const dialogText = byTestId('humanVsBot-resume-choice-dialog')?.textContent ?? '';
    expect(byTestId('humanVsBot-resume-choice-summary')?.textContent).toBe(
      'Novice Li — Blitz · 3 min + 2 s',
    );
    expect(dialogText).not.toContain('Cadence');
    expect(dialogText).toContain('Au trait');
    expect(dialogText).toContain('Noir');
    expect(dialogText).toContain('Temps restant du joueur');
    expect(dialogText).toContain('Temps restant du bot');
    expect(byTestId('humanVsBot-resume-choice-your-time')?.textContent).toBe('02:50');
    expect(byTestId('humanVsBot-resume-choice-bot-time')?.textContent).toBe('02:40');
  });

  // Issue #362: the two remaining times map to the human's and bot's camps
  // (not to anonymous red/black labels). Timed ResumableClock requires both
  // camps to have a positive remaining time, so 1 ms (00:01) is the closest
  // decodable save to flagfall.
  it('shows the saved remaining times by camp, including a near-flagfall time', () => {
    const suspended = {
      savedAt: Date.now(),
      snapshot: {
        opponent: { persona: 'easy' },
        humanColor: 'black',
        pgn: movesToUciMovetext([
          { from: { col: 1, row: 2 }, to: { col: 4, row: 2 } },
          { from: { col: 7, row: 7 }, to: { col: 4, row: 7 } },
        ]),
        clock: {
          control: TIME_CONTROLS[0],
          remainingMs: { red: 45_000, black: 1 },
        },
      },
    } as unknown as SuspendedHumanVsBotMatch;
    renderResumeChoice(suspended);
    expect(byTestId('humanVsBot-resume-choice-your-time')?.textContent).toBe('00:01');
    expect(byTestId('humanVsBot-resume-choice-bot-time')?.textContent).toBe('00:45');
  });

  // Issue #362: an untimed save has no clock reading to display.
  it('omits remaining times for an untimed saved game', () => {
    const suspended = {
      savedAt: Date.now(),
      snapshot: {
        opponent: { persona: 'easy' },
        humanColor: 'red',
        pgn: movesToUciMovetext([
          { from: { col: 1, row: 2 }, to: { col: 4, row: 2 } },
          { from: { col: 7, row: 7 }, to: { col: 4, row: 7 } },
        ]),
        clock: {
          control: UNLIMITED_TIME_CONTROL,
          remainingMs: { red: 0, black: 0 },
        },
      },
    } as unknown as SuspendedHumanVsBotMatch;
    renderResumeChoice(suspended);
    const dialogText = byTestId('humanVsBot-resume-choice-dialog')?.textContent ?? '';
    expect(byTestId('humanVsBot-resume-choice-summary')?.textContent).toBe(
      'Novice Li — Temps illimité',
    );
    expect(dialogText).not.toContain('Cadence');
    expect(dialogText).not.toContain('Temps restant du joueur');
    expect(dialogText).not.toContain('Temps restant du bot');
    expect(byTestId('humanVsBot-resume-choice-your-time')).toBeNull();
    expect(byTestId('humanVsBot-resume-choice-bot-time')).toBeNull();
  });

  // Pause dialog (2026-12-30, refonte 2026-12-31): on phones the pause is a
  // bottom-sheet dialog covering the header too, over an inert workspace;
  // resuming happens through the dialog only.
  it('dims and inerts the whole workspace below the header while paused', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      expect(byTestId('mobile-pause-veil')).toBeNull();

      await clickTestId('btn-humanVsBot-pause');
      const veil = byTestId('mobile-pause-veil');
      expect(veil).not.toBeNull();
      // The veil covers the workspace root, not the board area alone.
      expect(byTestId('board-area')?.contains(veil)).toBe(false);
      expect(document.querySelector('main')?.closest('[inert]')).not.toBeNull();
      expect(byTestId('mobile-header')?.closest('[inert]')).toBeNull();
      const pauseButton = byTestId('btn-humanVsBot-pause');
      expect(pauseButton?.textContent).toContain('Pause');
      expect(pauseButton?.textContent).not.toContain('Reprendre');

      await clickTestId('btn-pause-resume');
      expect(byTestId('mobile-pause-veil')).toBeNull();
      expect(document.querySelector('main')?.closest('[inert]')).toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  // Wider viewports: the pause dialog's Paramètres opens the general
  // settings dialog (the mobile options sheet does not exist there).
  it('opens the general settings from the pause dialog on wider viewports', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    let viewportWidth = 390;
    const width = vi.spyOn(window, 'innerWidth', 'get').mockImplementation(() => viewportWidth);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await clickTestId('btn-humanVsBot-pause');
      expect(byTestId('mobile-pause-veil')).not.toBeNull();
      // Widen past the desktop breakpoint while paused: the dialog becomes
      // the centered modal and Paramètres must open the general settings.
      viewportWidth = 1280;
      act(() => {
        window.dispatchEvent(new Event('resize'));
      });
      await clickTestId('btn-pause-settings');
      expect(byTestId('general-settings-dialog')).not.toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  // B1 regression (review passe 2): entering the reconfiguration draft must
  // not suspend the live match — backing out leaves it untouched (no phantom
  // save, bot still answers).
  it('does not suspend the live match when a reconfiguration draft is backed out', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    await playTwoPlies();
    expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();

    // Reconfigure: interrupt -> confirm -> setup draft -> step 2 -> back out.
    await clickTestId('solo-start-btn');
    await clickTestId('interrupt-game-confirm-btn');
    expect(byTestId('setup-screen')).not.toBeNull();
    await clickTestId('solo-continue-btn');
    await clickTestId('setup-back-home');
    expect(byTestId('board-area')).not.toBeNull();
    // The live match was never suspended: no phantom save in any slot.
    expect(loadAllSuspendedHumanVsBotMatches()).toEqual([]);

    // The bot is still alive: the next human move gets a reply.
    vi.mocked(opponentEngine.requestMove).mockResolvedValue({ uci: 'a6a5' });
    await clickIntersection('intersection-0-3');
    await clickIntersection('intersection-0-4');
    for (let attempt = 0; attempt < 500; attempt += 1) {
      if (byTestId('board-area')?.getAttribute('data-ply') === '4') break;
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
    }
    expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('4');
  });

  // D1 (review passe 3): a failed pause-quit save must surface inside the
  // pause dialog itself — the workspace alert is inert behind the veil.
  it('surfaces a failed pause-quit save inside the pause dialog', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await playTwoPlies();
      await clickTestId('btn-humanVsBot-pause');
      expect(byTestId('mobile-pause-veil')).not.toBeNull();

      const setItem = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
        throw new Error('quota');
      });
      try {
        await clickTestId('btn-pause-quit');
      } finally {
        setItem.mockRestore();
      }
      // Still paused; the failure is explained inside the dialog, dismissible.
      expect(byTestId('mobile-pause-veil')).not.toBeNull();
      const alert = byTestId('humanVsBot-save-failed-alert');
      expect(alert?.textContent).toContain('Impossible de sauvegarder');
      await act(async () => {
        alert?.querySelector('button')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
      expect(byTestId('humanVsBot-save-failed-alert')).toBeNull();
      await clickTestId('btn-pause-resume');
      expect(byTestId('mobile-pause-veil')).toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  // Review passe 5, bug 3 : a save failure already shown in the pause
  // dialog must not resurface at the next pause after resuming.
  it('does not resurface a shown save failure at the next pause', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await playTwoPlies();
      await clickTestId('btn-humanVsBot-pause');
      expect(byTestId('mobile-pause-veil')).not.toBeNull();

      const setItem = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
        throw new Error('quota');
      });
      try {
        await clickTestId('btn-pause-quit');
      } finally {
        setItem.mockRestore();
      }
      expect(byTestId('humanVsBot-save-failed-alert')).not.toBeNull();

      await clickTestId('btn-pause-resume');
      expect(byTestId('mobile-pause-veil')).toBeNull();
      expect(byTestId('humanVsBot-save-failed-alert')).toBeNull();

      await clickTestId('btn-humanVsBot-pause');
      expect(byTestId('mobile-pause-veil')).not.toBeNull();
      expect(byTestId('humanVsBot-save-failed-alert')).toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  // Review passe 4, arbitrage 7 : if the clock refuses to unfreeze on
  // resume, the match stays paused and the dialog explains it.
  it('keeps the match paused with an alert when the clock refuses to unfreeze', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await playTwoPlies();
      await clickTestId('btn-humanVsBot-pause');
      expect(byTestId('mobile-pause-veil')).not.toBeNull();

      const unfreeze = vi.spyOn(MatchClock.prototype, 'unfreeze').mockReturnValue(false);
      try {
        await clickTestId('btn-pause-resume');
        // Still paused; the failure is explained inside the dialog.
        expect(byTestId('mobile-pause-veil')).not.toBeNull();
        const alert = byTestId('humanVsBot-resume-clock-alert');
        expect(alert?.textContent).toContain('Impossible de relancer la pendule');
        await act(async () => {
          alert?.querySelector('button')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        });
        expect(byTestId('humanVsBot-resume-clock-alert')).toBeNull();
        expect(byTestId('mobile-pause-veil')).not.toBeNull();
      } finally {
        unfreeze.mockRestore();
      }

      await clickTestId('btn-pause-resume');
      expect(byTestId('mobile-pause-veil')).toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  // Review passe 3, coverage (1): resuming bot B's save from the choice
  // dialog suspends the live game against bot A first.
  it('suspends the live game when resuming another bot save from the choice dialog', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    vi.mocked(opponentEngine.requestMove).mockResolvedValue({ uci: 'a6a5' });
    seedSuspendedSave('medium');
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    await playTwoPlies();

    await clickTestId('solo-start-btn');
    await clickTestId('interrupt-game-confirm-btn');
    await clickTestId('solo-difficulty-medium');
    await clickTestId('solo-continue-btn');
    expect(byTestId('humanVsBot-resume-choice-dialog')).not.toBeNull();
    await clickTestId('humanVsBot-resume-choice-continue');

    const easySave = loadSuspendedHumanVsBotMatch('easy');
    expect(snapshotProgress(easySave!.snapshot)?.plies).toBe(2);
    expect(loadSuspendedHumanVsBotMatch('medium')).toBeNull();
    expect(byTestId('board-area')).not.toBeNull();
  });

  // Review passe 3, coverage (1) abort branch: if suspending the live game
  // fails, the resume is abandoned and the live match stays untouched.
  it('aborts the resume and keeps the live game when suspending it fails', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    seedSuspendedSave('medium');
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    await playTwoPlies();

    await clickTestId('solo-start-btn');
    await clickTestId('interrupt-game-confirm-btn');
    await clickTestId('solo-difficulty-medium');
    await clickTestId('solo-continue-btn');
    expect(byTestId('humanVsBot-resume-choice-dialog')).not.toBeNull();

    const setItem = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    try {
      await clickTestId('humanVsBot-resume-choice-continue');
    } finally {
      setItem.mockRestore();
    }
    expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
    expect(loadSuspendedHumanVsBotMatch('medium')).not.toBeNull();
    expect(byTestId('setup-screen')).not.toBeNull();

    await clickTestId('setup-back-home');
    expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('2');
    vi.mocked(opponentEngine.requestMove).mockResolvedValue({ uci: 'a6a5' });
    await clickIntersection('intersection-0-3');
    await clickIntersection('intersection-0-4');
    for (let attempt = 0; attempt < 500; attempt += 1) {
      if (byTestId('board-area')?.getAttribute('data-ply') === '4') break;
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
    }
    expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('4');
  });

  // Review passe 3, coverage (2) / B1bis: the save notice predicts the slot
  // of the *live* game's bot, even when another bot is selected.
  it('predicts the save notice from the live bot, not the chosen one', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    seedSuspendedSave('easy');
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('humanVsBot-resume-choice-new');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    await playTwoPlies();

    await clickTestId('solo-start-btn');
    await clickTestId('interrupt-game-confirm-btn');
    await clickTestId('solo-difficulty-medium');
    expect(document.getElementById('setup-humanVsBot-save-notice')?.textContent).toContain(
      'remplacera',
    );
  });

  // D2 (review passe 3): below two plies nothing will be saved, so no notice
  // is promised and the old same-bot save is offered again (no skip).
  it('shows no save notice and offers the old save again below two plies', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    seedSuspendedSave('easy');
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('humanVsBot-resume-choice-new');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');

    await clickTestId('solo-start-btn');
    await clickTestId('interrupt-game-confirm-btn');
    expect(document.getElementById('setup-humanVsBot-save-notice')).toBeNull();
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    expect(byTestId('humanVsBot-resume-choice-dialog')).not.toBeNull();
  });

  // PMB-07: starting against a bot holding a saved game offers continue/new;
  // the new-game choice leaves that bot's save untouched — the next
  // suspension overwrites it (user decision, 2026-12-30).
  it('offers continue or new game when starting against a bot with a saved game', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    await playTwoPlies();
    const fen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
    await clickTestId('sidebar-go-home');
    await clickTestId('interrupt-game-confirm-btn');
    expect(loadedFen('easy')).toBe(fen);

    await clickTestId('home-action-humanVsBot');
    // The setup picker badges the bot holding the saved game (play badge).
    expect(byTestId('solo-difficulty-easy-saved-badge')).not.toBeNull();
    expect(byTestId('solo-difficulty-medium-saved-badge')).toBeNull();
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    expect(byTestId('humanVsBot-resume-choice-dialog')).not.toBeNull();
    expect(byTestId('humanVsBot-resume-choice-continue')?.textContent).toContain('Continuer');
    expect(byTestId('humanVsBot-resume-choice-dialog')?.textContent).toContain('Rouge');
    expect(byTestId('humanVsBot-resume-choice-dialog')?.textContent).toContain('Au trait');
    expect(byTestId('humanVsBot-resume-choice-dialog')?.textContent).toContain('Temps illimité');
    expect(byTestId('humanVsBot-resume-choice-your-time')).toBeNull();
    expect(byTestId('humanVsBot-resume-choice-bot-time')).toBeNull();

    await clickTestId('humanVsBot-resume-choice-new');
    // Nouvelle partie lands on the settings step (step 2) without erasing:
    // the saved game survives the choice and the start at zero plies.
    expect(byTestId('board-area')).toBeNull();
    expect(byTestId('solo-side-red')).not.toBeNull();
    expect(loadedFen('easy')).toBe(fen);
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    expect(byTestId('board-area')).not.toBeNull();
    expect(loadedFen('easy')).toBe(fen);
    // Reaching two plies does not erase either: the slot is overwritten
    // only when the new game is itself saved on leaving.
    await playTwoPlies();
    expect(loadedFen('easy')).toBe(fen);
    const replacementFen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
    await clickTestId('sidebar-go-home');
    await clickTestId('interrupt-game-confirm-btn');
    // Leaving saves the replacement game over the old slot.
    expect(loadedFen('easy')).toBe(replacementFen);
  });

  // User decision (2026-12-30): « Nouvelle partie » leaves the saved game
  // untouched — leaving the replacement game at one ply saves nothing, so
  // the old save survives until a later suspension overwrites it.
  it('keeps the saved game when the replacement game is left before two plies', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    await playTwoPlies();
    const fen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
    await clickTestId('sidebar-go-home');
    await clickTestId('interrupt-game-confirm-btn');
    expect(loadedFen('easy')).toBe(fen);

    // Replacement game: a single ply, bot reply withheld, then leave.
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('humanVsBot-resume-choice-new');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    vi.mocked(opponentEngine.requestMove).mockImplementation(() => new Promise(() => {}));
    await clickIntersection('intersection-1-2');
    await clickIntersection('intersection-4-2');
    expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('1');
    expect(loadedFen('easy')).toBe(fen);
    await clickTestId('sidebar-go-home');
    await clickTestId('interrupt-game-confirm-btn');
    expect(byTestId('home-screen')).not.toBeNull();
    expect(byTestId('home-saved-toast')).toBeNull();
    expect(loadedFen('easy')).toBe(fen);

    // The saved game is still offered: badge on the picker, dialog on continue.
    await clickTestId('home-action-humanVsBot');
    expect(byTestId('solo-difficulty-easy-saved-badge')).not.toBeNull();
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    expect(byTestId('humanVsBot-resume-choice-dialog')).not.toBeNull();
    await clickTestId('humanVsBot-resume-choice-continue');
    expect(byTestId('board-area')?.getAttribute('data-fen')).toBe(fen);
    expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  });

  it('resumes the saved game from the start choice dialog', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    await playTwoPlies();
    const fen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
    await clickTestId('sidebar-go-home');
    await clickTestId('interrupt-game-confirm-btn');

    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    await clickTestId('solo-continue-btn');
    await clickTestId('humanVsBot-resume-choice-continue');
    expect(byTestId('board-area')?.getAttribute('data-fen')).toBe(fen);
    expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
  });

  // Radical review (2026-12-30): the paused-quit flows left Playwright for
  // unit coverage — a remount stands in for a page reload (storage survives),
  // then the setup badge and the continue/new choice replay the same path.
  it('badges and resumes a paused-quit save after remounting the app', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await playTwoPlies();
      const fen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
      expect(fen).toBeTruthy();

      await clickTestId('btn-humanVsBot-pause');
      expect(byTestId('mobile-pause-veil')).not.toBeNull();
      await clickTestId('btn-pause-quit');
      expect(byTestId('home-screen')).not.toBeNull();
      expect(byTestId('home-saved-toast')).not.toBeNull();

      // Simulated reload: a fresh tree over the same storage.
      act(() => root.render(<App key="reloaded-paused-save" />));
      await clickTestId('home-action-humanVsBot');
      expect(byTestId('solo-difficulty-easy-saved-badge')).not.toBeNull();
      expect(byTestId('solo-difficulty-medium-saved-badge')).toBeNull();
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      expect(byTestId('humanVsBot-resume-choice-dialog')).not.toBeNull();
      await clickTestId('humanVsBot-resume-choice-continue');
      expect(byTestId('board-area')?.getAttribute('data-fen')).toBe(fen);
      expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('2');
      expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  // Regression (user report, 2026-12-30): the saved-match toast is a notice
  // about the save just written. Starting a replacement game without
  // dismissing it must consume it — quitting the replacement before two
  // plies writes nothing, so no toast may reappear on home.
  it('does not show the saved toast again after a replacement game left before two plies', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await playTwoPlies();
      const fen = byTestId('board-area')?.getAttribute('data-fen') ?? '';
      await clickTestId('btn-humanVsBot-quit');
      expect(byTestId('home-screen')).not.toBeNull();
      expect(byTestId('home-saved-toast')).not.toBeNull();
      expect(loadedFen('easy')).toBe(fen);

      // Replacement game started without dismissing the toast: one ply, quit.
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('humanVsBot-resume-choice-new');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      vi.mocked(opponentEngine.requestMove).mockImplementation(() => new Promise(() => {}));
      await clickIntersection('intersection-1-2');
      await clickIntersection('intersection-4-2');
      expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('1');
      await clickTestId('btn-humanVsBot-quit');

      expect(byTestId('home-screen')).not.toBeNull();
      expect(byTestId('home-saved-toast')).toBeNull();
      expect(loadedFen('easy')).toBe(fen);
    } finally {
      width.mockRestore();
    }
  });

  // User decision (2026-12-30): leaving a match before two plies are played
  // writes no save — no slot, no toast, no badge — but leaving still works.
  it('does not save a match left before two plies are played', async () => {
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(390);
    try {
      act(() => root.render(<App />));
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');

      // 0 plies: Quitter leaves without saving.
      await clickTestId('btn-humanVsBot-quit');
      expect(byTestId('home-screen')).not.toBeNull();
      expect(byTestId('home-saved-toast')).toBeNull();
      expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();

      // 1 ply: Red has moved; the bot reply never arrives (default mock).
      await clickTestId('home-action-humanVsBot');
      await clickTestId('solo-difficulty-easy');
      await clickTestId('solo-continue-btn');
      await clickTestId('solo-side-red');
      await clickTestId('solo-start-btn');
      await clickIntersection('intersection-1-2');
      await clickIntersection('intersection-4-2');
      expect(byTestId('board-area')?.getAttribute('data-ply')).toBe('1');
      await clickTestId('btn-humanVsBot-quit');
      expect(byTestId('home-screen')).not.toBeNull();
      expect(byTestId('home-saved-toast')).toBeNull();
      expect(loadSuspendedHumanVsBotMatch('easy')).toBeNull();

      await clickTestId('home-action-humanVsBot');
      expect(byTestId('solo-difficulty-easy-saved-badge')).toBeNull();
    } finally {
      width.mockRestore();
    }
  });

  it('keeps the detailed analysis banner opt-in and out of mobile and Laboratory', async () => {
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
    await clickTestId('home-action-analysis');
    expect(byTestId('engine-status-bar')).toBeNull();
    await clickTestId('btn-open-engine-settings');
    expect(byTestId('settings-analysis-banner')?.getAttribute('aria-checked')).toBe('false');
    await clickTestId('settings-analysis-banner');
    closeSettings();
    expect(byTestId('engine-status-bar')).not.toBeNull();
    expect(localStorage.getItem('xiangqi-forge_analysis_banner_v1')).toBe('true');

    resize(390);
    expect(byTestId('compact-eval-score')).not.toBeNull();
    await clickTestId('btn-mobile-sheet-options');
    await clickTestId('mobile-open-general-settings');
    expect(byTestId('settings-analysis-banner')).toBeNull();
    closeSettings();

    resize(1280);
    expect(byTestId('engine-status-bar')).not.toBeNull();
    await clickTestId('sidebar-go-home');
    await clickTestId('home-action-lab');
    expect(byTestId('lab-aid-engineBanner')).toBeNull();
    await clickTestId('lab-analysis-settings-btn');
    expect(byTestId('settings-analysis-banner')).toBeNull();
    closeSettings();
    await clickTestId('solo-start-btn');
    expect(byTestId('engine-status-bar')).toBeNull();
  });

  it('keeps theme and language in the header and opens other utilities from More', async () => {
    act(() => {
      root.render(<App />);
    });

    const themeGroup = byTestId('dark-mode-toggle');
    expect(themeGroup?.getAttribute('role')).toBe('radiogroup');
    expect(themeGroup?.getAttribute('aria-label')).toBe(TRANSLATIONS.fr.header.selectTheme);
    expect(byTestId('theme-selector-chevron')).toBeNull();

    const systemRadio = byTestId('theme-option-system') as HTMLButtonElement | null;
    const lightRadio = byTestId('theme-option-light') as HTMLButtonElement | null;
    const darkRadio = byTestId('theme-option-dark') as HTMLButtonElement | null;
    expect(systemRadio?.getAttribute('role')).toBe('radio');
    expect(systemRadio?.getAttribute('aria-checked')).toBe('true');
    expect(systemRadio?.tabIndex).toBe(0);
    expect(lightRadio?.getAttribute('aria-checked')).toBe('false');
    expect(lightRadio?.tabIndex).toBe(-1);
    expect(darkRadio?.getAttribute('aria-checked')).toBe('false');
    expect(darkRadio?.tabIndex).toBe(-1);
    expect(systemRadio?.getAttribute('aria-label')).toBe(TRANSLATIONS.fr.header.themeSystem);
    expect(lightRadio?.getAttribute('aria-label')).toBe(TRANSLATIONS.fr.header.themeLight);
    expect(darkRadio?.getAttribute('aria-label')).toBe(TRANSLATIONS.fr.header.themeDark);

    await clickTestId('theme-option-light');
    expect(lightRadio?.getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    await clickTestId('theme-option-dark');
    expect(darkRadio?.getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    // Keyboard navigation and accessible tooltip on the segmented theme control
    act(() => {
      darkRadio?.focus();
    });
    const darkTip = themeGroup?.querySelector('[role="tooltip"]');
    expect(darkTip?.textContent).toBe(TRANSLATIONS.fr.header.themeDark);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(themeGroup?.querySelector('[role="tooltip"]')).toBeNull();

    act(() => {
      themeGroup?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(systemRadio?.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(systemRadio);

    act(() => {
      themeGroup?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(darkRadio?.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(darkRadio);

    act(() => {
      themeGroup?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    expect(systemRadio?.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(systemRadio);

    act(() => {
      themeGroup?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    });
    expect(darkRadio?.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(darkRadio);

    const headerControls = byTestId('home-screen')?.querySelectorAll('header button');
    expect(
      Array.from(headerControls ?? [], (button) => button.getAttribute('data-testid')),
    ).toEqual([
      'theme-option-system',
      'theme-option-light',
      'theme-option-dark',
      'language-selector-trigger',
    ]);

    // Language selector switches Home text and theme radio labels in real time
    await clickTestId('language-selector-trigger');
    await clickTestId('language-option-en');
    expect(byTestId('home-action-humanVsBot')?.textContent).toContain(
      TRANSLATIONS.en.ui.home.playBot,
    );
    expect(themeGroup?.getAttribute('aria-label')).toBe(TRANSLATIONS.en.header.selectTheme);
    expect(systemRadio?.getAttribute('aria-label')).toBe(TRANSLATIONS.en.header.themeSystem);
    expect(darkRadio?.getAttribute('aria-checked')).toBe('true');
    await clickTestId('theme-option-system');

    // General settings is the only entry point to the engine form from Home.
    await clickTestId('home-btn-more');
    await clickTestId('home-more-settings');
    expect(byTestId('general-settings-dialog')).not.toBeNull();
    expect(byTestId('engine-choice')).toBeNull();
    const coordinates = byTestId('settings-coordinates')?.getAttribute('aria-checked');
    await clickTestId('settings-coordinates');
    expect(byTestId('settings-coordinates')?.getAttribute('aria-checked')).not.toBe(coordinates);
    await clickTestId('settings-coordinates');
    const sound = byTestId('settings-sound')?.getAttribute('aria-checked');
    await clickTestId('settings-sound');
    expect(byTestId('settings-sound')?.getAttribute('aria-checked')).not.toBe(sound);
    await clickTestId('settings-sound');
    await clickTestId('settings-analysis-engine');
    expect(byTestId('general-settings-dialog')).toBeNull();
    expect(byTestId('engine-choice')).not.toBeNull();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(byTestId('home-screen')).not.toBeNull();

    // License modal opens over Home
    expect(byTestId('home-more-license')).toBeNull();
    await clickTestId('home-btn-more');
    await clickTestId('home-more-license');
    expect(byTestId('license-modal')).not.toBeNull();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(byTestId('home-screen')).not.toBeNull();
  });

  it('reserves the selection mark in both compact preference menus', async () => {
    act(() => root.render(<App />));

    await clickTestId('language-selector-trigger');
    const languageOptions = document.querySelectorAll('[data-testid^="language-option-"]');
    expect(languageOptions).toHaveLength(8);
    expect(languageOptions[0]?.querySelector(':scope > svg')?.classList.contains('invisible')).toBe(
      false,
    );
    expect(languageOptions[1]?.querySelector(':scope > svg')?.classList.contains('invisible')).toBe(
      true,
    );
    await clickTestId('language-option-en');

    await clickTestId('home-btn-more');
    await clickTestId('home-more-settings');
    const settings = byTestId('general-settings-dialog');
    const settingsThemeTrigger = settings?.querySelector<HTMLButtonElement>(
      '[data-testid="dark-mode-toggle"]',
    );
    expect(settingsThemeTrigger).not.toBeNull();
    act(() => {
      settingsThemeTrigger?.click();
    });
    expect(settings?.querySelector('[data-testid="theme-option-system"] > svg')).not.toBeNull();
    expect(
      settings
        ?.querySelector('[data-testid="theme-option-light"] > svg')
        ?.classList.contains('invisible'),
    ).toBe(true);
    const settingsLightOption = settings?.querySelector<HTMLElement>(
      '[data-testid="theme-option-light"]',
    );
    act(() => {
      settingsLightOption?.click();
    });
    act(() => {
      settingsThemeTrigger?.click();
    });
    expect(
      settings
        ?.querySelector('[data-testid="theme-option-light"] > svg')
        ?.classList.contains('invisible'),
    ).toBe(false);
  });

  it('renders semantic interface token classes across light/dark toggle and More sheet', async () => {
    act(() => root.render(<App />));

    const rootEl = byTestId('home-screen');
    expect(rootEl?.className).toContain('from-surface-paper');
    expect(rootEl?.className).toContain('to-surface-paper-end');
    expect(rootEl?.className).toContain('text-text-primary');

    const cta = byTestId('home-action-humanVsBot');
    expect(cta?.className).toContain('from-brand-cinnabar-start');
    expect(cta?.className).toContain('via-brand-cinnabar');
    expect(cta?.className).toContain('to-brand-cinnabar-end');
    expect(cta?.querySelector('.bg-white\\/25')).toBeNull();
    expect(cta?.querySelectorAll('svg').length).toBe(1);
    expect(cta?.querySelector('.text-lg')).not.toBeNull();
    expect(cta?.className).toContain('gap-6');

    const secondaryCard = byTestId('home-action-lab');
    expect(secondaryCard?.className).toContain('bg-surface-card/95');
    expect(secondaryCard?.className).toContain('dark:bg-surface-card/90');
    expect(secondaryCard?.className).toContain('border-border-warm');
    expect(secondaryCard?.querySelectorAll('svg').length).toBe(1);
    expect(secondaryCard?.querySelector('.text-lg')).not.toBeNull();
    expect(secondaryCard?.className).toContain('gap-6');

    const moreBtn = byTestId('home-btn-more');
    expect(moreBtn?.className).toContain('bg-surface-card-muted/90');
    expect(moreBtn?.className).toContain('gap-5');
    expect(moreBtn?.className).toContain('hover:bg-surface-card-muted-hover');
    expect(moreBtn?.className).not.toContain('dark:hover:bg-surface-card-muted-hover');

    await clickTestId('theme-option-dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(byTestId('home-screen')?.className).toContain('from-surface-paper');

    await clickTestId('home-btn-more');
    const modal = byTestId('home-more-modal');
    const modalPanel = modal?.firstElementChild;
    expect(modalPanel?.className).toContain('home-more-sheet');
    expect(modalPanel?.className).toContain('from-surface-paper');
    expect(modalPanel?.className).toContain('to-surface-paper-end');
    expect(modalPanel?.className).toContain('border-border-warm');
    expect(byTestId('home-more-humanVsHumanLocal')?.className).toContain('ui-btn-secondary');
    expect(byTestId('home-more-humanVsHumanLocal')?.className).toContain('gap-6');
    expect(byTestId('home-more-humanVsHumanLocal')?.querySelector('.text-lg')).not.toBeNull();
    expect(byTestId('home-more-humanVsHumanLocal')?.querySelectorAll('svg').length).toBe(1);
    expect(byTestId('home-more-close')?.className).toContain('min-h-11');

    await clickTestId('theme-option-light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
