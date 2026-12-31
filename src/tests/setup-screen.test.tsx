// @vitest-environment happy-dom
/**
 * Verifies the boardless zero-scroll `setup` screens across `humanVsBot`,
 * `humanVsHumanLocal`, and `lab`, including engine deferral, custom cadence modal
 * validation, reconfigure transitions, and direct rematch behavior (D11 / W-16).
 *
 * @packageDocumentation
 */
import { loadAllSuspendedHumanVsBotMatches } from '../modules/solo-game/human-vs-bot-match-storage';
import { describe, it, expect, beforeEach, afterEach, vi } from 'bun:test';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  GAME_MODES,
  LAB_AIDS_AT_START,
  SETUP_MODES,
  modeUsesSetupScreen,
  type GameMode,
} from '@xiangqi-forge/core/game-mode';
import { DEFAULT_BOT_CUSTOM_SETTINGS } from '@xiangqi-forge/core/solo-game';
import { TIME_CONTROLS } from '@xiangqi-forge/core/time-control';
import App from '../App';
import { SetupScreen } from '../modules/app-shell/SetupScreen';
import { LanguageProvider, saveStoredLanguage } from '../modules/i18n';
import { ThemeProvider } from '../modules/theme';
import { engineService } from '../modules/engine/engine-service';
import { opponentEngine } from '../modules/engine/opponent-engine';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('SetupScreen pure contracts & i18n parity (D11 / W-16)', () => {
  it('narrows GameMode to SetupMode for the exact four configurable modes', async () => {
    expect(SETUP_MODES).toEqual(['humanVsBot', 'humanVsHumanLocal', 'lab', 'botVsBot']);
    const narrowed = (Object.keys(GAME_MODES) as GameMode[]).filter(modeUsesSetupScreen);
    expect(narrowed).toEqual(['humanVsBot', 'humanVsHumanLocal', 'botVsBot', 'lab']);
  });

  it('provides complete non-empty ui.setup strings across all supported locales', async () => {
    const dictionaries = Object.values(TRANSLATIONS);
    expect(dictionaries).toHaveLength(8);
    for (const dict of dictionaries) {
      const setup = dict.ui.setup;
      expect(setup.customCadenceTitle.trim().length).toBeGreaterThan(0);
      expect(setup.editCustomCadence.trim().length).toBeGreaterThan(0);
      expect(setup.localSummary.trim().length).toBeGreaterThan(0);
      expect(setup.localRedFirst.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('SetupScreen & shell transitions (D11 / W-16)', () => {
  let host: HTMLDivElement;
  let root: Root;

  const byTestId = (id: string): HTMLElement | null =>
    document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

  /**
   * Clicks a control and lets whatever the click asks for finish arriving.
   *
   * @remarks
   * The board workspace is fetched on demand, so a click that leaves the setup screen
   * resolves a promise: without awaiting, the assertions below would read the
   * stand-in instead of the screen.
   */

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

  const clickTestId = async (id: string): Promise<void> => {
    const el = byTestId(id);
    if (!el) {
      throw new Error(`element not found: [data-testid="${id}"]`);
    }
    await act(async () => {
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await settleScreen();
  };

  const selectDropdownOption = async (trigger: HTMLElement, value: string): Promise<void> => {
    act(() => {
      trigger.click();
    });
    const option = document.querySelector<HTMLElement>(`li[role="option"][data-value="${value}"]`);
    if (!option) {
      throw new Error(`Missing dropdown option "${value}"`);
    }
    act(() => {
      option.click();
    });
    await settleScreen();
  };

  const setInputValue = (el: HTMLInputElement | HTMLSelectElement, value: string): void => {
    const proto =
      el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    act(() => {
      setter?.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
  };

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    vi.spyOn(engineService, 'init').mockResolvedValue();
    vi.spyOn(engineService, 'evaluate').mockImplementation(() => {});
    vi.spyOn(engineService, 'pause').mockImplementation(() => {});
    vi.spyOn(opponentEngine, 'cancel').mockImplementation(() => {});
    vi.spyOn(opponentEngine, 'requestMove').mockReturnValue(new Promise(() => {}));

    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    host.remove();
    vi.restoreAllMocks();
  });

  // Review passe 3, M5: the anti-stuck-highlight blur on step change must
  // fire on pointer activation only — keyboard activation keeps focus.
  it('blurs the setup footer on pointer activation but not on keyboard', async () => {
    act(() => root.render(<App />));
    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-difficulty-easy');
    const blurSpy = vi.spyOn(HTMLElement.prototype, 'blur');
    try {
      // Focus the persistent header back button: it survives the step flip,
      // so the pointer-only blur decision is observable on it.
      byTestId('setup-back-home')!.focus();
      blurSpy.mockClear();
      await clickTestId('solo-continue-btn');
      expect(byTestId('solo-side-red')).not.toBeNull();
      expect(blurSpy).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(byTestId('setup-back-home'));

      // Real pacing: let the 150 ms footer block expire between flips (the
      // blur effect only re-runs on block transitions).
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
      });
      await clickTestId('solo-settings-back-btn');
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 200));
      });
      byTestId('setup-back-home')!.focus();
      act(() => {
        window.dispatchEvent(new Event('pointerdown'));
      });
      blurSpy.mockClear();
      await clickTestId('solo-continue-btn');
      expect(byTestId('solo-side-red')).not.toBeNull();
      expect(blurSpy).toHaveBeenCalled();
    } finally {
      blurSpy.mockRestore();
    }
  });

  it('defers engine initialization on all four setup screens and activates it only on board', async () => {
    act(() => {
      root.render(<App />);
    });

    // humanVsBot setup (desktop 1024px shows a read-only preview board left of the setup card)
    await clickTestId('home-action-humanVsBot');
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsBot');
    expect(byTestId('language-selector-trigger')).toBeNull();
    expect(byTestId('dark-mode-toggle')).toBeNull();
    expect(byTestId('setup-board-preview')).not.toBeNull();
    expect(byTestId('board-area')).toBeNull();
    expect(engineService.init).not.toHaveBeenCalled();
    expect(engineService.evaluate).not.toHaveBeenCalled();

    // humanVsHumanLocal setup (via More sheet)
    await clickTestId('setup-back-home');
    await clickTestId('home-btn-more');
    await clickTestId('home-more-humanVsHumanLocal');
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsHumanLocal');
    expect(byTestId('language-selector-trigger')).toBeNull();
    expect(byTestId('dark-mode-toggle')).toBeNull();
    expect(byTestId('xiangqi-board-svg')).toBeNull();
    expect(engineService.init).not.toHaveBeenCalled();

    // botVsBot setup (via More sheet)
    await clickTestId('setup-back-home');
    await clickTestId('home-btn-more');
    await clickTestId('home-more-botVsBot');
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('botVsBot');
    expect(byTestId('language-selector-trigger')).toBeNull();
    expect(byTestId('dark-mode-toggle')).toBeNull();
    expect(byTestId('xiangqi-board-svg')).toBeNull();
    expect(engineService.init).not.toHaveBeenCalled();

    // lab setup (primary home action)
    await clickTestId('setup-back-home');
    await clickTestId('home-action-lab');
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('lab');
    expect(byTestId('language-selector-trigger')).toBeNull();
    expect(byTestId('dark-mode-toggle')).toBeNull();
    expect(byTestId('xiangqi-board-svg')).toBeNull();
    expect(engineService.init).not.toHaveBeenCalled();
    expect(opponentEngine.requestMove).not.toHaveBeenCalled();

    // Starting the match mounts the board and boots engine analysis
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    expect(byTestId('setup-screen')).toBeNull();
    expect(document.querySelector('[data-screen="board"]')).not.toBeNull();
    expect(byTestId('xiangqi-board-svg')).not.toBeNull();
    expect(engineService.init).toHaveBeenCalledTimes(1);
    expect(engineService.evaluate).toHaveBeenCalled();
  });

  it('keeps language and theme controls usable in settings opened from setup', async () => {
    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-action-lab');
    await clickTestId('lab-analysis-settings-btn');
    const settings = byTestId('general-settings-dialog');
    expect(settings).not.toBeNull();
    await clickTestId('language-selector-trigger');
    await clickTestId('language-option-en');
    const themeButton = settings?.querySelector<HTMLButtonElement>(
      `button[aria-label="${TRANSLATIONS.en.header.selectTheme} : ${TRANSLATIONS.en.header.themeSystem}"]`,
    );
    expect(themeButton).not.toBeNull();
    act(() => {
      themeButton?.click();
    });
    await clickTestId('theme-option-light');
    expect(themeButton?.getAttribute('aria-label')).toBe(
      `${TRANSLATIONS.en.header.selectTheme} : ${TRANSLATIONS.en.header.themeLight}`,
    );
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(byTestId('general-settings-dialog')).toBeNull();
    expect(byTestId('language-selector-trigger')).toBeNull();
    expect(byTestId('dark-mode-toggle')).toBeNull();
    expect(byTestId('setup-screen')?.textContent).toContain(TRANSLATIONS.en.ui.lab.title);
  });

  it('badges only the personas holding a suspended humanVsBot match', () => {
    const renderPicker = (
      personas: readonly ('easy' | 'medium' | 'hard' | 'expert')[] | undefined,
    ) => {
      act(() => {
        root.render(
          <ThemeProvider>
            <LanguageProvider>
              <SetupScreen
                mode="humanVsBot"
                onGoHome={vi.fn()}
                playerSide="red"
                onSideChange={vi.fn()}
                difficulty="medium"
                onDifficultyChange={vi.fn()}
                suspendedHumanVsBotPersonas={personas}
                customSettings={DEFAULT_BOT_CUSTOM_SETTINGS}
                onOpenCustomSettings={vi.fn()}
                timeControl={TIME_CONTROLS[2]!}
                onTimeControlChange={vi.fn()}
                engineMode="fairy-stockfish-nnue"
                onOpenAnalysisSettings={vi.fn()}
                labAids={LAB_AIDS_AT_START}
                onLabAidChange={vi.fn()}
                isFallbackActive={false}
                onStartGame={vi.fn()}
              />
            </LanguageProvider>
          </ThemeProvider>,
        );
      });
    };

    renderPicker(['hard']);
    expect(byTestId('solo-difficulty-hard-saved-badge')).not.toBeNull();
    expect(byTestId('solo-difficulty-easy-saved-badge')).toBeNull();
    expect(byTestId('solo-difficulty-medium-saved-badge')).toBeNull();
    expect(byTestId('solo-difficulty-expert-saved-badge')).toBeNull();

    renderPicker(undefined);
    expect(byTestId('solo-difficulty-hard-saved-badge')).toBeNull();
  });

  it('splits humanVsBot setup into bot choice, then settings, with a way back', async () => {
    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-action-humanVsBot');
    // Step 1: bot choice only, one unique continue button.
    expect(byTestId('solo-difficulty-easy')).not.toBeNull();
    expect(byTestId('solo-continue-btn')).not.toBeNull();
    expect(byTestId('solo-start-btn')).toBeNull();
    expect(byTestId('solo-side-red')).toBeNull();
    expect(document.querySelector('#time-control')).toBeNull();
    expect(byTestId('solo-response-pace')).toBeNull();

    await clickTestId('solo-difficulty-medium');
    await clickTestId('solo-continue-btn');

    // Step 2: side, cadence and pace settings plus the start button.
    expect(byTestId('solo-side-red')).not.toBeNull();
    expect(byTestId('solo-start-btn')).not.toBeNull();
    expect(byTestId('solo-continue-btn')).toBeNull();
    expect(byTestId('solo-difficulty-easy')).toBeNull();
    expect(document.querySelector('#time-control')).not.toBeNull();

    // The tap that flipped the step must not visually press (or hit) the
    // freshly mounted footer buttons: blocked until the gesture ends.
    const footer = byTestId('solo-settings-back-btn')?.parentElement;
    expect(footer?.style.pointerEvents).toBe('none');
    act(() => {
      window.dispatchEvent(new Event('pointerup'));
    });
    expect(footer?.style.pointerEvents).toBe('');

    // Back to step 1 keeps the bot selection.
    await clickTestId('solo-settings-back-btn');
    expect(byTestId('solo-difficulty-medium')?.getAttribute('aria-pressed')).toBe('true');
    expect(byTestId('solo-continue-btn')).not.toBeNull();
    expect(byTestId('solo-side-red')).toBeNull();
  });

  it('configures humanVsBot, guards mid-game reconfigure, hides board on setup return, and replays on board', async () => {
    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-action-humanVsBot');
    expect(byTestId('solo-difficulty-easy')).not.toBeNull();
    expect(byTestId('solo-difficulty-medium')).not.toBeNull();
    expect(byTestId('solo-difficulty-hard')).not.toBeNull();
    expect(byTestId('solo-difficulty-expert')).not.toBeNull();
    expect(byTestId('solo-difficulty-custom')).toBeNull();
    expect(byTestId('lab-opponent-settings-btn')).toBeNull();

    // Choose Easy bot, cycle side (black -> random -> red), pick Rapid 5+3 preset.
    // Two-step setup: side/cadence live on step 2, behind the continue button.
    await clickTestId('solo-difficulty-easy');
    expect(byTestId('solo-difficulty-easy')?.getAttribute('aria-pressed')).toBe('true');
    expect(byTestId('solo-start-btn')).toBeNull();
    expect(byTestId('solo-side-red')).toBeNull();
    await clickTestId('solo-continue-btn');
    expect(byTestId('solo-side-red')).not.toBeNull();
    await clickTestId('solo-side-black');
    expect(byTestId('solo-side-black')?.getAttribute('aria-checked')).toBe('true');
    await clickTestId('solo-side-random');
    await clickTestId('solo-side-red');
    expect(byTestId('solo-side-red')?.getAttribute('aria-checked')).toBe('true');

    const cadenceSelect = document.querySelector<HTMLElement>('#time-control')!;
    await selectDropdownOption(cadenceSelect, TIME_CONTROLS[1]!.id);
    expect(byTestId('active-time-control')?.textContent).toContain('3 min + 2 s');

    // Start game -> board is displayed
    await clickTestId('solo-start-btn');
    expect(byTestId('setup-screen')).toBeNull();
    expect(byTestId('xiangqi-board-svg')).not.toBeNull();

    expect(byTestId('btn-restart-game')).toBeNull();
    expect(byTestId('solo-difficulty-easy')).toBeNull();
    expect(document.querySelector('#time-control')).toBeNull();

    // Mid-game reconfigure prompts confirmation; cancel keeps board, confirm returns to setup & pauses engine
    vi.mocked(engineService.pause).mockClear();
    await clickTestId('solo-start-btn');
    expect(byTestId('interrupt-game-modal')).not.toBeNull();
    await clickTestId('interrupt-game-cancel-btn');
    expect(byTestId('interrupt-game-modal')).toBeNull();
    expect(byTestId('xiangqi-board-svg')).not.toBeNull();

    await clickTestId('solo-start-btn');
    await clickTestId('interrupt-game-confirm-btn');
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsBot');
    expect(byTestId('board-area')).toBeNull();
    expect(byTestId('setup-board-preview')).not.toBeNull();
    expect(engineService.pause).toHaveBeenCalled();

    // Editing a draft and backing out preserves the live board and does not create a save.
    await clickTestId('solo-continue-btn');
    const cadence = (byTestId('next-time-control')?.textContent ?? '').trim();
    await clickTestId('solo-side-black');
    await clickTestId('setup-back-home');
    expect(byTestId('board-area')).not.toBeNull();
    expect(loadAllSuspendedHumanVsBotMatches()).toEqual([]);
    await clickTestId('solo-start-btn');
    await clickTestId('interrupt-game-confirm-btn');
    await clickTestId('solo-continue-btn');
    expect((byTestId('next-time-control')?.textContent ?? '').trim()).toBe(cadence);

    // Switch to Black on setup so the bot opens ply 1 (c2e2), then resign -> replay stays on board -> reconfigure returns to setup
    vi.useFakeTimers();
    try {
      vi.mocked(opponentEngine.requestMove).mockResolvedValue({ uci: 'h2e2' });
      await clickTestId('solo-side-black');
      await clickTestId('solo-start-btn');
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000);
      });
      expect(byTestId('solo-resign-btn')?.hasAttribute('disabled')).toBe(false);
      await clickTestId('solo-resign-btn');
      // Resigning asks first: nothing ends until the user confirms.
      expect(byTestId('game-over-modal')).toBeNull();
      await clickTestId('resign-confirm-btn');
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(byTestId('game-over-modal')).not.toBeNull();

      // Replay (same settings) keeps the user directly on `board` without flashing `setup`
      const replayBtn = Array.from(
        byTestId('game-over-modal')!.querySelectorAll<HTMLButtonElement>('button'),
      ).find((btn) => btn.textContent?.includes('Rejouer'));
      expect(replayBtn).toBeDefined();
      act(() => {
        replayBtn!.click();
      });
      expect(byTestId('setup-screen')).toBeNull();
      expect(byTestId('xiangqi-board-svg')).not.toBeNull();

      // Finish game again, close modal, and click reconfigure -> straight back to `setup` without prompt
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000);
      });
      await clickTestId('solo-resign-btn');
      await clickTestId('resign-confirm-btn');
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      await clickTestId('game-over-close-btn');
      await clickTestId('solo-start-btn');
      expect(byTestId('interrupt-game-modal')).toBeNull();
      expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsBot');
      expect(byTestId('board-area')).toBeNull();
      expect(byTestId('setup-board-preview')).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('exposes the minimum response delay on the solo and simulated preparations', async () => {
    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-action-humanVsBot');
    await clickTestId('solo-continue-btn');
    const soloPace = byTestId('solo-response-pace')!;
    expect(soloPace).not.toBeNull();
    // Default choice is 1 s; offered choices are none, 1 s, 2 s, 5 s.
    expect(soloPace.textContent).toContain('1 s');
    await selectDropdownOption(soloPace, '0');
    expect(byTestId('solo-response-pace')?.textContent).toContain('Aucun');

    // The hidden engine is still deferred while the preparation is on screen.
    expect(engineService.init).not.toHaveBeenCalled();
    await clickTestId('solo-start-btn');
    expect(byTestId('xiangqi-board-svg')).not.toBeNull();
  });

  it('shares one minimum response delay between both sides of a simulated game', async () => {
    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-btn-more');
    await clickTestId('home-more-botVsBot');
    const shared = byTestId('simulation-pace')!;
    expect(shared.textContent).toContain('0,6');
    await selectDropdownOption(shared, '2000');
    expect(byTestId('simulation-pace')?.textContent).toContain('2 s');
    expect((byTestId('simulation-red-minMoveDelayMs') as HTMLInputElement).value).toBe('2000');
    expect((byTestId('simulation-black-minMoveDelayMs') as HTMLInputElement).value).toBe('2000');
  });

  it('uses the shared dropdown for the simulation engine and cadence selects', async () => {
    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-btn-more');
    await clickTestId('home-more-botVsBot');

    // Both per-side engine dropdowns and the cadence dropdown are the
    // shared Select combobox (charter §6.10), like the pace dropdown —
    // no native <select> left in the simulation setup (2026-12-29).
    const engineRed = byTestId('simulation-engine-red')!;
    expect(engineRed.getAttribute('role')).toBe('combobox');
    expect(engineRed.textContent).toContain('fairy-stockfish HCE');
    await selectDropdownOption(engineRed, 'fairy-stockfish-nnue');
    expect(byTestId('simulation-engine-red')?.textContent).toContain('fairy-stockfish NNUE');
    expect(byTestId('simulation-engine-black')?.getAttribute('role')).toBe('combobox');

    const cadence = byTestId('simulation-cadence')!;
    expect(cadence.getAttribute('role')).toBe('combobox');
    const untimedLabel = cadence.textContent?.trim() ?? '';
    expect(untimedLabel.length).toBeGreaterThan(0);
    await selectDropdownOption(cadence, TIME_CONTROLS[1]!.id);
    const chosenLabel = byTestId('simulation-cadence')?.textContent?.trim() ?? '';
    expect(chosenLabel.length).toBeGreaterThan(0);
    expect(chosenLabel).not.toBe(untimedLabel);

    expect(host.querySelectorAll('#setup-screen select')).toHaveLength(0);
  });

  it('validates and edits custom cadence in a modal on humanVsHumanLocal and reconfigures after end', async () => {
    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-btn-more');
    await clickTestId('home-more-humanVsHumanLocal');
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsHumanLocal');
    expect(byTestId('xiangqi-board-svg')).toBeNull();

    // Select 'custom' -> opens modal; closing without submitting preserves preset cadence
    const select = document.querySelector<HTMLElement>('#time-control')!;
    const initialPresetLabel = byTestId('active-time-control')?.textContent;
    await selectDropdownOption(select, 'custom');
    expect(byTestId('custom-cadence-modal')).not.toBeNull();
    await clickTestId('custom-cadence-close');
    expect(byTestId('custom-cadence-modal')).toBeNull();
    expect(byTestId('active-time-control')?.textContent).toBe(initialPresetLabel);

    // Open again, reject 0 min + 0 s, verify no seconds input, then accept 3 min + 2 s
    await selectDropdownOption(select, 'custom');
    const minutesInput = document.querySelector<HTMLInputElement>('#custom-minutes')!;
    expect(document.querySelector<HTMLInputElement>('#custom-seconds')).toBeNull();
    const incInput = document.querySelector<HTMLInputElement>('#custom-increment')!;
    setInputValue(minutesInput, '0');
    setInputValue(incInput, '0');
    await clickTestId('custom-cadence-submit');
    expect(document.querySelector('[role="alert"]')?.textContent).toContain('Durée');

    setInputValue(minutesInput, '3');
    setInputValue(incInput, '2');
    await clickTestId('custom-cadence-submit');
    expect(byTestId('custom-cadence-modal')).toBeNull();
    expect(byTestId('active-time-control')?.textContent).toContain('3 min + 2 s');
    expect(byTestId('next-time-control')?.textContent).toContain('3 min + 2 s');

    // Edit existing custom cadence via the dedicated edit button
    await clickTestId('btn-edit-custom-cadence');
    expect(byTestId('custom-cadence-modal')).not.toBeNull();
    setInputValue(document.querySelector<HTMLInputElement>('#custom-minutes')!, '5');
    await clickTestId('custom-cadence-submit');
    expect(byTestId('active-time-control')?.textContent).toContain('5 min + 2 s');

    // Start local game -> board appears; play 1 ply, resign, reconfigure -> back to boardless setup
    await clickTestId('human-vs-human-local-start-btn');
    expect(byTestId('setup-screen')).toBeNull();
    expect(byTestId('xiangqi-board-svg')).not.toBeNull();

    await clickTestId('intersection-7-7');
    await clickTestId('intersection-4-7');
    const resignBtn = Array.from(
      byTestId('human-vs-human-local-panel')!.querySelectorAll<HTMLButtonElement>('button'),
    ).find((btn) => btn.textContent?.includes('Abandonner'))!;
    act(() => {
      resignBtn.click();
    });
    // The local panel asks too: confirm before the game ends.
    expect(byTestId('resign-confirm-modal')).not.toBeNull();
    await clickTestId('resign-confirm-btn');
    await clickTestId('human-vs-human-local-reconfigure-btn');
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('humanVsHumanLocal');
    expect(byTestId('xiangqi-board-svg')).toBeNull();
  });

  it('configures custom opponent, analysis engine, and initial aids on the Laboratory setup screen', async () => {
    act(() => {
      root.render(<App />);
    });

    await clickTestId('home-action-lab');
    expect(byTestId('setup-screen')?.getAttribute('data-mode')).toBe('lab');
    expect(byTestId('xiangqi-board-svg')).toBeNull();
    expect(byTestId('lab-opponent')).not.toBeNull();
    expect(byTestId('lab-opponent-multiPv')?.textContent).toBe('4');
    expect(byTestId('lab-opponent-skillLevel')?.textContent).toBe('12 / 20');

    // Open and close custom opponent modal from setup
    await clickTestId('lab-opponent-settings-btn');
    expect(byTestId('custom-difficulty-modal')).not.toBeNull();
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(byTestId('custom-difficulty-modal')).toBeNull();

    // Open analysis engine modal and select ChessDB Cloud
    await clickTestId('lab-analysis-settings-btn');
    expect(byTestId('general-settings-dialog')).not.toBeNull();
    await clickTestId('settings-analysis-engine');
    expect(byTestId('engine-choice')).not.toBeNull();
    await clickTestId('engine-mode-chessdb');
    await clickTestId('engine-settings-apply');
    expect(byTestId('lab-analysis-engine')?.textContent).toContain('ChessDB');

    // Flip initial aids on setup: switches update, board/aids stay unmounted until Start
    expect(byTestId('lab-aid-evaluationBar')?.getAttribute('aria-checked')).toBe('false');
    await clickTestId('lab-aid-evaluationBar');
    expect(byTestId('lab-aid-evaluationBar')?.getAttribute('aria-checked')).toBe('true');
    expect(byTestId('lab-aid-engineBanner')).toBeNull();
    expect(byTestId('evaluation-bar')).toBeNull();
    expect(byTestId('engine-status-bar')).toBeNull();

    // Start Laboratory match -> selected aids mount alongside the board immediately
    await clickTestId('solo-side-red');
    await clickTestId('solo-start-btn');
    expect(byTestId('xiangqi-board-svg')).not.toBeNull();
    expect(byTestId('evaluation-bar')).not.toBeNull();
    expect(byTestId('engine-status-bar')).toBeNull();
    expect(byTestId('evaluation-graph')).toBeNull();
  });

  it('renders engine fallback alerts and finite node budget in the saved language', async () => {
    saveStoredLanguage('en');
    act(() => {
      root.render(
        <ThemeProvider>
          <LanguageProvider>
            <SetupScreen
              mode="humanVsBot"
              onGoHome={vi.fn()}
              playerSide="red"
              onSideChange={vi.fn()}
              difficulty="medium"
              onDifficultyChange={vi.fn()}
              customSettings={{ ...DEFAULT_BOT_CUSTOM_SETTINGS, nodes: 2500 }}
              onOpenCustomSettings={vi.fn()}
              timeControl={TIME_CONTROLS[2]!}
              onTimeControlChange={vi.fn()}
              engineMode="fairy-stockfish-hce"
              onOpenAnalysisSettings={vi.fn()}
              labAids={LAB_AIDS_AT_START}
              onLabAidChange={vi.fn()}
              isFallbackActive={true}
              onStartGame={vi.fn()}
            />
          </LanguageProvider>
        </ThemeProvider>,
      );
    });

    expect(byTestId('solo-fallback-alert')).not.toBeNull();

    expect(document.querySelector('h1')?.textContent).toBe(TRANSLATIONS.en.soloGame.title);

    // Rerender in lab mode with finite node count and fallback banner active
    act(() => {
      root.render(
        <ThemeProvider>
          <LanguageProvider>
            <SetupScreen
              mode="lab"
              onGoHome={vi.fn()}
              playerSide="red"
              onSideChange={vi.fn()}
              difficulty="custom"
              onDifficultyChange={vi.fn()}
              customSettings={{ ...DEFAULT_BOT_CUSTOM_SETTINGS, nodes: 2500 }}
              onOpenCustomSettings={vi.fn()}
              timeControl={TIME_CONTROLS[2]!}
              onTimeControlChange={vi.fn()}
              engineMode="fairy-stockfish-nnue"
              onOpenAnalysisSettings={vi.fn()}
              labAids={LAB_AIDS_AT_START}
              onLabAidChange={vi.fn()}
              isFallbackActive={true}
              onStartGame={vi.fn()}
            />
          </LanguageProvider>
        </ThemeProvider>,
      );
    });

    expect(byTestId('solo-fallback-alert')).not.toBeNull();
    expect(byTestId('lab-opponent-nodes')?.textContent).toBe('2,500');
    expect(byTestId('lab-analysis-engine')?.textContent).toContain('NNUE');
  });

  it('shows the board preview on desktop humanVsBot and hides it on compact viewports', () => {
    const originalInnerWidth = window.innerWidth;
    const setViewportWidth = (width: number) => {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: width,
      });
      act(() => {
        window.dispatchEvent(new Event('resize'));
      });
    };

    try {
      const renderSetup = () => {
        act(() => {
          root.render(
            <ThemeProvider>
              <LanguageProvider>
                <SetupScreen
                  mode="humanVsBot"
                  onGoHome={vi.fn()}
                  playerSide="red"
                  onSideChange={vi.fn()}
                  difficulty="medium"
                  onDifficultyChange={vi.fn()}
                  customSettings={DEFAULT_BOT_CUSTOM_SETTINGS}
                  onOpenCustomSettings={vi.fn()}
                  timeControl={TIME_CONTROLS[2]!}
                  onTimeControlChange={vi.fn()}
                  engineMode="fairy-stockfish-nnue"
                  onOpenAnalysisSettings={vi.fn()}
                  labAids={LAB_AIDS_AT_START}
                  onLabAidChange={vi.fn()}
                  isFallbackActive={false}
                  onStartGame={vi.fn()}
                  boardPreview={<div data-testid="fake-board-preview" />}
                />
              </LanguageProvider>
            </ThemeProvider>,
          );
        });
      };

      setViewportWidth(390);
      renderSetup();
      expect(byTestId('setup-split-layout')).toBeNull();
      expect(byTestId('setup-board-preview')).toBeNull();
      expect(byTestId('solo-panel')).not.toBeNull();

      setViewportWidth(1280);
      renderSetup();
      expect(byTestId('setup-split-layout')).not.toBeNull();
      expect(byTestId('setup-board-preview')).not.toBeNull();
      expect(byTestId('fake-board-preview')).not.toBeNull();
      expect(byTestId('solo-panel')).not.toBeNull();
    } finally {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: originalInnerWidth,
      });
    }
  });
});
