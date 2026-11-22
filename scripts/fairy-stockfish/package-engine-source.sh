#!/usr/bin/env bash
# Packages the corresponding Fairy-Stockfish source, NNUE weights, and build tools.
# Requires the source tree and weights under /opt, plus git, tar, and 7z.
# Replaces /tmp/fairy-stockfish-xiangqi-src and writes the GPL source ZIP to
# this repository's public/engine directory.
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PUBLIC_ENGINE_DIR="$PROJECT_ROOT/public/engine"
PKG_DIR="/tmp/fairy-stockfish-xiangqi-src"

echo "=== Packaging Fairy-Stockfish Xiangqi Source Code ==="

rm -rf "$PKG_DIR"
mkdir -p "$PKG_DIR/src" "$PKG_DIR/nnue" "$PKG_DIR/build" "$PUBLIC_ENGINE_DIR"

# 1. License & Authors
echo "1. Copying license and author notices..."
cp /opt/fairy-stockfish.wasm/Copying.txt "$PKG_DIR/COPYING.txt"
cp /opt/fairy-stockfish.wasm/AUTHORS "$PKG_DIR/AUTHORS"

# 2. Clean C++ sources (using git archive to skip build artifacts *.o, *.wasm, etc.)
echo "2. Exporting clean C++ sources..."
cd /opt/fairy-stockfish.wasm
git archive HEAD src/ | tar -x -C "$PKG_DIR"

# Overlay our active modified files
cp /opt/fairy-stockfish.wasm/src/Makefile "$PKG_DIR/src/Makefile"
cp /opt/fairy-stockfish.wasm/src/emscripten/Makefile "$PKG_DIR/src/emscripten/Makefile"
cp /opt/fairy-stockfish.wasm/src/emscripten/preamble.js "$PKG_DIR/src/emscripten/preamble.js"
cp /opt/fairy-stockfish.wasm/src/evaluate.h "$PKG_DIR/src/evaluate.h"
cp /opt/fairy-stockfish.wasm/src/xboard.cpp "$PKG_DIR/src/xboard.cpp"

# 3. Neural Network weights
echo "3. Copying NNUE neural network..."
cp /opt/nnue/xiangqi-c07e94a5c7cb.nnue "$PKG_DIR/nnue/"

# 4. Build scripts
echo "4. Copying compilation scripts..."
cp "$SCRIPT_DIR/build-wasm-nnue.sh" "$PKG_DIR/build/"
cp "$SCRIPT_DIR/patch-stockfish-js.py" "$PKG_DIR/build/"
cp "$SCRIPT_DIR/test-engine.cjs" "$PKG_DIR/build/"

# 5. README documentation
echo "5. Writing README.md..."
cat << 'EOF' > "$PKG_DIR/README.md"
# Fairy-Stockfish WebAssembly (Xiangqi NNUE) - Source Code

This distribution contains the complete corresponding source code, compilation scripts, and neural network weights used to produce the WebAssembly binaries for **Xiangqi Forge**.

## License
Fairy-Stockfish is free software licensed under the **GNU General Public License v3.0 (GPLv3)**.
See `COPYING.txt` for details.

## Package Contents
- `src/` : Full C++ source tree of Fairy-Stockfish with Emscripten build configs and Xiangqi evaluation definitions.
- `nnue/` : Neural network evaluation weights (`xiangqi-c07e94a5c7cb.nnue`).
- `build/` : Automated build and patching scripts used to generate the `.wasm` and `.js` artifacts.

## Build Instructions (WSL2 / Linux)

### 1. Prerequisites
- Linux (Ubuntu 22.04+ or WSL2)
- `build-essential`, `python3`, `nodejs`
- Emscripten SDK (`emsdk`): https://emscripten.org/docs/getting_started/downloads.html

### 2. Compilation
```bash
# 1. Activate Emscripten
source /path/to/emsdk/emsdk_env.sh

# 2. Run the build script
cd build
bash build-wasm-nnue.sh
python3 patch-stockfish-js.py
node test-engine.cjs
```

The resulting `stockfish.wasm` and `stockfish.js` files are ready to deploy in any modern browser or Web Worker.
EOF

# 6. Compress with maximal compression (Universal .zip)
echo "6. Compressing ZIP archive into $PUBLIC_ENGINE_DIR..."

cd /tmp

# .zip (Standard Zip with max compression for universal double-click compatibility on all OS)
echo "  -> Generating fairy-stockfish-nnue-src.zip..."
7z a -tzip -mx=9 "$PUBLIC_ENGINE_DIR/fairy-stockfish-nnue-src.zip" fairy-stockfish-xiangqi-src > /dev/null

echo "=== Compression finished successfully ==="
ls -lh "$PUBLIC_ENGINE_DIR"/fairy-stockfish-nnue-src.zip
