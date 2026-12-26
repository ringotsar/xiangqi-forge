/**
 * Instant UCI mock worker script used outside `chromium-engine` so UI and mobile E2E tests
 * avoid spawning real multithreaded Fairy-Stockfish WebAssembly workers.
 *
 * @packageDocumentation
 */

/**
 * Plain JavaScript source served in place of `/engine/engine-worker.js` when a test uses
 * the default mocked engine fixture in `e2e/support/fixtures.ts`.
 *
 * @remarks
 * Answers the exact `{ type: 'ready' }` / `{ type: 'uci', line }` handshake expected by
 * `LocalWorkerProvider` and `OpponentEngine`, and replies to every `go` command with a
 * hardcoded opening move (`h2e2` for Red, `h9g7` for Black) without loading WASM or allocating
 * transposition-table memory. In multi-move games (such as `botVsBot`), those fixed moves are
 * only legal on the first move of each side; from move 2 onward, `pickValidatedBotMove` in
 * `useBotMoveScheduler.ts` logs a warning and falls back to a legal move.
 */
export const MOCK_UCI_WORKER_SOURCE = `
(function () {
  var params =
    typeof self !== 'undefined' && self.location && self.location.search
      ? new URLSearchParams(self.location.search)
      : null;
  var engineType =
    params && params.get('engine') === 'fairy-stockfish-nnue'
      ? 'fairy-stockfish-nnue'
      : 'fairy-stockfish-hce';
  var role = params && params.get('role') === 'opponent' ? 'opponent' : 'analysis';
  var currentTurn = 'w';
  var pendingTimer = null;
  var pendingMove = null;

  function fallbackMove() {
    return currentTurn === 'b' ? 'h9g7' : 'h2e2';
  }

  function clearPending() {
    if (pendingTimer !== null) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
      pendingMove = null;
    }
  }

  function finishPendingSearch() {
    if (pendingTimer !== null) {
      var interruptedMove = pendingMove || fallbackMove();
      clearPending();
      postUci('bestmove ' + interruptedMove);
    }
  }

  function postUci(line) {
    self.postMessage({ type: 'uci', line: line });
  }

  self.onmessage = function (event) {
    var data = event.data;
    if (!data || typeof data.command !== 'string') return;
    var command = data.command.trim();

    if (command === 'quit') {
      clearPending();
      self.close();
      return;
    }
    if (command === 'uci') {
      postUci('id name Fairy-Stockfish Mock');
      postUci('uciok');
      return;
    }
    if (command === 'isready') {
      postUci('readyok');
      return;
    }
    if (command.indexOf('position fen ') === 0) {
      var fen = command.slice('position fen '.length);
      var parts = fen.split(/\\s+/).filter(Boolean);
      var turn = parts[1] === 'b' ? 'b' : 'w';
      var movesIndex = parts.indexOf('moves');
      if (movesIndex !== -1 && (parts.length - movesIndex - 1) % 2 === 1) {
        turn = turn === 'b' ? 'w' : 'b';
      }
      currentTurn = turn;
      return;
    }
    if (command === 'stop') {
      finishPendingSearch();
      return;
    }
    if (command === 'go' || command.indexOf('go ') === 0) {
      finishPendingSearch();
      var move = fallbackMove();
      pendingMove = move;
      pendingTimer = setTimeout(function () {
        pendingTimer = null;
        pendingMove = null;
        if (role === 'opponent') {
          postUci('info depth 4 seldepth 4 multipv 1 score cp 10 nodes 200 nps 100000 time 2 pv ' + move);
        } else {
          postUci('info depth 10 seldepth 10 multipv 1 score cp 20 nodes 500 nps 100000 time 5 pv ' + move);
        }
        postUci('bestmove ' + move);
      }, 0);
    }
  };

  self.postMessage({ type: 'ready', engineType: engineType });
})();
`;
