with open('/opt/fairy-stockfish.wasm/src/emscripten/public/stockfish.js', 'r') as f:
    content = f.read()

target = '      } else if (cmd) {\n        // The received message looks like'
replacement = '''      } else if (cmd == "custom") {
        if (typeof Module["onCustomMessage"] === "function") {
          Module["onCustomMessage"](msgData.userData);
        }
''' + target

if target in content:
    content = content.replace(target, replacement, 1)
    with open('/opt/fairy-stockfish.wasm/src/emscripten/public/stockfish.js', 'w') as f:
        f.write(content)
    print('Successfully patched custom command handler')
else:
    print('Target not found')
