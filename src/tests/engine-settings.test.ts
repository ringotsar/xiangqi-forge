// @vitest-environment node
/**
 * Tests engine settings validation, storage recovery, UCI options, workers, and ChessDB parsing.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'bun:test';
import {
  DEFAULT_ENGINE_SETTINGS,
  ENGINE_MODELS_INFO,
  ENGINE_MODES_INFO,
  ENGINE_SETTINGS_STORAGE_KEY,
  EngineSettingsSchema,
  parseChessDbResponse,
  parseUciInfoLine,
  type EngineSettings,
} from '@xiangqi-forge/core/engine';
import {
  EngineService,
  getStorage,
  loadEngineSettings,
  resetEngineSettings,
  saveEngineSettings,
} from '../modules/engine';
import { INITIAL_XIANGQI_FEN } from '@xiangqi-forge/core/xiangqi-core';
import { createReadyWorkerMock } from './fixtures/engine-worker';

describe('Engine Settings Zod Schema & Defaults', () => {
  it('should validate DEFAULT_ENGINE_SETTINGS successfully', () => {
    const parseResult = EngineSettingsSchema.safeParse(DEFAULT_ENGINE_SETTINGS);
    expect(parseResult.success).toBe(true);
    if (parseResult.success) {
      expect(parseResult.data.engineMode).toBe('fairy-stockfish-hce');
      expect(parseResult.data.multiPv).toBe(1);
      expect(parseResult.data.depth).toBe(18);
      expect(parseResult.data.searchTimeSeconds).toBe(4);
      expect(parseResult.data.threads).toBe(2);
      expect(parseResult.data.hashSizeMb).toBe(64);
    }
  });

  it('should validate all 4 supported engine modes in metadata', () => {
    expect(ENGINE_MODES_INFO['fairy-stockfish-hce']).toBeDefined();
    expect(ENGINE_MODES_INFO['fairy-stockfish-nnue']).toBeDefined();
    expect(ENGINE_MODES_INFO['chessdb']).toBeDefined();
    expect(ENGINE_MODES_INFO['custom-api']).toBeDefined();

    expect(ENGINE_MODES_INFO['fairy-stockfish-hce'].type).toBe('local');
    expect(ENGINE_MODES_INFO['fairy-stockfish-nnue'].type).toBe('local');
    expect(ENGINE_MODES_INFO['chessdb'].type).toBe('cloud');
    expect(ENGINE_MODES_INFO['custom-api'].type).toBe('cloud');
  });

  it('should validate legacy engine models in metadata', () => {
    expect(ENGINE_MODELS_INFO['stockfish-nnue-full']).toBeDefined();
    expect(ENGINE_MODELS_INFO['stockfish-nnue-light']).toBeDefined();
    expect(ENGINE_MODELS_INFO['stockfish-classic-hce']).toBeDefined();
    expect(ENGINE_MODELS_INFO['komodo-xiangqi']).toBeDefined();
  });

  it('should accept custom valid settings across all 4 modes', () => {
    const customHce: EngineSettings = {
      engineMode: 'fairy-stockfish-hce',
      multiPv: 2,
      depth: 20,
      searchTimeSeconds: 5,
      threads: 4,
      hashSizeMb: 128,
    };
    expect(EngineSettingsSchema.safeParse(customHce).success).toBe(true);

    const customChessDb: EngineSettings = {
      engineMode: 'chessdb',
      multiPv: 3,
      depth: 25,
      searchTimeSeconds: 4,
      threads: 2,
      hashSizeMb: 64,
      chessDbEndpointUrl: 'https://www.chessdb.cn/chessdb.php',
    };
    expect(EngineSettingsSchema.safeParse(customChessDb).success).toBe(true);

    const customApi: EngineSettings = {
      engineMode: 'custom-api',
      multiPv: 4,
      depth: 30,
      searchTimeSeconds: 12,
      threads: 8,
      hashSizeMb: 512,
      remoteEndpointUrl: 'https://cloud-engine.xiangqi-forge.app/api',
    };
    expect(EngineSettingsSchema.safeParse(customApi).success).toBe(true);
  });

  it('should reject out-of-range values strictly', () => {
    // MultiPV < 1 or > 5
    expect(EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, multiPv: 0 }).success).toBe(
      false,
    );
    expect(EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, multiPv: 6 }).success).toBe(
      false,
    );

    // Threads < 1 or > 16
    expect(EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, threads: 0 }).success).toBe(
      false,
    );
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, threads: 32 }).success,
    ).toBe(false);

    // Hash size < 16 or > 2048
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, hashSizeMb: 8 }).success,
    ).toBe(false);
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, hashSizeMb: 4096 }).success,
    ).toBe(false);

    // Invalid model
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, model: 'unknown-engine' })
        .success,
    ).toBe(false);

    // Invalid computeMode
    expect(
      EngineSettingsSchema.safeParse({
        ...DEFAULT_ENGINE_SETTINGS,
        computeMode: 'peer-to-peer',
      }).success,
    ).toBe(false);
  });
});

describe('Engine Settings LocalStorage Persistence & Reset', () => {
  beforeEach(() => {
    getStorage().clear?.();
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  });

  afterEach(() => {
    getStorage().clear?.();
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
  });

  it('should return default settings when storage is empty', () => {
    const settings = loadEngineSettings();
    expect(settings).toEqual(DEFAULT_ENGINE_SETTINGS);
  });

  it('should save and reload customized settings', () => {
    const updated: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      multiPv: 3,
      depth: 26,
      searchTimeSeconds: 8,
      threads: 4,
      hashSizeMb: 256,
      model: 'stockfish-classic-hce',
      computeMode: 'local',
    };

    const saved = saveEngineSettings(updated);
    expect(saved).toBe(true);

    const loaded = loadEngineSettings();
    expect(loaded).toEqual(updated);
  });

  it('should handle corrupted or tampered JSON gracefully by falling back to defaults', () => {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ENGINE_SETTINGS_STORAGE_KEY, '{ invalid_json: ');
    }
    const loaded = loadEngineSettings();
    expect(loaded).toEqual(DEFAULT_ENGINE_SETTINGS);
  });

  it('should reset to default values with resetEngineSettings()', () => {
    const modified: EngineSettings = {
      ...DEFAULT_ENGINE_SETTINGS,
      multiPv: 5,
      threads: 16,
      hashSizeMb: 1024,
    };
    saveEngineSettings(modified);

    const reset = resetEngineSettings();
    expect(reset).toEqual(DEFAULT_ENGINE_SETTINGS);

    const reloaded = loadEngineSettings();
    expect(reloaded).toEqual(DEFAULT_ENGINE_SETTINGS);
  });
});

describe('EngineService UCI Settings & MultiPV Integration', () => {
  it('should dispatch UCI setoption commands when applyUciOptions() is called', () => {
    const service = new EngineService();
    const sentCommands: string[] = [];
    vi.spyOn(service, 'sendCommand').mockImplementation((cmd: string) => {
      sentCommands.push(cmd);
    });

    // Mock worker presence
    service.worker = createReadyWorkerMock();

    service.updateSettings({
      multiPv: 3,
      threads: 4,
      hashSizeMb: 128,
      model: 'stockfish-classic-hce',
    });

    expect(sentCommands).toContain('setoption name MultiPV value 3');
    expect(sentCommands).toContain('setoption name Threads value 4');
    expect(sentCommands).toContain('setoption name Hash value 128');
    expect(sentCommands).toContain('setoption name Use NNUE value false');

    service.terminate();
  });

  it('should dispatch Use NNUE value true for NNUE models', () => {
    const service = new EngineService();
    const sentCommands: string[] = [];
    vi.spyOn(service, 'sendCommand').mockImplementation((cmd: string) => {
      sentCommands.push(cmd);
    });

    service.worker = createReadyWorkerMock();

    service.updateSettings({
      model: 'stockfish-nnue-full',
    });

    expect(sentCommands).toContain('setoption name Use NNUE value true');

    service.terminate();
  });

  it('should switch active worker engine between hce and nnue when engineMode changes', () => {
    const service = new EngineService();
    service.worker = createReadyWorkerMock();

    // Start with default HCE
    service.updateSettings({ engineMode: 'fairy-stockfish-hce' });
    expect(service.getActiveWorkerEngine()).toBe('fairy-stockfish-hce');

    // Switch to NNUE
    service.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
    expect(service.getActiveWorkerEngine()).toBe('fairy-stockfish-nnue');

    // Switch back to HCE
    service.updateSettings({ engineMode: 'fairy-stockfish-hce' });
    expect(service.getActiveWorkerEngine()).toBe('fairy-stockfish-hce');

    service.terminate();
    expect(service.getActiveWorkerEngine()).toBeNull();
  });

  it('should cap worker pool and avoid creating workers indefinitely when switching engines back and forth', () => {
    const service = new EngineService();
    service.worker = createReadyWorkerMock();

    // Toggle 10 times between HCE and NNUE
    for (let i = 0; i < 5; i++) {
      service.updateSettings({ engineMode: 'fairy-stockfish-hce' });
      expect(service.getActiveWorkerEngine()).toBe('fairy-stockfish-hce');
      service.updateSettings({ engineMode: 'fairy-stockfish-nnue' });
      expect(service.getActiveWorkerEngine()).toBe('fairy-stockfish-nnue');
    }

    // Pool size must be capped to at most 2 and never grow endlessly
    expect(service.getWorkerPoolSize()).toBeLessThanOrEqual(2);

    // Switch to cloud mode: activeWorkerEngine should be null without spawning workers
    service.updateSettings({ engineMode: 'chessdb' });
    expect(service.getActiveWorkerEngine()).toBeNull();

    service.updateSettings({ engineMode: 'custom-api' });
    expect(service.getActiveWorkerEngine()).toBeNull();

    // Terminating should clean up pool
    service.terminate();
    expect(service.getWorkerPoolSize()).toBe(0);
  });

  it('should reset to defaults in EngineService and reapply options', () => {
    const service = new EngineService();
    const sentCommands: string[] = [];
    vi.spyOn(service, 'sendCommand').mockImplementation((cmd: string) => {
      sentCommands.push(cmd);
    });

    service.worker = createReadyWorkerMock();

    service.updateSettings({ multiPv: 4, threads: 8 });
    const currentSettings = service.getSettings();
    expect(currentSettings.multiPv).toBe(4);
    expect(currentSettings.threads).toBe(8);

    const resetSettings = service.resetToDefaults();
    expect(resetSettings.multiPv).toBe(DEFAULT_ENGINE_SETTINGS.multiPv);
    expect(resetSettings.threads).toBe(DEFAULT_ENGINE_SETTINGS.threads);

    expect(sentCommands).toContain(
      `setoption name MultiPV value ${DEFAULT_ENGINE_SETTINGS.multiPv}`,
    );
    expect(sentCommands).toContain(
      `setoption name Threads value ${DEFAULT_ENGINE_SETTINGS.threads}`,
    );

    service.terminate();
  });

  it('should parse MultiPV index from UCI info lines and store multiple lines in evaluation', () => {
    const line1 =
      'info depth 14 seldepth 18 multipv 1 score cp 65 nodes 50000 nps 300000 time 160 pv b2e2 h7e7 b0c2';
    const line2 =
      'info depth 14 seldepth 18 multipv 2 score cp 20 nodes 50000 nps 300000 time 160 pv b0c2 b9c7 h0g2';

    const parsed1 = parseUciInfoLine(line1, INITIAL_XIANGQI_FEN, 'red');
    const parsed2 = parseUciInfoLine(line2, INITIAL_XIANGQI_FEN, 'red');

    expect(parsed1?.multipv).toBe(1);
    expect(parsed2?.multipv).toBe(2);
    expect(parsed1?.score?.formatted).toBe('+0.65');
    expect(parsed2?.score?.formatted).toBe('+0.20');

    // EngineService line accumulation
    const service = new EngineService();
    service.evaluate(INITIAL_XIANGQI_FEN);

    service.handleUciOutput(line1);
    service.handleUciOutput(line2);

    const evaluation = service.getCurrentEvaluation();
    expect(evaluation).not.toBeNull();
    expect(evaluation?.score.formatted).toBe('+0.65');
    expect(evaluation?.lines).toBeDefined();
    expect(evaluation?.lines?.length).toBe(2);
    expect(evaluation?.lines?.[0]?.multipv).toBe(1);
    expect(evaluation?.lines?.[1]?.multipv).toBe(2);
    expect(evaluation?.lines?.[1]?.score.formatted).toBe('+0.20');

    service.terminate();
  });
});

describe('ChessDB Cloud Response Parser', () => {
  it('should parse multi-move response from queryall action', () => {
    const raw = 'move:b2e2,score:18,rank:0,depth:35,note:test|move:b0c2,score:12,rank:1,depth:28';
    const parsed = parseChessDbResponse(raw);

    expect(parsed.status).toBe('ok');
    expect(parsed.bestMove).toBe('b2e2');
    expect(parsed.moves).toHaveLength(2);
    expect(parsed.moves[0].uci).toBe('b2e2');
    expect(parsed.moves[0].scoreCp).toBe(18);
    expect(parsed.moves[0].depth).toBe(35);
    expect(parsed.moves[1].uci).toBe('b0c2');
    expect(parsed.moves[1].scoreCp).toBe(12);
  });

  it('should parse single move response from querybest action', () => {
    const raw = 'move:h2e2,score:25';
    const parsed = parseChessDbResponse(raw);

    expect(parsed.status).toBe('ok');
    expect(parsed.bestMove).toBe('h2e2');
    expect(parsed.moves).toHaveLength(1);
    expect(parsed.moves[0].uci).toBe('h2e2');
    expect(parsed.moves[0].scoreCp).toBe(25);
  });

  it('should handle unknown or nobestmove response gracefully', () => {
    expect(parseChessDbResponse('unknown').status).toBe('unknown');
    expect(parseChessDbResponse('nobestmove').status).toBe('unknown');
    expect(parseChessDbResponse('').status).toBe('unknown');
  });
});

it.each([
  ['fairy-hce', 'fairy-stockfish-hce'],
  ['fairy-nnue', 'fairy-stockfish-nnue'],
] as const)('migrates the saved engine mode %s to %s', (legacy, current) => {
  expect(
    EngineSettingsSchema.parse({ ...DEFAULT_ENGINE_SETTINGS, engineMode: legacy }).engineMode,
  ).toBe(current);
});
