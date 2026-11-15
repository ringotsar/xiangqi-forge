/**
 * Tests UI-to-engine configuration changes and local or remote analysis routing.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import ReactDOMServer from 'react-dom/server';
import { EngineSettingsModal } from '../modules/board-ui/EngineSettingsModal';
import { LicenseModal } from '../modules/board-ui/LicenseModal';
import { EngineService } from '../modules/engine/engine-service';
import { DEFAULT_ENGINE_SETTINGS, EngineSettings } from '../modules/engine/settings';
import { LanguageProvider } from '../modules/i18n';
import { INITIAL_XIANGQI_FEN } from '../modules/xiangqi-core/constants';

describe('Engine UI -> Background Engine Calculation Integration', () => {
  let service: EngineService;
  let mockWorker: { postMessage: ReturnType<typeof vi.fn>; terminate: ReturnType<typeof vi.fn> };
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    service = new EngineService();
    mockWorker = {
      postMessage: vi.fn(),
      terminate: vi.fn(),
    };
    (service as any).worker = mockWorker;
    (service as any).useFallback = false;
    (service as any).activeWorkerEngine = 'hce';
    originalFetch = globalThis.fetch;
  });

  afterEach(() => {
    service.terminate();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('should render all 4 engine modes in the UI modal with proper test IDs', () => {
    const html = ReactDOMServer.renderToString(
      <LanguageProvider>
        <EngineSettingsModal
          isOpen={true}
          onClose={vi.fn()}
          currentSettings={DEFAULT_ENGINE_SETTINGS}
          onSave={vi.fn()}
          onReset={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(html).toContain('data-testid="engine-mode-fairy-hce"');
    expect(html).toContain('data-testid="engine-mode-fairy-nnue"');
    expect(html).toContain('data-testid="engine-mode-chessdb"');
    expect(html).toContain('data-testid="engine-mode-custom-api"');
    expect(html).toContain('data-testid="engine-settings-apply"');
    expect(html).toContain('data-testid="engine-settings-reset"');
    expect(html).toContain('data-testid="engine-elo-estimation"');
    expect(html).toContain('data-testid="engine-elo-value"');
    expect(html).toContain('data-testid="engine-elo-category"');
    // GPL source section has moved to LicenseModal to lighten engine settings
    expect(html).not.toContain('data-testid="engine-gpl-source-section"');
    expect(html).not.toContain('data-testid="download-gpl-zip"');

    // License modal renders the dedicated GPLv3 source distribution section
    const licenseHtml = ReactDOMServer.renderToString(
      <LanguageProvider>
        <LicenseModal isOpen={true} onClose={vi.fn()} />
      </LanguageProvider>
    );
    expect(licenseHtml).toContain('data-testid="engine-gpl-source-section"');
    expect(licenseHtml).toContain('data-testid="download-gpl-zip"');
    expect(licenseHtml).toContain('href="/engine/fairy-stockfish-nnue-src.zip"');
    expect(licenseHtml).not.toContain('fairy-stockfish-nnue-src.tar.xz');
    expect(licenseHtml).not.toContain('fairy-stockfish-nnue-src.7z');
  });

  it('should render and dynamically update Elo estimation across different engine modes', () => {
    // 1. HCE default
    const htmlHce = ReactDOMServer.renderToString(
      <LanguageProvider>
        <EngineSettingsModal
          isOpen={true}
          onClose={vi.fn()}
          currentSettings={{ ...DEFAULT_ENGINE_SETTINGS, engineMode: 'fairy-hce' }}
          onSave={vi.fn()}
          onReset={vi.fn()}
        />
      </LanguageProvider>
    );
    expect(htmlHce).toContain('data-testid="engine-elo-estimation"');
    expect(htmlHce).toContain('~1900');

    // 2. NNUE default
    const htmlNnue = ReactDOMServer.renderToString(
      <LanguageProvider>
        <EngineSettingsModal
          isOpen={true}
          onClose={vi.fn()}
          currentSettings={{ ...DEFAULT_ENGINE_SETTINGS, engineMode: 'fairy-nnue' }}
          onSave={vi.fn()}
          onReset={vi.fn()}
        />
      </LanguageProvider>
    );
    expect(htmlNnue).toContain('~2450');

    // 3. ChessDB Cloud
    const htmlChessDb = ReactDOMServer.renderToString(
      <LanguageProvider>
        <EngineSettingsModal
          isOpen={true}
          onClose={vi.fn()}
          currentSettings={{ ...DEFAULT_ENGINE_SETTINGS, engineMode: 'chessdb' }}
          onSave={vi.fn()}
          onReset={vi.fn()}
        />
      </LanguageProvider>
    );
    expect(htmlChessDb).toContain('3150+');
  });

  it('should switch background engine from HCE to NNUE when changed in UI and apply Use NNUE true', async () => {
    const sentCommands: string[] = [];
    vi.spyOn(service, 'sendCommand').mockImplementation((cmd: string) => {
      sentCommands.push(cmd);
    });

    // 1. Initial state is fairy-hce
    expect(service.getSettings().engineMode).toBe('fairy-hce');
    expect(service.getActiveWorkerEngine()).toBe('hce');

    // 2. Simulate user selecting Fairy NNUE in UI and applying
    const nnueSettings: EngineSettings = {
      ...service.getSettings(),
      engineMode: 'fairy-nnue',
      model: 'stockfish-nnue-full',
    };
    service.updateSettings(nnueSettings);

    // 3. Verify worker switched to NNUE and sent UCI options
    expect(service.getActiveWorkerEngine()).toBe('nnue');
    expect(service.getSettings().engineMode).toBe('fairy-nnue');
    expect(sentCommands).toContain('setoption name Use NNUE value true');

    // 4. Verify evaluation triggers search with NNUE active
    sentCommands.length = 0;
    (service as any).currentFen = INITIAL_XIANGQI_FEN;
    (service as any).startEvaluation(INITIAL_XIANGQI_FEN, 12);

    await vi.waitFor(() => {
      expect(sentCommands).toContain(`position fen ${INITIAL_XIANGQI_FEN}`);
      expect(sentCommands.some((c) => c.startsWith('go depth 12'))).toBe(true);
    });
  });

  it('should switch to ChessDB Cloud when selected and execute remote fetch instead of local WASM search', async () => {
    const sentCommands: string[] = [];
    vi.spyOn(service, 'sendCommand').mockImplementation((cmd: string) => {
      sentCommands.push(cmd);
    });

    // Mock fetch for ChessDB Cloud
    const sampleChessDbResponse = 'move:b2e2,score:150,depth:18|move:b0c2,score:120,depth:18';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => sampleChessDbResponse,
    });
    globalThis.fetch = fetchMock;

    // 1. Switch to ChessDB
    service.updateSettings({
      engineMode: 'chessdb',
    });

    expect(service.getSettings().engineMode).toBe('chessdb');

    // 2. Trigger evaluation
    let receivedEval: any = null;
    service.onEvaluation((ev) => {
      receivedEval = ev;
    });

    (service as any).currentFen = INITIAL_XIANGQI_FEN;
    (service as any).currentTurn = 'red';
    await (service as any).startChessDbEvaluation(INITIAL_XIANGQI_FEN);

    // 3. Verify ChessDB API was called with encoded FEN
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('https://www.chessdb.cn/chessdb.php?action=queryall&board=');

    // 4. Verify no local WASM search commands were sent
    expect(sentCommands.some((c) => c.startsWith('go depth'))).toBe(false);

    // 5. Verify the received evaluation came from ChessDB
    expect(receivedEval).not.toBeNull();
    expect(receivedEval.bestMove).toBe('b2e2');
    expect(receivedEval.score?.scoreRed).toBe(1.5);
    expect(receivedEval.depth).toBe(18);
    expect(receivedEval.pvUci).toEqual(['b2e2']);
  });

  it('should switch to Custom API when selected and execute POST request to endpoint', async () => {
    const sentCommands: string[] = [];
    vi.spyOn(service, 'sendCommand').mockImplementation((cmd: string) => {
      sentCommands.push(cmd);
    });

    const customBaseUrl = 'https://custom-engine.example.com';
    const sampleApiResponse = {
      infoLines: [
        'info depth 22 seldepth 26 multipv 1 score cp 210 nodes 120000 nps 450000 time 260 pv b2e2 h9g7 b0c2',
      ],
      bestmove: 'b2e2',
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleApiResponse,
    });
    globalThis.fetch = fetchMock;

    // 1. Switch to Custom API
    service.updateSettings({
      engineMode: 'custom-api',
      remoteEndpointUrl: customBaseUrl,
    });

    expect(service.getSettings().engineMode).toBe('custom-api');

    // 2. Trigger evaluation
    let receivedEval: any = null;
    service.onEvaluation((ev) => {
      receivedEval = ev;
    });

    (service as any).currentFen = INITIAL_XIANGQI_FEN;
    (service as any).currentTurn = 'red';
    await (service as any).startRemoteEvaluation(INITIAL_XIANGQI_FEN, 22, 5000);

    // 3. Verify POST call to endpoint
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(`${customBaseUrl}/evaluate`);
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');

    // 4. Verify evaluation was parsed and propagated
    expect(receivedEval).not.toBeNull();
    expect(receivedEval.depth).toBe(22);
    expect(receivedEval.bestMove).toBe('b2e2');
    expect(receivedEval.score?.scoreRed).toBe(2.1);
  });

  it('should hot-swap back to lightweight HCE (1.6 MB) when returning to fairy-hce', () => {
    const sentCommands: string[] = [];
    vi.spyOn(service, 'sendCommand').mockImplementation((cmd: string) => {
      sentCommands.push(cmd);
    });

    // Start in NNUE
    service.updateSettings({ engineMode: 'fairy-nnue' });
    expect(service.getActiveWorkerEngine()).toBe('nnue');

    sentCommands.length = 0;

    // Switch back to HCE
    service.updateSettings({ engineMode: 'fairy-hce' });
    expect(service.getActiveWorkerEngine()).toBe('hce');
    expect(sentCommands).toContain('setoption name Use NNUE value false');
  });

  it('should position engine mode selection at the very top of the modal body', () => {
    const html = ReactDOMServer.renderToString(
      <LanguageProvider>
        <EngineSettingsModal
          isOpen={true}
          onClose={vi.fn()}
          currentSettings={DEFAULT_ENGINE_SETTINGS}
          onSave={vi.fn()}
          onReset={vi.fn()}
        />
      </LanguageProvider>
    );

    const engineModeIndex = html.indexOf('data-testid="engine-mode-fairy-hce"');
    const multiPvIndex = html.indexOf('MultiPV');
    const depthIndex = html.indexOf('Search Depth');
    const searchTimeIndex = html.indexOf('Search Time');
    const threadsIndex = html.indexOf('Threads');
    const hashIndex = html.indexOf('Hash Size');

    expect(engineModeIndex).toBeGreaterThan(-1);
    expect(multiPvIndex).toBeGreaterThan(-1);
    expect(depthIndex).toBeGreaterThan(-1);
    expect(searchTimeIndex).toBeGreaterThan(-1);
    expect(threadsIndex).toBeGreaterThan(-1);
    expect(hashIndex).toBeGreaterThan(-1);

    // Engine Mode must appear BEFORE all parameter sections
    expect(engineModeIndex).toBeLessThan(multiPvIndex);
    expect(engineModeIndex).toBeLessThan(depthIndex);
    expect(engineModeIndex).toBeLessThan(searchTimeIndex);
    expect(engineModeIndex).toBeLessThan(threadsIndex);
    expect(engineModeIndex).toBeLessThan(hashIndex);
  });

  it('should gray out and disable irrelevant settings when in cloud modes', () => {
    // 1. ChessDB Cloud: Depth, SearchTime, Threads, and Hash should be disabled
    const chessDbHtml = ReactDOMServer.renderToString(
      <LanguageProvider>
        <EngineSettingsModal
          isOpen={true}
          onClose={vi.fn()}
          currentSettings={{
            ...DEFAULT_ENGINE_SETTINGS,
            engineMode: 'chessdb',
          }}
          onSave={vi.fn()}
          onReset={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(chessDbHtml).toContain('Non applicable en mode Cloud');
    // MultiPV should remain enabled
    expect(chessDbHtml).toContain('MultiPV');

    // 2. Custom API: Threads and Hash disabled, Depth and SearchTime active
    const customApiHtml = ReactDOMServer.renderToString(
      <LanguageProvider>
        <EngineSettingsModal
          isOpen={true}
          onClose={vi.fn()}
          currentSettings={{
            ...DEFAULT_ENGINE_SETTINGS,
            engineMode: 'custom-api',
          }}
          onSave={vi.fn()}
          onReset={vi.fn()}
        />
      </LanguageProvider>
    );

    expect(customApiHtml).toContain('Non applicable en mode Cloud');
  });

  it('should cap threads selection to host machine hardwareConcurrency', () => {
    // Simulate host machine with 12 logical cores
    const originalConcurrency = Object.getOwnPropertyDescriptor(navigator, 'hardwareConcurrency');
    Object.defineProperty(navigator, 'hardwareConcurrency', {
      value: 12,
      configurable: true,
    });

    try {
      const html = ReactDOMServer.renderToString(
        <LanguageProvider>
          <EngineSettingsModal
            isOpen={true}
            onClose={vi.fn()}
            currentSettings={{
              ...DEFAULT_ENGINE_SETTINGS,
              threads: 16, // User had 16 in settings, but host only has 12
            }}
            onSave={vi.fn()}
            onReset={vi.fn()}
          />
        </LanguageProvider>
      );

      // Max should be 12, not 16
      expect(html).toContain('max="12"');
      expect(html).not.toContain('max="16"');
      expect(html).toContain('>12<!-- --> <!-- -->cœurs<');
      expect(html).not.toContain('>16<!-- --> <!-- -->cœurs<');
      expect(html).toContain('cœurs logiques');
      expect(html).toContain('(max)');
    } finally {
      if (originalConcurrency) {
        Object.defineProperty(navigator, 'hardwareConcurrency', originalConcurrency);
      }
    }
  });
});
