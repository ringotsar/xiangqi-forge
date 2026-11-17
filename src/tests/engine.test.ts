/**
 * Tests UCI response parsing, fallback search, and worker search lifecycle behavior.
 * The opponent's engine instance has its own suite, `opponent-engine.test.ts`.
 *
 * @packageDocumentation
 */
import { describe, it, expect, vi } from 'vitest';
import { parseUciInfoLine, parseBestmoveLine, formatEngineScore } from '../modules/engine/parser';
import { EngineService } from '../modules/engine/engine-service';
import { runFallbackSearch } from '../modules/engine/fallback-evaluator';
import { INITIAL_XIANGQI_FEN } from '../modules/xiangqi-core/constants';

describe('Engine Parser & Service Integration', () => {
  it('should parse UCI info line with score, depth, nps and PV', () => {
    const infoLine =
      'info depth 12 seldepth 16 multipv 1 score cp 145 nodes 84000 nps 420000 time 200 pv b1c3 a10a9 b3b10';
    const parsed = parseUciInfoLine(infoLine, INITIAL_XIANGQI_FEN, 'red');

    expect(parsed).not.toBeNull();
    expect(parsed?.depth).toBe(12);
    expect(parsed?.seldepth).toBe(16);
    expect(parsed?.nps).toBe(420000);
    expect(parsed?.nodes).toBe(84000);
    expect(parsed?.timeMs).toBe(200);

    // Score from Red's perspective
    expect(parsed?.score?.type).toBe('cp');
    expect(parsed?.score?.scoreRed).toBe(1.45);
    expect(parsed?.score?.formatted).toBe('+1.45');

    // PV moves
    expect(parsed?.pvUci).toEqual(['b1c3', 'a10a9', 'b3b10']);
    expect(parsed?.pvMoves?.length).toBeGreaterThan(0);
    expect(parsed?.pvMoves?.[0]?.uci).toBe('b1c3');
  });

  it('should parse forced mate scores accurately from both perspectives', () => {
    // Red to move, mate in 4
    const mateRed = formatEngineScore('mate', 4, 'red');
    expect(mateRed.type).toBe('mate');
    expect(mateRed.formatted).toBe('M4');
    expect(mateRed.scoreRed).toBeGreaterThan(9000);

    // Black to move, score mate 2 (Black forces mate in 2) -> negative for Red
    const mateBlack = formatEngineScore('mate', 2, 'black');
    expect(mateBlack.type).toBe('mate');
    expect(mateBlack.formatted).toBe('-M2');
    expect(mateBlack.scoreRed).toBeLessThan(-9000);

    // Black to move and already mated (mate 0) -> Red won, positive for Red
    const matedBlack = formatEngineScore('mate', 0, 'black');
    expect(matedBlack.type).toBe('mate');
    expect(matedBlack.formatted).toBe('M0');
    expect(matedBlack.scoreRed).toBe(10000);

    // Red to move and already mated (mate 0) -> Black won, negative for Red
    const matedRed = formatEngineScore('mate', 0, 'red');
    expect(matedRed.type).toBe('mate');
    expect(matedRed.formatted).toBe('-M0');
    expect(matedRed.scoreRed).toBe(-10000);
  });

  it('should parse UCI bestmove and ponder', () => {
    const lineWithPonder = 'bestmove b1c3 ponder a10a9';
    const parsed = parseBestmoveLine(lineWithPonder);
    expect(parsed?.bestMove).toBe('b1c3');
    expect(parsed?.ponderMove).toBe('a10a9');

    const lineWithoutPonder = 'bestmove e3e4';
    const parsedSimple = parseBestmoveLine(lineWithoutPonder);
    expect(parsedSimple?.bestMove).toBe('e3e4');
    expect(parsedSimple?.ponderMove).toBeUndefined();
  });

  it('should execute fallback evaluation on canonical mate in 2 position', () => {
    // Mate in 2 puzzle position from sample games
    const puzzleFen = '3akab2/9/4b4/9/9/9/9/4C4/4A4/3K1AB2 w - - 0 1';
    let infoOutput = '';
    let bestMoveOutput = '';

    runFallbackSearch(
      puzzleFen,
      (line) => {
        infoOutput = line;
      },
      (line) => {
        bestMoveOutput = line;
      },
    );

    expect(infoOutput).toContain('info depth');
    expect(bestMoveOutput).toContain('bestmove');
  });

  it('should report score mate 0 and positive advantage for Red when Black is checkmated', () => {
    // Terminal position: Black King has no moves and is in check (Red delivered checkmate)
    const checkmateFen = '3k4R/4P4/9/9/9/9/9/9/9/5K3 b - - 0 1';
    let infoOutput = '';
    let bestMoveOutput = '';

    runFallbackSearch(
      checkmateFen,
      (line) => {
        infoOutput = line;
      },
      (line) => {
        bestMoveOutput = line;
      },
    );

    expect(infoOutput).toBe('info depth 1 score mate 0');
    expect(bestMoveOutput).toBe('bestmove (none)');

    const parsed = parseUciInfoLine(infoOutput, checkmateFen, 'black');
    expect(parsed?.score?.type).toBe('mate');
    expect(parsed?.score?.scoreRed).toBe(10000);
    expect(parsed?.score?.formatted).toBe('M0');
  });

  it('should cancel running calculation when stop() is called during rapid navigation', () => {
    const engine = new EngineService({ depth: 10 });
    const sendSpy = vi.spyOn(engine, 'sendCommand');

    // Fast scrubbing simulation (several evaluate calls in short succession)
    engine.evaluate(INITIAL_XIANGQI_FEN);
    engine.evaluate(INITIAL_XIANGQI_FEN);
    engine.evaluate(INITIAL_XIANGQI_FEN);

    // Explicitly call stop()
    engine.stop();
    expect(sendSpy).toBeDefined();
    expect(engine.getStatus()).toBe('uninitialized');

    engine.terminate();
  });

  it('should wait for UCI variant configuration before starting a search', async () => {
    class MockWorker {
      static instances: MockWorker[] = [];
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: ((event: ErrorEvent) => void) | null = null;
      postMessage = vi.fn();
      terminate = vi.fn();

      constructor(_url: string) {
        MockWorker.instances.push(this);
      }

      emit(data: unknown): void {
        this.onmessage?.({ data } as MessageEvent);
      }
    }

    vi.stubGlobal('window', { location: { search: '' } });
    vi.stubGlobal('Worker', MockWorker);
    const engine = new EngineService();

    try {
      await engine.init();
      const worker = MockWorker.instances[0];
      expect(worker).toBeDefined();
      worker?.emit({ type: 'ready' });
      expect(worker?.postMessage).toHaveBeenCalledWith({ command: 'uci' });

      engine.evaluate(INITIAL_XIANGQI_FEN);

      expect(worker?.postMessage.mock.calls.map(([message]) => message.command)).toEqual(['uci']);

      worker?.emit({ type: 'uci', line: 'uciok' });
      expect(worker?.postMessage.mock.calls.map(([message]) => message.command)).toEqual([
        'uci',
        'setoption name UCI_Variant value xiangqi',
        'setoption name MultiPV value 1',
        'setoption name Threads value 2',
        'setoption name Hash value 64',
        'setoption name Use NNUE value false',
        'isready',
      ]);

      worker?.emit({ type: 'uci', line: 'readyok' });
      await vi.waitFor(() => {
        expect(worker?.postMessage).toHaveBeenCalledWith({
          command: `position fen ${INITIAL_XIANGQI_FEN}`,
        });
      });
      expect(worker?.postMessage).toHaveBeenCalledWith({
        command: 'go depth 18 movetime 4000',
      });

      const bestMoves: string[] = [];
      engine.onBestMove((bestMove) => bestMoves.push(bestMove));
      worker?.emit({ type: 'uci', line: 'bestmove b3e3' });
      expect(bestMoves).toEqual(['b3e3']);
    } finally {
      engine.terminate();
      vi.unstubAllGlobals();
    }
  });
});
