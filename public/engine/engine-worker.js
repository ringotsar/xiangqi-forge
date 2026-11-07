// Fairy-Stockfish Web Worker for Xiangqi
/* eslint-disable no-undef */

let sf = null;
let initialized = false;
let messageQueue = [];

function initStockfish() {
  try {
    var scriptUrl = new URL('stockfish.js', self.location.href).href;
    importScripts(scriptUrl);

    if (typeof Stockfish !== 'function') {
      self.postMessage({ type: 'error', error: 'Stockfish factory not found in stockfish.js' });
      return;
    }

    Stockfish({
      locateFile: function (path) {
        return new URL(path, scriptUrl).href;
      },
      mainScriptUrlOrBlob: scriptUrl,
    }).then(function (instance) {
      sf = instance;
      initialized = true;

      sf.addMessageListener(function (line) {
        self.postMessage({ type: 'uci', line: line });
      });

      self.postMessage({ type: 'ready' });

      // Process any queued commands
      while (messageQueue.length > 0) {
        var cmd = messageQueue.shift();
        sf.postMessage(cmd);
      }
    }).catch(function (err) {
      self.postMessage({ type: 'error', error: err ? err.toString() : 'WASM init failure' });
    });
  } catch (err) {
    self.postMessage({ type: 'error', error: err ? err.toString() : 'Worker importScripts failure' });
  }
}

self.onmessage = function (event) {
  var data = event.data;
  if (!data) return;

  var command = data.command;
  if (command) {
    if (initialized && sf) {
      sf.postMessage(command);
    } else {
      messageQueue.push(command);
    }
  }
};

initStockfish();
