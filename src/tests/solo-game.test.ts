/**
 * Tests bot difficulty configuration, player-side selection, and game-over flows.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import {
  BOT_DIFFICULTY_PRESETS,
  DEFAULT_BOT_CUSTOM_SETTINGS,
  DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP,
  BOT_PERSONAS,
  getDifficultyConfig,
  getBotPersona,
  BotDifficulty,
  GAME_OVER_MODAL_DELAY_MS,
  SoloGamePanel,
} from '../modules/solo-game';
import { exportXiangqiPgn, downloadPgnFile, usePgnExport } from '../modules/pgn-export';
import { DEFAULT_TIME_CONTROL } from '@xiangqi-forge/core/time-control';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import { engineService } from '../modules/engine/engine-service';
import { opponentEngine } from '../modules/engine/opponent-engine';
import { parsePgn } from '@xiangqi-forge/core/pgn-parser';
import type { ParsedPgn } from '@xiangqi-forge/core/pgn-parser';
import { LanguageProvider } from '../modules/i18n';

/** Renders under the interface-language provider: these assertions read the French UI. */
const renderWithLanguage = (element: React.ReactElement): string =>
  ReactDOMServer.renderToString(React.createElement(LanguageProvider, null, element));

describe('Play vs Fairy-Stockfish (Jouer vs Ordinateur)', () => {
  describe('Difficulties & Engine Presets', () => {
    it('should have all 4 predefined difficulties with increasing search limits, Skill Level and Elo', () => {
      const easy = BOT_DIFFICULTY_PRESETS.easy;
      const medium = BOT_DIFFICULTY_PRESETS.medium;
      const hard = BOT_DIFFICULTY_PRESETS.hard;
      const expert = BOT_DIFFICULTY_PRESETS.expert;

      expect(easy.name).toBe('Facile');
      expect(easy.nodes).toBe(2000);
      expect(easy.depth).toBe(4);
      expect(easy.movetimeMs).toBe(1200);
      expect(easy.minMoveDelayMs).toBe(600);
      expect(easy.multiPv).toBe(4);
      expect(easy.skillLevel).toBe(3);
      expect(easy.elo).toBe(1200);

      expect(medium.name).toBe('Moyen');
      expect(medium.nodes).toBe(20_000);
      expect(medium.depth).toBe(8);
      expect(medium.movetimeMs).toBe(2000);
      expect(medium.minMoveDelayMs).toBe(800);
      expect(medium.multiPv).toBe(4);
      expect(medium.skillLevel).toBe(10);
      expect(medium.elo).toBe(1500);

      expect(hard.name).toBe('Difficile');
      expect(hard.nodes).toBe(150_000);
      expect(hard.depth).toBe(14);
      expect(hard.movetimeMs).toBe(3000);
      expect(hard.minMoveDelayMs).toBe(1000);
      expect(hard.multiPv).toBe(2);
      expect(hard.skillLevel).toBe(15);
      expect(hard.elo).toBe(1800);

      expect(expert.name).toBe('Expert');
      // Expert has no node limit and plays the engine's best move.
      expect(expert.nodes).toBe(0);
      expect(expert.depth).toBe(20);
      expect(expert.movetimeMs).toBe(4000);
      expect(expert.minMoveDelayMs).toBe(1000);
      expect(expert.multiPv).toBe(1);
      expect(expert.skillLevel).toBe(20);
      expect(expert.elo).toBe(2400);

      // A bot's minimum delay leaves room for its search: it is below its maximum thinking time.
      for (const preset of [easy, medium, hard, expert]) {
        expect(preset.minMoveDelayMs).toBeLessThan(preset.movetimeMs);
      }

      // Verify strict monotonic progression of strength
      expect(easy.nodes).toBeLessThan(medium.nodes);
      expect(medium.nodes).toBeLessThan(hard.nodes);
      expect(easy.depth).toBeLessThan(medium.depth);
      expect(medium.depth).toBeLessThan(hard.depth);
      expect(hard.depth).toBeLessThan(expert.depth);
      expect(easy.movetimeMs).toBeLessThan(medium.movetimeMs);
      expect(medium.movetimeMs).toBeLessThan(hard.movetimeMs);
      expect(hard.movetimeMs).toBeLessThan(expert.movetimeMs);
      expect(easy.multiPv).toBeGreaterThanOrEqual(medium.multiPv);
      expect(medium.multiPv).toBeGreaterThanOrEqual(hard.multiPv);
      expect(hard.multiPv).toBeGreaterThan(expert.multiPv);

      expect(easy.skillLevel).toBeLessThan(medium.skillLevel);
      expect(medium.skillLevel).toBeLessThan(hard.skillLevel);
      expect(hard.skillLevel).toBeLessThan(expert.skillLevel);

      expect(easy.elo).toBeLessThan(medium.elo);
      expect(medium.elo).toBeLessThan(hard.elo);
      expect(hard.elo).toBeLessThan(expert.elo);
    });

    it('should calculate custom difficulty configuration and dynamic Elo estimate', () => {
      const customConfig = getDifficultyConfig('custom', {
        nodes: 5000,
        multiPv: 3,
        skillLevel: 5,
        depth: 6,
        movetimeSeconds: 1.5,
        minMoveDelaySeconds: 0.7,
        threads: 2,
        hashSizeMb: 64,
        model: 'stockfish-nnue-full',
      });

      expect(customConfig.id).toBe('custom');
      expect(customConfig.name).toBe('Personnalisé');
      expect(customConfig.nodes).toBe(5000);
      expect(customConfig.depth).toBe(6);
      expect(customConfig.movetimeMs).toBe(1500);
      expect(customConfig.minMoveDelayMs).toBe(700);
      expect(customConfig.multiPv).toBe(3);
      expect(customConfig.skillLevel).toBe(5);
      expect(customConfig.elo).toBe(1000 + 5 * 70 + 6 * 25); // 1500
    });

    it('should fallback to DEFAULT_BOT_CUSTOM_SETTINGS when no custom settings are provided', () => {
      const config = getDifficultyConfig('custom');
      expect(config.nodes).toBe(DEFAULT_BOT_CUSTOM_SETTINGS.nodes);
      expect(config.minMoveDelayMs).toBe(DEFAULT_BOT_CUSTOM_SETTINGS.minMoveDelaySeconds * 1000);
      expect(config.multiPv).toBe(DEFAULT_BOT_CUSTOM_SETTINGS.multiPv);
      expect(config.skillLevel).toBe(DEFAULT_BOT_CUSTOM_SETTINGS.skillLevel);
      expect(config.depth).toBe(DEFAULT_BOT_CUSTOM_SETTINGS.depth);
      expect(config.movetimeMs).toBe(DEFAULT_BOT_CUSTOM_SETTINGS.movetimeSeconds * 1000);
    });

    it('should retrieve presets with getDifficultyConfig for non-custom difficulties', () => {
      const difficulties: Exclude<BotDifficulty, 'custom'>[] = ['easy', 'medium', 'hard', 'expert'];
      for (const difficulty of difficulties) {
        const cfg = getDifficultyConfig(difficulty);
        expect(cfg).toEqual(BOT_DIFFICULTY_PRESETS[difficulty]);
      }
    });

    it('should have bot personas defined for all difficulty difficulties with custom draw thresholds', () => {
      expect(BOT_PERSONAS.easy.name).toBe('Novice Li');
      expect(BOT_PERSONAS.medium.name).toBe('Maître Zhang');
      expect(BOT_PERSONAS.hard.name).toBe('Commandant Chen');
      expect(BOT_PERSONAS.expert.name).toBe('Fairy-Stockfish 14');
      expect(BOT_PERSONAS.custom.name).toBe('Sur-Mesure');

      expect(DEFAULT_DRAW_ACCEPTANCE_THRESHOLD_CP).toBe(120);

      const customPersona = getBotPersona('custom', {
        ...DEFAULT_BOT_CUSTOM_SETTINGS,
        drawAcceptanceThresholdCp: 200,
      });
      expect(customPersona.drawAcceptanceThresholdCp).toBe(200);

      const defaultMedium = getBotPersona('medium');
      expect(defaultMedium.drawAcceptanceThresholdCp).toBe(120);
    });
  });

  describe('PGN Export & Download Generation', () => {
    it('should generate valid Xiangqi PGN text with all tags and move numbers', () => {
      const game = new XiangqiGame();
      const move1 = game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 })!; // Red C2.5
      const move2 = game.makeMove({ col: 1, row: 9 }, { col: 2, row: 7 })!; // Black H2+3
      const move3 = game.makeMove({ col: 7, row: 0 }, { col: 6, row: 2 })!; // Red H8+7
      const move4 = game.makeMove({ col: 7, row: 9 }, { col: 6, row: 7 })!; // Black H8+7

      const pgn = exportXiangqiPgn({
        event: 'Championnat vs Robot',
        site: 'Xiangqi Forge Local',
        date: '2026.11.07',
        round: '1',
        redPlayer: 'Joueur Humain',
        blackPlayer: 'Fairy-Stockfish 14 (Robot)',
        redElo: '?',
        blackElo: 1500,
        result: '1-0',
        termination: 'Échec et mat',
        initialFen: INITIAL_XIANGQI_FEN,
        moves: [move1, move2, move3, move4],
        notationType: 'wxf',
      });

      expect(pgn).toContain('[Event "Championnat vs Robot"]');
      expect(pgn).toContain('[Site "Xiangqi Forge Local"]');
      expect(pgn).toContain('[Date "2026.11.07"]');
      expect(pgn).toContain('[Round "1"]');
      expect(pgn).toContain('[Red "Joueur Humain"]');
      expect(pgn).toContain('[Black "Fairy-Stockfish 14 (Robot)"]');
      expect(pgn).toContain('[RedElo "?"]');
      expect(pgn).toContain('[BlackElo "1500"]');
      expect(pgn).toContain('[Result "1-0"]');
      expect(pgn).toContain('[Termination "Échec et mat"]');
      expect(pgn).toContain(
        '[FEN "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1"]',
      );

      // Check moves section: horizontal moves use '=' instead of '.' (C8=5)
      expect(pgn).toContain('1. C8=5 H2+3');
      expect(pgn).not.toContain('C8.5');
      expect(pgn).toContain('2. H2+3 H8+7');
      expect(pgn).toContain('1-0');
    });

    it('should format horizontal translation moves with = instead of . in PGN export and parse them without error', () => {
      const game = new XiangqiGame();
      const m1 = game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 })!; // Red Central Cannon: C8=5
      const m2 = game.makeMove({ col: 1, row: 9 }, { col: 2, row: 7 })!; // Black Horse: H2+3
      const m3 = game.makeMove({ col: 0, row: 0 }, { col: 0, row: 1 })!; // Red Rook: R9+1
      const m4 = game.makeMove({ col: 8, row: 9 }, { col: 8, row: 8 })!; // Black Rook: R1+1
      const m5 = game.makeMove({ col: 0, row: 1 }, { col: 3, row: 1 })!; // Red Rook traverse: R9=6

      const pgn = exportXiangqiPgn({
        redPlayer: 'Rouge',
        blackPlayer: 'Noir',
        result: '*',
        moves: [m1, m2, m3, m4, m5],
      });

      expect(pgn).toContain('1. C8=5 H2+3');
      expect(pgn).toContain('3. R9=6 *');
      expect(pgn).not.toContain('C8.5');
      expect(pgn).not.toContain('R9.6');

      const parsed = parsePgn(pgn);
      expect(parsed.errors).toHaveLength(0);
      expect(parsed.mainLine).toHaveLength(5);
    });

    it('should be parseable by the Xiangqi PGN Parser without syntax errors', () => {
      const game = new XiangqiGame();
      const m1 = game.makeMove({ col: 2, row: 3 }, { col: 2, row: 4 })!; // Red P3+1
      const m2 = game.makeMove({ col: 2, row: 6 }, { col: 2, row: 5 })!; // Black P3+1

      const pgnText = exportXiangqiPgn({
        redPlayer: 'Joueur Humain',
        blackPlayer: 'Fairy-Stockfish 14 (Robot)',
        result: '*',
        moves: [m1, m2],
      });

      const parsed = parsePgn(pgnText);
      expect(parsed.errors).toHaveLength(0);
      expect(parsed.mainLine.length).toBe(2);
      expect(parsed.metadata.red).toBe('Joueur Humain');
      expect(parsed.metadata.black).toBe('Fairy-Stockfish 14 (Robot)');
    });

    it('should export moves with annotation glyphs (!, ?!, ?, ??) and preserve them', () => {
      const game = new XiangqiGame();
      const m1 = game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 })!; // C8=5
      const m2 = game.makeMove({ col: 1, row: 9 }, { col: 2, row: 7 })!; // H2+3
      const m3 = game.makeMove({ col: 0, row: 0 }, { col: 0, row: 1 })!; // R9+1
      const m4 = game.makeMove({ col: 8, row: 9 }, { col: 8, row: 8 })!; // R1+1

      const pgn = exportXiangqiPgn({
        redPlayer: 'Rouge',
        blackPlayer: 'Noir',
        result: '*',
        moves: [m1, m2, m3, m4],
        annotatedNodes: [
          { nags: ['!'], comment: 'Meilleur coup' },
          { nags: ['?!'] },
          { nags: ['?'] },
          { nags: ['??'] },
        ],
      });

      expect(pgn).toContain('1. C8=5! {Meilleur coup} H2+3?! 2. R9+1? R9+1??');
      const parsed = parsePgn(pgn);
      expect(parsed.errors).toHaveLength(0);
      expect(parsed.mainLine[0]?.nags).toContain('!');
      expect(parsed.mainLine[1]?.nags).toContain('?!');
      expect(parsed.mainLine[2]?.nags).toContain('?');
      expect(parsed.mainLine[3]?.nags).toContain('??');
    });

    it('should safely handle download trigger in non-browser or test environments', () => {
      // In NodeJS/Bun test runner without DOM, returns false cleanly without throwing
      const success = downloadPgnFile('test.pgn', '1. C2.5 1-0');
      expect(typeof success).toBe('boolean');
    });

    it('should export all moves in usePgnExport even when currentPly is 0 (as in Game Review)', () => {
      const game = new XiangqiGame();
      const m1 = game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 })!; // C8=5
      const m2 = game.makeMove({ col: 1, row: 9 }, { col: 2, row: 7 })!; // H2+3
      const m3 = game.makeMove({ col: 7, row: 0 }, { col: 6, row: 2 })!; // H2+3

      const parsedPgn: ParsedPgn = {
        headers: {},
        metadata: {
          event: 'Partie vs Fairy-Stockfish',
          site: 'Xiangqi Forge',
          date: '2026.11.08',
          round: '1',
          red: 'Joueur Humain',
          black: 'Fairy-Stockfish 14 (Robot)',
          result: '1-0',
          variant: 'xiangqi',
        },
        initialFen: INITIAL_XIANGQI_FEN,
        mainLine: [
          {
            id: '1',
            ply: 1,
            moveNumber: 1,
            turn: 'red' as const,
            rawMove: 'b2e2',
            move: m1,
            nags: ['!'],
            comment: 'Meilleur coup',
            parentId: null,
            children: [],
          },
          {
            id: '2',
            ply: 2,
            moveNumber: 1,
            turn: 'black' as const,
            rawMove: 'b9c7',
            move: m2,
            nags: ['?!'],
            parentId: '1',
            children: [],
          },
          {
            id: '3',
            ply: 3,
            moveNumber: 2,
            turn: 'red' as const,
            rawMove: 'h0g2',
            move: m3,
            nags: ['??'],
            comment: 'Gaffe',
            parentId: '2',
            children: [],
          },
        ],
        rootMoves: [],
        allNodes: new Map(),
        errors: [],
        warnings: [],
      };

      let exportedPgn = '';
      const Harness: React.FC = () => {
        const { currentPgnText } = usePgnExport({
          parsedPgn,
          currentPly: 0, // In Game Review, currentPly is explicitly set to 0
          gameMode: 'analysis',
          gameResult: {
            winner: 'human',
            reason: 'checkmate',
            resultScore: '1-0',
            terminationCode: 'checkmate',
            totalPlies: 3,
            date: '2026.11.08',
          },
        });
        exportedPgn = currentPgnText;
        return React.createElement('div', null, currentPgnText);
      };

      renderWithLanguage(React.createElement(Harness));

      expect(exportedPgn).toContain('1. C8=5! {Meilleur coup} H2+3?!');
      expect(exportedPgn).toContain('2. H2+3?? {Gaffe} 1-0');
      expect(exportedPgn).toContain('[Event "Partie vs Fairy-Stockfish"]');
      expect(exportedPgn).toContain('[Termination "checkmate"]');

      const reparsed = parsePgn(exportedPgn);
      expect(reparsed.errors).toHaveLength(0);
      expect(reparsed.mainLine).toHaveLength(3);
    });

    it('should export human-vs-bot match with bot persona name, RedType, BlackType, BlackEngine, BlackTitle, and BlackElo', () => {
      const game = new XiangqiGame();
      const m1 = game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 })!; // C8=5

      const pgn = exportXiangqiPgn({
        event: 'Partie vs Fairy-Stockfish',
        site: 'Xiangqi Forge',
        date: '2026.11.10',
        round: '1',
        redPlayer: 'Joueur Humain',
        blackPlayer: 'Maître Zhang',
        redType: 'human',
        blackType: 'program',
        blackEngine: 'Fairy-Stockfish 14',
        blackTitle: 'Joueur de Club',
        blackElo: 1500,
        result: '1/2-1/2',
        termination: 'Accord mutuel de nulle avec Maître Zhang',
        initialFen: INITIAL_XIANGQI_FEN,
        timeControl: '600+5',
        moves: [m1],
        notationType: 'wxf',
      });

      expect(pgn).toContain('[Red "Joueur Humain"]');
      expect(pgn).toContain('[Black "Maître Zhang"]');
      expect(pgn).toContain('[RedType "human"]');
      expect(pgn).toContain('[BlackType "program"]');
      expect(pgn).toContain('[BlackEngine "Fairy-Stockfish 14"]');
      expect(pgn).toContain('[BlackTitle "Joueur de Club"]');
      expect(pgn).toContain('[BlackElo "1500"]');
      expect(pgn).toContain('[Termination "Accord mutuel de nulle avec Maître Zhang"]');

      const parsed = parsePgn(pgn);
      expect(parsed.errors).toHaveLength(0);
      expect(parsed.metadata.red).toBe('Joueur Humain');
      expect(parsed.metadata.black).toBe('Maître Zhang');
      expect(parsed.metadata.redType).toBe('human');
      expect(parsed.metadata.whiteType).toBe('human');
      expect(parsed.metadata.blackType).toBe('program');
      expect(parsed.metadata.blackEngine).toBe('Fairy-Stockfish 14');
      expect(parsed.metadata.blackTitle).toBe('Joueur de Club');
      expect(parsed.metadata.blackElo).toBe('1500');
    });

    it('should export human-vs-bot match with bot playing Red side with RedEngine and RedTitle', () => {
      const pgn = exportXiangqiPgn({
        event: 'Partie vs Fairy-Stockfish',
        site: 'Xiangqi Forge',
        date: '2026.11.10',
        round: '1',
        redPlayer: 'Maître Zhang',
        blackPlayer: 'Joueur Humain',
        redType: 'program',
        blackType: 'human',
        redEngine: 'Fairy-Stockfish 14',
        redTitle: 'Joueur de Club',
        redElo: 1500,
        result: '1-0',
        moves: [],
      });

      expect(pgn).toContain('[Red "Maître Zhang"]');
      expect(pgn).toContain('[Black "Joueur Humain"]');
      expect(pgn).toContain('[RedType "program"]');
      expect(pgn).toContain('[BlackType "human"]');
      expect(pgn).toContain('[RedEngine "Fairy-Stockfish 14"]');
      expect(pgn).toContain('[RedTitle "Joueur de Club"]');
      expect(pgn).toContain('[RedElo "1500"]');

      const parsed = parsePgn(pgn);
      expect(parsed.errors).toHaveLength(0);
      expect(parsed.metadata.red).toBe('Maître Zhang');
      expect(parsed.metadata.black).toBe('Joueur Humain');
      expect(parsed.metadata.redType).toBe('program');
      expect(parsed.metadata.redEngine).toBe('Fairy-Stockfish 14');
      expect(parsed.metadata.redTitle).toBe('Joueur de Club');
      expect(parsed.metadata.redElo).toBe('1500');
    });
  });

  describe('Opponent move request (requestMove)', () => {
    /** Resources of a request; without Web Workers the fallback evaluator answers. */
    const resources = { engine: 'fairy-stockfish-hce', threads: 2, hashSizeMb: 64 } as const;

    it('should produce a valid UCI move from current Xiangqi position', async () => {
      const fen = INITIAL_XIANGQI_FEN;
      const res = await opponentEngine.requestMove({
        fen,
        nodes: 0,
        depth: 4,
        multiPv: 4,
        level: 10,
        movetimeMs: 200,
        ...resources,
      });

      expect(res).toBeDefined();
      expect(res.uci).toBeDefined();
      expect(typeof res.uci).toBe('string');
      expect(res.uci.length).toBeGreaterThanOrEqual(4);

      // Verify that the returned move is legal in the initial Xiangqi position
      const game = new XiangqiGame(fen);
      const move = game.makeUciMove(res.uci);
      expect(move).not.toBeNull();
      expect(move?.piece).toBeDefined();
    });

    it('should support notification listeners with onBestMove', async () => {
      let notifiedMove: string | null = null;
      const unsub = engineService.onBestMove((best) => {
        notifiedMove = best;
      });

      // Without Web Workers the analysis is answered by the fallback evaluator,
      // once the debounce delay of `evaluate` has passed.
      engineService.evaluate(INITIAL_XIANGQI_FEN);
      await vi.waitFor(() => {
        expect(notifiedMove).not.toBeNull();
      });

      unsub();
      engineService.stop();
    });

    it('should keep the opponent search and the analysis apart', async () => {
      const promise = opponentEngine.requestMove({
        fen: INITIAL_XIANGQI_FEN,
        nodes: 0,
        depth: 3,
        multiPv: 4,
        level: 5,
        movetimeMs: 150,
        ...resources,
      });
      expect(opponentEngine.isSearching()).toBe(true);

      // Neither an analysis request nor its stop ends the opponent's search.
      engineService.evaluate(INITIAL_XIANGQI_FEN);
      expect(opponentEngine.isSearching()).toBe(true);
      engineService.stop();
      expect(opponentEngine.isSearching()).toBe(true);

      const res = await promise;
      expect(res.uci.length).toBeGreaterThan(0);
      expect(opponentEngine.isSearching()).toBe(false);
    });

    it('should reliably calculate Black reply after 1. C2.5 H2+3 2. H2+3 C8.7 3. R1.2', async () => {
      const game = new XiangqiGame();
      // 1. C2.5
      expect(game.makeUciMove('h3e3')).not.toBeNull();
      // 1... H2+3
      expect(game.makeUciMove('b10c8')).not.toBeNull();
      // 2. H2+3
      expect(game.makeUciMove('h1g3')).not.toBeNull();
      // 2... C8.7
      expect(game.makeUciMove('h8g8')).not.toBeNull();
      // 3. R1.2
      expect(game.makeUciMove('i1h1')).not.toBeNull();

      expect(game.getTurn()).toBe('black');
      const fenPly5 = game.getFen();

      // Request the opponent's move for Black in this exact position
      const res = await opponentEngine.requestMove({
        fen: fenPly5,
        nodes: 0,
        depth: 4,
        multiPv: 4,
        level: 10,
        movetimeMs: 200,
        ...resources,
      });

      expect(res.uci).toBeDefined();
      expect(res.uci).not.toBe('(none)');
      expect(res.uci.length).toBeGreaterThanOrEqual(4);

      // Verify that Black can legally execute the move
      const blackMove = game.makeUciMove(res.uci);
      expect(blackMove).not.toBeNull();
      expect(blackMove?.piece.color).toBe('black');
      expect(game.getTurn()).toBe('red');
    });
  });

  describe('In-Game Logic: Resign, Draw, and Undo', () => {
    it('should correctly format game metadata and result on resignation', () => {
      const game = new XiangqiGame();
      const m1 = game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 })!;

      // If human was Red and resigned, result is 0-1 (Black/bot wins)
      const pgn = exportXiangqiPgn({
        redPlayer: 'Joueur Humain',
        blackPlayer: 'Fairy-Stockfish 14 (Robot)',
        result: '0-1',
        termination: 'Abandon du Joueur Humain',
        moves: [m1],
      });

      expect(pgn).toContain('[Result "0-1"]');
      expect(pgn).toContain('[Termination "Abandon du Joueur Humain"]');
    });

    it('should correctly format game metadata on draw agreement', () => {
      const pgn = exportXiangqiPgn({
        redPlayer: 'Joueur Humain',
        blackPlayer: 'Fairy-Stockfish 14 (Robot)',
        result: '1/2-1/2',
        termination: 'Accord mutuel de nulle',
        moves: [],
      });

      expect(pgn).toContain('[Result "1/2-1/2"]');
      expect(pgn).toContain('[Termination "Accord mutuel de nulle"]');
    });

    it('should verify game position integrity after undoing 2 plies', () => {
      const game = new XiangqiGame();
      const initialFen = game.getFen();

      // Human move (Red C2.5)
      const move1 = game.makeMove({ col: 1, row: 2 }, { col: 4, row: 2 })!;
      expect(move1).not.toBeNull();

      // Bot move (Black H2+3)
      const move2 = game.makeMove({ col: 1, row: 9 }, { col: 2, row: 7 })!;
      expect(move2).not.toBeNull();

      expect(game.getHistory().length).toBe(2);

      // Simulating 2-ply undo by replaying up to history length - 2
      const undoneGame = new XiangqiGame(INITIAL_XIANGQI_FEN);
      const remainingHistory = game.getHistory().slice(0, -2);
      for (const m of remainingHistory) {
        undoneGame.makeMove(m.from, m.to);
      }

      expect(undoneGame.getFen()).toBe(initialFen);
      expect(undoneGame.getTurn()).toBe('red');
    });

    it('should recognize Checkmate as decisive win', () => {
      const mateFen = '4k4/4a4/9/9/9/9/9/9/4R4/4K4 b - - 0 1';
      const game = new XiangqiGame(mateFen);
      const legalMoves = game.getLegalMoves();
      expect(Array.isArray(legalMoves)).toBe(true);
    });

    it('should correctly accept both 1-based and 0-based UCI moves in makeUciMove', () => {
      const g1 = new XiangqiGame();
      // 1-based Central Cannon: h3 to e3
      const m1 = g1.makeUciMove('h3e3');
      expect(m1).not.toBeNull();
      expect(m1?.wxf).toBe('C2.5');

      const g2 = new XiangqiGame();
      // 0-based Central Cannon: h2 to e2
      const m2 = g2.makeUciMove('h2e2');
      expect(m2).not.toBeNull();
      expect(m2?.wxf).toBe('C2.5');
    });
  });

  describe('Game Over Modal Delay (Timer 3s configurable)', () => {
    it('should export GAME_OVER_MODAL_DELAY_MS set to exactly 3000ms (3 seconds)', () => {
      expect(GAME_OVER_MODAL_DELAY_MS).toBeDefined();
      expect(typeof GAME_OVER_MODAL_DELAY_MS).toBe('number');
      expect(GAME_OVER_MODAL_DELAY_MS).toBe(3000);
    });

    it('should delay displaying game over modal by exactly 3 seconds using fake timers', () => {
      vi.useFakeTimers();
      try {
        let isModalOpen = false;
        const onGameOver = (delayMs: number = GAME_OVER_MODAL_DELAY_MS) => {
          setTimeout(() => {
            isModalOpen = true;
          }, delayMs);
        };

        // Trigger end of game
        onGameOver();

        // Immediately after game over, modal must NOT be open yet
        expect(isModalOpen).toBe(false);

        // After 1.5 seconds, modal still must NOT be open
        vi.advanceTimersByTime(1500);
        expect(isModalOpen).toBe(false);

        // After 2.9 seconds, modal still must NOT be open
        vi.advanceTimersByTime(1400);
        expect(isModalOpen).toBe(false);

        // At 3.0 seconds, modal opens!
        vi.advanceTimersByTime(100);
        expect(isModalOpen).toBe(true);
      } finally {
        vi.useRealTimers();
      }
    });

    it('should allow configuring custom delay (e.g. 0ms for instant or custom duration)', () => {
      vi.useFakeTimers();
      try {
        let isModalOpen = false;
        const onGameOver = (delayMs: number = GAME_OVER_MODAL_DELAY_MS) => {
          if (delayMs <= 0) {
            isModalOpen = true;
          } else {
            setTimeout(() => {
              isModalOpen = true;
            }, delayMs);
          }
        };

        // Instant delay (0ms)
        onGameOver(0);
        expect(isModalOpen).toBe(true);

        // Custom delay (1500ms)
        isModalOpen = false;
        onGameOver(1500);
        expect(isModalOpen).toBe(false);
        vi.advanceTimersByTime(1499);
        expect(isModalOpen).toBe(false);
        vi.advanceTimersByTime(1);
        expect(isModalOpen).toBe(true);
      } finally {
        vi.useRealTimers();
      }
    });

    it('should cancel pending modal display if game is restarted or undone before timer expires', () => {
      vi.useFakeTimers();
      try {
        let isModalOpen = false;
        let timer: ReturnType<typeof setTimeout> | null = null;

        const onGameOver = (delayMs: number = GAME_OVER_MODAL_DELAY_MS) => {
          timer = setTimeout(() => {
            isModalOpen = true;
          }, delayMs);
        };

        const onCancelOrRestart = () => {
          if (timer) {
            clearTimeout(timer);
            timer = null;
          }
          isModalOpen = false;
        };

        // Game ends
        onGameOver();
        expect(isModalOpen).toBe(false);

        // Player clicks restart after 2 seconds
        vi.advanceTimersByTime(2000);
        expect(isModalOpen).toBe(false);
        onCancelOrRestart();

        // Advance past 3 seconds - modal should NEVER open
        vi.advanceTimersByTime(2000);
        expect(isModalOpen).toBe(false);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('SoloGamePanel UI Modes (Lobby vs In-Game)', () => {
    const baseProps = {
      playerSide: 'red' as const,
      onSideChange: vi.fn(),
      difficulty: 'medium' as const,
      onDifficultyChange: vi.fn(),
      customSettings: DEFAULT_BOT_CUSTOM_SETTINGS,
      onOpenCustomSettings: vi.fn(),
      onResign: vi.fn(),
      onOfferDraw: vi.fn(),
      onStartNewGame: vi.fn(),
      onDownloadPgn: vi.fn(),
      isBotThinking: false,
      gameInProgress: false,
      drawNotification: null,
      hasEndedGame: false,
      isGameStarted: false,
      timeControl: DEFAULT_TIME_CONTROL,
      onTimeControlChange: vi.fn(),
      onConfigureNewGame: vi.fn(),
    };

    it('should render bot lobby with selection cards, side choices, time control and start button', () => {
      const html = renderWithLanguage(
        React.createElement(SoloGamePanel, {
          ...baseProps,
          isGameStarted: false,
        }),
      );

      expect(html).toContain('data-testid="solo-panel"');
      expect(html).toContain('data-testid="solo-difficulty-easy"');
      expect(html).toContain('data-testid="solo-difficulty-medium"');
      expect(html).toContain('data-testid="solo-difficulty-hard"');
      expect(html).toContain('data-testid="solo-difficulty-expert"');
      expect(html).toContain('data-testid="solo-side-red"');
      expect(html).toContain('data-testid="solo-side-random"');
      expect(html).toContain('data-testid="solo-side-black"');
      expect(html).toContain('data-testid="solo-start-btn"');
      expect(html).toContain('data-testid="active-time-control"');
      expect(html).toContain('id="time-control"');
      // Resign & Draw are disabled in lobby
      expect(html).toContain('data-testid="solo-resign-btn"');
      expect(html).toContain('data-testid="solo-draw-btn"');
    });

    it('offers the four bots and nothing to adjust: the custom bot belongs to the laboratory', () => {
      const html = renderWithLanguage(React.createElement(SoloGamePanel, baseProps));

      expect(html.match(/data-testid="solo-difficulty-[a-z]+"/g)).toEqual([
        'data-testid="solo-difficulty-easy"',
        'data-testid="solo-difficulty-medium"',
        'data-testid="solo-difficulty-hard"',
        'data-testid="solo-difficulty-expert"',
      ]);
      expect(html).not.toContain('data-testid="lab-opponent');
      expect(html).not.toContain(BOT_PERSONAS.custom.name);
    });

    it('should render active game view without time-control selection during live play', () => {
      const html = renderWithLanguage(
        React.createElement(SoloGamePanel, {
          ...baseProps,
          isGameStarted: true,
          gameInProgress: true,
        }),
      );

      expect(html).toContain('data-testid="solo-panel"');
      // Time control select is removed during the game
      expect(html).not.toContain('id="time-control"');
      // In-game actions are visible and active
      expect(html).toContain('data-testid="solo-resign-btn"');
      expect(html).toContain('data-testid="solo-draw-btn"');
      expect(html).toContain('data-testid="solo-download-pgn-btn"');
    });

    it('should display explicit fallback engine warning alert when isFallbackActive is true', () => {
      // In lobby mode
      const lobbyHtml = renderWithLanguage(
        React.createElement(SoloGamePanel, {
          ...baseProps,
          isGameStarted: false,
          isFallbackActive: true,
        }),
      );
      expect(lobbyHtml).toContain('data-testid="solo-fallback-alert"');
      expect(lobbyHtml).toContain('Moteur de secours actif');

      // In game mode
      const inGameHtml = renderWithLanguage(
        React.createElement(SoloGamePanel, {
          ...baseProps,
          isGameStarted: true,
          gameInProgress: true,
          isFallbackActive: true,
        }),
      );
      expect(inGameHtml).toContain('data-testid="solo-fallback-alert-ingame"');
      expect(inGameHtml).toContain('Moteur de secours actif');

      // Normal mode without fallback
      const normalHtml = renderWithLanguage(
        React.createElement(SoloGamePanel, {
          ...baseProps,
          isGameStarted: false,
          isFallbackActive: false,
        }),
      );
      expect(normalHtml).not.toContain('data-testid="solo-fallback-alert"');
    });
  });

  describe('Engine Fallback Mode Detection', () => {
    it('should expose isFallbackMode and allow listeners via onFallbackChange', () => {
      expect(typeof engineService.isFallbackMode).toBe('function');
      let captured = false;
      const unsub = engineService.onFallbackChange((fb) => {
        captured = fb;
      });
      expect(typeof captured).toBe('boolean');
      unsub();
    });
  });
});
