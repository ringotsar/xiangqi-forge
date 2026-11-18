# Architecture cible pour une évolution Android / Apple (iOS) et stratégie de tests mobile

> **Document archivé le 2026-11-17.** Il est remplacé par la feuille de route unique
> [`docs/roadmap/current/multi-platform-roadmap.md`](../current/multi-platform-roadmap.md). Conservé pour
> l'historique et les détails d'implémentation ; ne plus le mettre à jour.


> Document de réflexion architecturale. Base : commit `2572968` de `main` (branche `arena/1845d369-xiangqi-forge`), état au 2026-11-16.
> Ce document complète `docs/architecture-improvement-plans.md` sur la perspective multiplateforme.

## Glossaire d'architecture mobile et multiplateforme

- **DOM (*Document Object Model*)** : arbre d'éléments web (`<div>`, `<svg>`, `<button>`) géré par un navigateur. Les interfaces mobiles 100 % natives n'utilisent pas de DOM : elles manipulent directement les vues système d'Android (Android Views / Jetpack Compose) et d'iOS (UIKit / SwiftUI).
- **WebView (`WKWebView` sur iOS, `Android WebView` sur Android)** : composant natif embarquant un moteur de navigateur web dans une application mobile distribuable sur les stores.
- **Capacitor** : outil encapsulant une application web compilée (`dist/`) dans une WebView Android/iOS, avec des ponts appelés **plugins** (Swift/Kotlin) pour accéder à certaines APIs système.
- **Jetsam (iOS)** : mécanisme du noyau iOS qui tue brutalement un processus (y compris le processus de rendu d'une `WKWebView`) dès que son empreinte mémoire dépasse le seuil toléré, sans avertissement applicatif.
- **React Native** : framework permettant d'écrire l'interface et la logique applicative en TypeScript/React tout en pilotant de **véritables composants graphiques natifs** Android et iOS (sans WebView ni HTML/CSS).
- **Expo** : outillage autour de React Native gérant la configuration des projets natifs Xcode/Gradle, les builds, et l'intégration de modules natifs.
- **Compilation C++ native (`ARM64`, `.xcframework`, Android NDK / `.so`)** :
  - Fairy-Stockfish est écrit à l'origine en **C++** (sources archivées dans `public/engine/fairy-stockfish-nnue-src.zip`).
  - Sur navigateur, il est compilé via Emscripten en WebAssembly (`stockfish-hce.wasm` ~1,6 Mo, `stockfish-nnue.wasm` ~12,9 Mo).
  - Sur mobile natif, on le compile directement en code machine pour les processeurs mobiles (**ARM64**) : au format `.xcframework` pour iOS, et en bibliothèque partagée `.so` via l'**Android NDK** (*Native Development Kit*, chaîne de compilation C/C++ de Google).
  - Cette compilation supprime toute dépendance à WebAssembly, à `SharedArrayBuffer` et aux en-têtes `COOP/COEP`, tout en utilisant les vrais threads système (**POSIX `std::thread`**) et les instructions vectorielles CPU (**ARM NEON**).
- **JSI (*JavaScript Interface*) et TurboModule** : architecture moderne de React Native permettant au code TypeScript d'appeler directement des fonctions C++ natives en mémoire (sans passer par une passerelle asynchrone JSON), adaptée à l'échange de commandes UCI avec Stockfish C++.
- **React Native Skia / Reanimated / Gesture Handler** : bibliothèques graphiques et gestuelles exécutant le rendu du plateau et le suivi tactile directement sur le thread UI natif (60 à 120 images/seconde), indépendamment de la charge du thread JavaScript.
- **Monorepo et Workspaces** : organisation d'un dépôt Git unique contenant plusieurs paquets internes liés entre eux (par exemple `packages/core`, `apps/web`, `apps/mobile`). La fonctionnalité **workspaces** (supportée par Bun et npm) permet aux applications d'importer `packages/core` comme une dépendance locale sans publication externe.
- **Architecture *Ports & Adapters* (hexagonale)** : séparation stricte entre le cœur applicatif et les dépendances techniques externes. Le cœur déclare une interface abstraite (**Port**, ex. « envoyer/recevoir des lignes UCI », « lire/écrire une clé de configuration »), et chaque plateforme fournit son implémentation (**Adapter**, ex. `WebWorkerUciTransport` sur navigateur, module JSI C++ sur iOS/Android).
- **MMKV (`react-native-mmkv`)** : stockage clé-valeur natif pour React Native exposé via JSI de manière **synchrone** (sans `Promise`), offrant la même signature synchrone que `localStorage`.

---

## 1. Audit de portabilité du code actuel

Grâce aux règles déjà appliquées dans le dépôt (et verrouillées par `src/tests/module-boundaries.test.ts`), la base de code se répartit naturellement en trois couches :

### Couche 1 — 100 % portable (TypeScript pur, zéro dépendance navigateur)
Ces modules n'utilisent ni DOM, ni `window`, ni APIs web, et s'exécutent tels quels dans n'importe quel runtime JS/TS (Navigateur, Node, React Native Hermes) :
- `src/modules/xiangqi-core/` (hors `useXiangqiGameSession.ts`) : plateau, légalité, FEN, terminaison, coordonnées.
- `src/modules/pgn-parser/` et `src/modules/pgn-export/pgn-export.ts` (sérialisation texte).
- `src/modules/game-database/`, `src/modules/game-review/accuracy.ts`, `src/modules/time-control/clock.ts`.
- `src/modules/engine/` (parties pures) : `parser.ts`, `fallback-evaluator.ts`, `opponent-level.ts`, `analysis-display.ts`, `settings.ts` (schémas Zod, hors chargement/sauvegarde `localStorage`), `elo-estimator.ts`.
- `src/modules/game-mode/` (fonctions pures) : `game-flow.ts`, `game-records.ts`, `bot-move.ts`, `analysis-aids.ts`, `opponent-choice.ts`.
- `src/modules/i18n/` (`translations.ts`, `formatters.ts` — dictionnaires complets dans les 8 langues).

### Couche 2 — Logique réactive (Hooks React portables après découplage des effets de bord web)
`useXiangqiGameSession`, `useGameModeController`, `useEngineAnalysis`, `useGameReviewSession`, `useGameClock`, `usePgnExport`.
- React Native utilise le même runtime de hooks React (`useState`, `useEffect`, `useRef`, `useMemo`).
- Ce qui empêche aujourd'hui leur réutilisation directe en natif est leur couplage aux APIs navigateur : `Worker`, `localStorage`, `window.addEventListener`, `Blob` / téléchargement `<a download>`, et Web Audio.

### Couche 3 — Spécifique Web (à remplacer ou adapter par plateforme)
- **Moteur (`engine-service.ts` ~1 299 lignes, `opponent-engine.ts`) :** instanciation directe de `new Worker('/engine/engine-worker.js?...')`, transport WASM et dépendance à `SharedArrayBuffer`.
- **Rendu UI (`board-ui/`, `App.tsx`, `solo-game/`, Tailwind CSS) :** DOM HTML, classes Tailwind, SVG DOM (`XiangqiBoard.tsx` ~1 976 lignes mêlant géométrie pure, machine d'état du drag-and-drop et balises `<svg>`), `React.PointerEvent`.
- **Persistance :** appels `localStorage` répartis entre `theme-context`, `i18n-context`, `board-theme-context`, `engine/settings.ts`, `audio-service.ts`, `App.tsx` (cf. Point 9 de `docs/architecture-improvement-plans.md`).
- **Audio (`audio-service.ts`, `sound-synthesizer.ts`) :** basé sur `AudioContext` (Web Audio API).

---

## 2. Comparatif des 3 options architecturales vers Android / iOS

| Critère | Option 1 : Wrapper hybride (Capacitor sur `dist/`) | Option 2 : Monorepo TS + React Native (Expo) + Stockfish C++ natif *(recommandée)* | Option 3 : Deux apps natives séparées (Kotlin + Swift) |
|---|---|---|---|
| **Principe** | `dist/` embarqué dans `WKWebView` (iOS) / `Android WebView` (Android). | `packages/core` partagé (TS + hooks), `apps/web` (Vite/React DOM), `apps/mobile` (React Native + Skia + Stockfish C++ via JSI). | Réécriture complète en Kotlin (Jetpack Compose) et Swift (SwiftUI), ou portage du cœur en Rust/KMP. |
| **Réutilisation du code existant** | ~95 % (web tel quel). | ~100 % du métier, des règles, du PGN, des 8 locales et des ~750 tests Vitest. Seule l'UI et 4 adaptateurs sont spécifiques au mobile. | Quasi nulle sans réécriture complète du cœur dans un autre langage (Rust / KMP). |
| **Moteur Fairy-Stockfish** | WASM dans une WebView : sur iOS `WKWebView`, l'activation de `COOP/COEP` et `SharedArrayBuffer` en mode fichier local est fragile/limitée (perte du multithreading WASM), et l'empreinte RAM de NNUE (~13 Mo) expose aux fermetures **Jetsam**. | Compilé en C++ natif ARM64 (`.xcframework` + `.so` NDK) : threads POSIX réels, instructions ARM NEON, **3× à 10× plus rapide** qu'en WASM WebView, zéro contrainte COOP/COEP, RAM maîtrisée. | Idem Option 2 côté moteur C++ (via JNI sur Android et Objective-C++/Swift sur iOS). |
| **Fluidité tactile & UX** | Limitée par la WebView (latence gesture/scroll, comportement clavier virtuel web). | Rendu plateau 60/120 Hz sur thread natif (Skia + Reanimated + Gesture Handler) et retour haptique natif. | Maximale, au prix d'une triple base de code (Web + Android + iOS). |
| **Coût de maintenance** | Faible à court terme, bloquant dès que le moteur/RAM iOS posent problème. | Équilibré : un seul cœur métier TypeScript, deux couches de présentation. | Multiplié par 2 à 3 sur toutes les évolutions fonctionnelles. |

**Synthèse :** l'**Option 2** est la trajectoire la plus cohérente techniquement pour *Xiangqi Forge*, parce qu'elle capitalise directement sur l'investissement déjà fait en TypeScript pur et sur les sources C++ de Fairy-Stockfish déjà présentes dans le dépôt, tout en évitant les limitations critiques de `WKWebView` sur iOS.

---

## 3. Méthode pas à pas pour préparer cette architecture dès maintenant

Aucune migration vers un monorepo ni ajout de React Native n'est nécessaire aujourd'hui. En revanche, 4 étapes incrémentales sur le dépôt actuel (alignées avec `docs/architecture-improvement-plans.md`) permettent de garder la porte ouverte sans sur-ingénierie :

### Étape 1 — Définir 4 *Ports* (interfaces) aux frontières navigateur

1. **Port moteur (`UciTransport`) — priorité haute :**
   - Aujourd'hui, `engine-service.ts` et `opponent-engine.ts` couplent la logique de file d'attente/attribution UCI avec l'API `new Worker(...)`.
   - Extraire une interface minimale :
     ```ts
     export interface UciTransport {
       send(command: string): void;
       onLine(listener: (line: string) => void): () => void;
       onStatusChange?(
         listener: (status: 'loading' | 'ready' | 'error', error?: string) => void
       ): () => void;
       dispose(): void;
     }
     ```
   - Sur le Web : un `WebWorkerUciTransport` encapsule `public/engine/engine-worker.js` (et unifie le cycle de vie worker entre analyse et adversaire).
   - Plus tard sur mobile natif : un `NativeStockfishUciTransport` relie cette même interface au TurboModule/JSI C++. `EngineService`, `OpponentEngine`, `useEngineAnalysis` et `useGameModeController` restent inchangés.
2. **Port stockage (`KeyValueStorage`) — recouvre le Point 9 de `docs/architecture-improvement-plans.md` :**
   - Centraliser tous les accès `localStorage` derrière une interface synchrone (`getItem`, `setItem`, `removeItem`).
   - Sur mobile React Native, `react-native-mmkv` implémente exactement cette interface synchrone sans avoir à rendre l'initialisation des contextes React asynchrone.
3. **Port audio/haptique (`FeedbackService`) :**
   - Formaliser l'interface derrière `src/modules/audio/audio-service.ts` (`playMove()`, `playCapture()`, `playCheck()`, `playGameOver()`), afin de brancher ultérieurement `expo-audio` + `expo-haptics` en natif.
4. **Port export / partage de fichiers (`FileExporter`) :**
   - Sortir l'appel navigateur (`Blob` + `<a download>`) de `src/modules/pgn-export/usePgnExport.ts` et `pgn-export.ts` vers une interface injectable (téléchargement navigateur sur Web, feuille de partage native sur Android/iOS).

### Étape 2 — Extraire la logique pure des « God Objects » (Point 2 de `docs/architecture-improvement-plans.md`)
- **`XiangqiBoard.tsx` (~1 976 lignes) :** séparer les calculs géométriques purs (`posToCoords`, `coordsToPos`, distance de snapping magnétique) et la machine d'état du drag-and-drop (sans balises `<svg>` ni `SVGSVGElement`) pour qu'un futur composant Skia/React Native réutilise exactement les mêmes règles d'interaction.
- **`useGameModeController.ts` (~1 237 lignes) et `App.tsx` (~717 lignes) :** isoler `useModeSwitch`, `useGameOverController`, `useBotMoveScheduler` et `usePlayerDisplay`, sans accès directs à `window` ou `document`.

### Étape 3 — Étendre le garde-fou `src/tests/module-boundaries.test.ts`
Actuellement, `module-boundaries.test.ts` ne contrôle que `xiangqi-core`, `engine` et `pgn-parser`.
Après découplage des 4 ports, étendre ce test aux modules `game-mode`, `game-review`, `time-control`, `game-database`, `pgn-export` et `i18n` pour vérifier qu'ils n'importent jamais `react-dom`, `board-ui`, `lucide-react`, ni les globaux navigateur (`window`, `document`, `localStorage`).

---

## 4. Stratégie de tests mobile cohérente avec cette architecture

### Ce qu'il faut éviter
- **Ne pas dupliquer les 7 fichiers Playwright actuels sur des viewports mobile :**
  - `e2e/engine-analysis.spec.ts` teste le protocole UCI, le debounce et l'isolation des workers, ce qui ne dépend pas de la taille d'écran ; le rejouer sur plusieurs viewports multiplierait la durée CI sans valeur ajoutée, et certains tests utilisent le clavier physique (`ArrowRight` / `ArrowLeft`).
  - Playwright ne pilote que des **navigateurs web** : si l'application évolue vers du React Native (Option 2), aucun test Playwright ne s'exécutera sur l'interface native (qui nécessitera un runner dédié tel que **Maestro** ou **Detox** sur émulateur Android / simulateur iOS).

### Ce qu'il est pertinent de mettre en place dès maintenant

1. **Socle pérenne (Vitest) :**
   Tester la logique métier et les hooks (`useEngineAnalysis`, `useGameModeController`, `useXiangqiGameSession`) en injectant des implémentations en mémoire de `UciTransport` et `KeyValueStorage`. Ces tests resteront **100 % valides** quel que soit le choix final (Web, Capacitor ou React Native).
2. **Suite Playwright mobile ciblée et légère (`e2e/mobile.spec.ts`, 5–6 tests) sur un projet `mobile-chromium` (`devices['Pixel 7']`, `hasTouch: true`) :**
   Ne couvrir **que** les risques propres à la version mobile Web actuelle :
   - **Navigation tiroir mobile (`App.tsx:314`, `Sidebar.tsx:157`) :** ouvrir le menu hamburger (ajouter au préalable un `data-testid` sur ce bouton dans `App.tsx:316`), changer de mode de jeu, vérifier la fermeture automatique du tiroir et la disparition du backdrop.
   - **Intégrité visuelle et absence de débordement horizontal (`scrollWidth <= innerWidth`) :** vérifier particulièrement l'alignement de la barre d'évaluation (`h-[420px]` fixe à `App.tsx:402` face à un plateau ~350 px sur écran 375 px) et la rangée `CapturedPiecesCompartment` (`flex-nowrap` à `CapturedPiecesCompartment.tsx:400` avec captures + horloge active).
   - **Interactions tactiles réelles (`XiangqiBoard.tsx:538,559`) :** *tap-to-move* et *touch drag-and-drop* sur une pièce (sans `{ force: true }`) pour exercer `touchOffsetY = 28`, `dragThreshold = 10` et `touch-none`.
   - **Modales sur petit écran :** ouverture, scroll interne et fermeture propre de `PgnImportModal`, `EngineSettingsModal` et `GameOverModal`.
3. **WebKit mobile (`devices['iPhone 13']`) en option non bloquante ou sur `main` :**
   Utile uniquement pour détecter des bugs CSS/SVG spécifiques au moteur WebKit, tout en gardant à l'esprit que WebKit Linux en CI GitHub ne reproduit pas les limites mémoire `Jetsam` ni les restrictions WebAudio/WASM d'un véritable appareil iOS.
