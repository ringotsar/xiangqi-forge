// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { beforeEach, afterEach, expect, it, vi } from 'bun:test';
import type { GameReviewData, ReviewedMove } from '@xiangqi-forge/core/game-review';
import { GameReviewBanner, GameReviewModal } from '../modules/game-review';
import { LanguageProvider } from '../modules/i18n';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { review: labels } = TRANSLATIONS.fr.ui;

const cases = [
  ['brilliant', 'brilliant_winning', labels.brilliantBadge],
  ['best', 'best_no_gap', labels.bestBadge],
  ['excellent', 'excellent', labels.excellent],
  ['good', 'good', labels.good],
  ['inaccuracy', 'inaccuracy', labels.inaccuracyBadge],
  ['mistake', 'mistake', labels.mistakeBadge],
  ['blunder', 'blunder', labels.blunderBadge],
] as const;

const moves: ReviewedMove[] = cases.map(([classification, explanationCode], index) => ({
  ply: index + 1,
  moveNumber: Math.ceil((index + 1) / 2),
  turn: index % 2 === 0 ? 'red' : 'black',
  uci: 'b2e2',
  wxf: 'C2=5',
  classification,
  explanationCode,
  centipawnLoss: 0,
  scoreBeforeCp: 50,
  scoreAfterCp: 50,
  ...(classification === 'mistake' ? { explanation: 'Défense manquée', bestMoveWxf: 'H2+3' } : {}),
}));

const emptyCounts = {
  brilliant: 0,
  best: 0,
  excellent: 0,
  good: 0,
  inaccuracy: 0,
  mistake: 0,
  blunder: 0,
};
const review: GameReviewData = {
  totalPlies: moves.length,
  accuracyRed: 96,
  accuracyBlack: 82,
  countsRed: { ...emptyCounts, brilliant: 1, excellent: 1, inaccuracy: 1, blunder: 1 },
  countsBlack: { ...emptyCounts, best: 1, good: 1, mistake: 1 },
  reviewedMoves: moves,
  criticalMoments: moves.slice(-3),
};

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  localStorage.clear();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function render(node: React.ReactNode) {
  act(() => root.render(<LanguageProvider>{node}</LanguageProvider>));
}

function button(label: string) {
  const match = Array.from(host.querySelectorAll('button')).find(
    (item) => item.title === label || item.textContent?.trim() === label,
  );
  expect(match, `button ${label}`).toBeDefined();
  return match!;
}

function click(label: string) {
  act(() => button(label).click());
}

it('shows the appropriate move classification, explanation and alternative', () => {
  const props = {
    review,
    totalPlies: moves.length,
    onSelectPly: vi.fn(),
    onOpenFullSummary: vi.fn(),
    redName: 'Alice',
    blackName: 'Bao',
  };
  for (const [index, [, , label]] of cases.entries()) {
    render(<GameReviewBanner {...props} currentPly={index + 1} />);
    expect(host.textContent).toContain(label);
    if (moves[index]!.classification === 'mistake') {
      expect(host.textContent).toContain('Défense manquée');
      expect(host.textContent).toContain('H2+3');
    } else {
      expect(host.textContent).not.toContain('H2+3');
    }
  }
});

it('navigates review steps, wraps critical moments and delegates banner actions', () => {
  const onSelectPly = vi.fn();
  const onDismiss = vi.fn();
  const onOpenFullSummary = vi.fn();
  const props = {
    review,
    totalPlies: moves.length,
    onSelectPly,
    onOpenFullSummary,
    onDismiss,
    redName: 'Alice',
    blackName: 'Bao',
  };
  render(<GameReviewBanner {...props} currentPly={0} />);
  expect(button(labels.previousMove).disabled).toBe(true);
  click(labels.nextMove);
  expect(onSelectPly).toHaveBeenLastCalledWith(1);
  click(labels.nextErrorTitle);
  expect(onSelectPly).toHaveBeenLastCalledWith(5);
  click(labels.fullSummaryTitle);
  click(labels.dismiss);
  expect(onOpenFullSummary).toHaveBeenCalledOnce();
  expect(onDismiss).toHaveBeenCalledOnce();

  render(<GameReviewBanner {...props} currentPly={7} />);
  expect(button(labels.nextMove).disabled).toBe(true);
  click(labels.previousMove);
  expect(onSelectPly).toHaveBeenLastCalledWith(6);
  click(labels.nextErrorTitle);
  expect(onSelectPly).toHaveBeenLastCalledWith(5);

  render(
    <GameReviewBanner {...props} review={{ ...review, criticalMoments: [] }} currentPly={1} />,
  );
  expect(host.textContent).not.toContain(labels.nextError);
});

it('delegates summary actions and only dismisses on Escape or a backdrop click', () => {
  const actions: string[] = [];
  const props = {
    review,
    redName: 'Alice',
    blackName: 'Bao',
    onClose: () => actions.push('close'),
    onSelectPly: (ply: number) => actions.push(`ply:${ply}`),
    onEnterFreeAnalysis: () => actions.push('analysis'),
    onRestart: () => actions.push('restart'),
    onDownloadPgn: () => actions.push('download'),
  };
  render(<GameReviewModal {...props} isOpen={false} />);
  expect(host.querySelector('[role="dialog"]')).toBeNull();
  render(<GameReviewModal {...props} isOpen />);
  const backdrop = host.querySelector<HTMLElement>('[role="dialog"]')!;
  expect(backdrop.textContent).toContain('96%');
  expect(backdrop.textContent).toContain('82%');
  act(() => (backdrop.firstElementChild as HTMLElement).click());
  act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })));
  expect(actions).toEqual([]);
  click(labels.firstMistake.replace('{move}', '3'));
  click(labels.freeAnalysis);
  click(labels.replayGame);
  click(labels.downloadPgn);
  act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  act(() => backdrop.click());
  expect(actions).toEqual([
    'close',
    'analysis',
    'ply:6',
    'close',
    'analysis',
    'close',
    'restart',
    'download',
    'close',
    'close',
  ]);

  render(
    <GameReviewModal
      {...props}
      review={{ ...review, accuracyBlack: 63, criticalMoments: [moves[4]!] }}
      isOpen
    />,
  );
  expect(host.textContent).toContain('63%');
  expect(host.textContent).not.toContain(labels.firstMistake.replace('{move}', '3'));
  render(<GameReviewModal {...props} isOpen={false} />);
  act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  expect(actions).toHaveLength(10);
});
