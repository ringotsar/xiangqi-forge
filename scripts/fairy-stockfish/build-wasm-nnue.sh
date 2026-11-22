#!/usr/bin/env bash
# Builds Fairy-Stockfish WASM with the configured Xiangqi NNUE network.
# Run in WSL/Linux after cloning sources to /opt/fairy-stockfish.wasm and
# installing Emscripten at /opt/emsdk; network weights must be in /opt/nnue.
# This edits the cloned source tree and writes generated engine artifacts there.
set -e

echo "=== Preparing Fairy-Stockfish build for WASM with Xiangqi NNUE ==="

SOURCE_DIR="/opt/fairy-stockfish.wasm/src"
cd "$SOURCE_DIR"

# 1. Reset any previous modifications
git checkout Makefile evaluate.h emscripten/Makefile xboard.cpp || true

# 2. Activate Emscripten SDK
source /opt/emsdk/emsdk_env.sh

# 3. Ensure evaluate.h has Xiangqi NNUE net as default
sed -i 's/#define EvalFileDefaultName .*/#define EvalFileDefaultName   "xiangqi-c07e94a5c7cb.nnue"/' evaluate.h
echo "EvalFileDefaultName is now:"
grep EvalFileDefaultName evaluate.h

# 4. Ensure embedded_nnue.cpp is present and up to date
if [[ ! -f "emscripten/embedded_nnue.cpp" || $(stat -c%s "emscripten/embedded_nnue.cpp") -lt 1000000 ]]; then
    echo "Generating emscripten/embedded_nnue.cpp from /opt/nnue/xiangqi-c07e94a5c7cb.nnue..."
    node emscripten/misc/embedded_nnue.js < /opt/nnue/xiangqi-c07e94a5c7cb.nnue > emscripten/embedded_nnue.cpp
fi
echo "embedded_nnue.cpp size: $(ls -lh emscripten/embedded_nnue.cpp | awk '{print $5}')"

# 5. Fix xboard.cpp missing <iterator> header
sed -i 's/#include <iostream>/#include <iostream>\n#include <iterator>/g' xboard.cpp

# 6. Remove obsolete -fexperimental-new-pass-manager from Makefile
sed -i 's/CXXFLAGS += -fexperimental-new-pass-manager/# CXXFLAGS += -fexperimental-new-pass-manager/g' Makefile

# 7. Neutralize net rule in Makefile so it never fails
sed -i 's/net:.*$/net:\n\t@echo "Using embedded net"\nold_net:/g' Makefile

# 8. In emscripten/Makefile, fix EM_UPSTREAM, remove net dependency, and order copy after build
sed -i 's/EM_UPSTREAM = .*/EM_UPSTREAM = none/g' emscripten/Makefile
sed -i 's/emscripten\/embedded_nnue.cpp: net/emscripten\/embedded_nnue.cpp:/g' emscripten/Makefile
sed -i 's/emscripten_copy_files:/emscripten_copy_files: build/g' emscripten/Makefile
sed -i 's/minify_js = yes/minify_js = no/g' emscripten/Makefile

# 9. Build with emscripten
echo "Building WebAssembly binary with $(nproc) threads..."
make -j$(nproc) ARCH=wasm load_net="" build
make ARCH=wasm emscripten_copy_files

echo "=== Build finished successfully ==="
ls -lh stockfish.js stockfish.wasm stockfish.worker.js
