/**
 * Tests game-mode definitions and predicates for live play and AI turn ownership.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'vitest';
import {
  GameMode,
  isLiveGame,
  isPveMode,
  isPvpMode,
  isAiVsAiMode,
  hasAiPlayer,
  isHumanTurnInMode,
  isAiTurnInMode,
  showsAnalysisAids,
  GAME_MODES,
} from '../modules/game-mode';
import { XiangqiGame } from '../modules/xiangqi-core/game';
import { INITIAL_XIANGQI_FEN } from '../modules/xiangqi-core/constants';

describe('Game Mode Architecture (Future-Proof Mode Management)', () => {
  describe('Mode Definitions & Metadata', () => {
    it('should define all 4 required modes with metadata', () => {
      const modes: GameMode[] = ['analysis', 'pve', 'pvp', 'ai_vs_ai'];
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
      expect(isLiveGame('pve')).toBe(true);
      expect(isLiveGame('pvp')).toBe(true);
      expect(isLiveGame('ai_vs_ai')).toBe(true);
    });

    it('should show the engine\'s opinion only where no human is playing a game', () => {
      expect(showsAnalysisAids('analysis')).toBe(true);
      expect(showsAnalysisAids('ai_vs_ai')).toBe(true);
      expect(showsAnalysisAids('pve')).toBe(false);
      expect(showsAnalysisAids('pvp')).toBe(false);
    });

    it('should keep each mode definition in agreement with its predicate', () => {
      const modes: GameMode[] = ['analysis', 'pve', 'pvp', 'ai_vs_ai'];
      for (const mode of modes) {
        expect(GAME_MODES[mode].showsAnalysisAids, mode).toBe(showsAnalysisAids(mode));
      }
    });

    it('should correctly identify modes with AI involvement', () => {
      expect(hasAiPlayer('analysis')).toBe(false);
      expect(hasAiPlayer('pvp')).toBe(false);
      expect(hasAiPlayer('pve')).toBe(true);
      expect(hasAiPlayer('ai_vs_ai')).toBe(true);

      expect(isPveMode('pve')).toBe(true);
      expect(isPvpMode('pvp')).toBe(true);
      expect(isAiVsAiMode('ai_vs_ai')).toBe(true);
    });
  });

  describe('Turn Permission & Control Logic (isHumanTurnInMode / isAiTurnInMode)', () => {
    it('should allow any side to move in Analysis mode', () => {
      expect(isHumanTurnInMode('analysis', 'red', 'red')).toBe(true);
      expect(isHumanTurnInMode('analysis', 'black', 'red')).toBe(true);
      expect(isAiTurnInMode('analysis', 'red')).toBe(false);
      expect(isAiTurnInMode('analysis', 'black')).toBe(false);
    });

    it('should allow both human players to move on their respective turns in PvP mode', () => {
      expect(isHumanTurnInMode('pvp', 'red', 'red')).toBe(true);
      expect(isHumanTurnInMode('pvp', 'black', 'red')).toBe(true);
      expect(isAiTurnInMode('pvp', 'red')).toBe(false);
      expect(isAiTurnInMode('pvp', 'black')).toBe(false);
    });

    it('should restrict human moves to only the player side in PvE mode', () => {
      // Human is Red
      expect(isHumanTurnInMode('pve', 'red', 'red')).toBe(true);
      expect(isHumanTurnInMode('pve', 'black', 'red')).toBe(false);
      expect(isAiTurnInMode('pve', 'red', 'red')).toBe(false);
      expect(isAiTurnInMode('pve', 'black', 'red')).toBe(true);

      // Human is Black
      expect(isHumanTurnInMode('pve', 'red', 'black')).toBe(false);
      expect(isHumanTurnInMode('pve', 'black', 'black')).toBe(true);
      expect(isAiTurnInMode('pve', 'red', 'black')).toBe(true);
      expect(isAiTurnInMode('pve', 'black', 'black')).toBe(false);
    });

    it('should assign all moves to AI in AI vs AI simulation mode', () => {
      expect(isHumanTurnInMode('ai_vs_ai', 'red')).toBe(false);
      expect(isHumanTurnInMode('ai_vs_ai', 'black')).toBe(false);
      expect(isAiTurnInMode('ai_vs_ai', 'red')).toBe(true);
      expect(isAiTurnInMode('ai_vs_ai', 'black')).toBe(true);
    });
  });

  describe('Game Flow Simulation across Modes', () => {
    it('should execute moves cleanly in PvP mode without AI triggers', () => {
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

    it('should maintain board integrity when switching between Analysis and PvE/PvP', () => {
      let activeMode: GameMode = 'analysis';
      const game = new XiangqiGame();

      // Free exploration in analysis
      game.makeUciMove('h3e3');
      expect(game.getHistory().length).toBe(1);

      // Switch to PvP
      activeMode = 'pvp';
      expect(isLiveGame(activeMode)).toBe(true);
      expect(hasAiPlayer(activeMode)).toBe(false);

      // Switch to PvE
      activeMode = 'pve';
      expect(isLiveGame(activeMode)).toBe(true);
      expect(hasAiPlayer(activeMode)).toBe(true);

      // Return to Analysis
      activeMode = 'analysis';
      expect(isLiveGame(activeMode)).toBe(false);
    });
  });
});
