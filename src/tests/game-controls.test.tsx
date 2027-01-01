/**
 * Tests for PlaybackControls, BoardToolbar, and composite GameControls components.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, it, expect, vi } from 'bun:test';
import ReactDOMServer from 'react-dom/server';
import { PlaybackControls } from '../modules/board-ui/PlaybackControls';
import { BoardToolbar } from '../modules/board-ui/BoardToolbar';
import { GameControls } from '../modules/board-ui/GameControls';
import { LanguageProvider } from '../modules/i18n';
import {
  BoardPieceThemeContext,
  type BoardPieceThemeContextValue,
} from '../modules/board-ui/board-theme-context';
import { getBoardTheme, getPieceTheme } from '../modules/board-ui/themes';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const mockThemeContextValue: BoardPieceThemeContextValue = {
  themeState: {
    category: 'chinese',
    presetId: 'chinese-classic',
    boardThemeId: 'classic-wood',
    pieceThemeId: 'traditional-wood',
  },
  currentBoardTheme: getBoardTheme('classic-wood'),
  currentPieceTheme: getPieceTheme('traditional-wood'),
  styleMode: 'traditional',
  showCoordinates: true,
  setShowCoordinates: () => {},
  toggleCoordinates: () => {},
  isPopoverOpen: false,
  openPopover: () => {},
  closePopover: () => {},
  togglePopover: () => {},
  setPreset: () => {},
  setBoardTheme: () => {},
  setPieceTheme: () => {},
  setCategory: () => {},
};

describe('GameControls & PlaybackControls layout & speed selector placement', () => {
  it('should NOT render playback speed selector inside BoardToolbar', () => {
    const html = ReactDOMServer.renderToString(
      <LanguageProvider>
        <BoardPieceThemeContext.Provider value={mockThemeContextValue}>
          <BoardToolbar isFlipped={false} onFlip={vi.fn()} />
        </BoardPieceThemeContext.Provider>
      </LanguageProvider>,
    );

    expect(html).not.toContain('id="playback-speed"');
    expect(html).not.toContain('data-testid="select-playback-speed"');
    expect(html).toContain('data-testid="btn-toggle-coordinates"');
  });

  it('should render playback speed selector inside PlaybackControls when showSpeedSelector is true and onSpeedChange is provided', () => {
    const html = ReactDOMServer.renderToString(
      <LanguageProvider>
        <PlaybackControls
          currentPly={5}
          totalPlies={10}
          isPlaying={false}
          onFirst={vi.fn()}
          onPrev={vi.fn()}
          onTogglePlay={vi.fn()}
          onNext={vi.fn()}
          onLast={vi.fn()}
          playbackSpeed={1200}
          onSpeedChange={vi.fn()}
          showSpeedSelector={true}
        />
      </LanguageProvider>,
    );

    expect(html).toContain('id="playback-speed"');
    expect(html).toContain('data-testid="select-playback-speed"');
    expect(html).toContain('data-testid="btn-play-pause"');
    expect(html).toContain('1,2s (Normal)');
  });

  it('should NOT render playback speed selector inside PlaybackControls when showSpeedSelector is false', () => {
    const html = ReactDOMServer.renderToString(
      <LanguageProvider>
        <PlaybackControls
          currentPly={5}
          totalPlies={10}
          isPlaying={false}
          onFirst={vi.fn()}
          onPrev={vi.fn()}
          onTogglePlay={vi.fn()}
          onNext={vi.fn()}
          onLast={vi.fn()}
          playbackSpeed={1200}
          onSpeedChange={vi.fn()}
          showSpeedSelector={false}
        />
      </LanguageProvider>,
    );

    expect(html).not.toContain('id="playback-speed"');
    expect(html).not.toContain('data-testid="select-playback-speed"');
    expect(html).toContain('data-testid="btn-play-pause"');
  });

  it('composite GameControls conditionally hides speed selector in live games and shows it in analysis', () => {
    const liveHtml = ReactDOMServer.renderToString(
      <LanguageProvider>
        <BoardPieceThemeContext.Provider value={mockThemeContextValue}>
          <GameControls
            currentPly={0}
            totalPlies={10}
            isPlaying={false}
            isFlipped={false}
            styleMode="traditional"
            onFirst={vi.fn()}
            onPrev={vi.fn()}
            onTogglePlay={vi.fn()}
            onNext={vi.fn()}
            onLast={vi.fn()}
            onFlip={vi.fn()}
            onSpeedChange={vi.fn()}
            gameMode="humanVsBot"
          />
        </BoardPieceThemeContext.Provider>
      </LanguageProvider>,
    );

    expect(liveHtml).not.toContain('id="playback-speed"');

    const analysisHtml = ReactDOMServer.renderToString(
      <LanguageProvider>
        <BoardPieceThemeContext.Provider value={mockThemeContextValue}>
          <GameControls
            currentPly={0}
            totalPlies={10}
            isPlaying={false}
            isFlipped={false}
            styleMode="traditional"
            onFirst={vi.fn()}
            onPrev={vi.fn()}
            onTogglePlay={vi.fn()}
            onNext={vi.fn()}
            onLast={vi.fn()}
            onFlip={vi.fn()}
            onSpeedChange={vi.fn()}
            gameMode="analysis"
          />
        </BoardPieceThemeContext.Provider>
      </LanguageProvider>,
    );

    expect(analysisHtml).toContain('id="playback-speed"');
  });
});

describe('PlaybackControls keyboard shortcuts', () => {
  const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '];

  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  function renderStrip() {
    const actions = {
      onFirst: vi.fn(),
      onPrev: vi.fn(),
      onTogglePlay: vi.fn(),
      onNext: vi.fn(),
      onLast: vi.fn(),
    };
    act(() =>
      root.render(
        <LanguageProvider>
          <PlaybackControls
            currentPly={2}
            totalPlies={5}
            isPlaying={false}
            gameMode="analysis"
            {...actions}
          />
        </LanguageProvider>,
      ),
    );
    return actions;
  }

  function press(key: string, target: EventTarget = window): void {
    act(() => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    });
  }

  it('maps each arrow and Space to its own command', () => {
    const actions = renderStrip();
    const expected = [
      ['ArrowLeft', actions.onPrev],
      ['ArrowRight', actions.onNext],
      ['ArrowUp', actions.onFirst],
      ['ArrowDown', actions.onLast],
      [' ', actions.onTogglePlay],
    ] as const;

    for (const [key, action] of expected) {
      press(key);
      expect({ key, calls: action.mock.calls.length }).toEqual({ key, calls: 1 });
    }
    for (const action of Object.values(actions)) expect(action).toHaveBeenCalledTimes(1);
  });

  it('leaves the keys alone while typing, behind a dialog and on a focused button', () => {
    const actions = renderStrip();
    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');

    document.body.append(input, textarea);
    for (const key of KEYS) {
      press(key, input);
      press(key, textarea);
    }
    input.remove();
    textarea.remove();

    document.body.append(dialog);
    for (const key of KEYS) press(key);
    dialog.remove();

    for (const key of KEYS) press(key, host.querySelector('button')!);

    for (const action of Object.values(actions)) expect(action).not.toHaveBeenCalled();
    // The listener is alive: the silence above comes from the guards.
    press('ArrowLeft');
    expect(actions.onPrev).toHaveBeenCalledTimes(1);
  });

  it('stops listening once the strip leaves the screen', () => {
    const actions = renderStrip();
    act(() => root.unmount());

    for (const key of KEYS) press(key);

    for (const action of Object.values(actions)) expect(action).not.toHaveBeenCalled();
    // The shared root is re-created for the teardown.
    root = createRoot(host);
  });
});
