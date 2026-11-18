# Feuille de route — Web responsive et applications natives Android / iOS

> **Plan unique de référence.** Base d'analyse : commit `57ea779` de `main`
> (branche `arena/22e9a54f-xiangqi-forge`), état au 2026-11-18.
>
> Ce document remplace et archive :
> - `docs/old/responsive-mobile-chrome-safari-plan.md` (plan responsive web, 2026-11-17) ;
> - `docs/old/mobile-native-architecture-and-testing.md` (architecture native, 2026-11-16).
>
> Les documents archivés restent consultables pour l'historique et les détails ligne à ligne,
> mais **ne sont plus la référence d'exécution**. Toute évolution de ce plan se fait ici.
>
> Convention de statut : `⬜ Planifié` · `🔄 En cours` · `🟨 Code livré (validation E2E/appareil en attente)` · `✅ Livré`.
> Les tableaux de phase constituent le backlog de référence : pas de liste parallèle.

---

## 0. Décision structurante

### 0.1 Cinq cibles, deux applications

| Cible | Application | Base technique |
|---|---|---|
| Desktop (Chrome, Safari, Firefox, Edge) | `apps/web` | React DOM + Tailwind + SVG |
| Chrome mobile (Android) | `apps/web` | idem, responsive |
| Safari mobile (iOS/iPadOS) | `apps/web` | idem, responsive |
| Android natif | `apps/mobile` | Expo / React Native |
| iOS natif | `apps/mobile` | Expo / React Native |

**Cinq cibles ≠ cinq bases de code.** Le web couvre trois cibles avec une seule application ;
React Native couvre Android et iOS avec une seconde. Le cœur métier, le moteur logique, les
thèmes et la géométrie vivent dans des paquets partagés, en un seul exemplaire.

### 0.2 Options écartées

| Option | Pourquoi elle est écartée |
|---|---|
| **PWA uniquement** | Pas de présence réelle sur les stores, limites WASM/mémoire sur iOS, pas d'haptique native. Reste une option de repli si le natif est reporté. |
| **Capacitor / WebView comme cible finale** | Conserve les limites de `WKWebView` (COOP/COEP, `SharedArrayBuffer`, Jetsam, mémoire NNUE), dégrade l'UX tactile et expose à un refus Apple (règle 4.2). |
| **Kotlin + Swift séparés** | Trois bases de code, réécriture du cœur TypeScript, maintenance multipliée. Disproportionné pour ce produit et cette équipe. |
| **React Native Web pour les cinq cibles** | Réécriture complète de l'UI desktop déjà mature (Tailwind, SVG, accessibilité), risque très élevé pour un gain de maintenance incertain. |
| **Cinq applications dédiées** | Coût de maintenance et divergence garantis. |
| **Fairy-Stockfish (GPLv3) sur iOS** | Incompatibilité entre GPLv3 et les conditions de l'App Store pour une app fermée, interdiction des sous-processus sur iOS et état global C++ incompatible avec la double instance (analyse + bot). |
| **Option OEX sur Android** | Aucun package OEX de Xiangqi sur le Play Store (écosystème limité aux échecs occidentaux) ; surcoût natif (`EngineResolver`, `<queries>`, SELinux) sans bénéfice utilisateur. |
| **`atopx/chessai` et `hezhaoyun/xiangqi_rust`** | Audit de provenance négatif : `atopx/chessai` embarque `BOOK.DAT` et les constantes/PST de `xqbase/xqwlight` (GPL-2.0+) malgré son fichier MIT ; `hezhaoyun/xiangqi_rust` n'a pas de fichier `LICENSE`, inclut un `opening_book.bin` opaque et un UCI non standard. |

### 0.3 Stratégie licences et moteurs (D0, D7, D15, D16)

Le code propre de Xiangqi Forge conserve une licence dédiée (à poser à la racine en `C-00`),
séparée des moteurs tiers. La stratégie moteurs concilie publication fermée sur les deux
stores, conformité GPLv3 et fonctionnement 100 % hors-ligne :

1. **Moteur Rust MIT commun (`packages/rust-engine`) embarqué partout** — vendorisation du
   crate `engine/` de `tranbaocuongwp-wq/co-tuong` (v0.8.2, commit `6ce53dd`, licence MIT,
   0 `unsafe`, 0 dépendance externe), exposé derrière une façade UCI unifiée :
   - **iOS** : **moteur local par défaut** (deux instances natives indépendantes : analyse + bot) ;
   - **Android** : alternative locale intégrée et filet de sécurité immédiat ;
   - **Web** : compilé en WebAssembly (~70–120 Ko brut) dans un Web Worker comme mode rapide
     et remplaçant non bloquant de `fallback-evaluator.ts`.
2. **Android — Variante A (sans OEX)** : Fairy-Stockfish (GPLv3) est embarqué en tant
   qu'**exécutable UCI séparé** (`nativeLibraryDir/libfairystockfish.so`, aligné 16 Ko), lancé
   via `ProcessBuilder` et piloté exclusivement par flux texte UCI standard (`stdin`/`stdout`).
   Aucune intégration OEX n'est prévue. Les sources complètes correspondantes (code C++,
   réseau `xiangqi-c07e94a5c7cb.nnue`, scripts et flags de compilation NDK) sont fournies via
   `LicenseModal`, sur le modèle déjà en place pour le Web. Cette approche repose sur la clause
   de « simple agrégation » (GPLv3 §5, zone grise encadrée par les garde-fous §7.2), renforcée
   par l'autonomie complète de l'app sur le moteur Rust MIT et les fournisseurs distants.
3. **iOS — zéro GPLv3** : aucun binaire Fairy-Stockfish, aucun fichier `.nnue` GPLv3 ni aucune
   archive GPLv3 n'entre dans l'IPA. Pour l'analyse de niveau grand maître, l'interface met en
   avant les fournisseurs distants déjà existants (**ChessDB** et **API personnalisée**), avec
   bascule transparente vers le moteur Rust MIT hors-ligne.

| Mode (`EngineMode`) | Licence | Web (`apps/web`) | Android (`apps/mobile`, Variante A) | iOS (`apps/mobile`) |
|---|---|---|---|---|
| `rust` (`co-tuong/engine`) | MIT | ✅ Mode rapide + fallback auto (WASM Worker) | ✅ Embarqué (natif FFI, alternative + secours) | ✅ **Défaut local** (natif FFI, bot + analyse) |
| `fairy-hce` | GPLv3 | ✅ **Défaut actuel** (WASM 1,6 Mo) | ✅ Sous-processus UCI (`Use NNUE=false`, défaut avant NNUE) | ❌ Absent |
| `fairy-nnue` | GPLv3 | ✅ Inclus (WASM ~13 Mo) | ✅ **Cible locale** (sous-processus UCI + `.nnue` téléchargé) | ❌ Absent |
| `chessdb` | API publique | ✅ Inclus | ✅ Inclus | ✅ **Mis en avant** (analyse GM en ligne) |
| `custom-api` | Endpoint utilisateur | ✅ Inclus | ✅ Inclus | ✅ Inclus |

### 0.4 Principes

1. **Le web d'abord.** L'app web est le produit de référence ; elle doit être solide sur les
   trois cibles navigateur avant d'ouvrir le chantier natif.
2. **Extraire avant de porter.** Aucun code React Native avant que les ports, la géométrie,
   les thèmes et les icônes soient dans les paquets partagés.
3. **Une seule source de vérité par contenu.** Couleurs, géométrie et artwork vivent dans
   `packages/design` ; les renderers web/natifs ne contiennent aucun choix de thème.
4. **Deux UI, un cœur, un protocole moteur.** Les règles, le PGN, l'i18n, le moteur logique
   et les tests restent uniques ; tous les moteurs locaux parlent le même UCI 1-indexé
   (`a1..i10`) derrière `UciTransport`.
5. **Client-only, sans backend propriétaire.** Aucun serveur à opérer, aucune bibliothèque
   d'état, aucun routeur web (règles `AGENTS.md`). Le jeu et l'analyse locale fonctionnent
   100 % hors-ligne ; `chessdb` et `custom-api` restent des appels clients optionnels.
6. **Tout changement a un test.** Les règles et le cœur : Vitest. Le moteur Rust : `cargo test`
   et `perft`. Le web : Playwright. Le natif : Maestro + tests de contrat. Aucun test existant
   affaibli.

### 0.5 Critères de succès

| Domaine | Objectif mesurable |
|---|---|
| Web responsive | Aucun débordement horizontal de 320 à 430 px ; Lighthouse mobile ≥ 85 (perf) et ≥ 95 (a11y) ; E2E mobile vert |
| Cœur & moteur Rust | 100 % des règles/PGN/i18n/moteur logique dans `packages/core` ; `perft(5) = 133 312 995` et contrat UCI verts sur `packages/rust-engine` ; ~900+ tests TS verts ; bundle web initial stable (±5 %) |
| MVP natif | Partie complète hors-ligne contre le bot (moteur Rust MIT, 2 instances analyse + bot) sur Android et iOS ; démarrage à froid < 2,5 s sur milieu de gamme ; latence tactile p95 < 50 ms |
| Parité | 100 % de la matrice « must-have » ; Fairy-Stockfish UCI + NNUE fonctionnels sur Android ; ChessDB/API distante intégrés sur Android et iOS ; NPS natif ≥ 1,5× le WASM du même moteur sur le même appareil (à calibrer) |
| Conformité & stores | 0 artefact GPLv3 dans l'IPA iOS ; offre de sources GPLv3 complète sur Web et Android ; notice MIT partout ; applications approuvées, crash-free ≥ 99,5 % |

### 0.6 État actuel

- ✅ Audit web mobile et plan détaillé (archivés, repris en phase 0).
- ✅ Audit de portabilité et comparatif d'options (archivé, repris en phase 1).
- ✅ Arbitrage licences/moteurs (D0, D7, D15, D16) et audit du code source de `co-tuong/engine` v0.8.2 (§2.5.2).
- 🟨 Phase 0 web responsive livrée en code (926/926 tests unitaires), validation E2E/tactile restante (W-02, W-04, W-08, W-10, W-12, W-13).
- ⬜ Aucun crate Rust vendorisé, aucun paquet partagé, aucun port, aucune app native.

---

## 1. Vue d'ensemble

### 1.1 Diagramme cible

```
xiangqi-forge/
├── apps/
│   ├── web/                  # app actuelle (React DOM, Vite, Tailwind, SVG)
│   │   └── cibles : desktop, Chrome Android, Safari iOS
│   │       (Fairy-Stockfish WASM + Rust MIT WASM + ChessDB/API)
│   └── mobile/               # Expo / React Native (nouveau)
│       ├── Android natif     # Rust MIT FFI + Fairy-Stockfish sous-processus UCI (Variante A, sans OEX) + ChessDB/API
│       └── iOS natif         # Rust MIT FFI (défaut local, zéro GPLv3) + ChessDB/API
├── packages/
│   ├── core/                 # TS pur : règles, PGN, i18n, moteur logique, hooks, ports
│   ├── design/               # tokens, géométrie, icônes, assets vectoriels
│   ├── rust-engine/          # crate Rust MIT (co-tuong/engine v0.8.2 vendorisé + uci.rs ; WASM / JNI / FFI)
│   └── test-support/         # faux transports, fixtures, suites de contrat
├── scripts/                  # builds moteurs (WASM, NDK 16 Ko, Rust) & archive sources GPLv3 Web/Android
├── docs/
│   ├── multi-platform-roadmap.md   ← ce document
│   └── old/                        ← documents archivés
├── LICENSE                   # licence du code propre Xiangqi Forge (C-00)
└── package.json              # workspaces Bun
```

### 1.2 Phases, efforts et portes

| Phase | Objectif | Effort* | Porte de sortie |
|---|---|---|---|
| **0. Web responsive** | Rendre les trois cibles navigateur solides | 2–3 sem. | **G0** : DoD responsive + E2E mobile vert |
| **1. Socle partagé & Rust MIT** | Licence/hygiène, ports, cœur, design, `packages/rust-engine` (WASM) | 3–4 sem. | **G1** : web iso-fonctionnel + mode `rust` vert + contrats verts |
| **2. MVP natif** | Expo, plateau, gestes, moteur Rust MIT natif (Android + iOS), spike Android UCI | 4–6 sem. | **G2** : partie complète + analyse hors-ligne Android + iOS, smoke `ProcessBuilder` vert |
| **3. Parité native** | Fairy-Stockfish UCI + NNUE sur Android, ChessDB/API sur mobile, analyse, revue, base | 6–10 sem. | **G3** : matrice de parité + benchmarks + calibrage moteurs |
| **4. Stores** | Bêta, conformité GPLv3 (Android) / MIT (tous) / zéro GPL (iOS), publication, suivi | 2–4 sem. | **G4** : approbation + crash-free ≥ 99,5 % |

\* À temps plein, un développeur senior React/TypeScript, avec compétence Rust/Android NDK en
phases 1–3. Doubler en solo à temps partiel. Ajouter 20–30 % pour une première expérience
React Native.

**Jalons cumulés :** MVP natif à ~9–13 semaines, parité + stores à ~17–27 semaines (hors délais
de review Apple/Google).

### 1.3 Règles de séquencement

- Phase 0 **avant** phase 1 pour les fichiers qu'elle modifie (App, plateau, modales, moteur).
- L'hygiène licence (`C-00` : `LICENSE` racine + réécriture clean-room d'`opponent-level.ts`)
  ouvre la phase 1.
- Les paquets (`packages/core`, `packages/design`, `packages/rust-engine`) peuvent être créés
  dès la fin de la phase 0 ; ne pas déplacer l'app web avant `C-15`.
- La vendorisation et le patch de `packages/rust-engine` (`C-16`, ~3 jours) se valident d'abord
  en Rust natif + WebAssembly (`C-17`) avant l'intégration mobile : le protocole UCI, le
  `MultiPV`, `perft` et l'étalonnage Elo sont ainsi prouvés en CI Linux sans simulateur iOS.
- Le **spike moteur natif** (`N-02` : double instance Rust FFI sur Android/iOS + smoke
  `ProcessBuilder` sur `libfairystockfish.so` aligné 16 Ko côté Android) démarre en tout début
  de phase 2 et peut être anticipé avant le déplacement `C-15` : c'est le risque technique n° 1.
- Une seule PR par sujet ; mise à jour d'`AGENTS.md` si une règle change.
- Ne pas paralléliser deux chantiers qui touchent `XiangqiBoard.tsx`,
  `engine-service.ts` ou `App.tsx` sans coordination.

---

## 2. Architecture cible

### 2.1 Réutilisation par couche

| Couche | Web | Natif | Partagé ? |
|---|---|---|---|
| Règles, légalité, FEN, terminaison | `packages/core` | `packages/core` | ✅ 100 % |
| PGN parser/export, base de parties | `packages/core` | `packages/core` | ✅ 100 % |
| Horloges, revue, game modes (fonctions pures) | `packages/core` | `packages/core` | ✅ 100 % |
| i18n (8 langues) et formatters | `packages/core` | `packages/core` | ✅ 100 % |
| Parser UCI, conversion des scores, MultiPV, Elo par famille de moteur, réglages | `packages/core` | `packages/core` | ✅ 100 % |
| Fournisseurs distants (`chessdb-provider`, `remote-api-provider`) | `packages/core` | `packages/core` | ✅ 100 % (`fetch`) |
| `EngineService` : file, routage, attribution, debounce | `packages/core` | `packages/core` | ✅ ~90 % après port |
| `OpponentEngine`, sélection clean-room, presets par famille de moteur | `packages/core` | `packages/core` | ✅ ~90 % |
| Hooks de session et d'analyse | `packages/core` | `packages/core` | ✅ après injection des ports |
| Moteur Rust MIT (`co-tuong/engine` + `uci.rs`) | WASM (`packages/rust-engine`) | JNI Android / xcframework iOS | ✅ même source Rust |
| Moteur Fairy-Stockfish (GPLv3) | WASM HCE + NNUE | Exécutable UCI Android (`libfairystockfish.so`) ; **absent sur iOS** | ⚠️ Web + Android uniquement |
| Transport UCI | `WebWorkerUciTransport` (FS + Rust WASM) | `NativeRustUciTransport` (Android/iOS) + `AndroidSubprocessUciTransport` (Android) | ❌ port |
| Modale licences & offre de sources | MIT + GPLv3 (ZIP/HTTPS) | Android : MIT + GPLv3 (HTTPS) · iOS : MIT uniquement | ⚠️ contenu filtré par plateforme |
| Rendu du plateau | SVG DOM | `react-native-svg` | ❌ renderers ; géométrie partagée |
| Tokens de thème, presets | `packages/design` | `packages/design` | ✅ |
| Icônes de pièces | renderer web | renderer natif | ✅ données, ❌ renderer |
| Stockage clé-valeur | `localStorage` | MMKV | ❌ port |
| Audio / haptique | Web Audio | `expo-audio` / `expo-haptics` | ❌ port |
| Export / partage de fichiers | `Blob` + `<a download>` | `expo-sharing` | ❌ port |

### 2.2 Ports

```ts
// packages/core/ports/uci-transport.ts
export interface UciTransport {
  send(command: string): void;
  onLine(listener: (line: string) => void): () => void;
  onStatusChange?(
    listener: (status: 'loading' | 'ready' | 'error', error?: string) => void
  ): () => void;
  dispose(): void;
}

// packages/core/ports/key-value-storage.ts — synchrone, comme localStorage et MMKV
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

// packages/core/ports/feedback-service.ts
export interface FeedbackService {
  play(type: 'move' | 'capture' | 'check' | 'victory' | 'defeat'): void;
  haptic?(type: 'light' | 'medium' | 'heavy'): void;
}

// packages/core/ports/file-exporter.ts
export interface FileExporter {
  saveText(filename: string, content: string, mimeType?: string): Promise<void>;
}
```

Les implémentations web restent dans `apps/web` ; les implémentations natives dans
`apps/mobile`. Le cœur ne connaît que les interfaces.

### 2.3 Design system partagé

Trois niveaux, une seule source :

| Niveau | Contenu | Emplacement |
|---|---|---|
| Tokens | `BoardTheme`, `PieceTheme`, presets, catégories, capacités | `packages/design/themes.ts` |
| Géométrie | marges 68, case 56, rayon 24, `posToCoords`, `coordsToPos`, grille, palais, rivière, étoiles, doodles | `packages/design/geometry/` |
| Artwork | scènes vectorielles des pièces (`IconScene`), assets bitmap éventuels | `packages/design/icons/`, `packages/design/assets/` |

Les renderers `apps/web/.../IconScene.tsx` et `apps/mobile/.../IconScene.tsx` ne font que
mapper des primitives (`path`, `circle`, `rect`, `text`, dégradés) vers `<path>` / `<Path>`.
Ils ne contiennent **aucun** choix de thème.

Chaque thème déclare ses capacités pour éviter un rendu à moitié cassé :

```ts
interface BoardTheme {
  // …
  requiredFeatures?: ('svg-filter' | 'custom-font' | 'bitmap-texture')[];
}
```

Effets non partageables par nature : filtres SVG, ombres CSS, polices. Les tracés générés
(`getHandDrawnLinePath`, `getScissorCutPoints`) sont, eux, entièrement partageables.

### 2.4 Plateau natif : `react-native-svg` d'abord

Le document archivé recommandait Skia d'emblée. Décision révisée :

- **Phase 2 : `react-native-svg` + Gesture Handler + Reanimated.** Le plateau existant est
  déjà décrit en chemins SVG ; la réutilisation de la géométrie et des thèmes est directe.
- **Porte de profilage** avant tout passage à Skia : si le p95 du temps de frame dépasse
  16 ms pendant un drag ou une animation sur Pixel 6a / iPhone 12, faire un spike Skia limité
  aux pièces animées. Sinon, ne pas payer la réécriture.

### 2.5 Architecture moteurs multi-plateforme

#### 2.5.1 Transports UCI et isolation double instance

`EngineService` (analyse) et `OpponentEngine` (adversaire solo) conservent partout deux
instances totalement isolées et ne communiquent qu'en texte UCI standard (coordonnées
1-indexées `a1..i10`) via `UciTransport` :

- **Pas de JSI brut nécessaire** : l'échange UCI est textuel et à basse fréquence ; l'API Expo
  Modules suffit (JSI/Nitro uniquement si un profilage démontre un surcoût réel).
- **`WebWorkerUciTransport` (Web)** : pilote indifféremment les workers WASM de Fairy-Stockfish
  (HCE / NNUE) et le worker WASM de `packages/rust-engine` (mode `rust` et repli automatique
  si le chargement de Fairy-Stockfish échoue ou dépasse `OPPONENT_ENGINE_LOAD_TIMEOUT_MS`).
- **`NativeRustUciTransport` (Android + iOS)** : module Expo instanciant un `Searcher` Rust
  par `engineId` (analyse, bot) sur un thread dédié, sans aucun état global partagé, avec
  annulation atomique (`StopFlag`) et encadrement `catch_unwind` à la frontière FFI/JNI.
- **`AndroidSubprocessUciTransport` (Android uniquement, Variante A sans OEX)** : lance
  `nativeLibraryDir/libfairystockfish.so` via `ProcessBuilder` (un processus pour l'analyse, un
  pour le bot quand actif), communique exclusivement sur `stdin`/`stdout` en UCI standard
  (`uci`, `isready`, `ucinewgame`, `setoption name UCI_Variant/Threads/Hash/MultiPV/Use NNUE/EvalFile`,
  `position`, `go`, `stop`, `quit`), borne les threads et le hash, et termine proprement les
  processus lors du passage en arrière-plan. Aucune découverte ni exécution OEX.
- **Android : HCE puis NNUE optionnel** : le sous-processus Fairy-Stockfish démarre avec
  `Use NNUE=false` tant que le réseau `xiangqi-c07e94a5c7cb.nnue` (~11,3 Mo) n'a pas été
  téléchargé et vérifié par SHA-256 dans le stockage applicatif.
- **iOS : `NativeRustUciTransport` + cloud optionnel** : aucun sous-processus et aucun binaire
  GPLv3. Les avertissements mémoire iOS réduisent ou vident la TT ; `chessdb` et `custom-api`
  sont exposés au premier plan pour l'analyse de niveau grand maître en ligne.

#### 2.5.2 Crate `packages/rust-engine` (audit `co-tuong/engine` v0.8.2)

Base vendorisée : dossier `engine/` de `tranbaocuongwp-wq/co-tuong` au commit `6ce53dd`
(licence MIT, copyright `Trần Bảo Cường` conservé, **0 `unsafe`**, **0 dépendance externe**,
**MSRV Rust ≥ 1.87**, horloge injectée `NowFn` sans `std::time` en WASM).

- **Périmètre conservé (~4 050 l.)** : `types.rs`, `zobrist.rs`, `movegen.rs`, `board.rs`
  (allégé), `eval.rs` (échelle identique à `fallback-evaluator.ts` : `P=100, A=200, E=200,
  H=400, C=450, R=900, K=10000` + sécurité du roi), `see.rs` (SEE exact gérant les écrans de
  canon et clouages), `book.rs` (11 lignes d'ouverture ICCS en clair), `search.rs` (ID,
  aspiration, PVS, TT, NMP, LMR, extension d'échec, MVV-LVA/killers/history, quiescence,
  pat = défaite, règle des 60 coups, répétitions `长将` / `长捉`), `tests/perft.rs`.
- **Périmètre élagué (~1 250 l.)** : `notation.rs` (vietnamien), `learn.rs` (expérience
  locale), `MoveReport`/`Formation` dans `board.rs`, ainsi que `engine-wasm/` d'origine
  (`serde-wasm-bindgen`). Remplacé par un module unique **`uci.rs` (~250 l.)** partagé entre
  WASM, Android et iOS (taille WASM attendue : ~70–120 Ko brut, ~35–55 Ko gzip ; RAM : ~24 Ko
  par instance + TT, soit ~24 Mo sur iOS avec 16 Mo analyse + 8 Mo bot).
- **Correctifs obligatoires à la vendorisation (`C-16`)** :
  1. *Coordonnées UCI 1-indexées (`Critique`)* : implémenter `move_to_uci` / `uci_to_move` en
     rangs `1..10` (`a1..i10`, ex. `h3e3`, `b10c8`, 4–6 car.) dans `uci.rs` au lieu de l'ICCS
     0-indexé (`a0..i9`) de `types.rs`, pour s'aligner sur `coordinates.ts` et Fairy-Stockfish.
  2. *Coup légal unique (`Critique`, `search.rs:1020–1032`)* : supprimer le raccourci à
     6 plies en mode analyse ; en jeu chronométré, conserver le score/PV du premier `negamax`
     (au lieu de l'écraser par un `negamax` à profondeur 1) et émettre `on_info`.
  3. *Scores de mat (`Critique`, `search.rs:514`)* : convertir la distance en demi-coups
     (`MATE_VALUE - ply`) en coups complets UCI (`+(plies + 1) / 2` et `-(plies / 2)`) pour
     `parser.ts`.
  4. *`MultiPV` et `go nodes` (`Moyen`)* : ajouter `max_nodes: u64` dans `SearchLimits` et un
     vrai `MultiPV` progressif par exclusion des `k - 1` meilleurs coups à `ply == 0` (ne pas
     utiliser `rank_moves`, limité à 2 plies et sans vérification `StopFlag` inter-coups).
  5. *Bruit et temps adaptatif (`Moyen`, `search.rs:965, 1174, 1323`)* : forcer
     `randomness_cp = 0` (la variété des bots passe par `MultiPV` + `opponent-level.ts`),
     forcer `adaptive = false` en analyse et sur `go depth`/`go nodes`, et ne pas interrompre
     sur premier mat non optimal avant `mate_plies <= depth`.
  6. *Primitives d'attaque et poursuite (`Moyen`, `board.rs:373–408, 826`)* : tester
     `in_fort(s)` pour les conseillers dans `is_attacked`, restreindre le rayon du Roi au
     face-à-face des deux Rois sur même colonne, et vérifier la légalité (`make_move`/`undo_move`)
     sur les cibles non défendues dans `profitable_targets`.
  7. *Performance et TT (`Perf`)* : remplacer les allocations `Vec` de `clone_cycle` par un
     buffer pile fixe, corriger la division par deux de la TT sur les tailles puissances de 2
     (`search.rs:310`), ajouter `age: u8` dans le padding existant de `TtEntry`, et introduire
     un élagage delta/SEE prudent en `qsearch`.
  8. *Robustesse (`Mineur`)* : plafonner `history` (`±400_000`), remplacer `SystemTime` par une
     horloge monotone `OnceLock<Instant>` sur natif, durcir `from_fen` (10 rangs exacts,
     9 colonnes/rang, rois dans le palais) et `MAX_MOVES` (160 pour les FEN d'éditeur), et
     compléter `tests/perft.rs` par 3–4 positions de milieu de jeu et finale.
- **Force et évolution** : force initiale estimée à **~1650–1900 Elo** (à mesurer en `C-17`
  contre Fairy-Stockfish HCE). Si un palier supérieur est souhaité sur iOS en phase 3+,
  l'ajout de mobilité, colonnes ouvertes, motifs de canon (*空头炮*, canons doublés), phase
  milieu/finale dans `eval.rs` et l'extension de `book.rs` offrent une réserve de +150–250 Elo
  sans dépendance externe.

#### 2.5.3 Adaptations dans `packages/core/engine`

- **Capacités par plateforme** : étendre `EngineModeSchema` (`rust`, `fairy-hce`,
  `fairy-nnue`, `chessdb`, `custom-api`) et exposer la liste des modes disponibles via la
  configuration de l'app hôte (ex. masquer `fairy-hce`/`fairy-nnue` sur iOS).
- **Historique de position UCI** : envoyer `position fen <initial> moves <m1> <m2> ...` plutôt
  que le seul `position fen <courant>` (actuellement dans `opponent-engine.ts` et
  `local-worker-provider.ts`) afin d'activer les règles de répétition (`长将` / `长捉`) et de
  mieux réutiliser la TT sur les deux moteurs.
- **Livre d'ouvertures** : `OwnBook=false` sur `EngineService` (analyse), activable sur
  `OpponentEngine` (variété en solo).
- **Calibrage par famille de moteur** : indexer les presets de difficulté et `elo-estimator.ts`
  par famille (`rust`, `fairy-hce`, `fairy-nnue`), avec affichage honnête du plafond Elo local
  sur iOS et suggestion explicite de `chessdb` pour l'analyse grand maître.
- **Sélection de coup clean-room** : remplacer dans `opponent-level.ts` la formule issue de
  `Skill::pick_best` (Fairy-Stockfish `search.cpp`) par une sélection probabiliste propre
  (softmax/Boltzmann en centipions sur les lignes `MultiPV`).

### 2.6 Navigation et état

- Pas de bibliothèque d'état, conformément à `AGENTS.md`.
- Pas de routeur web. Sur natif, démarrer sans bibliothèque de navigation (une seule surface
  principale + modales) ; ajouter React Navigation seulement si les écrans se multiplient.
- Persistance via `KeyValueStorage` ; mêmes clés et mêmes schémas Zod qu'aujourd'hui.

### 2.7 Compatibilité React

L'app web utilise React 18.3 ; la version embarquée par l'Expo SDK retenu sera probablement
React 19. Le cœur partagé ne doit dépendre d'aucune API React spécifique ; les hooks doivent
rester compatibles 18/19, avec une plage de peer dependency large et des tests exécutés dans
les deux apps. Décision D9 en §10.

---

## 3. Phase 0 — Web responsive (cibles navigateur)

**Objectif :** rendre l'app web actuelle pleinement utilisable sur desktop, Chrome Android et
Safari iOS, sans régression desktop.

**Porte G0 :** aucune régression des ~900 tests, E2E desktop et mobile verts, DoD ci-dessous.

### 3.1 Backlog de phase

| ID | Tâche | Fichiers principaux | Critère d'acceptation | Statut |
|---|---|---|---|---|
| W-01 | Viewport, `theme-color`, safe areas, icône 180 px | `index.html`, `src/index.css`, `App.tsx`, `Sidebar.tsx` | Encoche/barre gestuelle respectées ; zoom autorisé ; thème suivi par la barre d'état | ✅ |
| W-02 | `dvh`, primitive `ModalShell`, verrou de scroll, clavier `visualViewport` | `ModalShell.tsx` (nouveau), modales, `index.css` | Aucune modale clippée à 320×568, clavier ouvert ; fond immobile | 🟨 |
| W-03 | Shell mobile, drawer, focus, paysage, tablette | `App.tsx`, `Sidebar.tsx` | Drawer accessible au doigt, focus rendu, pas de débordement | ✅ |
| W-04 | Hauteur du plateau et disposition paysage | `XiangqiBoard.tsx`, `App.tsx`, `index.css` | Plateau et compartiments visibles en 844×390 sans scroll vertical | 🟨 |
| W-05 | Cibles tactiles du plateau (pavage, accroche, snap) | `XiangqiBoard.tsx`, `useBoardDrag.ts`, tests | Chaque intersection accessible ; ≥ 24 px garanti, ~34 px visé | ✅ |
| W-06 | Compensation du doigt, callout iOS, second pointeur | `useBoardDrag.ts`, `index.css` | Drag fluide, sans menu contextuel ni scroll parasite | ✅ |
| W-07 | Barres d'outils, lecture, historique, graphe, formulaires | `GameControls.tsx`, `MoveHistoryTable.tsx`, `EvaluationGraph.tsx`, `EvaluationBar.tsx` | Cibles ≥ 44 px au doigt ; champs ≥ 16 px ; pas de débordement | ✅ |
| W-08 | Modales PGN, réglages moteur, thème, fin de partie | `PgnImportModal.tsx`, `EngineSettingsModal.tsx`, `ThemeSelector.tsx`, modales solo/review | En-têtes adaptatifs, curseurs visibles sur Safari, contenu scrollable | 🟨 |
| W-09 | Audio iOS (`interrupted`, retour au premier plan) | `audio-service.ts`, `audio.test.ts` | Son après tap et après verrouillage/déverrouillage | ✅ |
| W-10 | Capacités moteur mobile (`COI`, SAB, threads, HCE) | `local-worker-provider.ts`, `settings.ts`, `EngineBanner.tsx`, i18n | Threads bornés, fallback explicite, aucune erreur console | 🟨 |
| W-11 | Polices, `prefers-reduced-motion`, filtres SVG | `index.html`, `index.css`, composants du plateau | LCP amélioré, animations réduites si demandé | ✅ |
| W-12 | Projets Playwright `mobile-chrome` / `mobile-safari` + CI | `playwright.config.ts`, `e2e/mobile-layout.spec.ts`, `ci.yml` | Spec mobile verte sur Pixel 7 et iPhone 14 (WebKit) | 🟨 |
| W-13 | Captures de référence clair/sombre, portrait/paysage | `playwright.config.ts`, `e2e/mobile-visual.spec.ts`, `package.json` | Diff ≤ 1 %, zones dynamiques masquées, baselines Linux en CI | 🟨 |
| W-14 | Documentation : matrice navigateurs, commandes mobiles, exception tactile | `README.md`, `AGENTS.md`, ce document | Docs à jour, statuts de phase à jour | ✅ |

> Légende : ✅ critère couvert par les tests unitaires locaux ; 🟨 code livré, validation
> tactile/E2E encore attendue (nécessite Chromium/WebKit, absents du poste de développement) ;
> ⬜ non commencé.

### 3.2 Détails techniques consolidés

- **Viewport** : `width=device-width, initial-scale=1, viewport-fit=cover` ; ne jamais ajouter
  `maximum-scale=1` ni `user-scalable=no`.
- **Hauteurs** : double déclaration `100vh` puis `100dvh` ; remplacer les `max-h-[90/92/85vh]`
  par `dvh` ; `overscroll-behavior: contain` sur les zones scrollables.
- **Verrou de scroll iOS** : `position: fixed` sur `<body>` avec restauration de `scrollY`,
  compteur d'ouvertures imbriquées.
- **Champs** : `font-size: 16px` sous `@media (pointer: coarse)` ; `inputMode` adapté.
- **Plateau** : `width: min(100%, 584px, calc((100dvh - var(--board-chrome)) * 0.9125))` en
  paysage ; ne pas modifier `marginX`/`marginY`/`cellSize` (tests SVG et E2E).
- **Cibles** : `r = cellSize / 2` (28) au lieu de 26 ; compensation du doigt en pixels CSS
  convertis en unités SVG (44 px) ; `-webkit-touch-callout: none`.
- **Tests** : `sidebar.test.tsx` doit passer de `lg:h-screen` à `lg:h-dvh` (mise à jour, pas
  suppression) ; `board-drag-drop.test.ts` doit passer de `r="26"` à `r="28"`.
- **E2E** : le projet moteur (`engine-analysis.spec.ts`) reste **desktop Chromium uniquement** ;
  les specs mobiles couvrent navigation, débordement, modales, tap/drag, rotation, locales.

### 3.3 DoD de la phase 0

- [x] `typecheck`, `test` (926/926), `build`, `check:jsx-literals` verts.
- [ ] Aucun débordement horizontal à 320/360/375/390/430/844 px.
- [ ] Toutes les modales utilisables clavier ouvert sur iPhone SE.
- [x] Cibles ≥ 44 px partout, sauf intersections (≥ 24 px garanti et documenté dans `README.md`).
- [ ] E2E desktop + mobile verts ; captures validées (W-12/W-13, à exécuter en CI).
- [ ] Aucune régression desktop.

> Le plan de validation manuelle sur appareils réels (matrice, cas M-01 → M-43, preuves et
> journal d'exécution) est maintenu dans [`docs/mobile-test-plan.md`](./mobile-test-plan.md).
>
> Le détail des constats F1–F18 et des extraits de code se trouve dans le plan archivé
> `docs/old/responsive-mobile-chrome-safari-plan.md`, et l'annexe A ci-dessous en donne la
> trace condensée.

---

## 4. Phase 1 — Socle partagé et moteur Rust MIT

**Objectif :** assainir les licences, extraire le cœur et le design sans régression web, et
vendoriser `packages/rust-engine` (validé en Rust natif et en WebAssembly sur le web).

**Porte G1 :** l'app web est iso-fonctionnelle sur les modes existants, le mode `rust` (WASM
Worker + fallback auto) fonctionne de bout en bout, `perft(5)` et les tests de contrat UCI
sont verts, le bundle JS initial varie de moins de 5 % et les ~900+ tests TS restent verts.

### 4.1 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| C-00 | Licence & hygiène moteur | Poser `LICENSE` racine ; réécrire `opponent-level.ts` en clean-room (sans `Skill::pick_best`) | `LICENSE` présent, zéro dérivation GPL dans `src/`, tests verts | ⬜ |
| C-01 | Workspaces Bun | Racine workspaces, `packages/*`, `apps/*` (l'app peut rester à la racine jusqu'à C-15) | `bun install` reproductible, scripts inchangés | ⬜ |
| C-02 | Extraire `packages/core` | Règles, PGN, horloges, revue, game modes, i18n, parties pures du moteur, providers distants | Imports mis à jour, tests verts | ⬜ |
| C-03 | Port stockage | `KeyValueStorage`, adaptateur `localStorage`, migration des contextes et réglages | Aucun `localStorage` hors adaptateur | ⬜ |
| C-04 | Port feedback | `FeedbackService`, adaptateur Web Audio | Aucun `AudioContext` hors adaptateur | ⬜ |
| C-05 | Port export | `FileExporter`, adaptateur navigateur | `usePgnExport` sans `Blob`/`document` | ⬜ |
| C-06 | Port UCI & historique | `UciTransport`, `WebWorkerUciTransport`, envoi `position fen <init> moves ...`, capacités par plateforme | Mêmes résultats UCI, répétitions prises en compte, contrats verts | ⬜ |
| C-07 | Découpler les hooks | Supprimer `window`/`document`/`localStorage` directs ; injecter les ports | Cœur testable en Node pur | ⬜ |
| C-08 | Géométrie et machine de drag | `posToCoords`, `coordsToPos`, snapping, `getHandDrawnLinePath`, `getScissorCutPoints`, FSM de drag | Aucun type DOM/SVG dans la géométrie | ⬜ |
| C-09 | Tokens de design | Déplacer `BoardTheme`, `PieceTheme`, presets, capacités | Catalogue unique, tests de complétude | ⬜ |
| C-10 | Icônes déclaratives | Convertir `PieceIcon.tsx` en `IconScene` | Rendu web identique (captures) | ⬜ |
| C-11 | Renderers web | `IconScene`, `BoardScene` côté web | Aucun choix de thème dans les renderers | ⬜ |
| C-12 | Garde-fous | Étendre `module-boundaries.test.ts`, `check-jsx-literals`, tsconfig | Violations = CI rouge | ⬜ |
| C-13 | Tests de contrat | Suite commune transports/stockage/feedback/export | Même suite exécutable web et natif | ⬜ |
| C-14 | CI, couverture, Sonar | Chemins workspaces, job `cargo test`/`perft`/WASM, coverage, `sonar-project.properties` | CI verte, couverture conservée | ⬜ |
| C-16 | Vendoriser `packages/rust-engine` | Importer `co-tuong/engine` v0.8.2 (`6ce53dd`) + notice MIT, élaguer, appliquer les 8 correctifs §2.5.2, écrire `uci.rs` (`a1..i10`, `MultiPV`, `go nodes`, `OwnBook`) | `cargo clippy -D warnings`, `cargo test --release`, `perft(5)` + perft milieu/finale verts | ⬜ |
| C-17 | Intégrer `rust` sur Web & calibrer | Build WASM Worker, mode `rust` dans `settings.ts`, remplacement du fallback main-thread, presets/Elo par famille, notice MIT dans `LicenseModal`, match vs Fairy-Stockfish HCE | Contrat UCI vert en WASM, Elo réel mesuré et consigné, WASM ≤ 120 Ko brut | ⬜ |
| C-15 | Déplacer l'app web | `apps/web/` (PR finale dédiée, aucun changement fonctionnel) | Build et déploiement identiques | ⬜ |

### 4.2 Règles de migration

- **Une PR par port** ; le web reste fonctionnel après chacune.
- Les paquets exposent du TypeScript source (pas de build intermédiaire) : Vite et Metro
  consomment les sources via les workspaces.
- Les alias/`exports` sont configurés une seule fois ; éviter les imports relatifs traversant
  les paquets.
- Les shims de compatibilité temporaires (`src/modules/...` qui ré-exporte depuis
  `packages/core`) sont autorisés le temps d'une PR, puis supprimés.
- Ne pas déplacer l'app dans `apps/web` avant C-15 : cela évite de mêler un déplacement massif
  aux changements de logique.

### 4.3 Contrats à figer

```ts
// packages/test-support/uci-contract.ts
export function runUciTransportContract(factory: () => UciTransport) {
  // handshake : « uci » → « uciok »
  // « isready » → « readyok »
  // options : Hash, MultiPV, OwnBook (et Threads/UCI_Variant/Use NNUE si supportés)
  // « position fen <init> moves ... » → coups 1-indexés a1..i10 (dont rang 10, ex. b10c8)
  // « go depth N » et « go nodes N » → « info depth ... score cp|mate ... pv ... » puis « bestmove »
  // coup forcé unique → « info » valide + « bestmove » cohérent
  // mat forcé → « score mate ±K » en coups complets (pas en demi-coups)
  // « stop » → « bestmove » rapide ; double instance simultanée sans interférence
  // erreur d'initialisation → statut « error » + fallback ; dispose → plus aucun callback
}
```

La même suite doit passer sur `WebWorkerUciTransport` (Fairy-Stockfish WASM et Rust WASM en
phase 1), sur `NativeRustUciTransport` (Android et iOS en phase 2), puis sur
`AndroidSubprocessUciTransport` (Fairy-Stockfish en sous-processus sur Android en phase 3).

### 4.4 DoD de la phase 1

- [ ] `LICENSE` racine en place ; `opponent-level.ts` réécrit sans dérivation GPL.
- [ ] Aucune régression sur le web ; mode `rust` opérationnel (mode rapide + fallback auto) et notice MIT affichée dans `LicenseModal`.
- [ ] `packages/rust-engine` : 0 `unsafe`, correctifs §2.5.2 appliqués, `perft(5)` + perft milieu/finale verts, Elo calibré vs Fairy-Stockfish HCE.
- [ ] `packages/core` et `packages/design` sans dépendance DOM/React Native.
- [ ] Tests de contrat verts ; couverture conservée.
- [ ] Bundle web initial stable (WASM `rust` chargé à la demande) ; déploiement Cloudflare inchangé.
- [ ] `AGENTS.md` mis à jour (arborescence, commandes workspaces et Rust).

---

## 5. Phase 2 — MVP natif Android + iOS

**Objectif :** une application Expo autonome, hors-ligne, couvrant le parcours essentiel sur
Android et iOS grâce au moteur Rust MIT commun (`NativeRustUciTransport` en double instance :
bot + analyse), avec validation anticipée en `N-02` du sous-processus Fairy-Stockfish sur
Android, plus import/export PGN, thèmes et langues.

**Porte G2 :** partie complète et analyse locale hors-ligne (moteur Rust MIT) sur Android et
iOS réels, sans réseau ; smoke test `ProcessBuilder` (`libfairystockfish.so` aligné 16 Ko)
validé sur Android ; zéro artefact GPLv3 dans le build iOS.

### 5.1 Périmètre MVP

| Fonction | MVP (phase 2) | Parité (phase 3) |
|---|---|---|
| Plateau, pièces, sélection, coups légaux | ✅ | — |
| Tap-to-move et drag tactile | ✅ | — |
| Horloges et cadences | ✅ | — |
| Solo vs bot (moteur Rust MIT, difficultés calibrées) | ✅ | + Fairy-Stockfish HCE/NNUE sur Android |
| Analyse locale : évaluation, meilleur coup, PV | ✅ (Rust MIT) | MultiPV complet, graphe, flèches (+ FS Android) |
| Moteur Fairy-Stockfish en sous-processus UCI (Android, sans OEX) | Smoke en `N-02` | ✅ (HCE + NNUE téléchargeable) |
| Moteurs distants (ChessDB, API personnalisée) | ❌ | ✅ (mis en avant sur iOS pour l'analyse GM) |
| PGN import/export/partage | ✅ | Base de parties et recherche |
| 8 langues | ✅ | — |
| Thèmes : sous-ensemble | ✅ (3–4 thèmes) | Parité complète |
| Réglages moteur & modale licences | ✅ (Rust MIT + notice MIT) | Sélecteur complet par plateforme + GPLv3 Android (HTTPS) |
| Persistance | ✅ (MMKV) | Migration/export |
| Audio + haptique | ✅ | — |
| Revue de partie | ❌ | ✅ |
| Base de parties mémorables | ❌ | ✅ |
| Laboratoire, bot-vs-bot, difficulté personnalisée | ❌ | ✅ |

### 5.2 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| N-01 | Squelette Expo | Workspace `apps/mobile`, development build, EAS, Metro `watchFolders`, exclusion de `public/engine` sur iOS | App vide démarre sur Android et iOS ; bundle iOS sans fichier GPLv3 | ⬜ |
| N-02 | **Spike moteurs natifs** | (a) Compiler `packages/rust-engine` en JNI Android (16 Ko) + xcframework iOS, double instance simultanée ; (b) compiler `libfairystockfish.so` Android NDK (16 Ko) et valider `ProcessBuilder` UCI sur Android 10+ | `bestmove` + `stop` OK sur Rust (Android/iOS, 2 instances) et sur sous-processus FS (Android) ; NPS mesurés | ⬜ |
| N-03 | Transport natif Rust MIT | `NativeRustUciTransport` (`engineId` analyse + bot, threads dédiés, `catch_unwind`, `StopFlag`) | Suite de contrat UCI verte sur Android et iOS | ⬜ |
| N-04 | Plateau RNSVG | Grille, rivière, palais, coordonnées, thèmes | Rendu conforme aux captures web | ⬜ |
| N-05 | Pièces et calques | Pièces, sélection, derniers coups, échec, flèche PV | Interactions visibles et fluides | ⬜ |
| N-06 | Gestes | Tap, drag, snapping, seuils, second pointeur | Parité de comportement avec le web | ⬜ |
| N-07 | Câblage du cœur | Session, modes analyse/solo/local, horloges, presets bot `rust` | Partie complète contre le bot + barre d'éval active | ⬜ |
| N-08 | i18n et thèmes | Dictionnaires partagés, 3–4 thèmes, réglages | Changement de langue/thème persistant | ⬜ |
| N-09 | Stockage MMKV | Adaptateur `KeyValueStorage` | Préférences et partie restaurées | ⬜ |
| N-10 | Audio et haptique | `FeedbackService` natif | Sons et vibrations sur coup/échec | ⬜ |
| N-11 | PGN | Document picker, partage, presse-papiers | Import/export aller-retour | ⬜ |
| N-12 | Réglages moteur & licences | Écran local (hash, MultiPV, `OwnBook`), `LicenseModal` native (MIT) | Valeurs prises en compte par le moteur ; notice MIT visible | ⬜ |
| N-13 | E2E Maestro | Lancement, partie, undo, PGN, réglages, rotation | Scénarios verts sur émulateur/simulateur | ⬜ |
| N-14 | Performance et mémoire | Démarrage, frames, mémoire (2 instances Rust), batterie | Cibles §0.5 tenues ou écarts documentés | ⬜ |
| N-15 | Bêta interne | TestFlight interne + Play internal | 10 testeurs, retours consolidés | ⬜ |
| N-16 | Documentation | Commandes, architecture mobile, `AGENTS.md` | Docs à jour | ⬜ |

### 5.3 Porte technique du spike moteurs (N-02)

À l'issue du spike, décision explicite sur chacun des deux volets :

- **GO** : `NativeRustUciTransport` tient 2 instances simultanées sur Android et iOS avec NPS
  ≥ 1,5× Rust WASM, et `ProcessBuilder` exécute `libfairystockfish.so` (16 Ko) sur Android →
  poursuivre le plan nominal (MVP Rust MIT en phase 2, Fairy-Stockfish Android en phase 3).
- **GO conditionnel** : Rust FFI OK sur les deux plateformes mais friction sur `ProcessBuilder`
  Android (packaging `jniLibs`/SELinux/16 Ko) → livrer le MVP Android+iOS sur Rust MIT sans
  bloquer la phase 2, isoler le correctif Android `ProcessBuilder` en début de phase 3.
- **NO-GO** : blocage sur le pont natif Rust/Expo → ne pas poursuivre le portage UI à
  l'aveugle ; arbitrer entre correction du module Expo ou repli temporaire sur le worker WASM
  déjà livré en `C-17`.

Ce point de décision doit être consigné dans ce document (statut + date + mesures NPS/RAM).

### 5.4 DoD de la phase 2

- [ ] Installation et lancement sur Android et iOS réels (zéro artefact GPLv3 dans l'IPA iOS).
- [ ] Partie complète hors-ligne contre le bot (Rust MIT), avec analyse simultanée et reprise après mise en arrière-plan.
- [ ] Analyse locale Rust MIT : score cohérent, meilleur coup, PV, `MultiPV`.
- [ ] Smoke test Android `ProcessBuilder` (`libfairystockfish.so` aligné 16 Ko) consigné.
- [ ] PGN import/export, 8 langues, thèmes, audio/haptique, notice MIT.
- [ ] Maestro vert ; aucune erreur native bloquante.
- [ ] Mesures de démarrage, frames, mémoire et NPS consignées.

---

## 6. Phase 3 — Fairy-Stockfish Android, analyse cloud et parité

**Objectif :** industrialiser Fairy-Stockfish en sous-processus UCI + NNUE sur Android
(Variante A, sans OEX), intégrer ChessDB et l'API personnalisée sur Android et iOS (analyse
grand maître sur iOS), et atteindre la parité fonctionnelle avec le web.

**Porte G3 :** matrice de parité « must-have » à 100 % (compte tenu de la matrice moteurs
§0.3), benchmarks validés, mémoire stable sur appareils anciens.

### 6.1 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| P-01 | Fairy-Stockfish Android (Variante A, sans OEX) | `AndroidSubprocessUciTransport` (`ProcessBuilder` sur `libfairystockfish.so` aligné 16 Ko), 2 processus isolés, threads/hash, `stop`/`quit`, repli auto sur `rust` | Contrat UCI vert sur Android, aucune fuite de processus, bascule `rust` ↔ `fairy-*` fluide | ⬜ |
| P-02 | NNUE Android & sources GPLv3 | Téléchargement `xiangqi-c07e94a5c7cb.nnue`, vérification SHA-256, stockage, `Use NNUE`/`EvalFile`, `LicenseModal` Android (lien HTTPS archive sources Web+NDK) | Activation/désactivation sans crash ; sources NDK + `.nnue` téléchargeables et reproductibles | ⬜ |
| P-12 | ChessDB, API distante & UX iOS | Brancher `chessdb-provider` et `remote-api-provider` sur mobile, raccourci « Analyse GM (ChessDB) » sur iOS, repli hors-ligne sur `rust`, renfort optionnel d'`eval.rs` si requis après `C-17` | Analyse cloud fonctionnelle sur iOS/Android, dégradation hors-ligne sans erreur | ⬜ |
| P-03 | Analyse complète | MultiPV, graphe d'évaluation, flèches, bannière dynamique (moteur actif + Elo calibré) | Parité visuelle et fonctionnelle | ⬜ |
| P-04 | Revue de partie | Précision, coups, navigation (Rust MIT sur iOS, Fairy-Stockfish ou Rust sur Android, option ChessDB) | Parité avec le web | ⬜ |
| P-05 | Base de parties | Catalogue, recherche, import | Parité avec le web | ⬜ |
| P-06 | Laboratoire et modes avancés | Aides, bot-vs-bot, difficulté personnalisée par famille de moteur | Parité avec le web | ⬜ |
| P-07 | Parité des thèmes | Tous les thèmes + capacités par plateforme | Aucun thème à moitié rendu | ⬜ |
| P-08 | Accessibilité native | VoiceOver/TalkBack, tailles, contraste | Parcours principaux annoncés | ⬜ |
| P-09 | Mémoire et arrière-plan | Jetsam iOS (2 instances Rust), arrêt/reprise sous-processus Android + NNUE, rotation, appels | 30 min de session sans crash ni processus orphelin | ⬜ |
| P-10 | Benchmarks | NPS Rust natif vs Rust WASM, NPS FS Android vs FS WASM, démarrage, frames, batterie | Écarts documentés | ⬜ |
| P-11 | Recette de parité | Matrice + captures + scénarios + audit bundle iOS | Sign-off produit | ⬜ |

### 6.2 Matrice de parité « must-have »

Doit être à 100 % avant la phase 4 :

- plateau, coups légaux, échec/échec et mat, pat (= défaite), répétitions `长将`/`长捉`, nulle ;
- horloges et cadences ;
- solo vs bot (toutes difficultés, presets calibrés par famille de moteur) ;
- analyse : score, meilleur coup, PV, MultiPV (locale hors-ligne partout + ChessDB/API distante) ;
- sur Android : sélecteur `rust` / `fairy-hce` / `fairy-nnue` / `chessdb` / `custom-api` (sans OEX) et offre de sources GPLv3 ;
- sur iOS : `rust` par défaut hors-ligne + `chessdb` / `custom-api` en ligne, zéro artefact GPLv3 ;
- PGN import/export ;
- 8 langues ;
- thèmes et coordonnées ;
- réglages, modale licences adaptée à la plateforme et persistance ;
- audio et haptique ;
- revue de partie ;
- base de parties ;
- laboratoire et bot-vs-bot.

### 6.3 Cibles techniques

| Mesure | Cible | Méthode |
|---|---|---|
| NPS natif vs WASM (à moteur identique) | ≥ 1,5× sur le même appareil | Benchmark à profondeur fixe, 5 runs (`rust` iOS/Android vs WASM ; FS Android vs WASM) |
| Démarrage à froid | < 2,5 s (milieu de gamme) | Mesure instrumentée |
| Latence tactile | p95 < 50 ms | Traces de gestes |
| Mémoire pic | < 200 Mo (`rust`), < 250 Mo (FS HCE Android), < 400 Mo (FS NNUE Android) | Profileur, iPhone ancien & Android 3–4 Go |
| Taille de téléchargement | < 60 Mo iOS, < 80 Mo Android hors NNUE | Build release |
| Crash-free | ≥ 99,5 % | Monitoring |

Les cibles sont à recalibrer après N-14.

### 6.4 DoD de la phase 3

- [ ] Matrice must-have à 100 %.
- [ ] Fairy-Stockfish sous-processus + NNUE optionnel fonctionnels et conformes sur Android (sans OEX).
- [ ] ChessDB et API personnalisée fonctionnels sur Android et iOS, avec repli hors-ligne propre sur `rust`.
- [ ] Aucun crash, aucune fuite mémoire ni processus UCI orphelin sur la matrice d'appareils.
- [ ] Benchmarks, étalonnage Elo et captures consignés.
- [ ] Accessibilité native validée sur les parcours principaux.

---

## 7. Phase 4 — Stores, conformité et exploitation

**Objectif :** publier et maintenir les applications sur l'App Store et Google Play.

**Porte G4 :** approbation des deux stores, déploiement progressif, monitoring actif.

### 7.1 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| R-01 | Comptes, identifiants, signature | Apple Developer, Play Console, bundle IDs, EAS Submit | Builds signés reproductibles | ⬜ |
| R-02 | Confidentialité et conformité | Privacy manifest, data safety, export compliance, âge | Fiches conformes, aucun rejet | ⬜ |
| R-03 | Conformité licences & sources | Archive sources GPLv3 Web+Android (NDK + `.nnue`) en HTTPS, notices MIT partout, vérification IPA iOS sans GPLv3 | Garde-fous §7.2 validés sur les 3 plateformes | ⬜ |
| R-04 | Fiches store | Captures, descriptions (honnêtes sur les moteurs embarqués par OS), mots-clés, vidéo | Fiches complètes et localisées | ⬜ |
| R-05 | Bêta externe | TestFlight public / Play closed testing | 50+ testeurs, crash-free stable | ⬜ |
| R-06 | Déploiement progressif | Staged rollout, plan de rollback | Rollback testé | ⬜ |
| R-07 | Mises à jour | `expo-updates` (JS) vs release native | Procédure documentée | ⬜ |
| R-08 | Monitoring | Crashs, performances, retours | Tableau de bord + alertes | ⬜ |
| R-09 | Documentation de release | Runbook, versioning, support | Runbook validé | ⬜ |

### 7.2 Points de conformité

- **Android — Fairy-Stockfish GPLv3 (Variante A, sans OEX)** :
  - exécutable séparé (`nativeLibraryDir/libfairystockfish.so`, `extractNativeLibs="true"`),
    lancé par `ProcessBuilder` et piloté uniquement en UCI texte standard sur `stdin`/`stdout`
    (aucun lien statique/dynamique JNI avec le code applicatif) ;
  - moteur Fairy-Stockfish non modifié (ou modifications strictement publiées en GPLv3) et
    jamais conditionné à un achat intégré ;
  - autonomie réelle de l'application grâce au sélecteur fonctionnel entre `rust` (MIT),
    `fairy-hce`/`fairy-nnue` (GPLv3), `chessdb` et `custom-api` ;
  - extension de `scripts/package-engine-source.sh` pour inclure le commit C++ exact,
    `COPYING.txt`, `xiangqi-c07e94a5c7cb.nnue` et les scripts/flags NDK de compilation de
    `libfairystockfish.so`, exposée dans `LicenseModal` via une URL HTTPS pérenne (Cloudflare
    Pages / GitHub Release, conforme GPLv3 §6(d) sans alourdir l'APK de ~5 Mo).
- **Toutes plateformes — Moteur Rust MIT (`packages/rust-engine`) et hygiène code propre** :
  - conserver `LICENSE` et l'avis de copyright MIT (`Trần Bảo Cường`) dans
    `packages/rust-engine` et dans `LicenseModal` sur Web, Android et iOS ;
  - conserver `LICENSE` du projet à la racine et maintenir zéro code dérivé GPL dans
    `packages/core`, `packages/design` et `apps/mobile` (`opponent-level.ts` nettoyé en `C-00`).
- **iOS — Zéro GPLv3** :
  - aucun binaire Fairy-Stockfish, aucun réseau `.nnue` GPLv3, aucune archive
    `fairy-stockfish-nnue-src.zip` et aucune mention de GPLv3 embarqué dans `LicenseModal` iOS ;
  - vérification automatisée en CI sur le bundle/IPA produit.
- **Règle Apple 4.2** : l'app apporte une fonctionnalité native réelle (moteur Rust natif
  hors-ligne, analyse cloud ChessDB, haptique, partage, performance) sans WebView.
- **Android 16 Ko** : compiler toutes les bibliothèques et exécutables natifs (crate Rust JNI
  et `libfairystockfish.so`) avec un alignement de page de 16 Ko (`-Wl,-z,max-page-size=16384`)
  et vérifier l'alignement ELF en CI.
- **Manifeste de confidentialité iOS** : déclarer les APIs sensibles utilisées (stockage, etc.)
  et documenter les requêtes réseau optionnelles vers `chessdb.cn` / endpoint utilisateur.
- **Export compliance** : chiffrement standard (HTTPS) généralement exempté ; documenter.
- **Taille de l'app** : NNUE hors bundle par défaut sur Android ; absent sur iOS.

### 7.3 DoD de la phase 4

- [ ] Applications approuvées et publiées.
- [ ] Crash-free ≥ 99,5 % sur 7 jours.
- [ ] Conformité licences validée (offre de sources GPLv3 Web/Android vérifiée par recompilation, notice MIT partout, IPA iOS vierge de GPLv3) et confidentialité validée.
- [ ] Runbook de release et rollback testé.
- [ ] Rétrospective et mise à jour de cette feuille de route.

---

## 8. Tests et CI transverses

### 8.1 Pyramide

| Niveau | Outil | Périmètre | Bloquant ? |
|---|---|---|---|
| Unitaire cœur | Vitest (Node) | Règles, PGN, moteur logique, i18n, design | ✅ |
| Moteur Rust MIT | `cargo test` + `clippy` + `perft` | Règles, `perft(5)`, SEE, répétitions `长将`/`长捉`, `MultiPV`, `uci.rs` | ✅ |
| Contrat | Vitest | `UciTransport` (FS WASM, Rust WASM, Rust natif, FS sous-processus Android), stockage, feedback, export | ✅ |
| Hygiène licences & binaires | Scripts CI | Zéro artefact GPLv3 dans le bundle iOS ; alignement ELF 16 Ko Android ; présence notices MIT/GPLv3 | ✅ |
| Intégration web | Vitest (happy-dom) | Hooks et composants | ✅ |
| E2E web desktop | Playwright Chromium | Parcours complets, moteur | ✅ |
| E2E web mobile | Playwright Pixel 7 + iPhone 14 (WebKit) | Navigation, layout, tactile, modales | ✅ |
| E2E natif | Maestro | Parcours critiques Android/iOS | ✅ |
| Visuel web | Playwright screenshots | Thèmes, portrait/paysage | ✅ (seuil 1 %) |
| Visuel natif | Captures Maestro | Écrans clés | ⚠️ informatif au début |
| Performance web | Lighthouse CI | Mobile, Slow 4G | ⚠️ informatif puis bloquant |
| Performance native | Benchmarks internes | Démarrage, frames, NPS, mémoire | ⚠️ porte G3 |
| Accessibilité | axe (web), VoiceOver/TalkBack | Parcours principaux | ⚠️ phase 3 |

### 8.2 Spécificités

- **Ne pas dupliquer `engine-analysis.spec.ts`** sur mobile : le protocole UCI ne dépend pas
  du viewport et les assertions de timing sont fragiles. Le moteur reste testé sur desktop
  Chromium ; le mobile teste l'UI et le tactile.
- **Playwright WebKit ≠ Safari iOS réel** : garder une passe manuelle sur appareil pour la
  mémoire, l'audio et le WASM.
- **Maestro plutôt que Detox** pour démarrer : plus simple, YAML, cross-platform, suffisant
  pour des parcours.
- **Tests de contrat exécutés sur tous les transports** : `WebWorkerUciTransport` (Fairy-Stockfish
  WASM et Rust WASM) en CI dès la phase 1, `NativeRustUciTransport` sur émulateur/simulateur en
  phase 2, et `AndroidSubprocessUciTransport` sur Android en phase 3.
- **Parité des icônes** : hash des scènes vectorielles identique dans les deux bundles ;
  captures comparées avec tolérance de police.

### 8.3 CI

| Workflow | Contenu | Remarque |
|---|---|---|
| `ci.yml` (actuel) | Checks, tests unitaires, E2E desktop, Sonar, déploiement | À étendre avec les projets mobiles |
| `ci-web.yml` (phase 1) | Workspaces, `packages/rust-engine` (`fmt`, `clippy`, `test`, `perft(5)`, WASM), web, Playwright desktop + mobile | Peut rester dans `ci.yml` |
| `ci-mobile.yml` (phase 2–3) | Typecheck, tests, builds Rust JNI + `libfairystockfish.so` (check ELF 16 Ko), build Android, Maestro | iOS via EAS Build (avec check anti-GPLv3 sur l'IPA) |
| Release mobile | EAS Build/Submit, publication archive sources GPLv3, staged rollout | Secrets et signing gérés hors dépôt |

- Installer WebKit en plus de Chromium : `bunx playwright install --with-deps chromium webkit`.
- Les documents `docs/**` restent hors CI (`paths-ignore` déjà en place).
- Conserver les garde-fous existants : Gitleaks, OSV, `check:jsx-literals`, Sonar.

### 8.4 Matrice d'appareils

| Appareil | Usage |
|---|---|
| iPhone SE 2/3 (375×667) | Plus petit écran iOS, clavier, modales |
| iPhone 14/15 | Encoche, barre gestuelle, audio, moteur |
| Pixel 6a/7 | Chrome Android, moteur, 16 Ko |
| iPad (820×1180) | Layout tablette natif et web |
| Desktop 1280×800 | Non-régression |
| Appareil Android 3–4 Go | Mémoire moteur, performance |

---

## 9. Risques et parades

| Risque | Probabilité | Impact | Parade | Déclencheur |
|---|---|---|---|---|
| Ponts moteurs natifs plus complexes que prévu (Rust FFI / `ProcessBuilder` Android) | Moyenne | Élevé | Validation `uci.rs` en WASM dès `C-17` ; spike `N-02` timeboxé avec GO/NO-GO ; repli Android sur `rust` si `ProcessBuilder` glisse | Pas de `bestmove` stable en 2 semaines |
| Contestation de la « simple agrégation » (GPLv3 §5) sur Android Variante A | Faible | Élevé | Respect strict des garde-fous §7.2 (exécutable UCI séparé, stdin/stdout pur, sources complètes en HTTPS, app autonome sur `rust`, zéro paywall moteur) ; repli immédiat possible en retirant `libfairystockfish.so` sans casser l'app | Signalement ayant droit ou avis juridique défavorable |
| Contamination accidentelle de l'IPA iOS par un artefact GPLv3 | Faible | Élevé | `public/engine` confiné à `apps/web`, NDK limité à Android, `opponent-level.ts` nettoyé (`C-00`), contrôle CI bloquant sur le bundle iOS | Fichier FS/`.nnue`/GPL détecté dans l'IPA |
| Plafond de force de `co-tuong/engine` sur iOS (~1650–1900 Elo initial) | Moyenne | Faible–moyen | Étalonnage réel en `C-17`, Elo affiché honnête, ChessDB/API distante mis en avant pour l'analyse GM (`P-12`), enrichissement ciblé d'`eval.rs` (+150–250 Elo) si besoin | Retours bêta iOS sur le niveau max hors-ligne |
| Bug résiduel dans le crate Rust vendorisé (CI amont inactive) | Faible–moyenne | Moyen | Application intégrale des 8 correctifs §2.5.2, `perft(5)` + positions milieu/finale en CI, match de validation contre Fairy-Stockfish HCE | Divergence de légalité ou score aberrant en `C-16`/`C-17` |
| Dérive entre UI web et native | Élevée | Moyen | Cœur et design partagés, tests de contrat, matrice de parité, captures | 2 bugs identiques non corrigés ensemble |
| Mémoire mobile (NNUE sur Android 3–4 Go ; double instance sur iOS ancien) | Moyenne | Moyen–élevé | Sur iOS : `rust` léger (~24 Mo pour 2 instances) + purge TT sur memory warning ; sur Android : HCE par défaut avant téléchargement NNUE, hash borné, arrêt des sous-processus en arrière-plan | Crash ou kill OS lors de `N-14`/`P-09` |
| Complexité du monorepo / outillage (Bun + Cargo + NDK + Expo) | Moyenne | Moyen | Migration par PR, shims temporaires, artefacts WASM/natifs scriptés et reproductibles, CI ajustée à chaque étape | Build web instable après C-01/C-15 |
| Coût CI iOS | Élevée | Moyen | Logique `rust-engine` testée sous Linux, EAS Build cloud, tests iOS limités aux nuits/releases | Facture macOS en hausse |
| Scope creep du MVP | Élevée | Moyen | Périmètre §5.1 verrouillé (Rust MIT seul en MVP, FS Android et ChessDB en phase 3), pas d'OEX | Nouvelle fonction demandée en phase 2 |
| Divergence React 18/19 | Moyenne | Faible–moyen | Cœur sans API React spécifique, tests dans les deux apps, alignement en phase 1 | Peer dependency conflict |
| Refus store (4.2, confidentialité, alignement 16 Ko Play) | Faible | Élevé | Fonctionnalités natives réelles, manifeste de confidentialité, vérification ELF 16 Ko en CI | Rejet d'une build |
| Équipe/capacité | Moyenne | Élevé | Jalons GO/NO-GO, périmètre réduit possible, pas de parallélisation | Retard > 3 semaines |

---

## 10. Journal des décisions

| ID | Décision | Statut | Date | Note |
|---|---|---|---|---|
| D0 | Stratégie licences & moteurs : Android Variante A (Fairy-Stockfish en exécutable UCI séparé via `ProcessBuilder` + sources GPLv3 en HTTPS, **sans OEX**) ; zéro GPLv3 sur iOS ; licence propre à la racine (`C-00`) | ✅ Accepté | 2026-11-18 | §0.3, §7.2 |
| D1 | Web responsive avant le natif | ✅ Accepté | 2026-11-17 | Phase 0 |
| D2 | Deux applications + cœur partagé | ✅ Accepté | 2026-11-17 | Option C |
| D3 | React Native/Expo pour Android + iOS | ✅ Accepté | 2026-11-17 | Pas de Kotlin/Swift séparés |
| D4 | Pas de Capacitor comme cible finale | ✅ Accepté | 2026-11-17 | Repli possible seulement si report |
| D5 | `react-native-svg` d'abord, Skia sur seuil de profilage | ✅ Accepté | 2026-11-17 | Porte en phase 2 |
| D6 | Expo Modules API plutôt que JSI brut | ✅ Accepté | 2026-11-17 | UCI basse fréquence (Rust FFI et `ProcessBuilder`) |
| D7 | Défauts moteurs par plateforme : `rust` par défaut sur iOS ; `rust` en MVP puis Fairy-Stockfish HCE → NNUE téléchargeable sur Android ; `fairy-hce` + `fairy-nnue` + `rust` (rapide/fallback) sur Web | ✅ Révisé | 2026-11-18 | Remplace « HCE partout + NNUE optionnel » |
| D8 | Moteur Playwright desktop-only | ✅ Accepté | 2026-11-17 | E2E mobile ciblé |
| D9 | Alignement des versions React web/natif | ⬜ À décider | — | Phase 1 |
| D10 | iOS minimum 16.4 pour les deux apps | ⬜ À décider | — | Cohérence avec Tailwind 4 |
| D11 | Architecture d'information mobile (accordéons vs onglets) | ⬜ À décider | — | Phase 0/2 |
| D12 | PWA installable | ⬜ Reporté | — | Après G4 |
| D13 | Monitoring (Sentry ou équivalent) | ⬜ À décider | — | Phase 4, opt-in |
| D14 | Identifiants et marque des apps | ⬜ À décider | — | Phase 2 |
| D15 | Vendoriser `tranbaocuongwp-wq/co-tuong` (`engine/` v0.8.2, `6ce53dd`, MIT) dans `packages/rust-engine` sur Web/Android/iOS, avec correctifs §2.5.2 et façade UCI 1-indexée ; écarter `atopx/chessai` (dérivé `xqwlight` GPL-2.0) et `hezhaoyun/xiangqi_rust` | ✅ Accepté | 2026-11-18 | §2.5.2, `C-16`, `C-17` |
| D16 | Intégrer ChessDB et API personnalisée sur mobile et mettre ChessDB en avant sur iOS pour l'analyse de niveau grand maître (repli hors-ligne sur `rust`) | ✅ Accepté | 2026-11-18 | §0.3, `P-12` |

---

## 11. Annexes

### Annexe A — Audit mobile web condensé (F1–F18)

Détail complet et extraits de code : `docs/old/responsive-mobile-chrome-safari-plan.md`.

| ID | Sévérité | Constat | Traité par |
|---|---|---|---|
| F1 | 🔴 | Cibles tactiles du plateau ≈ 28 px à 375 px | W-05 |
| F2 | 🔴 | Modales en `vh` clippées, `min-h-[460px]` | W-02, W-08 |
| F3 | 🔴 | Auto-zoom iOS sur champs < 16 px | W-07 |
| F4 | 🟠 | Plateau plus haut que l'écran en paysage | W-04 |
| F5 | 🟠 | Safe areas absentes | W-01 |
| F6 | 🟠 | Aides uniquement au survol | W-03, W-07 |
| F7 | 🟠 | Curseurs `appearance-none` sans pouce Safari | W-08 |
| F8 | 🟠 | Pas de verrou de scroll ni de piège de focus | W-02 |
| F9 | 🟠 | En-tête PGN trop chargé à 320–390 px | W-08 |
| F10 | 🟡 | Barre d'évaluation verticale coûteuse en largeur | W-04, W-07 |
| F11 | 🟡 | `min-h-screen` / `100vh` | W-02 |
| F12 | 🟡 | Threads/NNUE non adaptés au mobile | W-10 |
| F13 | 🟡 | `AudioContext` `interrupted` non repris | W-09 |
| F14 | 🟡 | Pas de `theme-color`, icône 180 px manquante | W-01 |
| F15 | 🟡 | Contrôles en `h-8` sous 44 px | W-07 |
| F16 | ⚪ | Callout iOS à l'appui long | W-06 |
| F17 | ⚪ | Polices Google externes / COEP | W-11 |
| F18 | ⚪ | Fermeture des popovers sur `mousedown` | W-07 |

### Annexe B — Correspondance avec les documents archivés

| Document archivé | Contenu conservé | Ce qui a changé |
|---|---|---|
| `responsive-mobile-chrome-safari-plan.md` | Audit F1–F18, chantiers A–H, extraits CSS/TSX, tests Playwright | Devient la phase 0 ; les statuts sont désormais suivis ici |
| `mobile-native-architecture-and-testing.md` | Audit de portabilité, comparatif d'options, ports, stratégie de tests | Skia reporté après profilage (D5) ; monorepo engagé en phase 1 (le document le jugeait prématuré) ; WebKit ajouté aux tests mobiles ; références de lignes et tailles de fichiers à considérer comme obsolètes |

`docs/architecture-improvement-plans.md` reste actif et complémentaire :

- point 2 (God objects) recoupe C-07/C-08 ;
- point 8 (polices locales) recoupe W-11 ;
- point 9 (persistance centralisée) recoupe C-03 ;
- point 12 (cache IndexedDB) est postérieur à la phase 4 ;
- point 14 (accessibilité) recoupe W-07 et P-08.

### Annexe C — Cartographie des fichiers

| Fichier / dossier actuel | Devient | Nature |
|---|---|---|
| `src/modules/xiangqi-core/` (hors hook) | `packages/core/xiangqi-core` | déplacement |
| `src/modules/pgn-parser/`, `pgn-export/pgn-export.ts` | `packages/core/pgn` | déplacement |
| `src/modules/game-database/`, `game-review/accuracy.ts`, `time-control/clock.ts` | `packages/core/...` | déplacement |
| `src/modules/engine/` (parties pures + `chessdb`/`remote-api`) | `packages/core/engine` | déplacement |
| `src/modules/engine/opponent-level.ts` | `packages/core/engine/opponent-level.ts` | réécriture clean-room (`C-00`) + déplacement |
| `src/modules/game-mode/` (fonctions pures) | `packages/core/game-mode` | déplacement |
| `src/modules/i18n/` (hors contextes) | `packages/core/i18n` | déplacement |
| `src/modules/board-ui/themes.ts` | `packages/design/themes.ts` | déplacement |
| Géométrie de `XiangqiBoard.tsx`, `BoardGrid.tsx`, `board-drawing.tsx` | `packages/design/geometry` | extraction |
| `src/modules/board-ui/PieceIcon.tsx` | `packages/design/icons` + renderers | conversion |
| `src/modules/board-ui/LicenseModal.tsx` | `apps/web/...` + équivalent `apps/mobile/...` | contenu filtré par plateforme (MIT partout ; GPLv3 Web + Android uniquement) |
| `src/modules/board-ui/` (composants) | `apps/web/modules/board-ui` | déplacement |
| `src/App.tsx`, `index.html`, `vite.config.ts`, `public/` | `apps/web/` | déplacement (C-15) |
| `public/engine/` (WASM Fairy-Stockfish + archive sources, + WASM `rust`) | `apps/web/public/engine` | déplacement (strictement exclu d'iOS) |
| `scripts/package-engine-source.sh` | `scripts/package-engine-source.sh` | extension sources + flags Android NDK (`P-02`/`R-03`) |
| — | `LICENSE` | nouveau (`C-00`, licence du code propre) |
| — | `packages/rust-engine/` | nouveau (`C-16`, `co-tuong/engine` v0.8.2 vendorisé MIT + `uci.rs`) |
| — | `apps/mobile/` | nouveau (Rust FFI Android/iOS + `ProcessBuilder` FS Android, sans OEX) |
| — | `packages/test-support/` | nouveau |

### Annexe D — Commandes

```bash
# Web (phase 0)
bun run dev -- --host 0.0.0.0
bun run typecheck
bun run test
bun run check:jsx-literals
bun run test:e2e
bun run test:e2e:mobile        # Pixel 7 + iPhone 14 (WebKit)
bun run test:e2e:visual        # captures de référence mobiles

# Moteur Rust MIT (phase 1 — packages/rust-engine)
cargo fmt --manifest-path packages/rust-engine/Cargo.toml --check
cargo clippy --manifest-path packages/rust-engine/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path packages/rust-engine/Cargo.toml --release
cargo test --manifest-path packages/rust-engine/Cargo.toml --release --test perft -- --ignored
wasm-pack build packages/rust-engine --target web --release

# Workspaces (phase 1)
bun install
bun --cwd apps/web run dev
bun --cwd packages/core run test

# Natif (phase 2–3)
bun --cwd apps/mobile run start
bun --cwd apps/mobile run android
bun --cwd apps/mobile run ios
bunx eas build --profile development
bunx maestro test .maestro/
```

### Annexe E — Historique du document

| Date | Changement |
|---|---|
| 2026-11-17 | Création de la feuille de route unique ; archivage des deux documents dans `docs/old/` ; décisions D1–D8 consignées |
| 2026-11-18 | Intégration de la stratégie licences et moteurs multi-plateforme (D0, D7 révisée, D15, D16) : Android en Variante A (Fairy-Stockfish en sous-processus UCI séparé + sources GPLv3 en HTTPS, **sans OEX**), zéro GPLv3 sur iOS, vendorisation de `tranbaocuongwp-wq/co-tuong` (`engine/` v0.8.2, MIT) dans `packages/rust-engine` sur Web/Android/iOS (défaut local iOS) avec checklist d'audit §2.5.2, mise en avant de ChessDB/API sur iOS, hygiène `LICENSE` + `opponent-level.ts` (`C-00`), mise à jour des phases 1–4, CI, risques et annexes |
