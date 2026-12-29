/**
 * Behavioural tests for the shared `PlayerCompartment` primitive
 * (`@xiangqi-forge/ui`), rendered directly with caller-supplied labels.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
  PlayerCompartment,
  type PlayerCompartmentLabels,
  type PlayerCompartmentProps,
} from '@xiangqi-forge/ui';

/** Distinctive label values proving the primitive renders caller strings. */
const LABELS: PlayerCompartmentLabels = {
  redCamp: 'CAMP_ROUGE_X',
  blackCamp: 'CAMP_NOIR_X',
  toMove: 'TRAIT_X',
  thinking: 'REFLEXION_X',
  clockAria: 'HORLOGE_X',
  advantageTitle: 'AVANTAGE_TITRE_X',
  materialDiffLabel: '+4X',
  engineFallback: 'FALLBACK_X',
  engineRust: 'RUST_X',
  fallbackAlertTitle: 'ALERTE_FALLBACK_X',
  pieceTooltip: (group) => `TOOLTIP_X:${group.color}-${group.type}x${group.count}`,
};

function render(props: Partial<PlayerCompartmentProps>): string {
  return ReactDOMServer.renderToString(
    React.createElement(PlayerCompartment, {
      position: 'top',
      camp: 'black',
      pieces: [],
      hasAdvantage: false,
      advantageValue: 0,
      labels: LABELS,
      ...props,
    }),
  );
}

const BOT_THINKING = {
  player: { name: 'Novice Li', isBot: true, isThinking: true },
  isActiveTurn: true,
} as const;

describe('PlayerCompartment (@xiangqi-forge/ui)', () => {
  it('shows the green thinking badge with caller labels for the standard engine', () => {
    const html = render({
      ...BOT_THINKING,
      player: { ...BOT_THINKING.player, engineStatus: 'ok' },
    });
    expect(html).toContain('data-testid="active-turn-badge-black"');
    expect(html).toContain('data-engine-status="ok"');
    expect(html).toContain('REFLEXION_X');
    expect(html).not.toContain('engine-kind-badge-black');
  });

  it('latches the red fallback colour on badge and row-2 engine badge', () => {
    const html = render({
      ...BOT_THINKING,
      player: { ...BOT_THINKING.player, engineStatus: 'fallback' },
    });
    expect(html).toContain('data-engine-status="fallback"');
    expect(html).toContain('data-testid="engine-kind-badge-black"');
    expect(html).toContain('FALLBACK_X');
    expect(html).toContain('ALERTE_FALLBACK_X');
  });

  it('reserves the orange rust colour for the future engine', () => {
    const html = render({
      ...BOT_THINKING,
      player: { ...BOT_THINKING.player, engineStatus: 'rust' },
    });
    expect(html).toContain('data-engine-status="rust"');
    expect(html).toContain('RUST_X');
  });

  it('hides the row-2 engine badge when showEngineBadge is false (humanVsBot)', () => {
    const html = render({
      ...BOT_THINKING,
      player: { ...BOT_THINKING.player, engineStatus: 'fallback', showEngineBadge: false },
    });
    expect(html).toContain('data-engine-status="fallback"');
    expect(html).not.toContain('engine-kind-badge-black');
  });

  it('renders the pre-formatted clock label with the caller clock aria label', () => {
    const html = render({
      clock: { label: '19:07', active: false, flagged: false, low: false },
      player: { name: 'Joueur Humain' },
    });
    expect(html).toContain('19:07');
    expect(html).toContain('HORLOGE_X');
  });

  it('falls back to the caller camp label when the player name is missing', () => {
    const html = render({ camp: 'red', player: {} });
    expect(html).toContain('CAMP_ROUGE_X');
  });

  it('renders the caller material-diff label, title and tooltip', () => {
    const html = render({
      pieces: [{ type: 'r', color: 'red', count: 2, value: 9, totalValue: 18 }],
      hasAdvantage: true,
      advantageValue: 4,
    });
    expect(html).toContain('+4X');
    // Optical vertical centring (2026-12-29): the label sits in a
    // leading-none span nudged 1px down, like the engine badge, and the
    // pill wrapper self-centres in row 2.
    expect(html).toContain('translate-y-px leading-none">+4X');
    expect(html).toContain('self-center');
    expect(html).toContain('AVANTAGE_TITRE_X');
    expect(html).toContain('TOOLTIP_X:red-rx2');
  });
});
