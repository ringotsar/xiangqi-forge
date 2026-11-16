/**
 * Tests for PlaybackControls, BoardToolbar, and composite GameControls components.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'vitest';
import ReactDOMServer from 'react-dom/server';
import {
  PlaybackControls,
  BoardToolbar,
  GameControls,
} from '../modules/board-ui/GameControls';
import { LanguageProvider } from '../modules/i18n';
import {
  BoardPieceThemeContext,
  type BoardPieceThemeContextValue,
} from '../modules/board-ui/board-theme-context';
import { getBoardTheme, getPieceTheme } from '../modules/board-ui/themes';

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
          <BoardToolbar
            isFlipped={false}
            onFlip={vi.fn()}
          />
        </BoardPieceThemeContext.Provider>
      </LanguageProvider>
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
      </LanguageProvider>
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
      </LanguageProvider>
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
      </LanguageProvider>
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
      </LanguageProvider>
    );

    expect(analysisHtml).toContain('id="playback-speed"');
  });
});
