# Scripts de compilation et de maintenance - Xiangqi Forge

Ce dossier contient les outils d'ingénierie et de compilation hors-ligne permettant de construire les binaires WebAssembly de **Fairy-Stockfish** intégrant le réseau neuronal Xiangqi (NNUE).

> **Note :** Ces scripts ne sont **pas** nécessaires pour exécuter ou builder l'application web Xiangqi Forge au quotidien (`npm run dev` / `npm run build`), car les binaires WASM compilés sont déjà inclus et servis directement depuis [`public/engine/`](../public/engine/).

---

## Contenu du dossier

| Fichier | Utilité |
| :--- | :--- |
| `build-wasm-nnue.sh` | Script Bash exécuté dans WSL / Linux pour injecter les poids neuronaux `.nnue` dans les sources C++, appliquer les patchs de compatibilité Clang/Emscripten modernes et compiler `stockfish.wasm`. |
| `patch-stockfish-js.py` | Script Python patchant le fichier JavaScript généré par Emscripten pour gérer le routage des messages `custom`. |
| `test-engine.cjs` | Script Node.js de test hors-ligne permettant d'exécuter et valider le moteur WASM en ligne de commande avec des ordres UCI Xiangqi (`uci`, `setoption name UCI_Variant value xiangqi`, `setoption name Use NNUE value true`, `position startpos`, `go depth 6`). |

---

## Procédure de recompilation sous WSL2 (Ubuntu)

Si un nouveau réseau de neurones Xiangqi plus performant est publié, ou si vous souhaitez recompiler les binaires WASM :

### 1. Prérequis dans WSL2
```bash
sudo apt-get update && sudo apt-get install -y build-essential git python3 nodejs
```

### 2. Réseau de neurones
Télécharger le fichier de poids (ex. `xiangqi-c07e94a5c7cb.nnue`) dans `/opt/nnue/`.

### 3. Emscripten SDK
S'assurer qu'Emscripten est installé dans `/opt/emsdk` et activé :
```bash
source /opt/emsdk/emsdk_env.sh
```

### 4. Sources Fairy-Stockfish
Cloner le dépôt officiel :
```bash
git clone https://github.com/fairy-stockfish/Fairy-Stockfish.git /opt/fairy-stockfish.wasm
```

### 5. Lancer la compilation
Exécuter le script de build :
```bash
bash scripts/build-wasm-nnue.sh
python3 scripts/patch-stockfish-js.py
node scripts/test-engine.cjs
```

### 6. Copier les nouveaux artefacts dans le projet
```bash
cp /opt/fairy-stockfish.wasm/src/emscripten/public/stockfish.wasm public/engine/stockfish-nnue.wasm
cp /opt/fairy-stockfish.wasm/src/emscripten/public/stockfish.js public/engine/stockfish-nnue.js
```
