// @vitest-environment happy-dom
/**
 * Checks the i18n boundary and memoization of the board-side player views.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import {
  usePlayerDisplay,
  type PlayerViews,
  type UsePlayerDisplayOptions,
} from '../modules/game-mode';
import { LanguageProvider, useI18n } from '../modules/i18n';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const BASE: UsePlayerDisplayOptions = {
  gameMode: 'humanVsBot',
  metadata: { red: '?', black: '?', redElo: '2100', blackElo: '2200' },
  humanColor: 'red',
  botName: 'Zhang',
  difficulty: { elo: 1450, depth: 8 },
  persona: { avatar: '🤖' },
  botDifficulty: 'medium',
  isBotThinking: false,
  currentTurn: 'red',
  matchStatus: 'setup',
  clock: { remainingMs: { red: 60_000, black: 12_000 }, activeColor: null, flaggedColor: null },
};

let host: HTMLDivElement;
let root: Root;
let displayed: PlayerViews | null;

function Harness({ options }: { options: UsePlayerDisplayOptions }) {
  const { setLanguage } = useI18n();
  displayed = usePlayerDisplay(options);
  return (
    <>
      <span data-testid="red-name">{displayed.redDisplayName}</span>
      <span data-testid="black-name">{displayed.blackDisplayName}</span>
      <button onClick={() => setLanguage('en')}>English</button>
    </>
  );
}

function render(options: UsePlayerDisplayOptions = BASE): PlayerViews {
  act(() =>
    root.render(
      <LanguageProvider>
        <Harness options={options} />
      </LanguageProvider>,
    ),
  );
  if (!displayed) throw new Error('Player views not rendered');
  return displayed;
}

beforeEach(() => {
  window.localStorage.clear();
  displayed = null;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  window.localStorage.clear();
});

describe('usePlayerDisplay', () => {
  it('updates the names and solo-bot subtitle when the language changes', () => {
    const french = render();
    expect(host.querySelector('[data-testid="red-name"]')?.textContent).toBe(
      TRANSLATIONS.fr.playerRow.human,
    );
    expect(french.blackPlayer.subtitle).toBe(TRANSLATIONS.fr.soloGame.bots.medium.title);
    expect(french.blackPlayer.description).toContain(
      TRANSLATIONS.fr.soloGame.bots.medium.description,
    );

    act(() => host.querySelector('button')!.click());
    expect(displayed).not.toBe(french);
    expect(host.querySelector('[data-testid="red-name"]')?.textContent).toBe(
      TRANSLATIONS.en.playerRow.human,
    );
    expect(displayed!.blackPlayer.subtitle).toBe(TRANSLATIONS.en.soloGame.bots.medium.title);
    expect(displayed!.blackPlayer.description).toContain(
      TRANSLATIONS.en.soloGame.bots.medium.description,
    );
  });

  it('recomputes names and clocks when match data changes without switching language', () => {
    const before = render({ ...BASE, gameMode: 'humanVsHumanLocal' });
    expect(before.redDisplayName).toBe(TRANSLATIONS.fr.playerRow.localRed);
    expect(before.redClock).toBeUndefined();

    const after = render({
      ...BASE,
      gameMode: 'humanVsHumanLocal',
      metadata: { red: 'Alice', black: 'Bob', redElo: '2100', blackElo: '2200' },
      matchStatus: 'playing',
      clock: {
        remainingMs: { red: 10_000, black: 11_000 },
        activeColor: 'red',
        flaggedColor: null,
      },
    });
    expect(after).not.toBe(before);
    expect([after.redDisplayName, after.blackDisplayName]).toEqual(['Alice', 'Bob']);
    expect(after.redClock).toEqual({
      remainingMs: 10_000,
      active: true,
      flagged: false,
      low: true,
    });
    expect(after.blackClock).toEqual({
      remainingMs: 11_000,
      active: false,
      flagged: false,
      low: false,
    });
  });

  it('recomputes bot labels, Elo and avatar when difficulty and persona change', () => {
    render({ ...BASE, gameMode: 'lab' });
    const after = render({
      ...BASE,
      gameMode: 'lab',
      botDifficulty: 'custom',
      difficulty: { elo: 1800, depth: 12 },
      persona: { avatar: '🧩' },
    });
    expect(after.blackPlayer.subtitle).toBe(TRANSLATIONS.fr.soloGame.bots.custom.title);
    expect(after.blackPlayer.elo).toBe(1800);
    expect(after.blackPlayer.description).toContain('1800 Elo');
    expect(after.blackPlayer.avatar).toBe('🧩');
  });
});
