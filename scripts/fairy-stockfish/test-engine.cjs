// Smoke-tests the generated Fairy-Stockfish module with Xiangqi UCI and NNUE enabled.
// Run after the build from an environment where the generated stockfish.js exists
// at the fixed /opt/fairy-stockfish.wasm source-tree path.
const path = require('path');
const Stockfish = require('/opt/fairy-stockfish.wasm/src/emscripten/public/stockfish.js');

async function main() {
  const sf = await Stockfish();
  sf.addMessageListener((msg) => {
    console.log('[SF]', msg);
    if (msg.startsWith('bestmove')) {
      console.log('SUCCESS: engine evaluated Xiangqi and returned bestmove!');
      sf.postMessage('quit');
      setTimeout(() => process.exit(0), 500);
    }
  });

  sf.postMessage('uci');
  sf.postMessage('setoption name UCI_Variant value xiangqi');
  sf.postMessage('setoption name Use NNUE value true');
  sf.postMessage('isready');
  sf.postMessage('position startpos');
  sf.postMessage('go depth 6');
}

main().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
