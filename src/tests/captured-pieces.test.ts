/**
 * Tests material accounting and rendering of captured-piece and player compartments.
 *
 * @packageDocumentation
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'bun:test';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { XiangqiGame } from '@xiangqi-forge/core/xiangqi-core';
import { XiangqiBoard } from '../modules/board-ui/XiangqiBoard';
import {
  PlayerCompartment,
  type PlayerCompartmentProps,
} from '../modules/board-ui/PlayerCompartment';
import { LanguageProvider } from '../modules/i18n';

/** Renders under the interface-language provider: these assertions read the French UI. */
const renderWithLanguage = (element: React.ReactElement): string =>
  ReactDOMServer.renderToString(React.createElement(LanguageProvider, null, element));
import {
  computeMaterialAnalysis,
  PIECE_MATERIAL_VALUES,
  STARTING_PIECE_COUNTS,
  formatDiffValue,
} from '../modules/board-ui/captured-pieces';

describe('Xiangqi Captured Pieces & Material Differential Compartments', () => {
  describe('Nominal Material Values & Starting Quantities', () => {
    it('should match standard Xiangqi piece values', () => {
      expect(PIECE_MATERIAL_VALUES.r).toBe(9); // Chariot = 9
      expect(PIECE_MATERIAL_VALUES.c).toBe(4.5); // Canon = 4.5
      expect(PIECE_MATERIAL_VALUES.h).toBe(4); // Cavalier = 4
      expect(PIECE_MATERIAL_VALUES.e).toBe(2); // Éléphant = 2
      expect(PIECE_MATERIAL_VALUES.a).toBe(2); // Conseiller = 2
      expect(PIECE_MATERIAL_VALUES.p).toBe(1); // Soldat = 1
      expect(PIECE_MATERIAL_VALUES.k).toBe(0); // Roi non comptabilisé
    });

    it('should have standard 16 pieces per camp at start', () => {
      const redTotalStartingPieces =
        STARTING_PIECE_COUNTS.k +
        STARTING_PIECE_COUNTS.r +
        STARTING_PIECE_COUNTS.c +
        STARTING_PIECE_COUNTS.h +
        STARTING_PIECE_COUNTS.e +
        STARTING_PIECE_COUNTS.a +
        STARTING_PIECE_COUNTS.p;
      expect(redTotalStartingPieces).toBe(16);
    });

    it('should format positive and half-point differentials correctly', () => {
      expect(formatDiffValue(3)).toBe('+3');
      expect(formatDiffValue(5)).toBe('+5');
      expect(formatDiffValue(1.5)).toBe('+1.5');
      expect(formatDiffValue(0.5)).toBe('+0.5');
      expect(formatDiffValue(0)).toBe('0');
      expect(formatDiffValue(-2)).toBe('0');
    });
  });

  describe('computeMaterialAnalysis', () => {
    it('should calculate initial position with 0 differential and no eliminated pieces', () => {
      const game = new XiangqiGame();
      const analysis = computeMaterialAnalysis(game.getBoard());

      expect(analysis.redMaterial).toBe(48); // 2*9 + 2*4.5 + 2*4 + 2*2 + 2*2 + 5*1 = 48
      expect(analysis.blackMaterial).toBe(48);
      expect(analysis.netDiff).toBe(0);
      expect(analysis.advantageCamp).toBe('equal');
      expect(analysis.advantageValue).toBe(0);

      expect(analysis.redEliminated).toHaveLength(0);
      expect(analysis.blackEliminated).toHaveLength(0);
      expect(analysis.redCaptured).toHaveLength(0);
      expect(analysis.blackCaptured).toHaveLength(0);
    });

    it('should compute +3 pour Rouge when Red captures a Horse (4) and Black captures a Pawn (1)', () => {
      const game = new XiangqiGame();
      const board = game.getBoard().map((row) => (row ? [...row] : []));

      // Remove Black Horse at col 1 row 9 (b0 / H)
      board[9]![1] = null;
      // Remove Red Soldier at col 0 row 3 (a3 / P)
      board[3]![0] = null;

      const analysis = computeMaterialAnalysis(board);

      // Red material: 48 - 1 = 47. Black material: 48 - 4 = 44.
      expect(analysis.redMaterial).toBe(47);
      expect(analysis.blackMaterial).toBe(44);
      expect(analysis.netDiff).toBe(3);
      expect(analysis.advantageCamp).toBe('red');
      expect(analysis.advantageValue).toBe(3);

      // Red captured Black Horse
      expect(analysis.redCaptured).toHaveLength(1);
      expect(analysis.redCaptured[0]?.type).toBe('h');
      expect(analysis.redCaptured[0]?.color).toBe('black');
      expect(analysis.redCaptured[0]?.count).toBe(1);

      // Black captured Red Soldier
      expect(analysis.blackCaptured).toHaveLength(1);
      expect(analysis.blackCaptured[0]?.type).toBe('p');
      expect(analysis.blackCaptured[0]?.color).toBe('red');
      expect(analysis.blackCaptured[0]?.count).toBe(1);
    });

    it('should compute +5 pour Noir when Black captures a Chariot (9) and Red captures a Horse (4)', () => {
      const game = new XiangqiGame();
      const board = game.getBoard().map((row) => (row ? [...row] : []));

      // Remove Red Chariot at col 0 row 0
      board[0]![0] = null;
      // Remove Black Horse at col 1 row 9
      board[9]![1] = null;

      const analysis = computeMaterialAnalysis(board);

      // Red material: 48 - 9 = 39. Black material: 48 - 4 = 44.
      expect(analysis.redMaterial).toBe(39);
      expect(analysis.blackMaterial).toBe(44);
      expect(analysis.netDiff).toBe(-5);
      expect(analysis.advantageCamp).toBe('black');
      expect(analysis.advantageValue).toBe(5);

      // Red captured Black Horse
      expect(analysis.redCaptured).toHaveLength(1);
      expect(analysis.redCaptured[0]?.type).toBe('h');

      // Black captured Red Chariot
      expect(analysis.blackCaptured).toHaveLength(1);
      expect(analysis.blackCaptured[0]?.type).toBe('r');
    });

    it('should handle fractional differentials with Cannons (4.5) cleanly', () => {
      const game = new XiangqiGame();
      const board = game.getBoard().map((row) => (row ? [...row] : []));

      // Remove Black Cannon (4.5)
      board[7]![1] = null;
      // Remove Red Horse (4.0)
      board[0]![1] = null;

      const analysis = computeMaterialAnalysis(board);

      // Red material: 48 - 4 = 44. Black material: 48 - 4.5 = 43.5.
      expect(analysis.redMaterial).toBe(44);
      expect(analysis.blackMaterial).toBe(43.5);
      expect(analysis.netDiff).toBe(0.5);
      expect(analysis.advantageCamp).toBe('red');
      expect(analysis.advantageValue).toBe(0.5);
    });

    it('should group multiple captured pieces of identical type with accurate counts', () => {
      const game = new XiangqiGame();
      const board = game.getBoard().map((row) => (row ? [...row] : []));

      // Remove two Black Soldiers
      board[6]![0] = null;
      board[6]![2] = null;

      const analysis = computeMaterialAnalysis(board);
      const soldierGroup = analysis.redCaptured.find((g) => g.type === 'p');
      expect(soldierGroup).toBeDefined();
      expect(soldierGroup?.count).toBe(2);
      expect(soldierGroup?.totalValue).toBe(2);
    });
  });

  describe('XiangqiBoard Peripheral Visual Compartments Rendering', () => {
    it('should render both top and bottom peripheral compartments by default', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
        }),
      );

      expect(html).toContain('data-testid="player-compartment-top"');
      expect(html).toContain('data-testid="player-compartment-bottom"');
      expect(html).toContain('data-testid="xiangqi-board-container"');
    });

    it('should position Noir at top and Rouge at bottom in normal perspective (isFlipped = false)', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          isFlipped: false,
        }),
      );

      // Top is Black
      expect(html).toMatch(/data-testid="player-compartment-top"[^>]*data-camp="black"/);
      // Bottom is Red
      expect(html).toMatch(/data-testid="player-compartment-bottom"[^>]*data-camp="red"/);
    });

    it('should position Rouge at top and Noir at bottom when flipped (isFlipped = true)', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          isFlipped: true,
        }),
      );

      // Top is Red
      expect(html).toMatch(/data-testid="player-compartment-top"[^>]*data-camp="red"/);
      // Bottom is Black
      expect(html).toMatch(/data-testid="player-compartment-bottom"[^>]*data-camp="black"/);
    });

    it('should render the material advantage badge (+3) for Rouge when Red is ahead', () => {
      const game = new XiangqiGame();
      const board = game.getBoard().map((row) => (row ? [...row] : []));

      // Black lost a Horse (4), Red lost a Soldier (1) -> Red +3
      board[9]![1] = null;
      board[3]![0] = null;

      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board,
          isFlipped: false,
        }),
      );

      expect(html).toContain('data-testid="material-diff-red"');
      expect(html).toContain('>+3<');
      expect(html).not.toContain('data-testid="material-diff-black"');
    });

    it('should render the material advantage badge (+5) for Noir when Black is ahead', () => {
      const game = new XiangqiGame();
      const board = game.getBoard().map((row) => (row ? [...row] : []));

      // Red lost a Chariot (9), Black lost a Horse (4) -> Black +5
      board[0]![0] = null;
      board[9]![1] = null;

      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board,
          isFlipped: false,
        }),
      );

      expect(html).toContain('data-testid="material-diff-black"');
      expect(html).toContain('>+5<');
      expect(html).not.toContain('data-testid="material-diff-red"');
    });

    it('should render miniature piece tokens with correct color and character symbols', () => {
      const game = new XiangqiGame();
      const board = game.getBoard().map((row) => (row ? [...row] : []));

      // Black lost a Horse (傌)
      board[9]![1] = null;

      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board,
        }),
      );

      // Token for Black Horse exists in captured pieces
      expect(html).toContain('data-testid="captured-piece-token-black-h"');
      // Chinese character for Black Horse (馬) is rendered inside token
      expect(html).toContain('>馬<');
    });

    it('should render multiplier badge when multiple pieces of the same type are captured', () => {
      const game = new XiangqiGame();
      const board = game.getBoard().map((row) => (row ? [...row] : []));

      // Black lost two Soldiers
      board[6]![0] = null;
      board[6]![2] = null;

      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board,
        }),
      );

      expect(html).toContain('data-testid="captured-count-black-p"');
      expect(html).toContain('>2<');
    });

    it('should hide captured pieces compartments when showCapturedPieces={false}', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          showCapturedPieces: false,
        }),
      );

      expect(html).not.toContain('data-testid="player-compartment-top"');
      expect(html).not.toContain('data-testid="player-compartment-bottom"');
      // Board SVG still rendered
      expect(html).toContain('data-testid="xiangqi-board-svg"');
    });

    it('should display player names and Elo in place of Camp Rouge and Camp Noir', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          redPlayer: { name: 'Li Laiqun', elo: '2610' },
          blackPlayer: { name: 'Hu Ronghua', elo: '2680' },
          isFlipped: false,
        }),
      );

      // Top compartment (Black) displays Hu Ronghua and Elo (2680)
      expect(html).toContain('data-testid="player-name-black"');
      expect(html).toContain('Hu Ronghua');
      expect(html).toContain('(2680)');

      // Bottom compartment (Red) displays Li Laiqun and Elo (2610)
      expect(html).toContain('data-testid="player-name-red"');
      expect(html).toContain('Li Laiqun');
      expect(html).toContain('(2610)');
    });

    it('should invert player names position correctly when isFlipped is true', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          redPlayer: { name: 'Li Laiqun', elo: '2610' },
          blackPlayer: { name: 'Hu Ronghua', elo: '2680' },
          isFlipped: true,
        }),
      );

      // Top is now Red (Li Laiqun)
      expect(html).toMatch(/data-testid="player-compartment-top"[^>]*data-camp="red"/);
      // Bottom is now Black (Hu Ronghua)
      expect(html).toMatch(/data-testid="player-compartment-bottom"[^>]*data-camp="black"/);
    });

    it('should not render clickable mode toggle button "prises" in captured pieces compartment', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
        }),
      );

      expect(html).not.toContain('data-testid="captured-mode-toggle-top"');
      expect(html).not.toContain('data-testid="captured-mode-toggle-bottom"');
      expect(html).not.toContain('>Prises<');
      expect(html).not.toContain('>PRISES<');
    });

    it('should lock portrait compartments at 56px (h-14, two 20px rows) with internal captures scroll', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
        }),
      );

      // Same locked structure for both camps (user capture report
      // 2026-12-28): fixed 56px height, rows 20px + gap 2px + 20px, so no
      // bot-only content (info button, clock, thinking badge) can stretch
      // one compartment beyond the other. Captures scroll horizontally
      // *inside* their row in portrait instead of wrapping to a new line.
      expect(html).toContain('h-14');
      expect(html).toContain('data-testid="player-compartment-row-2"');
      expect(html).toContain('overflow-x-auto');
      expect(html).not.toContain('overflow-y-auto');
      // overflow-y-hidden on the captures list is deliberate: it stops the
      // scrollport from allocating a vertical scrollbar (image-3 fix).
      expect(html).toContain('overflow-y-hidden');
    });

    it('should render GameContextBar with event, site, round, date, and result tag', async () => {
      const { GameContextBar } = await import('../modules/board-ui/GameContextBar');
      const metadata = {
        event: 'Championnat National de Xiangqi',
        site: 'Guangzhou',
        round: '3',
        date: '2023.05.12',
        result: '1-0',
        variant: 'Xiangqi',
        red: 'Li Laiqun',
        black: 'Hu Ronghua',
      };

      const html = renderWithLanguage(
        React.createElement(GameContextBar, {
          metadata,
        }),
      );

      expect(html).toContain('data-testid="game-context-bar"');
      expect(html).toContain('Championnat National de Xiangqi');
      expect(html).toContain('Guangzhou');
      expect(html).toContain('3');
      expect(html).toContain('2023.05.12');
      expect(html).toContain('data-testid="game-context-result"');
      expect(html).toContain('1-0');
    });

    it('should render clock timers in top and bottom compartments next to player names when provided', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          redPlayer: { name: 'Pierre' },
          blackPlayer: { name: 'Robot' },
          redClock: {
            remainingMs: 180000,
            active: true,
            flagged: false,
            low: false,
          },
          blackClock: {
            remainingMs: 175000,
            active: false,
            flagged: false,
            low: false,
          },
        }),
      );

      expect(html).toContain('data-testid="clock-red"');
      expect(html).toContain('data-testid="clock-black"');
      expect(html).toContain('role="timer"');
      expect(html).toContain('03:00');
      expect(html).toContain('02:55');
      expect(html).toContain('data-active="true"');
      expect(html).toContain('data-active="false"');
    });

    it('should accurately invert clocks when the board perspective is flipped', () => {
      const game = new XiangqiGame();
      const html = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          isFlipped: true,
          redPlayer: { name: 'Pierre' },
          blackPlayer: { name: 'Robot' },
          redClock: {
            remainingMs: 60000,
            active: true,
            flagged: false,
            low: false,
          },
          blackClock: {
            remainingMs: 50000,
            active: false,
            flagged: false,
            low: false,
          },
        }),
      );

      expect(html).toContain('data-testid="clock-red"');
      expect(html).toContain('data-testid="clock-black"');
      expect(html).toContain('01:00');
      expect(html).toContain('00:50');
    });

    it('should not display a visible "Au trait" badge (PMB-02) but announce the turn sr-only', () => {
      const game = new XiangqiGame();

      // 1. Untimed board (activeTurn = 'red', no clocks) -> renders "Au trait" badge
      const untimedHtml = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          activeTurn: 'red',
          redPlayer: { name: 'Joueur Humain' },
          blackPlayer: { name: 'Maître Zhang' },
        }),
      );
      // PMB-02: no visible badge any more — the rotating avatar ring carries it, sr-only text remains.
      expect(untimedHtml).not.toContain('data-testid="active-turn-badge-red"');
      expect(untimedHtml).toContain('sr-only');
      expect(untimedHtml).toContain('Au trait');

      // 2. Timed board (activeTurn = 'red', redClock provided) -> suppresses "Au trait" badge
      const timedHtml = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          activeTurn: 'red',
          redPlayer: { name: 'Joueur Humain' },
          blackPlayer: { name: 'Maître Zhang' },
          redClock: {
            remainingMs: 120000,
            active: true,
            flagged: false,
            low: false,
          },
          blackClock: {
            remainingMs: 120000,
            active: false,
            flagged: false,
            low: false,
          },
        }),
      );
      expect(timedHtml).toContain('data-testid="clock-red"');
      expect(timedHtml).not.toContain('data-testid="active-turn-badge-red"');
      expect(timedHtml).toContain('Au trait'); // sr-only announcement, no visible badge

      // 3. Timed board where bot is thinking -> renders "RÉFLEXION"
      const botThinkingHtml = renderWithLanguage(
        React.createElement(XiangqiBoard, {
          board: game.getBoard(),
          activeTurn: 'black',
          redPlayer: { name: 'Joueur Humain' },
          blackPlayer: { name: 'Fairy-Stockfish', isBot: true, isThinking: true },
          redClock: {
            remainingMs: 110000,
            active: false,
            flagged: false,
            low: false,
          },
          blackClock: {
            remainingMs: 105000,
            active: true,
            flagged: false,
            low: false,
          },
        }),
      );
      expect(botThinkingHtml).toContain('RÉFLEXION');
      expect(botThinkingHtml).not.toContain('Au trait');
    });

    describe('PMB-02 two-row compartments', () => {
      const horseGroup = { type: 'h', color: 'black', count: 2, value: 4, totalValue: 8 } as const;

      it('renders the same 42px avatar disc for both camps, rotating turn ring on the active camp only', () => {
        const humanHtml = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            position: 'bottom',
            camp: 'red',
            player: { name: 'Joueur Humain' },
            pieces: [],
            hasAdvantage: false,
            advantageValue: 0,
            isActiveTurn: true,
          }),
        );
        expect(humanHtml).toContain('data-testid="player-avatar-disc-red"');
        expect(humanHtml).toContain('h-[42px] w-[42px]');
        expect(humanHtml).toContain('data-testid="player-compartment-row-1"');
        expect(humanHtml).toContain('avatar-turn-ring'); // rotating turn ring on human disc
        expect(humanHtml).not.toContain('h-[10px] w-[10px]');
        // Untimed portrait rows are explicit: identity row 1, captures row 2.
        // (Without this, the captures wrapper auto-placed on row 1 when no
        // clock occupied row 1 col 3, collapsing the human block height.)
        expect(humanHtml).toContain('flex min-w-0 flex-1 flex-col justify-center');
        expect(humanHtml).toContain('data-testid="player-compartment-row-2"');
        // 56px total portrait height locked for both camps: h-14 root,
        // rows 20 + gap 2 + 20, py-1.5, borders (bot card measured ~80px
        // vs human ~56px on capture 2026-12-28 — see info-trigger test).
        expect(humanHtml).toContain('h-14');
        expect(humanHtml).toContain('flex h-14 w-full min-w-0');
        // Unified two-row flex at every width (user request, 2026-12-28;
        // a little taller on desktop (66px, rows 24px, 52px disc).
        expect(humanHtml).toContain('sm:h-[66px]');
        expect(humanHtml).not.toContain('sm:grid-cols');
        expect(humanHtml).not.toContain('sm:grid-rows');
        expect(humanHtml).toContain('sm:h-[52px]');
        expect(humanHtml).not.toContain('sm:hidden');
        expect(humanHtml).not.toContain('sm:flex');
        expect(humanHtml).not.toContain('avatar-turn-ring--compact');
        expect(humanHtml).toContain('gap-y-0.5');
        expect(humanHtml).not.toContain('min-h-7');
        // The compartment border must NOT change with the turn (user report).
        expect(humanHtml).not.toContain('ring-amber-400/60');

        const botHtml = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            position: 'top',
            camp: 'black',
            player: { name: 'Maître Zhang', isBot: true },
            pieces: [],
            hasAdvantage: false,
            advantageValue: 0,
            isActiveTurn: true,
          }),
        );
        expect(botHtml).toContain('data-testid="player-avatar-disc-black"');
        expect(botHtml).toContain('h-[42px] w-[42px]');
        expect(botHtml).toContain('bg-surface-badge-warm');
        expect(botHtml).toContain('avatar-turn-ring'); // turn ring generalised to bot avatar
        expect(botHtml).toContain('data-testid="player-compartment-row-2"');
        expect(botHtml).toContain('h-14'); // same locked 56px height as human
        expect(botHtml).toContain('flex h-14 w-full min-w-0');
        expect(botHtml).not.toContain('ring-amber-400/60');

        const botIdleHtml = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            position: 'top',
            camp: 'black',
            player: { name: 'Maître Zhang', isBot: true },
            pieces: [],
            hasAdvantage: false,
            advantageValue: 0,
            isActiveTurn: false,
          }),
        );
        expect(botIdleHtml).not.toContain('avatar-turn-ring');
        expect(botIdleHtml).not.toContain('Au trait');
      });

      it('renders no info button in the identity row (user request, 2026-12-28)', () => {
        // The (i) button is gone at every width: row 1 left carries only the
        // name and Elo. (Historically its 44px coarse-pointer minimum also
        // stretched the bot card to ~80px; the trigger and its CSS exemption
        // were removed together.)
        const html = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            position: 'top',
            camp: 'black',
            player: {
              name: 'Novice Li',
              elo: '1200',
              avatar: '🌱',
              isBot: true,
            },
            pieces: [horseGroup],
            hasAdvantage: true,
            advantageValue: 4,
            isActiveTurn: true,
            clock: { remainingMs: 93000, active: true, flagged: false, low: false },
          }),
        );
        expect(html).not.toContain('player-info-trigger');
        expect(html).not.toContain('player-info-tooltip');
        expect(html).toContain('player-name-black');
        // Portrait captures: single row, internal horizontal scroll only.
        expect(html).toContain('overflow-x-auto');
        expect(html).toContain('flex-nowrap');
        const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
        expect(css).not.toContain('.player-info-trigger');
      });

      it('renders nothing in the captures row when there is no capture (no "Aucune prise")', () => {
        const html = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            position: 'bottom',
            camp: 'red',
            player: { name: 'Joueur Humain' },
            pieces: [],
            hasAdvantage: false,
            advantageValue: 0,
          }),
        );
        expect(html).not.toContain('Aucune prise');
        expect(html).toContain('data-testid="captured-pieces-list-bottom"');
      });

      it('pins the thinking badge in the clock slot, colour-coded by engine status', () => {
        const base: Omit<PlayerCompartmentProps, 'player' | 'clock'> = {
          position: 'top',
          camp: 'black',
          pieces: [horseGroup],
          hasAdvantage: false,
          advantageValue: 0,
          isActiveTurn: true,
        };

        // Untimed, standard engine -> green badge in the clock slot
        // (row 1 right, ml-auto), after the name and before the captures.
        const okHtml = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            ...base,
            player: { name: 'Novice Li', isBot: true, isThinking: true },
          }),
        );
        expect(okHtml).toContain('data-testid="active-turn-badge-black"');
        expect(okHtml).toContain('data-engine-status="ok"');
        expect(okHtml).toContain('border-emerald-300');
        const okNameIdx = okHtml.indexOf('data-testid="player-name-black"');
        const okBadgeIdx = okHtml.indexOf('data-testid="active-turn-badge-black"');
        const okListIdx = okHtml.indexOf('data-testid="captured-pieces-list-top"');
        expect(okBadgeIdx).toBeGreaterThan(okNameIdx);
        expect(okBadgeIdx).toBeLessThan(okListIdx);
        expect(okHtml).toContain('ml-auto flex h-5 shrink-0 items-center gap-1');
        // Standard engine: no persistent engine badge in row 2.
        expect(okHtml).not.toContain('engine-kind-badge-black');

        // Untimed, fallback evaluator -> red badge.
        const fallbackHtml = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            ...base,
            player: {
              name: 'Novice Li',
              isBot: true,
              isThinking: true,
              engineStatus: 'fallback',
            },
          }),
        );
        expect(fallbackHtml).toContain('data-engine-status="fallback"');
        expect(fallbackHtml).toContain('border-red-300');
        expect(fallbackHtml).toContain('bg-red-100');
        // Persistent fallback badge pinned at row 2, right (user request,
        // 2026-12-28), after the captures list.
        expect(fallbackHtml).toContain('data-testid="engine-kind-badge-black"');
        expect(fallbackHtml).toContain('ml-auto flex h-5 shrink-0 items-center self-center');
        const fbListIdx = fallbackHtml.indexOf('data-testid="captured-pieces-list-top"');
        const fbBadgeIdx = fallbackHtml.indexOf('data-testid="engine-kind-badge-black"');
        expect(fbBadgeIdx).toBeGreaterThan(fbListIdx);

        // Timed: no badge; the clock CPU + border carry the engine colour.
        const timedHtml = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            ...base,
            player: {
              name: 'Novice Li',
              isBot: true,
              isThinking: true,
              engineStatus: 'fallback',
            },
            clock: { remainingMs: 93000, active: true, flagged: false, low: false },
          }),
        );
        expect(timedHtml).not.toContain('data-testid="active-turn-badge-black"');
        expect(timedHtml).toContain('data-testid="clock-black"');
        expect(timedHtml).toContain('data-engine-status="fallback"');
        expect(timedHtml).toContain('border-red-500'); // clock outline (liseré)
        expect(timedHtml).toContain('text-red-500'); // spinning CPU icon
        // The persistent fallback badge stays at row 2 right in timed games too.
        expect(timedHtml).toContain('data-testid="engine-kind-badge-black"');
      });

      it('keeps the fallback badge visible between turns and shows orange for the future Rust engine', () => {
        const base: Omit<PlayerCompartmentProps, 'player' | 'clock'> = {
          position: 'top',
          camp: 'black',
          pieces: [horseGroup],
          hasAdvantage: false,
          advantageValue: 0,
          isActiveTurn: false,
        };

        // Latched fallback, bot not thinking (human to move): the red badge
        // remains pinned at row 2 right until the next handshake succeeds.
        const idleHtml = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            ...base,
            player: { name: 'Novice Li', isBot: true, engineStatus: 'fallback' },
          }),
        );
        expect(idleHtml).toContain('data-testid="engine-kind-badge-black"');
        expect(idleHtml).toContain('data-engine-status="fallback"');
        expect(idleHtml).not.toContain('data-testid="active-turn-badge-black"');
        expect(idleHtml).not.toContain('border-emerald-300');

        // Future Rust engine: orange badge (no producer yet).
        const rustHtml = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            ...base,
            player: {
              name: 'Novice Li',
              isBot: true,
              isThinking: true,
              engineStatus: 'rust',
            },
            isActiveTurn: true,
          }),
        );
        expect(rustHtml).toContain('data-testid="engine-kind-badge-black"');
        expect(rustHtml).toContain('data-engine-status="rust"');
        expect(rustHtml).toContain('border-orange-300');
      });

      it('hides the row-2 engine badge in humanVsBot but keeps the red thinking badge', () => {
        // User correction (2026-12-28): in humanVsBot the persistent engine
        // badge must not render (derivePlayerViews sets showEngineBadge
        // false). It used to widen the former grid's right column (auto-sized to its widest
        // item), squeezing the thinking badge and the name on mobile.
        const html = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            position: 'top',
            camp: 'black',
            pieces: [horseGroup],
            hasAdvantage: false,
            advantageValue: 0,
            isActiveTurn: true,
            player: {
              name: 'Novice Li',
              isBot: true,
              isThinking: true,
              engineStatus: 'fallback',
              showEngineBadge: false,
            },
          }),
        );
        expect(html).toContain('data-testid="active-turn-badge-black"');
        expect(html).toContain('data-engine-status="fallback"');
        expect(html).toContain('border-red-300');
        expect(html).not.toContain('engine-kind-badge-black');
      });

      it('renders 22px tokens with 12px count badge and no "Pièces : N" mention', () => {
        const html = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            position: 'bottom',
            camp: 'red',
            player: { name: 'Joueur Humain' },
            pieces: [horseGroup],
            hasAdvantage: false,
            advantageValue: 0,
            isActiveTurn: false,
          }),
        );
        expect(html).toContain('data-testid="captured-piece-token-black-h"');
        expect(html).toContain('width="22"');
        expect(html).toContain('width:22px');
        expect(html).toContain('min-w-[12px]');
        expect(html).not.toContain('Pièces :');
      });

      it('keeps the clock after the name in row 1 and puts the rotating ring around the disc (user improvement)', () => {
        const html = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            position: 'bottom',
            camp: 'red',
            player: { name: 'Joueur Humain' },
            pieces: [horseGroup],
            hasAdvantage: false,
            advantageValue: 0,
            isActiveTurn: true,
            clock: { remainingMs: 300000, active: true, flagged: false, low: false },
          }),
        );
        const clockIdx = html.indexOf('data-testid="clock-red"');
        const capturesIdx = html.indexOf('data-testid="captured-pieces-list-bottom"');
        expect(clockIdx).toBeGreaterThan(-1);
        expect(clockIdx).toBeLessThan(capturesIdx);
        expect(html).toContain('ml-auto flex h-5 items-center gap-1.5'); // clock pushed right in row 1
        expect(html).toContain('data-testid="player-compartment-row-2"'); // captures row 2
        // Clock box capped at its row height at every width (h-5 in
        // the 20px mobile row, sm:h-6 in the 24px desktop row,
        // leading-none) so row 1 cannot stretch the block.
        expect(html).toContain('h-5');
        expect(html).toContain('sm:h-6');
        expect(html).toContain('leading-none');
        // Captures list must not grow: the material badge follows it directly.
        expect(html).toContain('flex-[0_1_auto]');
        expect(html).not.toContain('flex-[1_1_140px]');
        expect(html).toContain('avatar-turn-ring'); // rotating green ring around the disc
        expect(html).not.toContain('ring-amber-400/60'); // compartment border unchanged by turn
      });

      it('places the material badge right after the captures list (user capture report)', () => {
        const html = renderWithLanguage(
          React.createElement(PlayerCompartment, {
            position: 'top',
            camp: 'black',
            player: { name: 'Novice Li', isBot: true },
            pieces: [horseGroup],
            hasAdvantage: true,
            advantageValue: 4,
            isActiveTurn: false,
          }),
        );
        const listIdx = html.indexOf('data-testid="captured-pieces-list-top"');
        const badgeIdx = html.indexOf('data-testid="material-diff-black"');
        expect(listIdx).toBeGreaterThan(-1);
        expect(badgeIdx).toBeGreaterThan(listIdx);
        // No flex-grow on the list: the badge hugs the rightmost token
        // instead of being pushed to the far end of the row.
        expect(html).not.toContain('flex-[1_1_140px]');
        // Capture image-3 regression: the list scrollbar must stay hidden
        // and tokens pinned to the row top (no centering in the scrollport,
        // which drew the scrollbar over token bottoms and pushed a token
        // across the card border).
        expect(html).toContain('::-webkit-scrollbar]:hidden'); // (& escaped to &amp; in SSR html)
        expect(html).toContain('[scrollbar-width:none]');
        expect(html).toContain('overflow-y-hidden');
        expect(html).toContain('items-start');
      });

      it('places both compartments in a right-hand column in side layout (height-limited landscape)', () => {
        const game = new XiangqiGame();
        const sideHtml = renderWithLanguage(
          React.createElement(XiangqiBoard, {
            board: game.getBoard(),
            compartmentsLayout: 'side',
            blackPlayer: { name: 'Fairy-Stockfish 14', isBot: true },
            redPlayer: { name: 'Joueur Humain' },
          }),
        );
        expect(sideHtml).toContain('data-compartments-layout="side"');
        expect(sideHtml).toContain('data-testid="player-compartments-side"');
        expect(sideHtml).toContain('w-64');
        // Both compartments render after the board SVG, inside the side
        // column (top camp first), freeing the full height for the board.
        const svgIdx = sideHtml.indexOf('data-testid="xiangqi-board-svg"');
        const sideIdx = sideHtml.indexOf('data-testid="player-compartments-side"');
        const topIdx = sideHtml.indexOf('data-testid="player-compartment-top"');
        const bottomIdx = sideHtml.indexOf('data-testid="player-compartment-bottom"');
        expect(svgIdx).toBeGreaterThan(-1);
        expect(sideIdx).toBeGreaterThan(svgIdx);
        expect(topIdx).toBeGreaterThan(sideIdx);
        expect(bottomIdx).toBeGreaterThan(topIdx);

        // Default stacked layout: top compartment above the board.
        const stackedHtml = renderWithLanguage(
          React.createElement(XiangqiBoard, {
            board: game.getBoard(),
            blackPlayer: { name: 'Fairy-Stockfish 14', isBot: true },
          }),
        );
        expect(stackedHtml).toContain('data-compartments-layout="stacked"');
        expect(stackedHtml).not.toContain('player-compartments-side');
        expect(stackedHtml.indexOf('data-testid="player-compartment-top"')).toBeLessThan(
          stackedHtml.indexOf('data-testid="xiangqi-board-svg"'),
        );

        // The thinking badge keeps its text label in the side column too
        // (user correction, 2026-12-28: icon-only there was reverted).
        const thinkingPlayer = { name: 'Novice Li', isBot: true, isThinking: true } as const;
        const sideThinkingHtml = renderWithLanguage(
          React.createElement(XiangqiBoard, {
            board: game.getBoard(),
            compartmentsLayout: 'side',
            activeTurn: 'black',
            blackPlayer: thinkingPlayer,
          }),
        );
        expect(sideThinkingHtml).toContain('data-testid="active-turn-badge-black"');
        expect(sideThinkingHtml).toContain('hidden translate-y-px leading-none sm:inline');

        // Workspace rail content (landscape phones) renders between the two
        // compartments inside the single right-hand column.
        const mergedHtml = renderWithLanguage(
          React.createElement(XiangqiBoard, {
            board: game.getBoard(),
            compartmentsLayout: 'side',
            blackPlayer: { name: 'Fairy-Stockfish 14', isBot: true },
            redPlayer: { name: 'Joueur Humain' },
            sideColumnContent: React.createElement(
              'div',
              { 'data-testid': 'side-rail-marker' },
              'rail',
            ),
          }),
        );
        const mergedTopIdx = mergedHtml.indexOf('data-testid="player-compartment-top"');
        const mergedRailIdx = mergedHtml.indexOf('data-testid="side-rail-marker"');
        const mergedBottomIdx = mergedHtml.indexOf('data-testid="player-compartment-bottom"');
        expect(mergedRailIdx).toBeGreaterThan(mergedTopIdx);
        expect(mergedRailIdx).toBeLessThan(mergedBottomIdx);
      });

      it('defines the rotating ring animation with a static fallback for reduced motion', () => {
        // The ring CSS lives in the SHARED ui stylesheet (single source for the
        // app and the design system, which mounts the real compartment).
        const css = readFileSync(resolve(process.cwd(), 'packages/ui/src/styles.css'), 'utf8');
        expect(css).toContain('@keyframes avatar-turn-ring-spin');
        expect(css).toContain('animation: avatar-turn-ring-spin 2.8s linear infinite');
        expect(css).toContain('-webkit-mask-image: radial-gradient');
        expect(css).toContain('.avatar-turn-ring');
        expect(css).toContain('animation: none !important');
        expect(css).not.toContain('.avatar-turn-ring--compact');
        const appCss = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
        expect(appCss).not.toContain('@keyframes avatar-turn-ring-spin');
      });
    });

    describe('no info button or tooltip in the compartment (user request, 2026-12-28)', () => {
      it('render neither trigger nor tooltip for bot players, top or bottom', () => {
        const game = new XiangqiGame();
        const html = renderWithLanguage(
          React.createElement(XiangqiBoard, {
            board: game.getBoard(),
            blackPlayer: { name: 'Fairy-Stockfish 14', isBot: true },
            redPlayer: { name: 'Novice Li', elo: '1200', isBot: true },
          }),
        );

        expect(html).not.toContain('player-info-trigger');
        expect(html).not.toContain('player-info-tooltip');
        expect(html).toContain('Fairy-Stockfish 14');
        expect(html).toContain('Novice Li');
      });
    });
  });
});
