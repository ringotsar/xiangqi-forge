# Analyse des tests E2E en CI/CD et pistes d'amélioration

> Document d'analyse technique. Base : commit `2572968` de `main` (branche `arena/1845d369-xiangqi-forge`), état au 2026-11-16.
>
> **Suivi d'implémentation (2026-11-17)** : le Point 1 (`vite preview` en CI, avec `--strictPort`) et le Point 2 (cache Chromium + 2 projets `chromium-ui` / `chromium-engine`, UI à 2 workers, engine séquentiel via `dependencies`) sont implémentés dans `playwright.config.ts` et `.github/workflows/ci.yml` — voir [`docs/architecture/ci-cd-architecture.md`](../architecture/ci-cd-architecture.md). Le Point 3 (`{ force: true }` et drag-and-drop réel) reste ouvert.

## Glossaire CI/CD de référence (`.github/workflows/ci.yml`)

- **CI/CD (*Continuous Integration / Continuous Deployment*)** : ensemble des vérifications automatisées et du déploiement déclenchés sur les serveurs de GitHub à chaque envoi de code (`push`) ou demande de fusion (`pull_request`).
- **Workflow** : fichier de configuration YAML (`.github/workflows/ci.yml`) décrivant l'enchaînement complet du pipeline.
- **Runner** : machine virtuelle Linux (`ubuntu-latest`) allouée temporairement par GitHub pour exécuter les commandes du workflow.
- **Job** : unité d'exécution isolée à l'intérieur d'un workflow. Chaque *job* démarre sur un *runner* neuf et exécute une suite d'étapes (*steps*). Dans `.github/workflows/ci.yml`, il existe deux jobs :
  1. `quality` : installe les dépendances, exécute le contrôle de types TypeScript (`bunx tsc --noEmit`), les tests unitaires/d'intégration Vitest (`bun run test`), la compilation de production (`bun run build`), l'installation de Chromium (`bunx playwright install --with-deps chromium`), puis la suite E2E Playwright (`bun run test:e2e`).
  2. `deploy` : déclenche la mise en production sur Cloudflare (`bun run deploy:prod`). Il porte la contrainte `needs: quality` et `if: github.ref == 'refs/heads/main' && github.event_name == 'push'`, empêchant tout déploiement tant que `quality` n'a pas réussi.

---

## Bilan de l'existant

La suite E2E actuelle (7 fichiers dans `e2e/`) constitue une base solide sur les aspects les plus critiques de l'application :

- **Exécution réelle des moteurs WASM (`e2e/engine-analysis.spec.ts`) :** les tests pilotent les véritables Web Workers Fairy-Stockfish (`hce` et `nnue`) avec activation effective de `SharedArrayBuffer` (COOP/COEP). L'utilitaire `e2e/support/engine-traffic.ts` (`recordEngineTraffic`, `recordDisplayChanges`, `attributionErrors`, `prematureBarReadings`, `reconstructSearches`) vérifie la cohérence entre le trafic UCI échangé et les valeurs affichées à l'écran sans coder en dur de scores dépendant de la vitesse CPU du runner.
- **Contrôle déterministe du temps (`e2e/time-controls.spec.ts`) :** utilisation de `page.clock.install()` et `page.clock.runFor()` pour valider les cadences, les incréments Fischer, la validation de cadence personnalisée et la défaite au temps sans `waitForTimeout` arbitraires.
- **Maintenabilité des sélecteurs (`e2e/pages/XiangqiPage.ts`) :** centralisation des `data-testid` et attributs `data-*` (`data-fen`, `data-ply`, `data-evaluated-fen`, `data-score-red`, `data-searching`) derrière un Page Object unique.
- **Garde-fous CI :** `forbidOnly: !!process.env.CI`, `concurrency` avec `cancel-in-progress: true`, et conservation de `playwright-report/` en artefact pendant 7 jours en cas d'échec.

Trois points techniques méritent toutefois une attention particulière.

---

## Point 1 — Exécuter les E2E contre le build de production (`vite preview`) et non contre le serveur de développement (`vite`)

### Définition des termes
- **TypeScript (`tsc`)** : compilateur vérifiant statiquement les types. Les navigateurs ne lisant ni le TypeScript ni la syntaxe JSX de React, ce code doit être transpilé en JavaScript standard.
- **Bundler (Vite / Rolldown)** : outil qui parcourt le graphe des `import` / `export` à partir du point d'entrée (`index.html` → `src/main.tsx`), convertit TypeScript/JSX/CSS et assemble les modules en un ensemble optimisé de fichiers statiques prêts pour la mise en production.
- **Build de production (`vite build`)** : exécution du bundler produisant le dossier `dist/` (répertoire servi ensuite par Cloudflare selon `wrangler.json`). D'après `vite.config.ts`, ce build applique :
  - **Minification** : suppression des commentaires, espaces et raccourcissement des identifiants locaux (`minify` actif uniquement quand `NODE_ENV === 'production'`).
  - **Tree-shaking** : élimination du code mort non référencé dans le graphe final d'imports.
  - **Chunks avec empreinte (hash)** : découpage du code en fichiers distincts nommés avec un hash de contenu pour le cache navigateur.
  - **`dropConsole: true` et `dropDebugger: true`** : suppression de tous les appels `console.*` et instructions `debugger` dans le bundle de production.
  - **`sourcemap: false`** : absence de fichiers de correspondance vers les sources originales.
  - **`import.meta.env.DEV = false`** : désactivation des branches réservées au développement (par exemple le pied de page `dev-version` dans `src/modules/board-ui/Sidebar.tsx`, ou les avertissements console i18n).
- **Serveur de développement (`npx vite`)** : serveur HTTP utilisé en local (`command === 'serve'` dans `vite.config.ts`). Il ne produit pas `dist/` et sert chaque module source séparément à la volée en **ESM natif** (*ECMAScript Modules* lus directement par le navigateur), sans minification et avec `import.meta.env.DEV = true`.
- **Serveur de preview (`vite preview`)** : serveur HTTP léger fourni par Vite qui sert uniquement le contenu déjà compilé de `dist/`.
- **WebAssembly (WASM), `SharedArrayBuffer` et en-têtes `COOP` / `COEP`** :
  - Un **thread** est un fil d'exécution permettant au CPU de mener plusieurs calculs simultanément.
  - **`SharedArrayBuffer`** est la mémoire partagée entre threads dans le navigateur, requise pour l'exécution multithreadée de Fairy-Stockfish WASM.
  - Les navigateurs exigent deux en-têtes HTTP de sécurité pour activer `SharedArrayBuffer` : `Cross-Origin-Opener-Policy: same-origin` (**COOP**) et `Cross-Origin-Embedder-Policy: require-corp` (**COEP**).
  - Dans `vite.config.ts`, ces en-têtes sont déclarés à la fois sur `server.headers` (dev) et sur **`preview.headers`** (preview), à l'image de `public/_headers` sur Cloudflare.

### Mécanisme actuel dans le dépôt
Dans `.github/workflows/ci.yml`, le job `quality` exécute :
1. `bun run build` (`tsc && vite build`), qui génère `dist/`.
2. `bun run test:e2e`, qui exécute Playwright avec `playwright.config.ts` :
   ```ts
   webServer: {
     command: 'npx vite --host 127.0.0.1 --port 5173',
     url: 'http://127.0.0.1:5173',
     reuseExistingServer: !process.env.CI,
   }
   ```
Playwright démarre donc le serveur de développement et n'utilise pas le dossier `dist/` construit juste avant.

### Enjeux
1. **Absence de validation navigateur du livrable réel :** le code effectivement déployé sur Cloudflare (`dist/`) n'est jamais exécuté dans un navigateur pendant la CI.
2. **Risque de régressions spécifiques au build de production :**
   - modification d'ordre d'initialisation de modules après assemblage par Rolldown (zone déjà sensible dans `src/App.tsx`, verrouillée par `src/tests/app-wiring.test.tsx`),
   - rupture de chemin vers les scripts statiques ou workers de `public/engine/` (`engine-worker.js`, `stockfish-hce.worker.js`, `.wasm`),
   - effet de bord lié à `dropConsole: true` ou à une différence de comportement lorsque `import.meta.env.DEV` vaut `false`.

### Méthode pas à pas
1. Dans `playwright.config.ts`, adapter `webServer.command` pour lancer `vite preview` lorsque `process.env.CI` est vrai tout en conservant le démarrage instantané de `vite` en local :
   ```ts
   command: process.env.CI
     ? 'bun run preview -- --host 127.0.0.1 --port 5173 --strictPort'
     : 'npx vite --host 127.0.0.1 --port 5173',
   ```
   L'option `--strictPort` garantit un échec explicite si le port `5173` est déjà occupé, au lieu d'un basculement silencieux vers `5174`.
2. Conserver l'ordre actuel dans `.github/workflows/ci.yml` (`bun run build` avant `bun run test:e2e`) afin que `dist/` soit toujours présent au lancement de `vite preview`.
3. Vérifier sur un run CI complet que les 7 specs passent, en particulier `e2e/engine-analysis.spec.ts` (validation de `preview.headers` pour COOP/COEP et `SharedArrayBuffer`).

---

## Point 2 — Parallélisme Playwright (`workers: 1`) et mise en cache du navigateur en CI

### Définition des termes
- **Worker Playwright** (distinct d'un *Web Worker* dans le navigateur) : processus système lancé par Playwright pour exécuter des fichiers de tests en parallèle. Avec `workers: 2`, deux navigateurs s'exécutent simultanément et se répartissent la file de tests.
- **Web Worker** : thread d'arrière-plan dans l'onglet du navigateur. Ici, `src/modules/engine/engine-service.ts` et `src/modules/engine/opponent-engine.ts` instancient chacun un Web Worker (`public/engine/engine-worker.js`) pour faire tourner Stockfish WASM sans bloquer l'interface React.
- **vCPU (*Virtual CPU*)** : cœur processeur virtuel disponible sur le runner GitHub (`ubuntu-latest`, généralement 2 à 4 vCPU).
- **Contention CPU** : saturation du processeur lorsque plusieurs processus lourds demandent du temps de calcul en parallèle au-delà de la capacité disponible, entraînant un ralentissement général et une hausse des temps de réponse.
- **Test *flaky* (instable)** : test dont le résultat varie (passe/échoue) sans changement de code, typiquement sur des dépassements de délai ou des vérifications temporelles sensibles.
- **Cache GitHub Actions (`actions/cache`)** : mécanisme archivant un répertoire entre deux exécutions selon une clé déterministe (ici la version exacte de Playwright).
- **Dépendances système (`install-deps`)** : bibliothèques Linux partagées (ex. `libnss3`, `libgbm1`, polices, bibliothèques graphiques) nécessaires à l'exécution de Chromium sur Ubuntu.

### Mécanisme actuel dans le dépôt
1. `.github/workflows/ci.yml` exécute systématiquement `bunx playwright install --with-deps chromium` à froid, retéléchargeant le binaire Chromium (~150–200 Mo) à chaque run.
2. `playwright.config.ts` active `fullyParallel: true`, mais force `workers: 1` dès que `process.env.CI` est défini. Les 7 fichiers `.spec.ts` s'exécutent donc strictement en série sur un unique worker Playwright.

### Enjeux
1. **Durée de feedback :** le téléchargement systématique de Chromium et la sérialisation de tous les tests purement UI allongent chaque vérification de PR.
2. **Contention CPU si parallélisation sans distinction :** passer globalement à `workers: 2` ou `4` ferait tourner plusieurs tests de `e2e/engine-analysis.spec.ts` en même temps. Chacun lançant deux Web Workers WASM multithreadés simultanés avec des contrôles temporels stricts (`toleranceMs: 50` dans `prematureBarReadings`, timeouts de 15 à 30 s), la contention CPU sur un runner de 2 à 4 vCPU rendrait `engine-analysis.spec.ts` instable (*flaky*).

### Méthode pas à pas
1. **Mettre en cache `~/.cache/ms-playwright` dans `.github/workflows/ci.yml` :**
   - Lire la version exacte de `@playwright/test` depuis `package.json` / `bun.lock` pour construire la clé `playwright-${{ runner.os }}-${{ steps.pw-version.outputs.version }}`.
   - En cas de *cache hit*, exécuter uniquement `bunx playwright install-deps chromium` (installation des paquets système sur la VM neuve sans retélécharger Chromium).
   - En cas de *cache miss*, exécuter `bunx playwright install --with-deps chromium`.
2. **Scinder la configuration Playwright en deux projets dans `playwright.config.ts` :**
   - `chromium-ui` (`testIgnore: /engine-analysis\.spec\.ts/`) : `fullyParallel: true`, `workers: 2` en CI pour exécuter les tests UI, règles, PGN et horloge simulée en parallèle.
   - `chromium-engine` (`testMatch: /engine-analysis\.spec\.ts/`) : `fullyParallel: false`, `workers: 1` (en gardant `dependencies` ou une exécution séquentielle dédiée) afin de laisser tout le CPU du runner aux Web Workers WASM et préserver la fiabilité des mesures temporelles.

---

## Point 3 — L'option `{ force: true }` dans `XiangqiPage.ts` et l'empilement SVG dans `XiangqiBoard.tsx`

### Définition des termes
- **DOM (*Document Object Model*)** : représentation arborescente en mémoire des éléments HTML et SVG affichés dans la page.
- **SVG (*Scalable Vector Graphics*)** : format vectoriel intégré au DOM utilisé par `XiangqiBoard.tsx` pour dessiner la grille, les décorations et les pièces.
- **Ordre de peinture SVG** : en SVG, la propriété CSS `z-index` ne s'applique pas aux éléments enfants d'un `<svg>` ; l'ordre d'apparition dans le DOM détermine l'empilement visuel (un élément rendu *après* un autre se trouve *devant* lui).
- **Hit-testing** : opération du navigateur qui identifie quel élément précis du DOM se situe sous les coordonnées `(x, y)` d'un événement souris ou tactile.
- **Vérifications d'actionnabilité (*actionability checks*) de Playwright** : contrôles exécutés avant `.click()` (visibilité, stabilité d'animation, absence d'élément recouvrant la cible vérifiée via `document.elementFromPoint`).
- **`{ force: true }`** : option Playwright qui désactive toutes ces vérifications d'actionnabilité et dispatche le clic sur la cible même si un autre élément la recouvre.
- **Occlusion** : situation où un élément graphique (modale, tiroir latéral, voile semi-transparent, barre sticky) masque physiquement un autre élément et empêche un utilisateur réel de cliquer dessus.
- **`PointerEvent` (`pointerdown`, `pointermove`, `pointerup`)** : API unifiée gérant dans les mêmes handlers la souris (`pointerType === 'mouse'`), le tactile (`pointerType === 'touch'`) et le stylet.

### Mécanisme actuel dans le dépôt
Dans `src/modules/board-ui/XiangqiBoard.tsx` :
1. **Couche 1 — Intersections (lignes 1647–1663) :** le SVG rend d'abord les 90 cercles invisibles (`data-testid="intersection-${c}-${r}"`, `r={26}`, `pointerEvents="all"`), avec :
   ```tsx
   onPointerDown={(e) => handlePointerDownSquare(c, r, null, e)}
   ```
   Le 3e argument (`piece`) passé est explicitement `null`.
2. **Couche 2 — Pièces (lignes 1666–1695) :** le SVG rend ensuite `{stablePieceList.map(...)}` contenant les `<PieceView>`, avec :
   ```tsx
   onPointerDown={(e) => handlePointerDownSquare(col, row, piece, e)}
   ```
   Par l'ordre de peinture SVG, chaque `<PieceView>` recouvre l'intersection `<circle>` située sous lui.
3. **Conséquence dans `e2e/pages/XiangqiPage.ts` (lignes 100–102) :**
   ```ts
   async clickIntersection(col: number, row: number) {
     await this.getIntersection(col, row).click({ force: true });
   }
   ```
   Sans `{ force: true }`, Playwright détecterait `<g data-testid="piece-...">` devant l'intersection et refuserait le clic.

### Enjeux
1. **Angle mort sur l'occlusion d'interface :** avec `{ force: true }`, si un overlay (backdrop de modale, tiroir mobile `Sidebar` mal fermé, élément sticky) reste affiché par-dessus le plateau et bloque les clics d'un vrai joueur, les tests `playMove()` continueront de réussir en traversant l'obstacle.
2. **Couverture nulle du glisser-déposer et du tactile dans un navigateur réel :** dans `XiangqiBoard.tsx` (ligne 541), le drag-and-drop ne démarre que si `interaction.piece` est non nul (`if (!interaction.isDragging && dist >= dragThreshold && interaction.piece)`). Comme `clickIntersection` cible `<circle>` (qui transmet `piece = null`) et ne déclenche jamais `<PieceView>`, toute la logique de drag-and-drop (`setPointerCapture`, `dragThreshold` de `10px` en tactile vs `5px` à la souris aux lignes 538, `touchOffsetY = 28` aux lignes 559 et 616, `magnetic-preview`, `suspended-drag-piece`, `suppressClickRef`) n'est aujourd'hui testée que via du rendu HTML statique dans `src/tests/board-drag-drop.test.ts`, jamais par de vrais événements navigateur.

### Méthode pas à pas
1. **Unifier le hit-testing dans `XiangqiBoard.tsx` (recommandé) :**
   - Placer la couche des 90 `<circle data-testid="intersection-${c}-${r}">` **après** `{stablePieceList.map(...)}` dans le SVG (ou passer `pointer-events-none` sur `<PieceView>` en conservant l'état visuel hover sur la case), et transmettre la pièce présente sur la case (`board[r]?.[c] ?? null`) à `handlePointerDownSquare` sur l'intersection.
   - L'intersection devient alors systématiquement l'élément au sommet pour le hit-testing, reçoit la référence de la pièce lorsqu'elle est occupée, et supprime le besoin de `{ force: true }`.
2. **Alternative non invasive dans `XiangqiPage.ts` :**
   - Retirer `{ force: true }` de `clickIntersection` et cibler les coordonnées calculées de la case (via `page.mouse.click` / `page.touchscreen.tap`) ou la `<PieceView>` présente sur la case de départ afin de laisser Playwright vérifier qu'aucun overlay n'intercepte le clic.
3. **Ajouter un test E2E de drag-and-drop réel :**
   - Tester une séquence `down → move → up` à la souris puis en tactile, en assertant l'apparition de `data-testid="suspended-drag-piece"` et `data-testid="magnetic-preview"` avant de relâcher sur une case légale.
