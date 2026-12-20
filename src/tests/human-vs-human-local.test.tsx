/**
 * Tests local two-player setup, time-control selection, and start-game callbacks.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'bun:test';
import ReactDOMServer from 'react-dom/server';
import {
  HumanVsHumanLocalPanel,
  type HumanVsHumanLocalPanelProps,
} from '../modules/game-mode/HumanVsHumanLocalPanel';
import { TIME_CONTROLS } from '@xiangqi-forge/core/time-control';
import { LanguageProvider } from '../modules/i18n';

describe('HumanVsHumanLocalPanel Component', () => {
  const defaultProps: HumanVsHumanLocalPanelProps = {
    matchStatus: 'setup',
    timeControl: TIME_CONTROLS[2]!, // 10 min + 5 s (Rapide)
    onTimeControlChange: vi.fn(),
    onStartGame: vi.fn(),
    onResign: vi.fn(),
    onOfferDraw: vi.fn(),
    onDownloadPgn: vi.fn(),
    currentTurn: 'red',
    currentPly: 0,
    drawNotification: null,
    onConfigureNewGame: vi.fn(),
  };

  const renderPanel = (overrideProps: Partial<HumanVsHumanLocalPanelProps> = {}) => {
    return ReactDOMServer.renderToString(
      <LanguageProvider>
        <HumanVsHumanLocalPanel {...defaultProps} {...overrideProps} />
      </LanguageProvider>,
    );
  };

  describe('Pre-game setup lobby (matchStatus === "setup")', () => {
    it('renders lobby header, cadence selector and start button', () => {
      const html = renderPanel({ matchStatus: 'setup' });
      expect(html).toContain('data-testid="human-vs-human-local-panel"');
      expect(html).toContain('Partie locale (2 Joueurs)');
      expect(html).toContain('aria-label="Cadence de la prochaine partie"');
      expect(html).toContain('data-testid="active-time-control"');
      expect(html).toContain('Rapide · 10 min + 5 s');
      expect(html).toContain('data-testid="human-vs-human-local-start-btn"');
      expect(html).toContain('Démarrer la partie');
    });

    it('does not render resign or draw buttons in pre-game lobby', () => {
      const html = renderPanel({ matchStatus: 'setup' });
      expect(html).not.toContain('Abandonner');
      expect(html).not.toContain('Proposer Nulle');
    });
  });

  describe('Active in-game match (matchStatus === "playing")', () => {
    it('renders live game header and action buttons, hiding the cadence configuration', () => {
      const html = renderPanel({ matchStatus: 'playing', currentTurn: 'red' });
      expect(html).toContain('Partie locale en cours');
      expect(html).toContain('Au trait : Joueur 1 (Rouge)');
      expect(html).toContain('Abandonner');
      expect(html).toContain('Proposer Nulle');

      // Crucial requirement: no cadence selection form during the match
      expect(html).not.toContain('aria-label="Cadence de la prochaine partie"');
      expect(html).not.toContain('data-testid="human-vs-human-local-start-btn"');
    });

    it('displays Black turn correctly', () => {
      const html = renderPanel({ matchStatus: 'playing', currentTurn: 'black' });
      expect(html).toContain('Au trait : Joueur 2 (Noir)');
    });

    it('displays draw notification banner when present', () => {
      const html = renderPanel({
        matchStatus: 'playing',
        drawNotification: "Il est trop tôt pour convenir d'une nulle",
      });
      expect(html).toContain('Il est trop tôt pour convenir d&#x27;une nulle');
    });

    it('renders new game button when the match has ended (matchStatus === "ended")', () => {
      const html = renderPanel({
        matchStatus: 'ended',
      });
      expect(html).toContain('Nouvelle partie');
    });
  });
});
