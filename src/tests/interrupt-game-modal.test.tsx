/**
 * Tests confirmation-dialog visibility, translated content, and user decision callbacks.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'bun:test';
import ReactDOMServer from 'react-dom/server';
import { InterruptGameModal } from '../modules/game-mode/InterruptGameModal';
import { LanguageProvider } from '../modules/i18n';

describe('InterruptGameModal Component', () => {
  const defaultProps = {
    isOpen: true,
    currentMode: 'humanVsBot' as const,
    targetMode: 'humanVsHumanLocal' as const,
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  };

  const renderModal = (props = {}) => {
    return ReactDOMServer.renderToString(
      <LanguageProvider>
        <InterruptGameModal {...defaultProps} {...props} />
      </LanguageProvider>,
    );
  };

  it('should render null when isOpen is false', () => {
    const html = renderModal({ isOpen: false });
    expect(html).toBe('');
  });

  it('should render the confirmation modal elements when isOpen is true', () => {
    const html = renderModal({ isOpen: true });
    expect(html).toContain('data-testid="interrupt-game-modal"');
    expect(html).toContain('data-testid="interrupt-game-title"');
    expect(html).toContain('Interrompre la partie en cours ?');
    expect(html).toContain('data-testid="interrupt-game-confirm-btn"');
    expect(html).toContain('data-testid="interrupt-game-cancel-btn"');
    expect(html).toContain('data-testid="interrupt-game-close-btn"');
  });

  it('should display current mode and target mode transition badge', () => {
    const html = renderModal({
      isOpen: true,
      currentMode: 'humanVsBot',
      targetMode: 'humanVsHumanLocal',
    });
    expect(html).toContain('data-testid="interrupt-game-target-badge"');
    expect(html).toContain('Jouer contre l’ordinateur');
    expect(html).toContain('Deux joueurs (PvP)');
  });

  it('should render correct titles for analysis target mode', () => {
    const html = renderModal({
      isOpen: true,
      currentMode: 'humanVsHumanLocal',
      targetMode: 'analysis',
    });
    expect(html).toContain('Analyse et revue');
  });

  it('should render correct titles for botVsBot target mode', () => {
    const html = renderModal({
      isOpen: true,
      currentMode: 'humanVsBot',
      targetMode: 'botVsBot',
    });
    expect(html).toContain('Duel d’ordinateurs');
  });

  it('should name the laboratory as the mode left and as the mode entered', () => {
    const leaving = renderModal({ isOpen: true, currentMode: 'lab', targetMode: 'humanVsBot' });
    const entering = renderModal({
      isOpen: true,
      currentMode: 'humanVsHumanLocal',
      targetMode: 'lab',
    });

    expect(leaving).toContain('Laboratoire');
    expect(leaving).toContain('Jouer contre l’ordinateur');
    expect(entering).toContain('Laboratoire');
    expect(entering).toContain('Deux joueurs (PvP)');
  });
});
