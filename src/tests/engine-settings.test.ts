import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  EngineSettingsSchema,
  DEFAULT_ENGINE_SETTINGS,
  loadEngineSettings,
  saveEngineSettings,
  resetEngineSettings,
  ENGINE_SETTINGS_STORAGE_KEY,
  ENGINE_MODELS_INFO,
  EngineSettings,
  getStorage,
} from '../modules/engine/settings';
import { EngineService } from '../modules/engine/engine-service';
import { parseUciInfoLine } from '../modules/engine/parser';
import { INITIAL_XIANGQI_FEN } from '../modules/xiangqi-core/constants';

describe('Engine Settings Zod Schema & Defaults', () => {
  it('should validate DEFAULT_ENGINE_SETTINGS successfully', () => {
    const parseResult = EngineSettingsSchema.safeParse(DEFAULT_ENGINE_SETTINGS);
    expect(parseResult.success).toBe(true);
    if (parseResult.success) {
      expect(parseResult.data.multiPv).toBe(1);
      expect(parseResult.data.depth).toBe(18);
      expect(parseResult.data.searchTimeSeconds).toBe(4);
      expect(parseResult.data.threads).toBe(2);
      expect(parseResult.data.hashSizeMb).toBe(64);
      expect(parseResult.data.model).toBe('stockfish-nnue-full');
      expect(parseResult.data.computeMode).toBe('local');
    }
  });

  it('should validate all supported engine models in metadata', () => {
    expect(ENGINE_MODELS_INFO['stockfish-nnue-full']).toBeDefined();
    expect(ENGINE_MODELS_INFO['stockfish-nnue-light']).toBeDefined();
    expect(ENGINE_MODELS_INFO['stockfish-classic-hce']).toBeDefined();
    expect(ENGINE_MODELS_INFO['komodo-xiangqi']).toBeDefined();

    expect(ENGINE_MODELS_INFO['stockfish-nnue-full'].size).toBe('40 Mo');
    expect(ENGINE_MODELS_INFO['stockfish-nnue-light'].size).toBe('7 Mo');
  });

  it('should accept custom valid settings across all 7 parameters', () => {
    const custom: EngineSettings = {
      multiPv: 4,
      depth: 30,
      searchTimeSeconds: 12,
      threads: 8,
      hashSizeMb: 512,
      model: 'stockfish-nnue-light',
      computeMode: 'remote',
      remoteEndpointUrl: 'https://cloud-engine.xiangqi-forge.app/api',
    };
    const result = EngineSettingsSchema.safeParse(custom);
    expect(result.success).toBe(true);
  });

  it('should reject out-of-range values strictly', () => {
    // MultiPV < 1 or > 5
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, multiPv: 0 }).success
    ).toBe(false);
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, multiPv: 6 }).success
    ).toBe(false);

    // Threads < 1 or > 16
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, threads: 0 }).success
    ).toBe(false);
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, threads: 32 }).success
    ).toBe(false);

    // Hash size < 16 or > 2048
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, hashSizeMb: 8 }).success
    ).toBe(false);
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, hashSizeMb: 4096 }).success
    ).toBe(false);

    // Invalid model
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, model: 'unknown-engine' as any }).success
    ).toBe(false);

    // Invalid computeMode
    expect(
      EngineSettingsSchema.safeParse({ ...DEFAULT_ENGINE_SETTINGS, computeMode: 'peer-to-peer' as any }).success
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
    (service as any).worker = { postMessage: vi.fn(), terminate: vi.fn() };
    (service as any).useFallback = false;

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

    (service as any).worker = { postMessage: vi.fn(), terminate: vi.fn() };
    (service as any).useFallback = false;

    service.updateSettings({
      model: 'stockfish-nnue-full',
    });

    expect(sentCommands).toContain('setoption name Use NNUE value true');

    service.terminate();
  });

  it('should reset to defaults in EngineService and reapply options', () => {
    const service = new EngineService();
    const sentCommands: string[] = [];
    vi.spyOn(service, 'sendCommand').mockImplementation((cmd: string) => {
      sentCommands.push(cmd);
    });

    (service as any).worker = { postMessage: vi.fn(), terminate: vi.fn() };
    (service as any).useFallback = false;

    service.updateSettings({ multiPv: 4, threads: 8 });
    const currentSettings = service.getSettings();
    expect(currentSettings.multiPv).toBe(4);
    expect(currentSettings.threads).toBe(8);

    const resetSettings = service.resetToDefaults();
    expect(resetSettings.multiPv).toBe(DEFAULT_ENGINE_SETTINGS.multiPv);
    expect(resetSettings.threads).toBe(DEFAULT_ENGINE_SETTINGS.threads);

    expect(sentCommands).toContain(`setoption name MultiPV value ${DEFAULT_ENGINE_SETTINGS.multiPv}`);
    expect(sentCommands).toContain(`setoption name Threads value ${DEFAULT_ENGINE_SETTINGS.threads}`);

    service.terminate();
  });

  it('should parse MultiPV index from UCI info lines and store multiple lines in evaluation', () => {
    const line1 = 'info depth 14 seldepth 18 multipv 1 score cp 65 nodes 50000 nps 300000 time 160 pv b2e2 h7e7 b0c2';
    const line2 = 'info depth 14 seldepth 18 multipv 2 score cp 20 nodes 50000 nps 300000 time 160 pv b0c2 b9c7 h0g2';

    const parsed1 = parseUciInfoLine(line1, INITIAL_XIANGQI_FEN, 'red');
    const parsed2 = parseUciInfoLine(line2, INITIAL_XIANGQI_FEN, 'red');

    expect(parsed1?.multipv).toBe(1);
    expect(parsed2?.multipv).toBe(2);
    expect(parsed1?.score?.formatted).toBe('+0.65');
    expect(parsed2?.score?.formatted).toBe('+0.20');

    // EngineService line accumulation
    const service = new EngineService();
    (service as any).currentFen = INITIAL_XIANGQI_FEN;
    (service as any).currentTurn = 'red';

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
