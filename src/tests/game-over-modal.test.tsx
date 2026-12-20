/**
 * Tests the outcome badge rendered by {@link GameOverModal}: the sentence must
 * come from `ui.gameOver.reasons.*` for the stable `terminationCode`, never from
 * a pre-rendered language-specific string.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'bun:test';
import ReactDOMServer from 'react-dom/server';
import { GameOverModal } from '../modules/solo-game/GameOverModal';
import { LanguageProvider } from '../modules/i18n';
import type { GameResult } from '@xiangqi-forge/core/solo-game';

const renderModal = (result: GameResult) =>
  ReactDOMServer.renderToString(
    <LanguageProvider>
      <GameOverModal
        isOpen={true}
        onClose={vi.fn()}
        result={result}
        pgnText=""
        onRestart={vi.fn()}
        onAnalyze={vi.fn()}
      />
    </LanguageProvider>,
  );

const baseResult = (overrides: Partial<GameResult>): GameResult => ({
  winner: 'bot',
  reason: 'checkmate',
  resultScore: '0-1',
  terminationCode: 'checkmate',
  totalPlies: 12,
  date: '2026.11.15',
  ...overrides,
});

describe('GameOverModal outcome badge', () => {
  it('localizes the badge from the stable termination code, not from a stored sentence', () => {
    const html = renderModal(baseResult({ terminationCode: 'checkmate' }));
    expect(html).toContain('Échec et mat');
    expect(html).toContain('data-reason="checkmate"');
  });

  it('names the bot for a draw it accepted or claimed', () => {
    const agreed = renderModal(
      baseResult({
        winner: 'draw',
        reason: 'draw_agreement',
        resultScore: '1/2-1/2',
        terminationCode: 'draw_agreed',
        terminationParams: { player: 'Pacifique Zhou' },
      }),
    );
    expect(agreed).toContain('Nulle par accord mutuel avec Pacifique Zhou');

    const claimed = renderModal(
      baseResult({
        winner: 'draw',
        reason: 'rule_60_moves',
        resultScore: '1/2-1/2',
        terminationCode: 'draw_claim_60',
        terminationParams: { player: 'Pacifique Zhou' },
      }),
    );
    expect(claimed).toContain('Nulle revendiquée par Pacifique Zhou');
  });

  it('distinguishes a repetition draw from a loss for perpetual check', () => {
    const draw = renderModal(
      baseResult({
        winner: 'draw',
        reason: 'repetition',
        resultScore: '1/2-1/2',
        terminationCode: 'repetition',
      }),
    );
    const loss = renderModal(
      baseResult({
        winner: 'bot',
        reason: 'repetition',
        resultScore: '0-1',
        terminationCode: 'repetition',
      }),
    );

    expect(draw).toContain('Nulle par répétition');
    expect(loss).toContain('Défaite pour répétition interdite');
  });

  it('falls back to the plain sentence when the params carry no player name', () => {
    const html = renderModal(
      baseResult({
        winner: 'draw',
        reason: 'draw_agreement',
        resultScore: '1/2-1/2',
        terminationCode: 'draw_agreed',
      }),
    );
    expect(html).toContain('Nulle par accord mutuel');
  });

  it('renders distinct sentences per stable code', () => {
    const cases: Array<[GameResult['terminationCode'], string]> = [
      ['stalemate', 'Pat / Blocage (困毙)'],
      ['timeout', 'Temps écoulé'],
      ['resignation', 'Abandon'],
      ['draw_auto_80', 'Nulle automatique'],
      ['repetition', 'Défaite pour répétition interdite'],
    ];
    for (const [code, sentence] of cases) {
      const html = renderModal(baseResult({ terminationCode: code }));
      expect(html).toContain(sentence);
    }
  });
});
