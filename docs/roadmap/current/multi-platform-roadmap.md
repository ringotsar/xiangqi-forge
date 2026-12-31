# Feuille de route — Web responsive et applications natives Android / iOS

> **Feuille de route multi-plateforme (web responsive et applications natives).** Dernière mise à jour : 2026-11-18 (base `main` `e8b581a` ;
> avancement `ADR-020`, `C-00`, `C-01`, `C-02` et durcissement E2E WebKit `W-12`).
>
> Ce document remplace et archive :
> - [`docs/roadmap/archive/responsive-mobile-chrome-safari-plan.md`](../archive/responsive-mobile-chrome-safari-plan.md) (plan responsive web, 2026-11-17) ;
> - [`docs/roadmap/archive/mobile-native-architecture-and-testing.md`](../archive/mobile-native-architecture-and-testing.md) (architecture native, 2026-11-16).
>
> Les documents archivés restent consultables pour l'historique et les détails ligne à ligne,
> mais **ne sont plus la référence d'exécution**. Toute évolution de ce plan se fait ici.
>
> Convention de statut : `⬜ Planifié` · `🔄 En cours` · `🟨 Code livré (validation E2E/appareil en attente)` · `✅ Livré`.
> Les tableaux de phase constituent le backlog de ce chantier : pas de liste parallèle.

---

## 0. Décision structurante

**Priorité validée : web mobile, puis Android natif.** Safari sur iPhone/iPad reste une cible web obligatoire. L'application iOS est une option, pas un engagement : aucun travail, compte Apple, test natif ni accord App Store n'est requis pour livrer Android. Les sections techniques iOS décrivent ce qui s'appliquera uniquement si cette option est activée.

**Comment lire les jalons :** G0 = site mobile validé ; G1 = socle partagé validé ; G2 = première version Android jouable ; G3 = extensions validées ; G4 = publication. Une porte est une vérification avant de poursuivre. Un *spike* est un essai technique court, dont le code peut être jeté.

### 0.1 Quatre cibles engagées, une cible optionnelle

| Cible | Application | Base technique |
|---|---|---|
| Desktop (Chrome, Safari, Firefox, Edge) | `apps/web` | React DOM + Tailwind + SVG |
| Chrome mobile (Android) | `apps/web` | idem, responsive |
| Safari mobile (iOS/iPadOS) | `apps/web` | idem, responsive |
| Android natif | `apps/mobile` | Expo / React Native |
| iOS natif (option) | `apps/mobile` | Expo / React Native |

Le web couvre trois cibles avec une seule application ; React Native couvre Android et permet un portage iOS ultérieur avec la même base. Le cœur métier, le moteur logique, les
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

### 0.3 Stratégie licences et moteurs (`ADR-000`, `ADR-007`, `ADR-015`, `ADR-016`)

Le code applicatif original de Xiangqi Forge reste **propriétaire** (`ADR-019`), avec notice
[`LICENSE`](../../../LICENSE) à la racine et métadonnée `UNLICENSED`. Les moteurs et autres
composants tiers conservent leurs propres licences ; ils ne sont pas relicenciés par cette notice.
La stratégie vise publication fermée sur les stores, conformité GPLv3 et fonctionnement
100 % hors-ligne, sous réserve de la revue qualifiée de distribution (§7.2) :

1. **Moteur Rust MIT commun (`packages/rust-engine`) embarqué partout** — vendorisation du
   crate `engine/` de `tranbaocuongwp-wq/co-tuong` (v0.8.2, commit `6ce53dd`, licence MIT,
   0 `unsafe`, 0 dépendance externe), exposé derrière une façade UCI unifiée :
   - **iOS** : **moteur local par défaut** (deux instances natives indépendantes : analyse + bot) ;
   - **Android** : alternative locale intégrée et filet de sécurité immédiat ;
   - **Web** : compilé en WebAssembly (~70–120 Ko brut) dans un Web Worker comme mode rapide
     et comme repli non bloquant du worker Fairy-Stockfish (échec de chargement ou dépassement
     de `OPPONENT_ENGINE_LOAD_TIMEOUT_MS`). `fallback-evaluator.ts` (TS pur, thread principal,
     sans WASM) reste le dernier recours si le worker Rust ne démarre pas à son tour ou si
     `Worker`/WASM est indisponible : la chaîne de repli local est `fairy-stockfish` → `rust`
     (WASM) → évaluateur TS (décision `ADR-021`, §2.5.1).
2. **Android — Variante A (sans OEX)** : Fairy-Stockfish (GPLv3) est embarqué en tant
   qu'**exécutable UCI séparé** (`nativeLibraryDir/libfairystockfish.so`, aligné 16 Ko), lancé
   via `ProcessBuilder` et piloté exclusivement par flux texte UCI standard (`stdin`/`stdout`).
   Aucune intégration OEX n'est prévue. Les sources complètes correspondantes (code C++,
   réseau `xiangqi-c07e94a5c7cb.nnue`, scripts et flags de compilation NDK) sont fournies via
   `LicenseModal`, sur le modèle déjà en place pour le Web. Cette approche repose sur la clause
   de « simple agrégation » (GPLv3 §5, zone grise encadrée par les garde-fous §7.2), renforcée
   par l'autonomie complète de l'app sur le moteur Rust MIT et les fournisseurs distants.
3. **iOS — zéro GPLv3** : aucun binaire Fairy-Stockfish, aucun fichier `.nnue` GPLv3 ni aucune
   archive GPLv3 n'entre dans l'IPA. Pour l'analyse de niveau grand maître, l'interface peut proposer en option les fournisseurs distants déjà existants (**ChessDB** et **API personnalisée**), avec
   bascule transparente vers le moteur Rust MIT hors-ligne.

| Mode (`EngineMode`) | Licence | Web (`apps/web`) | Android (`apps/mobile`, Variante A) | iOS (`apps/mobile`) |
|---|---|---|---|---|
| `rust` (`co-tuong/engine`) | MIT | ✅ Mode rapide + repli du worker Fairy-Stockfish (WASM Worker) ; indicateurs de réflexion/horloge en **orange** quand il calcule (§2.5.1) | ✅ Embarqué (natif FFI, alternative + secours) | ✅ **Défaut local** (natif FFI, bot + analyse) |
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
5. **Client-only pour la v1, sans backend propriétaire.** Aucun serveur à opérer pendant les
   phases 0–4, aucune bibliothèque d'état, aucun routeur web (règles `AGENTS.md`). Le jeu et
   l'analyse locale fonctionnent 100 % hors-ligne ; `chessdb` et `custom-api` restent des appels
   clients optionnels. **L'ouverture ultérieure à des services serveur** (comptes — éventuellement
   obligatoires —, fonctions payantes, bases de données utilisateur et bases de problèmes) n'est
   pas exclue : elle exige une décision dédiée (`ADR-018`, §10) et un chantier propre, décrit dans
   [`server-features-and-accounts.md`](../deferred/server-features-and-accounts.md).
6. **Tout changement a un test.** Les règles et le cœur : Vitest. Le moteur Rust : `cargo test`
   et `perft`. Le web : Playwright. Le natif : Maestro + tests de contrat. Aucun test existant
   affaibli.

### 0.5 Critères de succès

| Domaine | Objectif mesurable |
|---|---|
| Web responsive | Aucun débordement horizontal de 320 à 430 px ; Lighthouse mobile ≥ 85 (perf) et ≥ 95 (a11y) ; E2E mobile vert |
| Cœur & moteur Rust | 100 % des règles/PGN/i18n/moteur logique dans `packages/core` ; `perft(5) = 133 312 995` et contrat UCI verts sur `packages/rust-engine` ; chaîne de repli local `fairy-stockfish` → `rust` → évaluateur TS testée (`ADR-021`) ; ~900+ tests TS verts ; bundle web initial stable (±5 %) |
| MVP natif | Partie complète hors-ligne contre le bot (moteur Rust MIT, 2 instances analyse + bot) sur Android ; démarrage à froid < 2,5 s sur milieu de gamme ; latence tactile p95 < 50 ms |
| Parité | 100 % de la matrice « must-have » ; ChessDB/API distante sur Android ; Fairy-Stockfish UCI + NNUE uniquement si l’intégration est validée ; NPS mesuré à titre comparatif |
| Conformité & stores | 0 artefact GPLv3 dans l'IPA iOS ; offre de sources GPLv3 complète sur Web et Android ; notice MIT partout ; publication Google Play approuvée, crash-free ≥ 99,5 % |

### 0.6 État actuel

- ✅ Audit web mobile et plan détaillé (archivés, repris en phase 0).
- ✅ Audit de portabilité et comparatif d'options (archivé, repris en phase 1).
- ✅ Arbitrage licences/moteurs (`ADR-000`, `ADR-007`, `ADR-015`, `ADR-016`) et audit du code source de [`co-tuong/engine`](https://github.com/tranbaocuongwp-wq/co-tuong/tree/6ce53dd/engine) v0.8.2 (§2.5.2).
- 🟨 Phase 0 web responsive : socle technique `W-01`–`W-12` livré et CI E2E standard verte sur `main` (`44332793279`, PR #53), mais un essai sur Chrome Android (Galaxy S26) a mis en évidence trois défauts structurels d'ergonomie (`WA-UX-003`–`WA-UX-005`) traités en priorité avant `W-13`, `G0-Android` et `C-03` via la décision **`ADR-011`** et les tâches **`W-15` à `W-18`** ([note de cadrage](../../explanation/mobile-web-ux-remediation-strategy.md)) : page d'accueil sans scroll (mobile & desktop), écran `setup` sans échiquier et sans scroll (`humanVsBot`, `humanVsHumanLocal`, `lab`), et shell `board` `100dvh` zéro scroll dans tous les modes (inspiré de *Xiangqi One*). Porte `G0` découpée en `G0-Auto` / `G0-Android` / `G0-Safari` (`ADR-020`) ; `G0-Safari` reste **bloqué / non exécuté** faute d'iPhone physique.
- ✅ `C-00` livré : notice propriétaire racine (`ADR-019`), sélection de coups indépendante (Boltzmann / Gumbel-max), [règle de provenance](../../reference/provenance.md), libellés dans les 8 langues et matrice CI standard verte sur `main` (`44332793279`). Ne vaut pas avis juridique de conformité de release (§7.2 / `R-03`).
- ✅ `C-01` + `C-02` livrés : workspaces Bun (`packages/*`, `apps/*`) et extraction de `packages/core` (`@xiangqi-forge/core`, 10 sous-chemins TypeScript source, `tsconfig.json` sans `DOM`, unification matérielle `PIECE_CENTIPAWN_VALUES`/`PIECE_MATERIAL_VALUES`, aides d'analyse déclaratives, codes d'explication structurés dans `game-review`, sous-catalogues i18n différés portables Vite/Metro, `GameCatalog` pur avec `memorable-games-data.ts` confiné côté web, garde-fous AST `module-boundaries.test.ts`, couverture et Sonar étendus ; 1 055 tests / 69 fichiers verts, bundle JS +0,15 %, CSS identique).
- ⏸️ **Pause du chantier mobile/responsive** : priorité à la [refonte des paramètres (`PREF-01` à `PREF-08`)](./refonte-parametres.md). `W-15` à `W-17` restent le socle. Après stabilisation, reprendre les vérifications `W-18`, produire et relire les baselines `W-13`, puis mener le retest Galaxy S26 / `G0-Android`. Les sous-portes de `G0` et les conditions de reprise de `C-03+` restent régies par `ADR-020`.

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
│   ├── architecture/         # architecture existante (CI/CD, etc.)
│   ├── analyses/             # audits et analyses techniques
│   ├── roadmap/
│   │   ├── current/          # multi-platform-roadmap.md ← ce document
│   │   ├── deferred/         # chantiers ajournés (motifs, améliorations d'architecture)
│   │   └── archive/          # anciens plans remplacés
│   └── test-plans/           # plans et protocoles de test
├── LICENSE                   # licence du code propre Xiangqi Forge (C-00)
└── package.json              # workspaces Bun
```

### 1.2 Phases, efforts et portes

| Phase | Objectif | Effort* | Porte de sortie |
|---|---|---|---|
| **0. Web responsive** | Rendre les trois cibles navigateur solides | 2–3 sem. | **G0** : DoD responsive + E2E mobile vert |
| **1. Socle partagé & Rust MIT** | Essai Android `N-02` dès G0, puis extraction progressive du code partagé et validation moteur | À réestimer | **G1** : web sans régression, contrats du code partagé vert et essai Android documenté |
| **2. Première version Android** | Partie hors-ligne, reprise, analyse locale ; bêta Play | À réestimer | **G2** : parcours validé sur Android réel, moteur Rust MIT seul |
| **3. Extensions** | Analyse distante, revue, base ; Fairy-Stockfish Android conditionnel | À réestimer | **G3** : périmètre retenu validé, indépendamment de G4 |
| **4. Publication** | Signature, conformité, bêta et publication Google Play | À réestimer | **G4** : sortie Android approuvée, suivi en place |

**Ordre : G0 → essai Android → G1 → G2 → G4.** Les extensions de G3 n'ont pas à précéder G4. Réestimer les délais après l'essai moteur et la première build distribuée. Les délais iOS ne font pas partie du calendrier Android.

### 1.3 Règles de séquencement

- **G0 (`ADR-020` — trois sous-portes explicites) :**
  - **`G0-Auto`** : run CI standard vert (checks, tests unitaires + couverture, `chromium-ui`, `chromium-engine`, `mobile-chrome`, `mobile-safari` — acquis sur `main` `e8b581a`, run `44332793279`, et durci contre la flakiness de défilement SVG WebKit) + captures de référence Linux relues (`W-13`, `visual-validation.yml` — encore à exécuter) ;
  - **`G0-Android`** : campagne manuelle Chrome sur téléphone Android réel ([plan Android](../../how-to/web-android-test-plan.md), dont retest `WA-UI-001`/`WA-UI-002`) — `NON EXÉCUTÉ` ;
  - **`G0-Safari`** : campagne manuelle Safari sur iPhone/iPad réel ([plan Safari](../../how-to/web-safari-test-plan.md)) — **`BLOQUÉ` / `NON EXÉCUTÉ`** tant qu'aucun iPhone physique n'est disponible. L'émulation WebKit de Playwright ne remplace **jamais** un iPhone, et **`G0` global reste ouvert** tant que les trois sous-portes ne sont pas validées.
  - Les tâches d'extraction pure de la phase 1 (`C-01` → `C-14`, `C-16`, `C-17`), sans changement d'UX web et sous contrôle strict de non-régression bundle/tests/CI, peuvent avancer dès que la CI standard `main` est verte, sans jamais présenter `G0-Android` ou `G0-Safari` comme acquis.
- `C-00` validé (notice propriétaire `ADR-019`, réécriture clean-room de `opponent-level.ts`, règle de provenance et CI standard verte ; distinct de l'avis juridique de release §7.2). Dès `G0-Android` ou disponibilité d'un appareil Android, faire `N-02` avant le déplacement `C-15` et sans attendre le WASM de production `C-17`.
- Extraire progressivement le code partagé nécessaire à un premier parcours complet : ouvrir l'app, jouer hors-ligne, sauvegarder, quitter et reprendre. Le déplacement du web et son nouveau moteur WASM ne bloquent pas la première bêta Android.
- Anticiper signature, identifiants et piste interne Google Play (`R-01`) dès le squelette Android.
- **Décision iOS après la bêta Android :** confirmer ou reporter selon les retours utilisateurs, la valeur ajoutée face à Safari mobile, le temps disponible et l'accès à un iPhone et à l'outillage Apple. Si confirmé, refaire `N-02` sur iPhone réel, puis appliquer les validations natives iOS (dont l'absence de GPLv3 dans l'IPA). Sinon, maintenir Safari mobile et ne pas ouvrir de chantier de publication iOS.
- Une PR par sujet ; éviter les modifications concurrentes de `XiangqiBoard.tsx`, `engine-service.ts` ou `App.tsx`.
- **Extensions fonctionnelles post-roadmap (zéro dette, zéro *scope creep*) :** les nouvelles
  fonctionnalités métier — en particulier la recherche de motifs tactiques, d'ouverture et de
  finale ([`docs/roadmap/deferred/pattern-detection-design.md`](../deferred/pattern-detection-design.md), décision `ADR-017`) —
  sont exécutées **après** cette feuille de route et ne conditionnent aucune porte `G0` → `G4`.
  Aucune interface vide ni code spéculatif n'est pré-implémenté ; en revanche, chaque phase
  respecte les garde-fous de frontières, de géométrie, d'i18n, d'UX tactile et de licences
  intégrés ci-dessous afin d'éviter toute réécriture ultérieure.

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
| Tokens | `BoardTheme`, `PieceTheme`, palette sémantique d'overlays/annotations (dernier coup, échec, sélection, PV, futurs motifs), presets, catégories, capacités | `packages/design/themes.ts` |
| Géométrie | marges 68, case 56, rayon 24, `posToCoords`, `coordsToPos`, grille, palais, rivière, étoiles, doodles, primitives d'overlays (flèche droite/L/voûte issue de `pv-arrow.ts`, rayons, anneaux de cible) | `packages/design/geometry/` |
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
(`getHandDrawnLinePath`, `getScissorCutPoints`) et les primitives d'annotations sur le plateau
(`line`, `path`, `circle`, `strokeDasharray`, opacité) sont entièrement partageables : aucun
calque d'annotation ne doit dépendre d'un `<filter>` SVG ou d'une animation CSS continue pour
rester lisible (compatibilité `react-native-svg`, budget 16 ms/frame et `prefers-reduced-motion`).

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
  La chaîne de repli local s'arrête sur `fallback-evaluator.ts` : si le worker Rust ne charge
  pas à son tour — WASM indisponible, `Worker` absent, worker en erreur — la requête retombe
  sur l'évaluateur TS du thread principal, qui ne dépend ni de WASM ni d'un worker. Ce
  dernier échelon est commun à tous les modes locaux et reste atteignable après `C-17`
  (`ADR-021`) ; il couvre le seul cas où un repli WASM→WASM ne peut rien (WASM lui-même
  défaillant), les défaillances réelles de Fairy-Stockfish étant celles de la charge
  (téléchargement 1,6/13 Mo, décodage, mémoire) que le ~100 Ko du crate Rust évite.
- **Code couleur UI du moteur qui calcule (obligatoire, `C-17`)** : l'interface indique en
  continu quel moteur calcule réellement le coup — **vert** pour le moteur standard
  (Fairy-Stockfish ou fournisseur distant), **rouge** pour l'évaluateur TS de dernier
  recours (`fallback-evaluator.ts`), et **orange dès que le moteur Rust calcule** (mode
  `rust` explicite **ou** repli automatique du worker Fairy-Stockfish sur le worker Rust,
  Web comme natif). Ce code couleur s'applique au badge « réflexion » (partie sans
  horloge, épinglé à la place de l'horloge) ainsi qu'à l'icône CPU et au liseré de
  l'horloge du camp qui réfléchit (partie chronométrée). Le statut est déjà prévu côté
  UI (`PlayerDetails.engineStatus: 'ok' | 'fallback' | 'rust'` dans `PlayerCompartment`,
  dérivé par `derivePlayerViews`) : `C-17` n'a qu'à produire `'rust'` quand le transport
  Rust est actif — ne pas réutiliser le vert pour le moteur Rust.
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
  aspiration, PVS, TT, NMP, LMR, extension d'échec, MVV-LVA/killers/history et quiescence,
  avec gestion interne des positions terminales et des répétitions pour la recherche ; l'arbitrage
  officiel de la partie reste dans `packages/core`), `tests/perft.rs`.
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
  l'ajout de mobilité, de colonnes ouvertes, de motifs tactiques de canon (comme les canons doublés)
  et d'une évaluation adaptée aux phases de milieu et de finale dans `eval.rs`, ainsi que l'extension
  de `book.rs`, offrent une réserve de +150–250 Elo
  sans dépendance externe.

#### 2.5.3 Adaptations dans `packages/core/engine`

- **Capacités par plateforme** : étendre `EngineModeSchema` (`rust`, `fairy-hce`,
  `fairy-nnue`, `chessdb`, `custom-api`) et exposer la liste des modes disponibles via la
  configuration de l'app hôte (ex. masquer `fairy-hce`/`fairy-nnue` sur iOS).
- **Historique de position UCI** : envoyer `position fen <initial> moves <m1> <m2> ...` plutôt
  que le seul `position fen <courant>` (actuellement dans `opponent-engine.ts` et
  `local-worker-provider.ts`) afin que la recherche moteur puisse tenir compte des positions déjà
  rencontrées et mieux réutiliser la table de transpositions ; l'arbitrage reste dans le cœur TypeScript.
- **Livre d'ouvertures** : `OwnBook=false` sur `EngineService` (analyse), activable sur
  `OpponentEngine` (variété en solo).
- **Calibrage par famille de moteur** : indexer les presets de difficulté et `elo-estimator.ts`
  par famille (`rust`, `fairy-hce`, `fairy-nnue`), avec affichage honnête du plafond Elo local
  sur iOS et suggestion explicite de `chessdb` pour l'analyse grand maître.
- **Sélection de coup clean-room (livrée en `C-00`)** : `opponent-level.ts` échantillonne une
  loi de Boltzmann (softmax / Gumbel-max en centipions sur les lignes `MultiPV`), avec
  température et écart maximal pilotés par le niveau, sans constante interne ni formule issue de
  `Skill::pick_best` (Fairy-Stockfish `search.cpp`). La règle de provenance associée est au
  §5.11 d'[`AGENTS.md`](../../../AGENTS.md) et dans
  [`docs/reference/provenance.md`](../../reference/provenance.md).
- **Frontière UCI stricte et provenance d'évaluation** : `UciTransport` et `uci.rs` restent
  cantonnés au protocole UCI texte standard (toute analyse sémantique — revue, futurs motifs
  tactiques/d'ouverture/de finale — vit dans `packages/core` en TypeScript pour rester identique
  sur les 5 modes). Exposer sur `EngineEvaluation` la provenance utile (mode/famille de moteur,
  indicateur de repli local) et ne jamais supposer `pvMoves.length > 1` dans les consommateurs
  (`chessdb` et le repli local ne renvoient qu'un seul demi-coup par ligne).

### 2.6 Navigation et état

- Pas de bibliothèque d'état, conformément à `AGENTS.md`.
- Pas de routeur web en v1. Sur natif, démarrer sans bibliothèque de navigation (une seule
  surface principale + modales) ; ajouter React Navigation seulement si les écrans se
  multiplient.
- Un mode connecté, des écrans de compte ou une navigation multi-pages feront l'objet du
  chantier dédié (`ADR-018`, [`server-features-and-accounts.md`](../deferred/server-features-and-accounts.md)) :
  aucune pré-câblure dans les phases 0–4.
- Persistance via `KeyValueStorage` ; mêmes clés et mêmes schémas Zod qu'aujourd'hui.

### 2.7 Compatibilité React

L'app web utilise React 18.3 ; la version embarquée par l'Expo SDK retenu sera probablement
React 19. Le cœur partagé ne doit dépendre d'aucune API React spécifique ; les hooks doivent
rester compatibles 18/19, avec une plage de peer dependency large et des tests exécutés dans
les deux apps. Décision `ADR-009` en §10.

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
| W-10 | Capacités moteur mobile (`COI`, SAB, threads, HCE) | `local-worker-provider.ts`, `settings.ts`, `engine-resources.test.ts`, `EngineBanner.tsx`, i18n | Threads/hash bornés, y compris iPad identifié comme Mac ; fallback explicite ; aucune erreur console | 🟨 |
| W-11 | Polices, `prefers-reduced-motion`, filtres SVG | `index.html`, `index.css`, composants du plateau | LCP amélioré, animations réduites si demandé | ✅ |
| W-12 | Projets Playwright `mobile-chrome` / `mobile-safari` + CI | `playwright.config.ts`, `e2e/pages/XiangqiPage.ts`, `e2e/mobile-layout.spec.ts`, `ci.yml` | Dix scénarios mobiles verts par projet (séparation `humanVsHumanLocal` / `humanVsBot` + centrage SVG synchrone anti-flake WebKit), dont compact 320×568, tap non forcé et COI/SAB ; Pixel 7 et iPhone 14 (WebKit) | ✅ |
| W-13 | Captures de référence clair/sombre, portrait/paysage — spécialisation plateau mobile en `humanVsBot` : [`plan-redesign-plateau-mobile-humanvsbot.md`](../archive/plan-redesign-plateau-mobile-humanvsbot.md) (PMB-01→PMB-08, issue #335) | `playwright.config.ts`, `e2e/mobile-visual.spec.ts`, `package.json`, `.github/workflows/visual-validation.yml` | Diff ≤ 1 %, zones dynamiques masquées, baselines Linux proposées puis relues, comparaison stricte sans création implicite | 🟨 |
| W-14 | Documentation : matrice navigateurs, commandes mobiles, exception tactile, plans par cible Web | `README.md`, `AGENTS.md`, `docs/how-to/`, ce document | Docs à jour, statuts de phase à jour ; campagnes Android/Safari distinctes sans validation implicite | ✅ |
| W-15 | Modèle d'écran (`home` / `setup` / `board`) et page d'accueil sans scroll (mobile & desktop) | `packages/core/src/game-mode/app-screen.ts`, `App.tsx`, `HomeScreen.tsx`, `Sidebar.tsx`, `useEngineAnalysis.ts`, `i18n`, `e2e/` | Ouverture sur `home` (3 boutons principaux : vs Robot, 2 Joueurs local, Analyse + menu « Plus » : Labo, IA vs IA, Parties célèbres, Import PGN + préférences rapides 44 px) ; zéro scroll `100dvh` (portrait 320–430 px, paysage 844×390, desktop) ; retour à l'accueil protégé par `InterruptGameModal` ; moteur WASM non démarré sur `home` (`WA-UX-003`) | ✅ |
| W-16 | Écrans `setup` d'avant-partie sans échiquier et sans scroll (`humanVsBot`, `humanVsHumanLocal`, `lab`) | `SetupScreen.tsx`, `useModeSwitch.ts`, `HumanVsHumanLocalPanel.tsx`, `LanguageSelector.tsx`, `App.tsx`, `index.css`, `i18n`, `e2e/` | Échiquier masqué pendant `MatchStatus.SETUP` (`'setup'`, mobile & desktop) ; choix du bot/camp/cadence (modale `ModalShell` pour cadence personnalisée), réglages Labo (adversaire sur-mesure, moteur d'analyse, aides initiales) et bouton Démarrer visibles en `100dvh` sans scroll (portrait 320–430 px, paysage `844×390`, desktop, cibles ≥ 44 px) ; moteur WASM différé/mis en pause sur `setup` ; échiquier affiché au démarrage, conservé sur Rejouer, et remasqué si reconfiguration (`WA-UX-005`) | ✅ |
| W-17 | Shell `board` `100dvh` zéro scroll (style *Xiangqi One*), mini-éval 1 ligne et tiroirs mobiles (`ADR-011`) | `App.tsx`, `index.css`, `GameControls.tsx`, `EngineBanner.tsx`, `CompactEvalStrip.tsx`, `MobileBoardActionBar.tsx`, `MobileBoardSheet.tsx`, `useBoardViewport.ts`, tiroirs `ModalShell` | Zéro scroll de page dans les 5 modes (portrait, paysage `844×390`, desktop) ; plateau + compartiments calibrés en largeur et hauteur ; barre d'actions fixe ≥ 44 px ; mini-bandeau d'éval 1 ligne si `aids.engineBanner` ; coups/graphe/aides Labo/revue/options en tiroir superposé (`WA-UX-004`) | ✅ |
| W-18 | Vérifications E2E zéro scroll, accessibilité `axe` des nouveaux écrans et retest Galaxy S26 | `e2e/mobile-layout.spec.ts`, `e2e/accessibility.spec.ts`, `e2e/mobile-visual.spec.ts`, `web-android-test-plan.md` | Assertion `scrollHeight <= clientHeight` verte sur `home`, chaque `setup` et chaque mode `board` (320×568, Galaxy S26, 390×844, 844×390, desktop) ; `axe` vert ; baselines `W-13` générées/relues ; retest `WA-UI-001`–`WA-UX-005` sur Galaxy S26 | ⬜ |

> Légende : ✅ critère couvert par les tests unitaires locaux ; 🟨 code livré, validation
> tactile et/ou matrice E2E standard encore attendue. Un Chromium de substitution est utilisable
> localement (§3.4), mais ne remplace ni le navigateur épinglé en CI ni WebKit/iPhone réel ;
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
  paysage ; ne pas modifier `marginX`/`marginY`/`cellSize` (tests SVG et E2E) et ne jamais loger
  d'indicateurs d'analyse secondaires dans `--board-chrome` (toute aide actuelle ou future vit
  dans le panneau latéral / accordéon-onglet `ADR-011`, avec cibles ≥ 44 px et zéro info au survol).
- **Cibles** : `r = cellSize / 2` (28) au lieu de 26 ; compensation du doigt en pixels CSS
  convertis en unités SVG (44 px) ; `-webkit-touch-callout: none`.
- **Tests** : `sidebar.test.tsx` doit passer de `lg:h-screen` à `lg:h-dvh` (mise à jour, pas
  suppression) ; `board-drag-drop.test.ts` doit passer de `r="26"` à `r="28"`.
- **E2E** : le projet moteur (`engine-analysis.spec.ts`) reste **desktop Chromium uniquement** ;
  les specs mobiles couvrent navigation, débordement, PGN, tap non forcé, actions compactes,
  capacités COI/SAB et paysage. Drag physique, clavier, audio et locales restent à compléter
  sur appareil selon les plans cibles ; le drag souris a son E2E desktop.

### 3.3 DoD de la phase 0

- [x] `typecheck`, `test:coverage` (985/985), `build`, `check:jsx-literals` verts localement ; différences navigateur/outillage consignées au §3.4.
- [ ] Aucun débordement horizontal ni défilement vertical de page (`100dvh` verrouillé) sur `home`, `setup` et `board` dans tous les modes à 320/360/375/390/412/430/844 px et sur desktop (`ADR-011`, `W-15`–`W-18`).
- [ ] Toutes les modales utilisables clavier ouvert sur iPhone SE.
- [x] Cibles ≥ 44 px partout, sauf intersections (≥ 24 px garanti et documenté dans `README.md`).
- [ ] E2E desktop + mobile verts ; captures validées (W-12/W-13, à exécuter en CI).
- [ ] Aucune régression desktop.

> La validation manuelle est séparée par cible :
> - [Web Android / Chrome](../../how-to/web-android-test-plan.md) ;
> - [Web Safari / iPhone et iPad](../../how-to/web-safari-test-plan.md).
>
> Le [protocole commun](../../how-to/mobile-test-plan.md) garde matrice, prérequis, données et
> diagnostics. Les IDs M-01 → M-43 restent stables ; M-44/M-45 couvrent `C-00`, M-46/M-47 les
> préférences/horloges. Chaque plan a son journal par build/SHA et appareil. Aucun résultat
> physique n’est déclaré par cette séparation documentaire ; `G0` et les statuts restent inchangés.
>
> Le détail des constats F1–F18 et des extraits de code se trouve dans le plan archivé
> [`docs/roadmap/archive/responsive-mobile-chrome-safari-plan.md`](../archive/responsive-mobile-chrome-safari-plan.md), et l'annexe A ci-dessous en donne la
> trace condensée.

### 3.4 Prévalidation locale avant les appareils (2026-11-18)

Le [relevé de prévalidation](../../how-to/g0-prevalidation-report.md) consigne l’installation
Bun 1.4.4 figée, les 985 tests/66 fichiers avec couverture, les contrôles statiques et le build.
Sur le bundle de production, **49 E2E passent avec Chromium 153 de substitution** : 28 UI
(dont axe), 14 moteur WASM réel et 7 mobiles émulés. Cela ne vaut pas un run de la CI standard,
ni WebKit, ni appareil réel ; les changements sont encore ceux du worktree non committé.

Le défaut iPad « identité Mac → limites desktop » est reproduit puis corrigé par tests. Les
comparaisons visuelles sont strictes et un workflow manuel Linux de proposition/revue/comparaison
est préparé, sans baseline acceptée, exécution distante ni déploiement. Les statuts de W-02,
W-04, W-08, W-10, W-12, W-13 et C-00 restent inchangés ; **G0 demeure ouvert**. Aucun portage
natif ni extraction partagée n’a été lancé avant la porte prévue au §1.3.

---

## 4. Phase 1 — Socle partagé et moteur Rust MIT

**Objectif :** assainir les licences, extraire le cœur et le design sans régression web, et
vendoriser `packages/rust-engine` (validé en Rust natif et en WebAssembly sur le web).

**Porte G1 :** l'app web est iso-fonctionnelle sur les modes existants, le mode `rust` (WASM
Worker) et la chaîne de repli `fairy-stockfish` → `rust` → évaluateur TS (`ADR-021`) fonctionnent
de bout en bout, `perft(5)` et les tests de contrat UCI sont verts, le bundle JS initial varie
de moins de 5 % et les ~900+ tests TS restent verts.

### 4.1 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| C-00 | Licence & hygiène moteur/données | Poser `LICENSE` racine ; réécrire `opponent-level.ts` en clean-room (sans `Skill::pick_best`) ; documenter la règle de provenance obligatoire pour toute donnée théorique embarquée dans `packages/*` (livres, finales, études) | `LICENSE` présent, zéro dérivation GPL dans `src/`/`packages/`, règle de provenance posée, CI standard verte | ✅ |
| C-01 | Workspaces Bun | Racine workspaces, `packages/*`, `apps/*` (l'app reste à la racine jusqu'à C-15) ; `typecheck` et `build` incluent `packages/core/tsconfig.json` sans `DOM` | `bun install --frozen-lockfile` reproductible, scripts inchangés | ✅ |
| C-02 | Extraire `packages/core` | Règles, constantes matérielles unifiées (`PIECE_CENTIPAWN_VALUES`/`PIECE_MATERIAL_VALUES` partagées par `fallback-evaluator`, `accuracy` et `captured-pieces`), PGN, horloges, revue (`ReviewedMove` à `ReviewExplanationCode`/`ReviewExplanationParams`/`ReviewAnnotation`), game modes (`ANALYSIS_AID_DEFINITIONS` déclaratif), i18n (`lookupTranslation` + `createLazySubcatalog` portable Vite+Metro), `GameCatalog` pur (`memorable-games-data.ts` confiné côté web), parties pures du moteur et providers distants | `@xiangqi-forge/core/*` câblé, zéro DOM/React/Node/bundler propriétaire dans `packages/core`, 1 055 tests verts, bundle JS +0,15 % | ✅ |
| C-03 | Port stockage | `KeyValueStorage`, adaptateur `localStorage`, migration des contextes et réglages | Aucun `localStorage` hors adaptateur | ⬜ |
| C-04 | Port feedback | `FeedbackService`, adaptateur Web Audio | Aucun `AudioContext` hors adaptateur | ⬜ |
| C-05 | Port export | `FileExporter`, adaptateur navigateur | `usePgnExport` sans `Blob`/`document` | ⬜ |
| C-06 | Port UCI & historique | `UciTransport`, `WebWorkerUciTransport`, envoi `position fen <init> moves ...`, capacités par plateforme, provenance sur `EngineEvaluation` (famille/mode, repli) | Mêmes résultats UCI ; historique transmis pour que la recherche moteur tienne compte des répétitions ; contrats verts | ⬜ |
| C-07 | Découpler les hooks | Supprimer `window`/`document`/`localStorage` directs ; injecter les ports ; préserver `positionFens`, accès `O(1)` par `ply` et séparation `getReliableEvaluations` / `displayedEvaluation` | Cœur testable en Node pur, compatible React 18/19 | ⬜ |
| C-08 | Géométrie et machine de drag | `posToCoords`, `coordsToPos`, snapping, `getHandDrawnLinePath`, `getScissorCutPoints`, primitives d'overlays découplées de `EnginePvMove` (issues de `pv-arrow.ts` : droite, L cavalier, voûte canon, rayon, anneau), FSM de drag | Aucun type DOM/SVG ni dépendance `engine` dans la géométrie | ⬜ |
| C-09 | Tokens de design | Déplacer `BoardTheme`, `PieceTheme`, presets, capacités ; extraire une palette sémantique d'overlays/annotations (remplaçant les hex codés en dur dans `BoardHighlights.tsx`) — détail des 5 lots dans [`plan-tokens-design.md`](../archive/plan-tokens-design.md) | Catalogue unique, zéro couleur d'overlay en dur, tests de complétude | ✅ Livré (2026-11-30) |
| C-10 | Icônes déclaratives | Convertir `PieceIcon.tsx` en `IconScene` | Rendu web identique (captures) | ⬜ |
| C-11 | Renderers web | `IconScene`, `BoardScene` côté web ; calque d'annotations `pointer-events: none` vide par défaut (0 nœud rendu) et lisible sans `<filter>` SVG obligatoire | Aucun choix de thème dans les renderers ; `board-markup-parity` vert | ⬜ |
| C-12 | Garde-fous | Étendre `module-boundaries.test.ts` (tous sous-modules purs de `packages/core`, interdiction d'API bundler non portables Vite/Metro comme `import.meta.glob` dans `packages/*`), `check-jsx-literals`, tsconfig | Violations = CI rouge | ⬜ |
| C-13 | Tests de contrat | Suite commune transports/stockage/feedback/export + fixtures Xiangqi partagées TS ↔ Rust (conseillers au palais, Général volant, écrans de canon, clouages, SEE) | Même suite exécutable web, natif et futurs détecteurs `core` | ⬜ |
| C-14 | CI, couverture, Sonar | Chemins workspaces, job `cargo test`/`perft`/WASM, coverage, `sonar-project.properties` | CI verte, couverture conservée | ⬜ |
| C-16 | Créer `packages/rust-engine/` et y vendoriser le moteur | Y importer `co-tuong/engine` v0.8.2 (`6ce53dd`) + notice MIT, élaguer, appliquer les 8 correctifs §2.5.2, écrire `uci.rs` (`a1..i10`, `MultiPV`, `go nodes`, `OwnBook`) | `cargo clippy -D warnings`, `cargo test --release`, `perft(5)` + perft milieu/finale verts | ⬜ |
| C-17 | Intégrer `rust` sur Web & calibrer | Build WASM Worker, mode `rust` dans `settings.ts`, repli du worker Fairy-Stockfish sur le worker Rust (échec de chargement ou timeout) à la place de l'évaluateur TS, `fallback-evaluator.ts` conservé comme dernier recours hors-WASM (`ADR-021`), presets/Elo par famille, notice MIT dans `LicenseModal`, match vs Fairy-Stockfish HCE, statut d'affichage `rust` (orange) produit quand le moteur Rust calcule (voir §2.5.1, code couleur UI) | Contrat UCI vert en WASM, Elo réel mesuré et consigné, WASM ≤ 120 Ko brut, chaîne `fairy-stockfish` → `rust` → évaluateur TS testée de bout en bout (dont worker Rust en échec simulé), badge « réflexion » et horloge du bot en **orange** quand le moteur Rust calcule (vert standard, rouge évaluateur TS) | ⬜ |
| C-15 | Déplacer l'app web | `apps/web/` (PR finale dédiée, aucun changement fonctionnel) | Build et déploiement identiques | ⬜ |

> **Lien avec le lot 5 de [`plan-workers-moteur.md`](./plan-workers-moteur.md) — complémentaire, pas une dépendance.** Le lot 5 applique la règle de répétition dans `packages/core` : `XiangqiGame` conserve les positions, puis le cœur TypeScript décide de la fin de partie. La mise en œuvre actuelle couvre la répétition ordinaire et l'échec perpétuel, mais pas la détection de la poursuite perpétuelle. `C-06` concerne un autre maillon : transmettre au moteur UCI le FEN initial et les coups joués (`position fen <init> moves ...`), gérer les capacités par plateforme et exposer la provenance de l'évaluation. Les appels actuels de `local-worker-provider.ts` et `opponent-engine.ts` envoient seulement le FEN courant. L'historique transmis permettra à la recherche du moteur de tenir compte des coups précédents ; il ne remplace pas l'arbitrage du cœur. `C-06` reste non livré.
>
> **Point de reprise (2026-11-22) — profils WXF/CXA, cadrage non validé.** L'utilisateur souhaite au moins deux profils couvrant répétition et poursuite, limite sans prise et issue du pat ; les définitions de travail des variables sont consignées au lot 5 de [`plan-workers-moteur.md`](./plan-workers-moteur.md). Le cadrage commun de la poursuite a été demandé, sans que ses critères soient encore définis ; les questions complémentaires sont restées sans réponse. Les sources et éditions, valeurs par profil, sanctions, priorité des cas simultanés, sélection et profil par défaut restent à décider. Les définitions de travail sont consignées, mais aucune valeur par profil ni implémentation WXF/CXA n'est validée. Cette discussion concerne l'arbitrage dans le cœur TypeScript ; elle ne change pas le périmètre distinct de `C-06`, qui reste le transport UCI de l'historique et la provenance des évaluations.
>
> **Validation de `C-00`, `C-01` et `C-02` (2026-11-18)** : `C-00` validé en CI standard sur `main`
> (`e8b581a`, run `44332793279`). `C-01` et `C-02` installent les workspaces Bun et extraient
> `@xiangqi-forge/core` (`packages/core`, 10 sous-chemins TypeScript source, dépendance unique
> `zod`, `tsconfig.json` sans `DOM`). Les garde-fous anti-dette §4.5 et `C-12` sont déjà actifs sur
> `packages/core` (analyse AST `module-boundaries.test.ts` interdisant `window`/`document`/
> `localStorage`/`Worker`/`import.meta.glob`/`require.context`, `sonar-project.properties` et
> couverture Vitest étendus à `packages/core/src`). `bun install --frozen-lockfile --ignore-scripts`,
> `typecheck` (racine + `packages/core`), `lint`, `format:check`, `check:jsx-literals`,
> `test:coverage` (1 055/1 055 sur 69 fichiers) et `build` sont verts (JS `946,93 Ko` vs `945,50 Ko`,
> soit `+0,15 %` ; CSS identique octet pour octet à `142,49 Ko`). Conformément à `ADR-020`, `G0` global
> reste ouvert (`G0-Safari` `BLOQUÉ` / `NON EXÉCUTÉ`, `G0-Android` `NON EXÉCUTÉ`, `W-13` en attente)
> et la revue qualifiée de conformité de release (§7.2) reste distincte ; `memorable-games-data.ts`
> demeure confiné dans `src/modules/game-database/` ([provenance](../../reference/provenance.md) §4).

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
  // erreur d'initialisation → statut « error » + fallback (chaîne §2.5.1 : worker Rust
  // si le mode le permet, puis fallback-evaluator.ts — `ADR-021`) ; dispose → plus aucun callback
}
```

La même suite doit passer sur `WebWorkerUciTransport` (Fairy-Stockfish WASM et Rust WASM en
via C-17 pour Rust), sur `NativeRustUciTransport` (Android en phase 2 ; iOS si activé), puis sur
`AndroidSubprocessUciTransport` (Fairy-Stockfish en sous-processus sur Android en phase 3).

### 4.4 DoD de la phase 1

- [x] `opponent-level.ts` réécrit sans dérivation GPL, avec règle de provenance documentée.
- [x] `LICENSE` propriétaire racine en place ; licences tierces préservées (décision `ADR-019`).
- [ ] Aucune régression sur le web. Le mode Rust WASM et sa notice MIT sont validés séparément dans C-17.
- [ ] `packages/rust-engine` : 0 `unsafe`, correctifs §2.5.2 appliqués, `perft(5)` + perft milieu/finale verts, contrat UCI validé ; mesure de force relative séparée dans C-17.
- [ ] `packages/core` et `packages/design` sans dépendance DOM/React Native.
- [ ] Tests de contrat verts ; couverture conservée.
- [ ] Bundle web initial stable (WASM `rust` chargé à la demande) ; déploiement Cloudflare inchangé.
- [ ] `AGENTS.md` mis à jour (arborescence, commandes workspaces et Rust).

### 4.5 Garde-fous d'extensibilité (chantiers post-roadmap)

Pour accueillir ensuite sans dette technique la recherche de motifs tactiques, d'ouverture et de
finale ([`docs/roadmap/deferred/pattern-detection-design.md`](../deferred/pattern-detection-design.md) §5), la phase 1
applique trois invariants transverses sans écrire de code d'avance :

1. **Portabilité Vite + Metro dans `packages/*`** : tout chargement différé de catalogues (données
   ou traductions de domaine) passe exclusivement par des `import()` ES statiques explicites (ex.
   `switch (language)`), jamais par des chemins calculés ni des extensions spécifiques à un bundler.
2. **Modèles métier structurés, jamais pré-formatés** : les modules de `packages/core` produisent
   des identifiants stables, des coordonnées et des paramètres typés (sur le modèle de
   `terminationCode`), laissant la traduction à `i18n` et le tracé à `packages/design`.
3. **Aides d'analyse déclaratives** : tout écran consommant `ANALYSIS_AIDS` / `aidsShownInMode`
   itère sur la liste et respecte la visibilité par mode, afin que l'ajout ultérieur d'une aide se
   propage sans refonte de layout sur web comme sur mobile.
4. **Boucles de calcul sans allocation (adaptées à Hermes) et pas de 3ᵉ chaîne native** : les
   analyses de plateau ajoutées dans `packages/core` (attaques, SEE, réfutations à 1 pli) restent
   en TypeScript pur sur tampon plat `Int8Array(90)` avec `make`/`unmake` sur place (zéro
   `cloneBoard` en boucle serrée, pour profiter du démarrage AOT et de la sobriété mémoire de Hermes
   sans subir l'absence de JIT) ; si un traitement réellement intensif s'avère un jour nécessaire,
   il rejoint `packages/rust-engine` plutôt que d'introduire une chaîne Kotlin/KMP ou Swift
   supplémentaire.

---

## 5. Phase 2 — Première version Android hors-ligne

**Objectif :** jouer une partie complète contre le bot, sauvegarder et reprendre, avec analyse locale Rust MIT. Les autres fonctions du tableau sont des ajouts de bêta ou de parité, pas des conditions de G2.

**Porte G2 :** parcours hors-ligne vérifié sur Android réel et build signée installable via la piste interne Play. Ni Fairy-Stockfish ni iOS ne bloquent cette porte.

### 5.1 Périmètre MVP

| Fonction | MVP (phase 2) | Parité (phase 3) |
|---|---|---|
| Plateau, pièces, sélection, coups légaux | ✅ | — |
| Tap-to-move et drag tactile | ✅ | — |
| Horloges et cadences | ✅ | — |
| Solo vs bot (moteur Rust MIT, difficultés calibrées) | ✅ | + Fairy-Stockfish HCE/NNUE sur Android |
| Analyse locale : évaluation, meilleur coup, PV | ✅ (Rust MIT) | MultiPV complet, graphe, flèches (+ FS Android) |
| Moteur Fairy-Stockfish en sous-processus UCI (Android, sans OEX) | Non requis | Conditionnel (HCE + NNUE téléchargeable) |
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
| N-01 | Squelette Expo | Workspace `apps/mobile`, development build, EAS, Metro `watchFolders`, exclusion de `public/engine` sur iOS | App vide démarre sur Android réel | ⬜ |
| N-02 | Essai technique Rust sur Android | Prototype Expo jetable dès G0 : deux instances, `go`/`stop`, fermeture et reprise | `bestmove` fiable, arrêt sans blocage, latence et mémoire relevées sur Android réel | ⬜ |
| N-03 | Transport natif Rust MIT | `NativeRustUciTransport` (`engineId` analyse + bot, threads dédiés, `catch_unwind`, `StopFlag`) | Suite de contrat UCI verte sur Android | ⬜ |
| N-04 | Plateau RNSVG | Grille, rivière, palais, coordonnées, thèmes | Rendu conforme aux captures web | ⬜ |
| N-05 | Pièces et calques | Pièces, sélection, derniers coups, échec, flèche PV et calque d'annotations générique (`pointerEvents="none"`, vide = 0 nœud, piloté par les tokens/primitives de `packages/design`, sans filtre coûteux) | Interactions visibles et fluides ; calque prêt pour MultiPV et extensions post-roadmap | ⬜ |
| N-06 | Gestes | Tap, drag, snapping, seuils, second pointeur | Parité de comportement avec le web | ⬜ |
| N-07 | Câblage du cœur | Session, modes analyse/solo/local, horloges, presets bot `rust` | Partie complète contre le bot + barre d'éval active | ⬜ |
| N-08 | i18n et thèmes | Dictionnaires partagés, 3–4 thèmes, réglages | Changement de langue/thème persistant | ⬜ |
| N-09 | Stockage MMKV | Adaptateur `KeyValueStorage` | Préférences et partie restaurées | ⬜ |
| N-10 | Audio et haptique | `FeedbackService` natif | Sons et vibrations sur coup/échec | ⬜ |
| N-11 | PGN | Document picker, partage, presse-papiers | Import/export aller-retour | ⬜ |
| N-12 | Réglages moteur & licences | Écran local (hash, MultiPV, `OwnBook`), `LicenseModal` native (MIT) | Valeurs prises en compte par le moteur ; notice MIT visible | ⬜ |
| N-13 | E2E Maestro | Lancement, partie, undo, PGN, réglages, rotation | Scénarios verts sur émulateur/simulateur | ⬜ |
| N-14 | Performance et mémoire | Démarrage, frames, mémoire (2 instances Rust), batterie | Cibles §0.5 tenues ou écarts documentés | ⬜ |
| N-15 | Bêta interne | Piste interne Google Play (TestFlight seulement si iOS activé) | 10 testeurs, retours consolidés | ⬜ |
| N-16 | Documentation | Commandes, architecture mobile, `AGENTS.md` | Docs à jour | ⬜ |

### 5.3 Décision après l'essai moteur (N-02)

- Si le moteur répond de façon fiable avec deux instances et que l'interface reste réactive, poursuivre le premier parcours jouable. Mesurer le temps de réponse et la mémoire ; le NPS est indicatif, pas une porte.
- Si le pont Rust/Expo bloque, le corriger ou différer le natif. Le Web Worker du site n'est pas un repli natif validé.
- Avant intégration, comparer TS et Rust sur un corpus de positions avec historique (répétitions, poursuites, fins de partie, FEN d'éditeur). Tester l'annulation, les résultats obsolètes, et la priorité du bot quand l'analyse tourne en même temps.

### 5.4 Conditions de validation de la phase 2

- [ ] Build signée installée via la piste interne sur Android réel.
- [ ] Partie complète contre le bot hors-ligne, sauvegarde et reprise après fermeture.
- [ ] Analyse locale simultanée : score, meilleur coup et variante principale ; arrêt propre et interface réactive.
- [ ] Tests Maestro du parcours principal, notice MIT, mesures de démarrage, latence et mémoire consignées.

---

## 6. Phase 3 — Fairy-Stockfish Android, analyse cloud et parité

**Objectif :** industrialiser Fairy-Stockfish en sous-processus UCI + NNUE sur Android
(Variante A, sans OEX), intégrer ChessDB et l'API personnalisée sur Android et, si activé, sur iOS (analyse
grand maître sur iOS), et atteindre la parité fonctionnelle avec le web.

**Porte G3 :** validation des extensions retenues. Ce jalon ne bloque pas la publication Android.

Les services distants sont facultatifs. Avant tout envoi, expliquer à quel service tiers la position est transmise et demander confirmation pour une position non publique (mécanisme réutilisable par tout raccourci d'analyse cloud ultérieur, ex. vérification de finale sur ChessDB). En cas d’indisponibilité, signaler le repli local.

### 6.1 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| P-01 | Fairy-Stockfish Android (Variante A, sans OEX) | `AndroidSubprocessUciTransport` (`ProcessBuilder` sur `libfairystockfish.so` aligné 16 Ko), 2 processus isolés, threads/hash, `stop`/`quit`, repli auto sur `rust` | Contrat UCI vert sur Android, aucune fuite de processus, bascule `rust` ↔ `fairy-*` fluide | ⬜ |
| P-02 | NNUE Android & sources GPLv3 | Téléchargement `xiangqi-c07e94a5c7cb.nnue`, vérification SHA-256, stockage, `Use NNUE`/`EvalFile`, `LicenseModal` Android (lien HTTPS archive sources Web+NDK) | Activation/désactivation sans crash ; sources NDK + `.nnue` téléchargeables et reproductibles | ⬜ |
| P-12 | ChessDB, API distante & UX iOS | Brancher `chessdb-provider` et `remote-api-provider` sur mobile, consentement tiers réutilisable, raccourci « Analyse GM (ChessDB) » sur iOS, repli hors-ligne sur `rust`, renfort optionnel d'`eval.rs` si requis après `C-17` | Analyse cloud fonctionnelle sur iOS/Android, dégradation hors-ligne sans erreur | ⬜ |
| P-03 | Analyse complète | MultiPV, graphe d'évaluation, flèches, bannière dynamique (moteur actif + Elo calibré), structure d'onglets/accordéons `ADR-011` extensible (cibles ≥ 44 px, zéro survol, `--board-chrome` inchangé) | Parité visuelle et fonctionnelle | ⬜ |
| P-04 | Revue de partie | Précision, coups et annotations structurées (`ReviewedMove`), navigation (Rust MIT sur iOS, Fairy-Stockfish ou Rust sur Android, option ChessDB) | Parité avec le web | ⬜ |
| P-05 | Base de parties | Catalogue, recherche et filtres extensibles par tags/catégories, import | Parité avec le web | ⬜ |
| P-06 | Laboratoire et modes avancés | Aides générées depuis `ANALYSIS_AIDS`, bot-vs-bot, difficulté personnalisée par famille de moteur | Parité avec le web | ⬜ |
| P-07 | Parité des thèmes | Tous les thèmes + capacités par plateforme | Aucun thème à moitié rendu | ⬜ |
| P-08 | Accessibilité native | VoiceOver/TalkBack, tailles, contraste | Parcours principaux annoncés | ⬜ |
| P-09 | Mémoire et arrière-plan | Jetsam iOS (2 instances Rust), arrêt/reprise sous-processus Android + NNUE, rotation, appels | 30 min de session sans crash ni processus orphelin | ⬜ |
| P-10 | Benchmarks | NPS Rust natif vs Rust WASM, NPS FS Android vs FS WASM, démarrage, frames, batterie | Écarts documentés | ⬜ |
| P-11 | Recette de parité | Matrice + captures + scénarios + audit bundle iOS | Sign-off produit | ⬜ |

### 6.2 Matrice de parité « must-have »

Doit être à 100 % avant la phase 4 :

- plateau, coups légaux, échec/échec et mat, pat (= défaite), échec perpétuel et poursuite perpétuelle, nulle ;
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
| NPS natif vs WASM (à moteur identique) | Indicatif, sans seuil de livraison | Benchmark à profondeur fixe, 5 runs (`rust` iOS/Android vs WASM ; FS Android vs WASM) |
| Démarrage à froid | < 2,5 s (milieu de gamme) | Mesure instrumentée |
| Latence tactile | p95 < 50 ms | Traces de gestes |
| Mémoire pic | < 200 Mo (`rust`), < 250 Mo (FS HCE Android), < 400 Mo (FS NNUE Android) | Profileur, iPhone ancien & Android 3–4 Go |
| Taille de téléchargement | < 60 Mo iOS, < 80 Mo Android hors NNUE | Build release |
| Crash-free | ≥ 99,5 % | Monitoring |

Les cibles sont à recalibrer après N-14.

### 6.4 DoD de la phase 3

- [ ] Périmètre des extensions retenues validé ; la matrice de parité reste une cible à terme.
- [ ] Si retenu, Fairy-Stockfish sous-processus + NNUE optionnel fonctionnels et conformes sur Android (sans OEX).
- [ ] ChessDB et API personnalisée fonctionnels sur Android et, si activé, sur iOS, avec repli hors-ligne propre sur `rust`.
- [ ] Aucun crash, aucune fuite mémoire ni processus UCI orphelin sur la matrice d'appareils.
- [ ] Benchmarks, étalonnage Elo et captures consignés.
- [ ] Accessibilité native validée sur les parcours principaux.

---

## 7. Phase 4 — Stores, conformité et exploitation

**Objectif :** publier et maintenir l'application sur Google Play, puis traiter l'App Store séparément si iOS est activé.

**Porte G4 :** approbation Google Play, déploiement progressif et suivi. L’App Store fait l’objet d’un jalon séparé si iOS est activé.

> La publication **web** (SEO, mentions légales, RGPD, licences, en-têtes de sécurité,
> exploitation) est traitée séparément dans
> [`pre-publication-checklist.md`](../../how-to/pre-publication-checklist.md) ; les deux listes
> se recoupent uniquement sur les licences moteur (R-03) et la confidentialité (R-02).

### 7.1 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| R-01 | Comptes, identifiants, signature | Play Console, identifiants, EAS Submit ; Apple Developer seulement si iOS activé | Builds signés reproductibles | ⬜ |
| R-02 | Confidentialité et conformité | Privacy manifest, data safety, export compliance, âge | Fiches conformes, aucun rejet | ⬜ |
| R-03 | Conformité licences & sources | Archive sources GPLv3 Web+Android (NDK + `.nnue`) en HTTPS, notices MIT partout, vérification IPA iOS sans GPLv3 | Garde-fous §7.2 validés pour les artefacts effectivement distribués | ⬜ |
| R-04 | Fiches store | Captures, descriptions (honnêtes sur les moteurs embarqués par OS), mots-clés, vidéo | Fiches complètes et localisées | ⬜ |
| R-05 | Bêta externe | Play closed testing ; TestFlight public seulement si iOS activé | 50+ testeurs, crash-free stable | ⬜ |
| R-06 | Déploiement progressif | Staged rollout, plan de rollback | Rollback testé | ⬜ |
| R-07 | Mises à jour | `expo-updates` (JS) vs release native | Procédure documentée | ⬜ |
| R-08 | Monitoring | Crashs, performances, retours | Tableau de bord + alertes | ⬜ |
| R-09 | Documentation de release | Runbook, versioning, support | Runbook validé | ⬜ |

### 7.2 Points de conformité

**Code propre propriétaire (`ADR-019`) :** la notice racine ne relicencie aucun moteur, dépendance ou donnée tiers. Faire vérifier la conformité de toute distribution Web/Android avec Fairy-Stockfish par un avis qualifié ; la frontière UCI/Worker/processus ne suffit pas à établir la simple agrégation.

**Avant toute distribution de Fairy-Stockfish Android :** faire valider la stratégie de licence par un avis qualifié (le processus séparé ne suffit pas à établir la simple agrégation), vérifier les sources correspondant exactement au binaire et valider le lancement depuis un AAB signé installé via une piste interne sur une cible réellement en pages de 16 Ko. Si une preuve manque, distribuer Android avec Rust seul. Le contrôle iOS ne s'applique qu'en cas de build iOS.

- **Android — Fairy-Stockfish GPLv3 (Variante A, sans OEX)** :
  - exécutable séparé (`nativeLibraryDir/libfairystockfish.so`, `extractNativeLibs="true"`),
    lancé par `ProcessBuilder` et piloté uniquement en UCI texte standard sur `stdin`/`stdout`
    (aucun lien statique/dynamique JNI avec le code applicatif) ;
  - moteur Fairy-Stockfish non modifié (ou modifications strictement publiées en GPLv3) et
    jamais conditionné à un achat intégré ;
  - autonomie réelle de l'application grâce au sélecteur fonctionnel entre `rust` (MIT),
    `fairy-hce`/`fairy-nnue` (GPLv3), `chessdb` et `custom-api` ;
  - extension de `scripts/fairy-stockfish/package-engine-source.sh` pour inclure le commit C++ exact,
    `COPYING.txt`, `xiangqi-c07e94a5c7cb.nnue` et les scripts/flags NDK de compilation de
    `libfairystockfish.so`, exposée dans `LicenseModal` via une URL HTTPS pérenne (Cloudflare
    Pages / GitHub Release, conforme GPLv3 §6(d) sans alourdir l'APK de ~5 Mo).
- **Toutes plateformes — Moteur Rust MIT (`packages/rust-engine`) et hygiène code propre** :
  - conserver `LICENSE` et l'avis de copyright MIT (`Trần Bảo Cường`) dans
    `packages/rust-engine` et dans `LicenseModal` sur Web, Android et iOS ;
  - conserver `LICENSE` du projet à la racine et maintenir zéro code ni donnée dérivés GPL ou sans
    licence dans `packages/core`, `packages/design` et `apps/mobile` (`opponent-level.ts` nettoyé en
    `C-00` ; même exigence d'en-tête de provenance *clean-room* / domaine public / MIT-BSD-CC0 pour
    tout futur livre d'ouvertures ECCO, catalogue de finales ou recueil d'études, sur le modèle du
    rejet de `BOOK.DAT` et `opening_book.bin` en §0.2). La règle de provenance, son modèle de fiche
    et l'inventaire sont consignés dans
    [`docs/reference/provenance.md`](../../reference/provenance.md) (§5.11 d'[`AGENTS.md`](../../../AGENTS.md)).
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

- [ ] Application Android approuvée et publiée.
- [ ] Crash-free ≥ 99,5 % sur 7 jours.
- [ ] Conformité licences validée (offre de sources GPLv3 Web/Android vérifiée par recompilation, notice MIT partout, IPA iOS vierge de GPLv3 si iOS est activé) et confidentialité validée.
- [ ] Runbook de release et rollback testé.
- [ ] Rétrospective et mise à jour de cette feuille de route.

---

## 8. Tests et CI transverses

### 8.1 Pyramide

| Niveau | Outil | Périmètre | Bloquant ? |
|---|---|---|---|
| Unitaire cœur | Vitest (Node) | Règles, PGN, moteur logique, i18n, design | ✅ |
| Moteur Rust MIT | `cargo test` + `clippy` + `perft` | Règles internes du moteur, `perft(5)`, SEE, répétitions internes à la recherche (fin de partie arbitrée par `packages/core`), `MultiPV`, `uci.rs` | ✅ |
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
| `ci.yml` (actuel) | Checks, tests unitaires, E2E desktop, Sonar, déploiement | Chromium et WebKit déjà installés ; consigner le run mobile et valider les baselines |
| `ci-web.yml` (phase 1) | Workspaces, `packages/rust-engine` (`fmt`, `clippy`, `test`, `perft(5)`, WASM), web, Playwright desktop + mobile | Peut rester dans `ci.yml` |
| `ci-mobile.yml` (phase 2–3) | Typecheck, tests, builds Rust JNI + `libfairystockfish.so` (check ELF 16 Ko), build Android, Maestro | iOS via EAS Build (avec check anti-GPLv3 sur l'IPA) |
| Release mobile | EAS Build/Submit, publication archive sources GPLv3, staged rollout | Secrets et signing gérés hors dépôt |

- En local, installer WebKit en plus de Chromium : `bunx playwright install --with-deps chromium webkit`.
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

> **Le registre des décisions a quitté cette feuille de route.** Une décision survit à la
> réécriture du plan qui l'a motivée ; un document de `roadmap/` est jetable. Le registre unique
> est [`docs/decisions/README.md`](../../decisions/README.md) : 25 décisions, statuts, dates, état
> de la justification, gabarit de fiche et code des identifiants.
>
> **Les identifiants changent de préfixe, pas de numéro** : `D22` est devenu `ADR-022`. Le tableau
> ci-dessous a été converti à la nouvelle forme ; seuls les documents archivés gardent l'ancienne,
> et la table de migration du registre en donne la correspondance.
>
> Ce tableau n'est plus mis à jour. Toute nouvelle décision s'écrit dans le registre, avec sa fiche.

| ID | Décision | Statut | Date | Note |
|---|---|---|---|---|
| `ADR-000` | Stratégie licences & moteurs : Android Variante A (Fairy-Stockfish en exécutable UCI séparé via `ProcessBuilder` + sources GPLv3 en HTTPS, **sans OEX**) ; zéro GPLv3 sur iOS ; licence propre à la racine (`C-00`) | ✅ Accepté | 2026-11-18 | §0.3, §7.2 |
| `ADR-001` | Web responsive avant le natif | ✅ Accepté | 2026-11-17 | Phase 0 |
| `ADR-002` | Deux applications + cœur partagé | ✅ Accepté | 2026-11-17 | Option C |
| `ADR-003` | React Native/Expo pour Android ; iOS optionnel | ✅ Accepté | 2026-11-17 | Pas de Kotlin/Swift séparés |
| `ADR-004` | Pas de Capacitor comme cible finale | ✅ Accepté | 2026-11-17 | Repli possible seulement si report |
| `ADR-005` | `react-native-svg` d'abord, Skia sur seuil de profilage | ✅ Accepté | 2026-11-17 | Porte en phase 2 |
| `ADR-006` | Expo Modules API plutôt que JSI brut | ✅ Accepté | 2026-11-17 | UCI basse fréquence (Rust FFI et `ProcessBuilder`) |
| `ADR-007` | Défauts moteurs par plateforme : `rust` par défaut sur iOS ; `rust` en MVP puis Fairy-Stockfish HCE → NNUE téléchargeable sur Android ; `fairy-hce` + `fairy-nnue` + `rust` (rapide/fallback) sur Web | ✅ Révisé | 2026-11-18 | Remplace « HCE partout + NNUE optionnel » |
| `ADR-008` | Moteur Playwright desktop-only | ✅ Accepté | 2026-11-17 | E2E mobile ciblé |
| `ADR-009` | Alignement des versions React web/natif | ⬜ À décider | — | Phase 1 |
| `ADR-010` | iOS minimum 16.4 pour les deux apps | ⬜ À décider | — | Cohérence avec Tailwind 4 |
| `ADR-011` | Architecture d'écrans sans scroll (`home` → `setup` sans échiquier → `board` `100dvh` verrouillé style *Xiangqi One*) sur mobile et desktop : accueil à 3 actions principales + menu « Plus » ; `setup` plein écran sans plateau pour `humanVsBot`, `humanVsHumanLocal` et `lab` ; sur mobile en `board`, mini-bandeau d'éval 1 ligne (si `aids.engineBanner`), barre d'actions fixe ≥ 44 px et tiroirs superposés (*bottom sheets*) pour coups/graphe/aides Labo/revue/options (extensibles pour `ADR-017`, hors `--board-chrome`) | ✅ Accepté | 2026-11-18 | `W-15`–`W-18`, [`mobile-web-ux-remediation-strategy.md`](../../explanation/mobile-web-ux-remediation-strategy.md) ; modèle réutilisé en phase 2 (`apps/mobile`) |
| `ADR-012` | PWA installable | ⬜ Reporté | — | Après G4 |
| `ADR-013` | Monitoring (Sentry ou équivalent) | ⬜ À décider | — | Phase 4, opt-in |
| `ADR-014` | Identifiants et marque des apps | ⬜ À décider | — | Phase 2 |
| `ADR-015` | Vendoriser `tranbaocuongwp-wq/co-tuong` (`engine/` v0.8.2, `6ce53dd`, MIT) dans `packages/rust-engine` sur Web/Android/iOS, avec correctifs §2.5.2 et façade UCI 1-indexée ; écarter `atopx/chessai` (dérivé `xqwlight` GPL-2.0) et `hezhaoyun/xiangqi_rust` | ✅ Accepté | 2026-11-18 | §2.5.2, `C-16`, `C-17` |
| `ADR-016` | Intégrer ChessDB et API personnalisée sur mobile et mettre ChessDB en avant sur iOS pour l'analyse de niveau grand maître (repli hors-ligne sur `rust`) | ✅ Accepté | 2026-11-18 | §0.3, `P-12` |
| `ADR-017` | Différer la détection de motifs tactiques, d'ouverture et de finale après la feuille de route multi-plateforme ([`docs/roadmap/deferred/pattern-detection-design.md`](../deferred/pattern-detection-design.md)), tout en intégrant ses garde-fous anti-dette dès les phases 0–4 (cœur TS pur dans `packages/core`, tokens/primitives d'overlays dans `packages/design`, portabilité Vite+Metro, données *clean-room*, zéro blocage `G0`–`G4`) | ✅ Accepté | 2026-11-18 | §1.3, §2.3, §2.5.3, §4.5, §7.2 |
| `ADR-018` | Ne pas figer le produit en « client-only pour toujours » : les comptes (éventuellement obligatoires), les fonctions payantes, les bases de données utilisateur et de problèmes restent des directions ouvertes, hors périmètre des phases 0–4. Toute introduction exige une décision dédiée, la mise à jour d'`AGENTS.md`, et la mise à jour légale associée | ✅ Accepté | 2026-11-18 | §0.4, §2.6, `AGENTS.md` §1 |
| `ADR-019` | Code applicatif original **propriétaire** : notice `LICENSE` racine, métadonnée `UNLICENSED` ; licences et droits des composants tiers inchangés | ✅ Accepté | 2026-11-18 | Choix du responsable du projet ; `C-00` ; aucune attribution ou cession de droits inventée ; revue qualifiée de distribution GPL requise (§7.2) |
| `ADR-020` | Découper `G0` en trois sous-portes honnêtes (`G0-Auto` CI + visuel, `G0-Android` Chrome Android réel, `G0-Safari` Safari iPhone/iPad réel — marqué `BLOQUÉ` / `NON EXÉCUTÉ` faute d'iPhone disponible, jamais remplacé par WebKit émulé) ; autoriser l'extraction sans impact UX web de la phase 1 (`C-01` → `C-14`, `C-16`, `C-17`) sur CI standard verte tout en maintenant `G0` global ouvert | ✅ Accepté | 2026-11-18 | §1.3, plans de test Web Android / Web Safari |
| `ADR-021` | Figer la chaîne de repli local Web à trois échelons : `fairy-stockfish` (WASM) → `rust` (WASM Worker) → `fallback-evaluator.ts` (TS pur, thread principal, sans WASM). Le worker Rust remplace l'évaluateur TS comme repli du worker Fairy-Stockfish (défaillances réelles : poids 1,6/13 Mo, téléchargement NNUE, timeout, OOM de décodage), mais l'évaluateur TS reste le dernier recours quand WASM/`Worker` est indisponible ou que le worker Rust échoue à son tour — il n'est ni supprimé ni « remplacé » par `C-17`. Sans effet sur le natif, où Rust est en FFI et hors du domaine WASM | ✅ Accepté | 2026-11-22 | §0.3, §2.5.1, `C-17` |
| `ADR-022` | Conserver l'analyse en direct pendant la partie, **y compris dans les modes où aucune aide n'est affichée** (`humanVsBot`, `humanVsHumanLocal`) : elle ne sert pas l'affichage mais le dictionnaire d'évaluations que lit la revue de partie. L'extinction de l'analyse hors mode `analysis`, avec revue calculée à la demande après la partie, reste une option ouverte **subordonnée à une mesure de qualité** avec les moteurs légers `fairy-stockfish-hce` / `fairy-stockfish-nnue` ; elle n'est pas décidée ici. Conséquence assumée : le coût mémoire de l'analyse permanente (128 Mio par instance) n'est pas réduit par cette décision | ✅ Accepté | 2026-11-23 | [`ADR-022`](../../decisions/ADR-022-live-analysis-for-review.md), [`analyses/revue-evaluations-en-direct.md`](../../explanation/revue-evaluations-en-direct.md), §0.5 |

| 2026-11-23 | Décision `ADR-022` : l'analyse en direct reste allumée pendant la partie dans tous les modes, y compris ceux sans aide affichée, pour alimenter le dictionnaire d'évaluations de la revue ; l'extinction hors mode `analysis` et la revue à la demande restent ouvertes, subordonnées à une mesure de qualité avec les moteurs légers. Note d'appui sur les conséquences d'une revue sans moteur ([`revue-evaluations-en-direct.md`](../../explanation/revue-evaluations-en-direct.md)). |
---

## 11. Annexes

### Annexe A — Audit mobile web condensé (F1–F18)

Détail complet et extraits de code : [`docs/roadmap/archive/responsive-mobile-chrome-safari-plan.md`](../archive/responsive-mobile-chrome-safari-plan.md).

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
| `mobile-native-architecture-and-testing.md` | Audit de portabilité, comparatif d'options, ports, stratégie de tests | Skia reporté après profilage (`ADR-005`) ; monorepo engagé en phase 1 (le document le jugeait prématuré) ; WebKit ajouté aux tests mobiles ; références de lignes et tailles de fichiers à considérer comme obsolètes |

[`docs/roadmap/deferred/architecture-improvement-plans.md`](../deferred/architecture-improvement-plans.md) est classé en ajourné et recoupe plusieurs tâches de cette feuille de route :

- point 2 (God objects) recoupe C-07/C-08 ;
- point 8 (polices locales) recoupe W-11 ;
- point 9 (persistance centralisée) recoupe C-03 ;
- point 12 (cache IndexedDB) est postérieur à la phase 4 ;
- point 14 (accessibilité) recoupe W-07 et P-08.

[`docs/roadmap/deferred/pattern-detection-design.md`](../deferred/pattern-detection-design.md) documente le chantier post-roadmap
de détection de motifs tactiques, d'ouverture et de finale (`ADR-017`) ; ses garde-fous anti-dette sont
rattachés à `C-00`, `C-02`, `C-06`–`C-09`, `C-11`–`C-13`, `N-05`, `ADR-011`, `P-03`–`P-06`, `P-12` et
§7.2.

### Annexe C — Cartographie des fichiers

| Fichier / dossier actuel | Devient | Nature |
|---|---|---|
| `src/modules/xiangqi-core/` (hors hook) + constantes matérielles de `captured-pieces.ts` / `fallback-evaluator.ts` | `packages/core/xiangqi-core` | déplacement + unification |
| `src/modules/pgn-parser/`, `pgn-export/pgn-export.ts` | `packages/core/pgn` | déplacement |
| `src/modules/game-database/`, `game-review/accuracy.ts`, `time-control/clock.ts` | `packages/core/...` | déplacement |
| `src/modules/engine/` (parties pures + `chessdb`/`remote-api`) | `packages/core/engine` | déplacement |
| `src/modules/engine/opponent-level.ts` | `packages/core/engine/opponent-level.ts` | réécriture clean-room (`C-00`, livrée) + déplacement |
| `src/modules/game-mode/` (fonctions pures) | `packages/core/game-mode` | déplacement |
| `src/modules/i18n/` (hors contextes) | `packages/core/i18n` | déplacement |
| `src/modules/board-ui/themes.ts` (+ tokens sémantiques d'overlays) | `packages/design/themes.ts` | déplacement + extension |
| Géométrie de `XiangqiBoard.tsx`, `BoardGrid.tsx`, `board-drawing.tsx`, `pv-arrow.ts` | `packages/design/geometry` | extraction |
| `packages/ui/src/PieceIcon.tsx` | `packages/design/icons` + renderers | conversion |
| `src/modules/board-ui/LicenseModal.tsx` | `apps/web/...` + équivalent `apps/mobile/...` | contenu filtré par plateforme (MIT partout ; GPLv3 Web + Android uniquement) |
| `src/modules/board-ui/` (composants) | `apps/web/modules/board-ui` | déplacement |
| `src/App.tsx`, `index.html`, `vite.config.ts`, `public/` | `apps/web/` | déplacement (C-15) |
| `public/engine/` (WASM Fairy-Stockfish + archive sources, + WASM `rust`) | `apps/web/public/engine` | déplacement (strictement exclu d'iOS) |
| `scripts/fairy-stockfish/package-engine-source.sh` | `scripts/fairy-stockfish/package-engine-source.sh` | extension sources + flags Android NDK (`P-02`/`R-03`) |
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
bun run typecheck:core         # vérification TS stricte sans DOM de packages/core
bun run --cwd packages/core typecheck
bun run --cwd apps/web dev     # après C-15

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
| 2026-11-17 | Création de la feuille de route unique ; archivage des deux documents dans `docs/old/` ; décisions `ADR-001`–`ADR-008` consignées |
| 2026-11-18 | Intégration de la stratégie licences et moteurs multi-plateforme (`ADR-000`, `ADR-007` révisée, `ADR-015`, `ADR-016`) : Android en Variante A (Fairy-Stockfish en sous-processus UCI séparé + sources GPLv3 en HTTPS, **sans OEX**), zéro GPLv3 sur iOS, vendorisation de `tranbaocuongwp-wq/co-tuong` (`engine/` v0.8.2, MIT) dans `packages/rust-engine` sur Web/Android/iOS (défaut local iOS) avec checklist d'audit §2.5.2, mise en avant de ChessDB/API sur iOS, hygiène `LICENSE` + `opponent-level.ts` (`C-00`), mise à jour des phases 1–4, CI, risques et annexes |
| 2026-11-18 | Android prioritaire ; décision iOS après la bêta Android ; Safari mobile reste obligatoire. Essai Rust anticipé et publication Android indépendante de la parité et de Fairy-Stockfish. |
| 2026-11-18 | Clarification du périmètre (`ADR-018`) : `AGENTS.md` §1 et §0.4/§2.6 ne présentent plus « client-only, sans backend » comme un interdit définitif mais comme l'état de la v1 ; ajout de [`server-features-and-accounts.md`](../deferred/server-features-and-accounts.md) (comptes, paiements, bases de données) et des garde-fous de conception associés. |
| 2026-11-18 | Intégration des garde-fous anti-dette (`ADR-017`) pour la future détection de motifs tactiques, d'ouverture et de finale ([`docs/roadmap/deferred/pattern-detection-design.md`](../deferred/pattern-detection-design.md)) : séquencement hors `G0`–`G4` (§1.3), tokens et primitives d'overlays sans filtre SVG obligatoire (§2.3, `C-08`, `C-09`, `C-11`, `N-05`), frontière UCI et provenance d'évaluation (§2.5.3, `C-06`), unification matérielle, modèles structurés, discipline zéro allocation pour Hermes et portabilité Vite+Metro (`C-02`, `C-07`, `C-12`, `C-13`, §4.5), extensibilité UX/consentement (`ADR-011`, `P-03`–`P-06`, `P-12`) et hygiène de provenance des données théoriques (`C-00`, §7.2) ; structuration de `docs/` (`architecture/`, `analyses/`, `roadmap/{current,deferred,archive}/`, `test-plans/`). |
| 2026-11-18 | `C-00` livré en code (🟨) : notice propriétaire racine (`ADR-019` accepté), métadonnée `UNLICENSED`, réécriture Boltzmann / Gumbel-max sans `Skill::pick_best`, politique et inventaire de provenance, libellés et notice applicative dans les 8 langues. 973 tests verts, couverture du sélecteur à 100 %, 2 E2E ciblés Chromium verts ; matrice E2E standard/CI, G0 réel et conformité de release non acquis. |
| 2026-11-18 | Plans de validation séparés Web Android / Chrome et Web Safari / iPhone-iPad (version 1.0), protocole commun 2.0, IDs hérités conservés, campagnes et preuves par build/SHA et appareil, liens README/AGENTS/docs actualisés ; aucune exécution physique ni promotion de statut `G0`/`C-00`. |
| 2026-11-18 | Préparation pré-G0 : installation Bun figée, correctif iPad à identité Mac (huit tests), E2E mobiles étendus à sept cas, références strictes et workflow visuel Linux manuel, relevé de preuves. 985 tests avec couverture et 49 E2E locaux sur bundle de production/Chromium 153 de substitution ; CI standard, WebKit, références relues et appareils réels restent attendus. Aucun statut de livraison ni G0 promu, aucun chantier natif/extraction ouvert. |
| 2026-11-18 | Synchronisation avec les PR #45/#46 : conserver `ADR-018` pour les directions serveur futures déjà acceptées sur `main` ; numéroter le choix de licence propriétaire `ADR-019` et actualiser ses références, sans changer le choix ni le périmètre. |
| 2026-11-18 | Retour utilisateur Chrome Android : correction préparée du débordement après prises et des miniatures à lettres en thème icônes. Compartiments adaptatifs et dessin SVG partagé avec le plateau ; deux régressions mobiles ajoutées (neuf cas par navigateur), plans cibles 1.2 / protocole 2.2. Retest physique attendu (`WA-UI-001`/`WA-UI-002`), aucun jalon ni statut promu. |
| 2026-11-18 | Décision `ADR-020` (découpage honnête de `G0` en `G0-Auto` / `G0-Android` / `G0-Safari`, Safari iOS maintenu `BLOQUÉ` / `NON EXÉCUTÉ` faute d'iPhone), clôture CI de `C-00` (`✅`), durcissement anti-flake WebKit de `W-12` (`✅`, 10 cas par projet mobile), et livraison de `C-01` + `C-02` (`✅`) : workspaces Bun et extraction de `@xiangqi-forge/core` (10 sous-chemins TS purs sans DOM, constantes matérielles unifiées, `ANALYSIS_AID_DEFINITIONS`, `ReviewExplanationCode`, `createLazySubcatalog` portable Vite+Metro, `GameCatalog` pur avec quarantaine de `memorable-games-data.ts`, garde-fous AST/couverture/Sonar ; 1 055 tests verts, JS +0,15 %, CSS identique). |
| 2026-11-18 | Retour utilisateur Chrome Android (Galaxy S26) et validation de `ADR-011` : ajout de `W-15` à `W-18` (prioritaires avant `W-13`, `G0-Android` et `C-03`) pour livrer la page d'accueil compacte sans scroll (3 actions + « Plus »), les écrans `setup` plein écran sans échiquier (`humanVsBot`, `humanVsHumanLocal`, `lab`) et le shell `board` `100dvh` zéro scroll style *Xiangqi One* avec mini-bandeau d'évaluation 1 ligne et tiroirs mobiles ; cadrage détaillé dans [`mobile-web-ux-remediation-strategy.md`](../../explanation/mobile-web-ux-remediation-strategy.md) et défauts `WA-UX-003`–`WA-UX-005` consignés au plan Android (PR #54). |
| 2026-11-18 | Livraison de `W-15` (lot 1 de `ADR-011`, PR #55) : modèle d'écran pur `AppScreen` (`home` \| `setup` \| `board`) et `NavigationTarget` dans `@xiangqi-forge/core/game-mode`, composant `HomeScreen` `100dvh` sans scroll (portrait 320–430 px, paysage 844×390, desktop) avec 3 actions principales, tiroir/modale « Plus », préférences rapides 44 px, i18n 8 langues, retour à l'accueil protégé par `InterruptGameModal`, démarrage différé du moteur WASM hors `home` (`WA-UX-003`), tests unitaires et E2E/axe desktop & mobile. |
| 2026-11-18 | Livraison de `W-16` (lot 2 de `ADR-011`) : écran plein écran `SetupScreen` `100vh`/`100dvh` sans échiquier et sans scroll (portrait 320–430 px, paysage `844×390`, desktop) pour `humanVsBot` (grille 2×2 des 4 bots, camp segmenté, cadence), `humanVsHumanLocal` (résumé face-à-face, cadence) et `lab` (bot sur-mesure + `CustomDifficultyModal`, camp, cadence, moteur d'analyse + `EngineSettingsModal`, interrupteurs d'aides initiales 44 px), modale `ModalShell` de cadence personnalisée, i18n 8 langues (`ui.setup`), moteur WASM limité à `board` (`shouldRunEngineOnScreen`), garde `requestReconfigure` (confirmation si partie en cours, remasquage immédiat de l'échiquier sur reconfiguration, maintien sur `board` pour Rejouer — `WA-UX-005`), tests unitaires et E2E/axe desktop & mobile. |
