/**
 * Guards the pure, localized player/clock derivation for all five game modes.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import {
  derivePlayerViews,
  type GameMode,
  type PlayerDisplayInput,
  type PlayerDisplayLabels,
} from '../modules/game-mode';
import type { BotDifficulty } from '../modules/solo-game';
import type { PieceColor } from '../modules/xiangqi-core';
import { TRANSLATIONS } from '@xiangqi-forge/core/i18n/dictionaries';

const MODES: GameMode[] = ['analysis', 'humanVsBot', 'humanVsHumanLocal', 'botVsBot', 'lab'];
const COLORS: PieceColor[] = ['red', 'black'];

function labelsFor(
  language: 'fr' | 'en',
  difficulty: BotDifficulty = 'medium',
): PlayerDisplayLabels {
  const dictionary = TRANSLATIONS[language];
  return {
    human: dictionary.playerRow.human,
    localRed: dictionary.playerRow.localRed,
    localBlack: dictionary.playerRow.localBlack,
    redCamp: dictionary.playerRow.redCamp,
    blackCamp: dictionary.playerRow.blackCamp,
    sideRed: dictionary.moveHistory.red,
    sideBlack: dictionary.moveHistory.black,
    botTitle: dictionary.soloGame.bots[difficulty].title,
    botDescription: dictionary.soloGame.bots[difficulty].description,
    depthLabel: dictionary.engineBanner.depth,
  };
}

const METADATA = { red: 'Alice', black: 'Bob', redElo: '2100', blackElo: '2200' };
const BOT_NAME = 'Zhang';

function views(
  overrides: Partial<Omit<PlayerDisplayInput, 'labels'>> = {},
  labels: PlayerDisplayLabels = labelsFor('fr'),
) {
  return derivePlayerViews({
    gameMode: 'analysis',
    metadata: METADATA,
    humanColor: 'red',
    botName: BOT_NAME,
    difficulty: { elo: 1450, depth: 8 },
    persona: { avatar: '🤖' },
    isBotThinking: false,
    currentTurn: 'red',
    matchStatus: 'idle',
    clock: {
      remainingMs: { red: 60_000, black: 12_000 },
      activeColor: null,
      flaggedColor: null,
    },
    ...overrides,
    labels,
  });
}

const metadataCases = [
  { kind: 'named', red: 'Alice', black: 'Bob' },
  { kind: 'empty', red: '', black: '' },
  { kind: 'unknown', red: '?', black: '?' },
] as const;

describe.each(MODES)('%s player views', (gameMode) => {
  it.each(COLORS)('uses the existing names and bot sides with a %s human', (humanColor) => {
    const labels = labelsFor('en');
    for (const { red, black } of metadataCases) {
      const result = views({ gameMode, humanColor, metadata: { ...METADATA, red, black } }, labels);
      let expectedRed: string;
      let expectedBlack: string;
      switch (gameMode) {
        case 'humanVsBot':
        case 'lab':
          expectedRed = humanColor === 'red' ? labels.human : BOT_NAME;
          expectedBlack = humanColor === 'black' ? labels.human : BOT_NAME;
          break;
        case 'humanVsHumanLocal':
          expectedRed = red && red !== '?' ? red : labels.localRed;
          expectedBlack = black && black !== '?' ? black : labels.localBlack;
          break;
        case 'botVsBot':
          expectedRed = `${BOT_NAME} (${labels.sideRed})`;
          expectedBlack = `${BOT_NAME} (${labels.sideBlack})`;
          break;
        case 'analysis':
          // Unlike local play, analysis keeps an imported '?' as-is.
          expectedRed = red || labels.redCamp;
          expectedBlack = black || labels.blackCamp;
          break;
      }

      const redIsBot =
        gameMode === 'botVsBot' ||
        ((gameMode === 'humanVsBot' || gameMode === 'lab') && humanColor === 'black');
      const blackIsBot =
        gameMode === 'botVsBot' ||
        ((gameMode === 'humanVsBot' || gameMode === 'lab') && humanColor === 'red');
      expect([result.redDisplayName, result.blackDisplayName]).toEqual([
        expectedRed,
        expectedBlack,
      ]);
      expect([result.redPlayer.name, result.blackPlayer.name]).toEqual([
        expectedRed,
        expectedBlack,
      ]);
      expect([result.isRedBot, result.isBlackBot]).toEqual([redIsBot, blackIsBot]);
      expect([result.redPlayer.isBot, result.blackPlayer.isBot]).toEqual([redIsBot, blackIsBot]);
      expect(result.redPlayer.elo).toBe(redIsBot && gameMode !== 'botVsBot' ? 1450 : '2100');
      expect(result.blackPlayer.elo).toBe(blackIsBot && gameMode !== 'botVsBot' ? 1450 : '2200');
    }
  });
});

describe('solo bot presentation', () => {
  it.each(['fr', 'en'] as const)(
    'uses the %s labels, avatar and estimated depth/Elo for the solo bot only',
    (language) => {
      const labels = labelsFor(language);
      for (const gameMode of ['humanVsBot', 'lab'] as const) {
        for (const humanColor of COLORS) {
          const result = views({ gameMode, humanColor }, labels);
          const bot = humanColor === 'red' ? result.blackPlayer : result.redPlayer;
          const human = humanColor === 'red' ? result.redPlayer : result.blackPlayer;
          expect(bot).toMatchObject({
            name: BOT_NAME,
            avatar: '🤖',
            elo: 1450,
            subtitle: labels.botTitle,
            description: `~1450 Elo · ${labels.depthLabel.replace(':', '').trim()} 8\n${labels.botDescription}`,
            isBot: true,
          });
          expect(human).toMatchObject({
            name: labels.human,
            avatar: undefined,
            subtitle: undefined,
            description: undefined,
            isBot: false,
          });
        }
      }
    },
  );

  it('shows only the Elo/depth line when the localized bot description is empty', () => {
    const labels = labelsFor('en');
    const result = views({ gameMode: 'lab' }, { ...labels, botDescription: '' });
    expect(result.blackPlayer.description).toBe(
      `~1450 Elo · ${labels.depthLabel.replace(':', '').trim()} 8`,
    );
  });

  it('keeps both bot-vs-bot avatars and subtitles empty and preserves PGN Elo values', () => {
    const result = views({ gameMode: 'botVsBot', isBotThinking: true });
    expect(result.redPlayer).toMatchObject({
      elo: '2100',
      avatar: undefined,
      subtitle: undefined,
      description: undefined,
      isThinking: true,
    });
    expect(result.blackPlayer).toMatchObject({
      elo: '2200',
      avatar: undefined,
      subtitle: undefined,
      description: undefined,
      isThinking: false,
    });
  });
});

describe('turn and clock indicators', () => {
  it.each(COLORS)('marks the %s bot as thinking only on its own turn', (botColor) => {
    const humanColor = botColor === 'red' ? 'black' : 'red';
    for (const currentTurn of COLORS) {
      const result = views({
        gameMode: 'humanVsBot',
        humanColor,
        currentTurn,
        isBotThinking: true,
      });
      expect(result.redPlayer.isThinking).toBe(botColor === 'red' && currentTurn === 'red');
      expect(result.blackPlayer.isThinking).toBe(botColor === 'black' && currentTurn === 'black');
    }
  });

  it('colour-codes bot players by engine: ok normally, fallback when degraded', () => {
    const ok = views({ gameMode: 'humanVsBot', humanColor: 'red', currentTurn: 'black' });
    expect(ok.blackPlayer.engineStatus).toBe('ok');
    expect(ok.redPlayer.engineStatus).toBeUndefined();

    const fallback = views({
      gameMode: 'humanVsBot',
      humanColor: 'red',
      currentTurn: 'black',
      botEngineKind: 'fallback',
    });
    expect(fallback.blackPlayer.engineStatus).toBe('fallback');
    expect(fallback.redPlayer.engineStatus).toBeUndefined();

    // Bot-vs-bot: both camps compute with the same engine service.
    const duel = views({ gameMode: 'botVsBot', botEngineKind: 'fallback' });
    expect(duel.redPlayer.engineStatus).toBe('fallback');
    expect(duel.blackPlayer.engineStatus).toBe('fallback');
  });

  it('never marks a human or an analysis player as thinking', () => {
    for (const gameMode of ['analysis', 'humanVsHumanLocal'] as const) {
      const result = views({ gameMode, currentTurn: 'red', isBotThinking: true });
      expect(result.redPlayer.isThinking).toBe(false);
      expect(result.blackPlayer.isThinking).toBe(false);
    }
  });

  it.each(['idle', 'setup'] as const)('hides both clocks during %s', (matchStatus) => {
    const result = views({ matchStatus });
    expect(result.redClock).toBeUndefined();
    expect(result.blackClock).toBeUndefined();
  });

  it.each(['playing', 'ended'] as const)(
    'shows both clocks during %s, with active/flagged and low-time states',
    (matchStatus) => {
      const result = views({
        matchStatus,
        clock: {
          remainingMs: { red: 10_000, black: 0 },
          activeColor: 'red',
          flaggedColor: 'black',
        },
      });
      expect(result.redClock).toEqual({
        remainingMs: 10_000,
        active: true,
        flagged: false,
        low: true,
      });
      expect(result.blackClock).toEqual({
        remainingMs: 0,
        active: false,
        flagged: true,
        low: true,
      });
      expect(views({ matchStatus }).redClock?.low).toBe(false);
    },
  );

  it('leaves the metadata and clock snapshot untouched', () => {
    const metadata = Object.freeze({ ...METADATA });
    const remainingMs = Object.freeze({ red: 12_000, black: 9_000 });
    const clock = Object.freeze({ remainingMs, activeColor: 'red' as const, flaggedColor: null });
    views({ gameMode: 'lab', metadata, clock, matchStatus: 'playing' });
    expect(metadata).toEqual(METADATA);
    expect(clock.remainingMs).toEqual({ red: 12_000, black: 9_000 });
  });
});
