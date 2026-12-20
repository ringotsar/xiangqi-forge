/**
 * Tests game-mode definitions and predicates for live play and bot turn ownership.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import {
  GameMode,
  isLiveGame,
  isHumanVsBotMode,
  isHumanVsHumanLocalMode,
  isBotVsBotMode,
  isLabMode,
  isSoloMode,
  hasBotPlayer,
  isHumanTurnInMode,
  isBotTurnInMode,
  showsAnalysisAids,
  GAME_MODES,
} from '../modules/game-mode';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';

describe('Game Mode Architecture (Future-Proof Mode Management)', () => {
  describe('Mode Definitions & Metadata', () => {
    it('should define all 5 required modes with metadata', () => {
      const modes: GameMode[] = ['analysis', 'humanVsBot', 'humanVsHumanLocal', 'botVsBot', 'lab'];
      expect(Object.keys(GAME_MODES).sort()).toEqual([...modes].sort());
      for (const m of modes) {
        const def = GAME_MODES[m];
        expect(def).toBeDefined();
        expect(def.id).toBe(m);
        expect(typeof def.defaultName).toBe('string');
        expect(typeof def.badgeLabel).toBe('string');
        expect(typeof def.description).toBe('string');
      }
    });

    it('should distinguish live matches from study/analysis mode', () => {
      expect(isLiveGame('analysis')).toBe(false);
      expect(isLiveGame('humanVsBot')).toBe(true);
      expect(isLiveGame('humanVsHumanLocal')).toBe(true);
      expect(isLiveGame('botVsBot')).toBe(true);
      expect(isLiveGame('lab')).toBe(true);
    });

    it("should show the engine's opinion only where no human is playing a game", () => {
      expect(showsAnalysisAids('analysis')).toBe(true);
      expect(showsAnalysisAids('botVsBot')).toBe(true);
      expect(showsAnalysisAids('humanVsBot')).toBe(false);
      expect(showsAnalysisAids('humanVsHumanLocal')).toBe(false);
      expect(showsAnalysisAids('lab')).toBe(false);
    });

    it('should keep each mode definition in agreement with its predicate', () => {
      const modes: GameMode[] = ['analysis', 'humanVsBot', 'humanVsHumanLocal', 'botVsBot', 'lab'];
      for (const mode of modes) {
        expect(GAME_MODES[mode].showsAnalysisAids, mode).toBe(showsAnalysisAids(mode));
        expect(GAME_MODES[mode].isLiveGame, mode).toBe(isLiveGame(mode));
        expect(GAME_MODES[mode].hasBot, mode).toBe(hasBotPlayer(mode));
      }
    });

    it('should correctly identify modes with bot involvement', () => {
      expect(hasBotPlayer('analysis')).toBe(false);
      expect(hasBotPlayer('humanVsHumanLocal')).toBe(false);
      expect(hasBotPlayer('humanVsBot')).toBe(true);
      expect(hasBotPlayer('botVsBot')).toBe(true);

      expect(isHumanVsBotMode('humanVsBot')).toBe(true);
      expect(isHumanVsHumanLocalMode('humanVsHumanLocal')).toBe(true);
      expect(isBotVsBotMode('botVsBot')).toBe(true);
    });

    it("should count the laboratory as a game of one human against the bot, apart from the bots' mode", () => {
      expect(hasBotPlayer('lab')).toBe(true);
      expect(isLabMode('lab')).toBe(true);
      expect(isLabMode('humanVsBot')).toBe(false);
      expect(isHumanVsBotMode('lab')).toBe(false);

      expect(isSoloMode('humanVsBot')).toBe(true);
      expect(isSoloMode('lab')).toBe(true);
      expect(isSoloMode('humanVsHumanLocal')).toBe(false);
      expect(isSoloMode('botVsBot')).toBe(false);
      expect(isSoloMode('analysis')).toBe(false);
    });
  });

  describe('Turn Permission & Control Logic (isHumanTurnInMode / isBotTurnInMode)', () => {
    it('should allow any side to move in Analysis mode', () => {
      expect(isHumanTurnInMode('analysis', 'red', 'red')).toBe(true);
      expect(isHumanTurnInMode('analysis', 'black', 'red')).toBe(true);
      expect(isBotTurnInMode('analysis', 'red')).toBe(false);
      expect(isBotTurnInMode('analysis', 'black')).toBe(false);
    });

    it('should allow both human players to move on their respective turns in local human-vs-human mode', () => {
      expect(isHumanTurnInMode('humanVsHumanLocal', 'red', 'red')).toBe(true);
      expect(isHumanTurnInMode('humanVsHumanLocal', 'black', 'red')).toBe(true);
      expect(isBotTurnInMode('humanVsHumanLocal', 'red')).toBe(false);
      expect(isBotTurnInMode('humanVsHumanLocal', 'black')).toBe(false);
    });

    it('should restrict human moves to only the player side in human-vs-bot mode', () => {
      // Human is Red
      expect(isHumanTurnInMode('humanVsBot', 'red', 'red')).toBe(true);
      expect(isHumanTurnInMode('humanVsBot', 'black', 'red')).toBe(false);
      expect(isBotTurnInMode('humanVsBot', 'red', 'red')).toBe(false);
      expect(isBotTurnInMode('humanVsBot', 'black', 'red')).toBe(true);

      // Human is Black
      expect(isHumanTurnInMode('humanVsBot', 'red', 'black')).toBe(false);
      expect(isHumanTurnInMode('humanVsBot', 'black', 'black')).toBe(true);
      expect(isBotTurnInMode('humanVsBot', 'red', 'black')).toBe(true);
      expect(isBotTurnInMode('humanVsBot', 'black', 'black')).toBe(false);
    });

    it('should restrict human moves to the player side in the laboratory, as in human-vs-bot', () => {
      for (const turn of ['red', 'black'] as const) {
        for (const human of ['red', 'black'] as const) {
          expect(isHumanTurnInMode('lab', turn, human)).toBe(
            isHumanTurnInMode('humanVsBot', turn, human),
          );
          expect(isBotTurnInMode('lab', turn, human)).toBe(
            isBotTurnInMode('humanVsBot', turn, human),
          );
          expect(isHumanTurnInMode('lab', turn, human)).toBe(turn === human);
          expect(isBotTurnInMode('lab', turn, human)).toBe(turn !== human);
        }
      }
    });

    it('should assign all moves to bot in bot-vs-bot simulation mode', () => {
      expect(isHumanTurnInMode('botVsBot', 'red')).toBe(false);
      expect(isHumanTurnInMode('botVsBot', 'black')).toBe(false);
      expect(isBotTurnInMode('botVsBot', 'red')).toBe(true);
      expect(isBotTurnInMode('botVsBot', 'black')).toBe(true);
    });
  });

  describe('Game Flow Simulation across Modes', () => {
    it('should execute moves cleanly in local human-vs-human mode without bot triggers', () => {
      const game = new XiangqiGame(INITIAL_XIANGQI_FEN);
      // Red Player 1 move
      const m1 = game.makeUciMove('h3e3');
      expect(m1).not.toBeNull();
      expect(game.getTurn()).toBe('black');

      // Black Player 2 move
      const m2 = game.makeUciMove('b10c8');
      expect(m2).not.toBeNull();
      expect(game.getTurn()).toBe('red');

      expect(game.getHistory().length).toBe(2);
    });

    it('should maintain board integrity when switching between Analysis and human-vs-bot/local human-vs-human', () => {
      let activeMode: GameMode = 'analysis';
      const game = new XiangqiGame();

      // Free exploration in analysis
      expect(isLiveGame(activeMode)).toBe(false);
      game.makeUciMove('h3e3');
      expect(game.getHistory().length).toBe(1);

      // Switch to local human-vs-human
      activeMode = 'humanVsHumanLocal';
      expect(isLiveGame(activeMode)).toBe(true);
      expect(hasBotPlayer(activeMode)).toBe(false);

      // Switch to human-vs-bot
      activeMode = 'humanVsBot';
      expect(isLiveGame(activeMode)).toBe(true);
      expect(hasBotPlayer(activeMode)).toBe(true);

      // Return to Analysis
      activeMode = 'analysis';
      expect(isLiveGame(activeMode)).toBe(false);
    });
  });
});
