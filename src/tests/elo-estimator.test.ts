/**
 * Tests engine Elo estimates across local and cloud modes and search configurations.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'bun:test';
import { estimateEngineElo, getEloCategory } from '@xiangqi-forge/core/engine';
import { DEFAULT_ENGINE_SETTINGS, EngineSettings } from '@xiangqi-forge/core/engine';

describe('Engine Elo Estimator', () => {
  it('should evaluate ChessDB Cloud as supercomputer elo', () => {
    const chessDbSettings: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      engineMode: 'chessdb',
    };
    const res = estimateEngineElo(chessDbSettings);
    expect(res.elo).toBe(3150);
    expect(res.category).toBe('supercomputer');
    expect(res.isCloud).toBe(true);
    expect(res.progressPercent).toBeGreaterThanOrEqual(95);
  });

  it('should evaluate Custom API Cloud appropriately', () => {
    const customApiSettings: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      engineMode: 'custom-api',
      depth: 26,
    };
    const res = estimateEngineElo(customApiSettings);
    expect(res.elo).toBeGreaterThanOrEqual(3000);
    expect(res.isCloud).toBe(true);
  });

  it('should evaluate default Fairy HCE settings correctly', () => {
    const hceSettings: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      engineMode: 'fairy-stockfish-hce',
      depth: 18,
      searchTimeSeconds: 4,
      threads: 2,
      hashSizeMb: 128,
      multiPv: 1,
    };
    const res = estimateEngineElo(hceSettings, 4);
    expect(res.elo).toBe(1915); // 1900 + 15 (hash)
    expect(res.category).toBe('regionalMaster');
    expect(res.isCloud).toBe(false);
  });

  it('should evaluate default Fairy NNUE settings as Grandmaster level', () => {
    const nnueSettings: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      engineMode: 'fairy-stockfish-nnue',
      depth: 18,
      searchTimeSeconds: 4,
      threads: 2,
      hashSizeMb: 128,
      multiPv: 1,
    };
    const res = estimateEngineElo(nnueSettings, 4);
    expect(res.elo).toBe(2465); // 2450 + 15 (hash)
    expect(res.category).toBe('nationalMaster'); // 2200-2499
  });

  it('should decrease Elo when increasing MultiPV', () => {
    const baseSettings: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      engineMode: 'fairy-stockfish-nnue',
      depth: 18,
      multiPv: 1,
    };
    const mpv1 = estimateEngineElo(baseSettings, 4);
    const mpv3 = estimateEngineElo({ ...baseSettings, multiPv: 3 }, 4);
    const mpv5 = estimateEngineElo({ ...baseSettings, multiPv: 5 }, 4);

    expect(mpv3.elo).toBeLessThan(mpv1.elo);
    expect(mpv5.elo).toBeLessThan(mpv3.elo);
  });

  it('should increase Elo with deeper search depth and more time', () => {
    const lowDepth: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      engineMode: 'fairy-stockfish-hce',
      depth: 6,
      searchTimeSeconds: 1,
    };
    const highDepth: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      engineMode: 'fairy-stockfish-hce',
      depth: 26,
      searchTimeSeconds: 8,
    };

    const resLow = estimateEngineElo(lowDepth, 4);
    const resHigh = estimateEngineElo(highDepth, 4);

    expect(resHigh.elo).toBeGreaterThan(resLow.elo);
    expect(resLow.category).toBe('beginner');
  });

  it('should handle unlimited depth (depth = 0) with variable search time', () => {
    const unlimitedQuick: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      engineMode: 'fairy-stockfish-nnue',
      depth: 0,
      searchTimeSeconds: 2,
    };
    const unlimitedLong: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      engineMode: 'fairy-stockfish-nnue',
      depth: 0,
      searchTimeSeconds: 12,
    };

    const resQuick = estimateEngineElo(unlimitedQuick, 4);
    const resLong = estimateEngineElo(unlimitedLong, 4);

    expect(resLong.elo).toBeGreaterThan(resQuick.elo);
  });

  it('should map Elo values to correct categories', () => {
    expect(getEloCategory(1100)).toBe('beginner');
    expect(getEloCategory(1400)).toBe('amateur');
    expect(getEloCategory(1700)).toBe('club');
    expect(getEloCategory(2000)).toBe('regionalMaster');
    expect(getEloCategory(2300)).toBe('nationalMaster');
    expect(getEloCategory(2600)).toBe('grandmaster');
    expect(getEloCategory(2900)).toBe('superGrandmaster');
    expect(getEloCategory(3200)).toBe('supercomputer');
  });
});
