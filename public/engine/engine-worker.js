// Fairy-Stockfish Web Worker for Xiangqi
// Dynamically routes to lightweight HCE (1.6 MB) or advanced NNUE (12.8 MB)
/* eslint-disable no-undef */

let sf = null;
let initialized = false;
let messageQueue = [];

// Determine engine from query parameter (e.g. ?engine=fairy-stockfish-nnue vs ?engine=fairy-stockfish-hce)
var params = typeof self !== 'undefined' && self.location && self.location.search
  ? new URLSearchParams(self.location.search)
  : null;
var engineType = (params && params.get('engine')) === 'fairy-stockfish-nnue' ? 'fairy-stockfish-nnue' : 'fairy-stockfish-hce';

function initStockfish() {
  try {
    var isNnue = engineType === 'fairy-stockfish-nnue';
    var jsName = isNnue ? 'stockfish-nnue.js' : 'stockfish-hce.js';
    var wasmName = isNnue ? 'stockfish-nnue.wasm' : 'stockfish-hce.wasm';
    var workerName = isNnue ? null : 'stockfish-hce.worker.js';

    var scriptUrl = new URL(jsName, self.location.href).href;
    importScripts(scriptUrl);

    if (typeof Stockfish !== 'function') {
      self.postMessage({ type: 'error', error: 'Stockfish factory not found in ' + jsName });
      return;
    }

    Stockfish({
      locateFile: function (path) {
        if (path.endsWith('.wasm')) {
          return new URL(wasmName, scriptUrl).href;
        }
        if (workerName && path.endsWith('.worker.js')) {
          return new URL(workerName, scriptUrl).href;
        }
        return new URL(path, scriptUrl).href;
      },
      mainScriptUrlOrBlob: scriptUrl,
    }).then(function (instance) {
      sf = instance;
      initialized = true;

      sf.addMessageListener(function (line) {
        self.postMessage({ type: 'uci', line: line });
      });

      self.postMessage({ type: 'ready', engineType: engineType });

      // Process any queued commands
      while (messageQueue.length > 0) {
        var cmd = messageQueue.shift();
        sf.postMessage(cmd);
      }
    }).catch(function (err) {
      self.postMessage({ type: 'error', error: err ? err.toString() : 'WASM init failure (' + engineType + ')' });
    });
  } catch (err) {
    self.postMessage({ type: 'error', error: err ? err.toString() : 'Worker importScripts failure (' + engineType + ')' });
  }
}

self.onmessage = function (event) {
  var data = event.data;
  if (!data) return;

  var command = data.command;
  if (command) {
    if (command === 'quit') {
      if (initialized && sf) {
        try {
          sf.postMessage('quit');
        } catch {
          // ignore
        }
      }
      try {
        self.close();
      } catch {
        // ignore
      }
      return;
    }

    if (initialized && sf) {
      sf.postMessage(command);
    } else {
      messageQueue.push(command);
    }
  }
};

initStockfish();
