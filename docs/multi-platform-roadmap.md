# Feuille de route — Web responsive et applications natives Android / iOS

> **Plan unique de référence.** Base d'analyse : commit `9a12691` de `main`
> (branche `arena/5e325ce1-xiangqi-forge`), état au 2026-11-17.
>
> Ce document remplace et archive :
> - `docs/old/responsive-mobile-chrome-safari-plan.md` (plan responsive web, 2026-11-17) ;
> - `docs/old/mobile-native-architecture-and-testing.md` (architecture native, 2026-11-16).
>
> Les documents archivés restent consultables pour l'historique et les détails ligne à ligne,
> mais **ne sont plus la référence d'exécution**. Toute évolution de ce plan se fait ici.
>
> Convention de statut : `⬜ Planifié` · `🔄 En cours` · `✅ Livré` (avec commit/PR).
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

### 0.3 Principes

1. **Le web d'abord.** L'app web est le produit de référence ; elle doit être solide sur les
   trois cibles navigateur avant d'ouvrir le chantier natif.
2. **Extraire avant de porter.** Aucun code React Native avant que les ports, la géométrie,
   les thèmes et les icônes soient dans les paquets partagés.
3. **Une seule source de vérité par contenu.** Couleurs, géométrie et artwork vivent dans
   `packages/design` ; les renderers web/natifs ne contiennent aucun choix de thème.
4. **Deux UI, un cœur.** Les règles, le PGN, l'i18n, le moteur logique et les tests restent
   uniques.
5. **Client-only, sans backend.** Aucun serveur, aucune bibliothèque d'état, aucun routeur
   web (règles `AGENTS.md`). Le natif peut utiliser une navigation native si nécessaire,
   mais l'app reste hors-ligne.
6. **Tout changement a un test.** Les règles et le cœur : Vitest. Le web : Playwright.
   Le natif : Maestro + tests de contrat. Aucun test existant affaibli.

### 0.4 Critères de succès

| Domaine | Objectif mesurable |
|---|---|
| Web responsive | Aucun débordement horizontal de 320 à 430 px ; Lighthouse mobile ≥ 85 (perf) et ≥ 95 (a11y) ; E2E mobile vert |
| Cœur partagé | 100 % des règles/PGN/i18n/moteur logique dans `packages/core` ; ~900 tests verts ; bundle web stable (±5 %) |
| MVP natif | Partie complète hors-ligne contre le bot sur Android et iOS ; démarrage à froid < 2,5 s sur milieu de gamme ; latence tactile p95 < 50 ms |
| Parité | 100 % de la matrice « must-have » ; NPS moteur natif ≥ 1,5× le WASM sur le même appareil (à calibrer) |
| Stores | Applications approuvées, crash-free ≥ 99,5 %, mise à jour JS/native maîtrisée |

### 0.5 État actuel

- ✅ Audit web mobile et plan détaillé (archivés, repris en phase 0).
- ✅ Audit de portabilité et comparatif d'options (archivé, repris en phase 1).
- ⬜ Aucun correctif responsive implémenté.
- ⬜ Aucun paquet partagé, aucun port, aucune app native.

---

## 1. Vue d'ensemble

### 1.1 Diagramme cible

```
xiangqi-forge/
├── apps/
│   ├── web/                  # app actuelle (React DOM, Vite, Tailwind, SVG)
│   │   └── cibles : desktop, Chrome Android, Safari iOS
│   └── mobile/               # Expo / React Native (nouveau)
│       └── cibles : Android natif, iOS natif
├── packages/
│   ├── core/                 # TS pur : règles, PGN, i18n, moteur logique, hooks
│   ├── design/               # tokens, géométrie, icônes, assets vectoriels
│   └── test-support/         # faux transports, fixtures, suites de contrat
├── docs/
│   ├── multi-platform-roadmap.md   ← ce document
│   └── old/                        ← documents archivés
└── package.json              # workspaces Bun
```

### 1.2 Phases, efforts et portes

| Phase | Objectif | Effort* | Porte de sortie |
|---|---|---|---|
| **0. Web responsive** | Rendre les trois cibles navigateur solides | 2–3 sem. | **G0** : DoD responsive + E2E mobile vert |
| **1. Socle partagé** | Extraire ports, cœur, design ; monorepo, web inchangé | 2–3 sem. | **G1** : web iso-fonctionnel, tests de contrat verts |
| **2. MVP natif** | Expo, plateau, gestes, bot HCE, hors-ligne | 4–6 sem. | **G2** : partie complète Android + iOS |
| **3. Parité native** | Moteur natif production, analyse, revue, base de parties | 6–10 sem. | **G3** : matrice de parité + benchmarks |
| **4. Stores** | Bêta, conformité, publication, suivi | 2–4 sem. | **G4** : approbation + crash-free ≥ 99,5 % |

\* À temps plein, un développeur senior React/TypeScript, avec renfort C++/mobile en phase 3.
Doubler en solo à temps partiel. Ajouter 20–30 % pour une première expérience React Native.

**Jalons cumulés :** MVP natif à ~8–12 semaines, parité + stores à ~16–26 semaines (hors délais
de review Apple/Google).

### 1.3 Règles de séquencement

- Phase 0 **avant** phase 1 pour les fichiers qu'elle modifie (App, plateau, modales, moteur).
- Les paquets (`packages/core`, `packages/design`) peuvent être créés dès la fin de la
  première PR de phase 0 ; ne pas déplacer l'app web avant la phase 1.15.
- Le **spike moteur natif** (N-02) démarre au début de la phase 2 et peut être anticipé
  pendant la phase 1 : c'est le risque technique n° 1.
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
| Parser UCI, conversion des scores, MultiPV, Elo, schémas de réglages | `packages/core` | `packages/core` | ✅ 100 % |
| `EngineService` : file, routage, attribution, debounce | `packages/core` | `packages/core` | ✅ ~90 % après port |
| `OpponentEngine`, force du bot | `packages/core` | `packages/core` | ✅ ~90 % |
| Hooks de session et d'analyse | `packages/core` | `packages/core` | ✅ après injection des ports |
| Transport UCI | `WebWorkerUciTransport` | `NativeStockfishUciTransport` | ❌ port |
| Binaire moteur | Fairy-Stockfish WASM | Fairy-Stockfish C++ ARM64 | ❌ même source C++ |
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

### 2.5 Moteur natif

- Le code TypeScript (commandes UCI, parsing, attribution, multi-PV, Elo) est réutilisé.
- Seul le transport change : module natif Expo (Swift/Kotlin + C++) qui parle au binaire
  Fairy-Stockfish compilé pour ARM64.
- **Pas de JSI brut nécessaire** : l'échange UCI est textuel et à basse fréquence. L'API
  Expo Modules suffit, avec un pont C++ partagé. JSI/Nitro seulement si les mesures montrent
  un surcoût significatif.
- HCE par défaut sur mobile ; NNUE (~12,9 Mo) en téléchargement optionnel, vérifié par hash.
- Threads bornés par les cœurs disponibles ; hash limité ; `stop`/`quit` propres ;
  gestion du passage en arrière-plan et des avertissements mémoire iOS.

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

## 4. Phase 1 — Socle partagé (web inchangé)

**Objectif :** préparer la réutilisation sans changer le comportement de l'app web.

**Porte G1 :** l'app web est iso-fonctionnelle, le bundle varie de moins de 5 %, les ~900 tests
restent verts, les tests de contrat passent sur le transport web.

### 4.1 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| C-01 | Workspaces Bun | Racine workspaces, `packages/*`, `apps/*` (l'app peut rester à la racine jusqu'à C-15) | `bun install` reproductible, scripts inchangés | ⬜ |
| C-02 | Extraire `packages/core` | Règles, PGN, horloges, revue, game modes, i18n, parties pures du moteur | Imports mis à jour, tests verts | ⬜ |
| C-03 | Port stockage | `KeyValueStorage`, adaptateur `localStorage`, migration des contextes et réglages | Aucun `localStorage` hors adaptateur | ⬜ |
| C-04 | Port feedback | `FeedbackService`, adaptateur Web Audio | Aucun `AudioContext` hors adaptateur | ⬜ |
| C-05 | Port export | `FileExporter`, adaptateur navigateur | `usePgnExport` sans `Blob`/`document` | ⬜ |
| C-06 | Port UCI | `UciTransport`, `WebWorkerUciTransport`, refactor `engine-service`/`opponent-engine` | Mêmes résultats UCI, tests de contrat verts | ⬜ |
| C-07 | Découpler les hooks | Supprimer `window`/`document`/`localStorage` directs ; injecter les ports | Cœur testable en Node pur | ⬜ |
| C-08 | Géométrie et machine de drag | `posToCoords`, `coordsToPos`, snapping, `getHandDrawnLinePath`, `getScissorCutPoints`, FSM de drag | Aucun type DOM/SVG dans la géométrie | ⬜ |
| C-09 | Tokens de design | Déplacer `BoardTheme`, `PieceTheme`, presets, capacités | Catalogue unique, tests de complétude | ⬜ |
| C-10 | Icônes déclaratives | Convertir `PieceIcon.tsx` en `IconScene` | Rendu web identique (captures) | ⬜ |
| C-11 | Renderers web | `IconScene`, `BoardScene` côté web | Aucun choix de thème dans les renderers | ⬜ |
| C-12 | Garde-fous | Étendre `module-boundaries.test.ts`, `check-jsx-literals`, tsconfig | Violations = CI rouge | ⬜ |
| C-13 | Tests de contrat | Suite commune transports/stockage/feedback/export | Même suite exécutable web et natif | ⬜ |
| C-14 | CI, couverture, Sonar | Chemins workspaces, coverage, `sonar-project.properties` | CI verte, couverture conservée | ⬜ |
| C-15 | Déplacer l'app web | `apps/web/` (PR dédiée, aucun changement fonctionnel) | Build et déploiement identiques | ⬜ |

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
  // options : Threads, Hash
  // « go depth N » → au moins une ligne « info » puis « bestmove »
  // « stop » → « bestmove » rapide
  // erreur d'initialisation → statut « error » + fallback
  // dispose → plus aucun callback
}
```

La même suite doit passer sur `WebWorkerUciTransport` (Vitest navigateur/happy-dom avec faux
worker), puis sur `NativeStockfishUciTransport` (mock en Phase 1, moteur réel en Phase 3).

### 4.4 DoD de la phase 1

- [ ] Aucun comportement visible modifié sur le web.
- [ ] `packages/core` et `packages/design` sans dépendance DOM/React Native.
- [ ] Tests de contrat verts ; couverture conservée.
- [ ] Bundle web stable ; déploiement Cloudflare inchangé.
- [ ] `AGENTS.md` mis à jour (arborescence, commandes workspaces).

---

## 5. Phase 2 — MVP natif Android + iOS

**Objectif :** une application Expo autonome, hors-ligne, couvrant le parcours essentiel :
jouer contre le bot, analyser la position avec le moteur HCE, importer/exporter du PGN,
changer de thème et de langue.

**Porte G2 :** partie complète et analyse de base sur Android et iOS réels, sans réseau.

### 5.1 Périmètre MVP

| Fonction | MVP (phase 2) | Parité (phase 3) |
|---|---|---|
| Plateau, pièces, sélection, coups légaux | ✅ | — |
| Tap-to-move et drag tactile | ✅ | — |
| Horloges et cadences | ✅ | — |
| Solo vs bot (HCE, difficultés) | ✅ | — |
| Analyse locale : évaluation, meilleur coup, PV | ✅ (HCE) | MultiPV complet, graphe, flèches |
| PGN import/export/partage | ✅ | Base de parties et recherche |
| 8 langues | ✅ | — |
| Thèmes : sous-ensemble | ✅ (3–4 thèmes) | Parité complète |
| Réglages moteur | ✅ (local HCE) | NNUE, threads avancés |
| Persistance | ✅ (MMKV) | Migration/export |
| Audio + haptique | ✅ | — |
| Revue de partie | ❌ | ✅ |
| Base de parties mémorables | ❌ | ✅ |
| Laboratoire, bot-vs-bot, difficulté personnalisée | ❌ | ✅ |
| Moteurs distants (ChessDB, API personnalisée) | ❌ | Optionnel |

### 5.2 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| N-01 | Squelette Expo | Workspace `apps/mobile`, development build, EAS, Metro `watchFolders` | App vide démarre sur Android et iOS | ⬜ |
| N-02 | **Spike moteur natif** | Compiler HCE Android NDK + xcframework iOS ; smoke UCI ; mesures | `bestmove` obtenu sur les deux plateformes, NPS mesuré | ⬜ |
| N-03 | Transport natif HCE | `NativeStockfishUciTransport` derrière le port | Suite de contrat verte sur appareil | ⬜ |
| N-04 | Plateau RNSVG | Grille, rivière, palais, coordonnées, thèmes | Rendu conforme aux captures web | ⬜ |
| N-05 | Pièces et calques | Pièces, sélection, derniers coups, échec, flèche PV | Interactions visibles et fluides | ⬜ |
| N-06 | Gestes | Tap, drag, snapping, seuils, second pointeur | Parité de comportement avec le web | ⬜ |
| N-07 | Câblage du cœur | Session, modes analyse/solo/local, horloges | Partie complète contre le bot | ⬜ |
| N-08 | i18n et thèmes | Dictionnaires partagés, 3–4 thèmes, réglages | Changement de langue/thème persistant | ⬜ |
| N-09 | Stockage MMKV | Adaptateur `KeyValueStorage` | Préférences et partie restaurées | ⬜ |
| N-10 | Audio et haptique | `FeedbackService` natif | Sons et vibrations sur coup/échec | ⬜ |
| N-11 | PGN | Document picker, partage, presse-papiers | Import/export aller-retour | ⬜ |
| N-12 | Réglages moteur | Écran local, bornes, threads | Valeurs prises en compte par le moteur | ⬜ |
| N-13 | E2E Maestro | Lancement, partie, undo, PGN, réglages, rotation | Scénarios verts sur émulateur/simulateur | ⬜ |
| N-14 | Performance et mémoire | Démarrage, frames, mémoire, batterie | Cibles §0.4 tenues ou écarts documentés | ⬜ |
| N-15 | Bêta interne | TestFlight interne + Play internal | 10 testeurs, retours consolidés | ⬜ |
| N-16 | Documentation | Commandes, architecture mobile, `AGENTS.md` | Docs à jour | ⬜ |

### 5.3 Porte technique du spike moteur (N-02)

À l'issue du spike, décision explicite :

- **GO** : le moteur répond et les performances sont supérieures au WASM → poursuivre.
- **GO conditionnel** : le moteur fonctionne mais l'intégration demande plus de temps →
  réduire le périmètre MVP (HCE uniquement, NNUE en phase 3).
- **NO-GO** : blocage de compilation/chargement → ne pas continuer le natif à l'aveugle ;
  options : reporter, utiliser une WebView moteur (dégradé), ou revoir la cible iOS.

Ce point de décision doit être consigné dans ce document (statut + date + mesures).

### 5.4 DoD de la phase 2

- [ ] Installation et lancement sur Android et iOS réels.
- [ ] Partie complète hors-ligne contre le bot, y compris reprise après mise en arrière-plan.
- [ ] Analyse HCE : score, meilleur coup, PV.
- [ ] PGN import/export, 8 langues, thèmes, audio/haptique.
- [ ] Maestro vert ; aucune erreur native bloquante.
- [ ] Mesures de démarrage, frames, mémoire et NPS consignées.

---

## 6. Phase 3 — Moteur natif de production et parité

**Objectif :** atteindre la parité fonctionnelle avec le web et industrialiser le moteur natif.

**Porte G3 :** matrice de parité « must-have » à 100 %, benchmarks validés, mémoire stable sur
appareils anciens.

### 6.1 Backlog de phase

| ID | Tâche | Détail | Critère | Statut |
|---|---|---|---|---|
| P-01 | Moteur natif production | Threads, hash, `stop`/`quit`, cycle de vie, erreurs | Recherche annulable, aucune fuite | ⬜ |
| P-02 | NNUE optionnel | Téléchargement, hash, stockage, licence | Activation/désactivation sans crash | ⬜ |
| P-03 | Analyse complète | MultiPV, graphe d'évaluation, flèches, bannière | Parité visuelle et fonctionnelle | ⬜ |
| P-04 | Revue de partie | Précision, coups, navigation | Parité avec le web | ⬜ |
| P-05 | Base de parties | Catalogue, recherche, import | Parité avec le web | ⬜ |
| P-06 | Laboratoire et modes avancés | Aides, bot-vs-bot, difficulté personnalisée | Parité avec le web | ⬜ |
| P-07 | Parité des thèmes | Tous les thèmes + capacités par plateforme | Aucun thème à moitié rendu | ⬜ |
| P-08 | Accessibilité native | VoiceOver/TalkBack, tailles, contraste | Parcours principaux annoncés | ⬜ |
| P-09 | Mémoire et arrière-plan | Jetsam, background, rotation, appels | 30 min de session sans crash | ⬜ |
| P-10 | Benchmarks | NPS, démarrage, frames, batterie vs web | Écarts documentés | ⬜ |
| P-11 | Recette de parité | Matrice + captures + scénarios | Sign-off produit | ⬜ |

### 6.2 Matrice de parité « must-have »

Doit être à 100 % avant la phase 4 :

- plateau, coups légaux, échec/échec et mat, nulle ;
- horloges et cadences ;
- solo vs bot (toutes difficultés) ;
- analyse : score, meilleur coup, PV, MultiPV ;
- PGN import/export ;
- 8 langues ;
- thèmes et coordonnées ;
- réglages et persistance ;
- audio et haptique ;
- revue de partie ;
- base de parties ;
- laboratoire et bot-vs-bot.

### 6.3 Cibles techniques

| Mesure | Cible | Méthode |
|---|---|---|
| NPS natif vs WASM | ≥ 1,5× sur le même appareil | Benchmark à profondeur fixe, 5 runs |
| Démarrage à froid | < 2,5 s (milieu de gamme) | Mesure instrumentée |
| Latence tactile | p95 < 50 ms | Traces de gestes |
| Mémoire pic | < 250 Mo (HCE), < 400 Mo (NNUE) | Profileur, appareil 3–4 Go |
| Taille de téléchargement | < 80 Mo hors NNUE | Build release |
| Crash-free | ≥ 99,5 % | Monitoring |

Les cibles sont à recalibrer après N-14.

### 6.4 DoD de la phase 3

- [ ] Matrice must-have à 100 %.
- [ ] NNUE optionnel fonctionnel et documenté.
- [ ] Aucun crash ni fuite sur la matrice d'appareils.
- [ ] Benchmarks et captures consignés.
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
| R-03 | GPLv3 et sources | Offre de sources natives, écran licence, archive | Conformité validée (juridique) | ⬜ |
| R-04 | Fiches store | Captures, descriptions, mots-clés, vidéo | Fiches complètes et localisées | ⬜ |
| R-05 | Bêta externe | TestFlight public / Play closed testing | 50+ testeurs, crash-free stable | ⬜ |
| R-06 | Déploiement progressif | Staged rollout, plan de rollback | Rollback testé | ⬜ |
| R-07 | Mises à jour | `expo-updates` (JS) vs release native | Procédure documentée | ⬜ |
| R-08 | Monitoring | Crashs, performances, retours | Tableau de bord + alertes | ⬜ |
| R-09 | Documentation de release | Runbook, versioning, support | Runbook validé | ⬜ |

### 7.2 Points de conformité

- **GPLv3 de Fairy-Stockfish** : la distribution native doit offrir les sources
  correspondantes (binaire + NNUE), comme le fait déjà `LicenseModal` pour le WASM. Faire
  valider la compatibilité avec les conditions de l'App Store avant R-01.
- **Règle Apple 4.2** : l'app doit apporter de la fonctionnalité native réelle (moteur
  hors-ligne, haptique, partage, performance) ; éviter toute apparence de simple WebView.
- **Android 16 Ko** : compiler les bibliothèques natives avec un alignement de page de
  16 Ko pour les exigences Play récentes (`-Wl,-z,max-page-size=16384`).
- **Manifeste de confidentialité iOS** : déclarer les APIs sensibles utilisées.
- **Export compliance** : chiffrement standard (HTTPS) généralement exempté ; documenter.
- **Taille de l'app** : NNUE hors bundle par défaut.

### 7.3 DoD de la phase 4

- [ ] Applications approuvées et publiées.
- [ ] Crash-free ≥ 99,5 % sur 7 jours.
- [ ] Conformité GPL et confidentialité validée.
- [ ] Runbook de release et rollback testé.
- [ ] Rétrospective et mise à jour de cette feuille de route.

---

## 8. Tests et CI transverses

### 8.1 Pyramide

| Niveau | Outil | Périmètre | Bloquant ? |
|---|---|---|---|
| Unitaire cœur | Vitest (Node) | Règles, PGN, moteur logique, i18n, design | ✅ |
| Contrat | Vitest | `UciTransport`, stockage, feedback, export | ✅ |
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
- **Tests de contrat exécutés deux fois** : adaptateur web en CI, adaptateur natif sur
  émulateur/appareil (mock en phase 1, réel en phase 3).
- **Parité des icônes** : hash des scènes vectorielles identique dans les deux bundles ;
  captures comparées avec tolérance de police.

### 8.3 CI

| Workflow | Contenu | Remarque |
|---|---|---|
| `ci.yml` (actuel) | Checks, tests unitaires, E2E desktop, Sonar, déploiement | À étendre avec les projets mobiles |
| `ci-web.yml` (phase 1) | Workspaces, web, Playwright desktop + mobile | Peut rester dans `ci.yml` |
| `ci-mobile.yml` (phase 2) | Typecheck, tests, build Android, Maestro | iOS via EAS Build (macOS coûteux) |
| Release mobile | EAS Build/Submit, staged rollout | Secrets et signing gérés hors dépôt |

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
| Pont moteur natif plus complexe que prévu | Moyenne | Élevé | Spike N-02 timeboxé ; GO/NO-GO explicite ; HCE d'abord | Pas de `bestmove` en 2 semaines |
| GPLv3 incompatible avec l'App Store | Faible–moyenne | Élevé | Revue juridique avant R-01 ; offre de sources ; alternative de licence si nécessaire | Avis juridique négatif |
| Dérive entre UI web et native | Élevée | Moyen | Cœur et design partagés, tests de contrat, matrice de parité, captures | 2 bugs identiques non corrigés ensemble |
| Mémoire iOS (Jetsam) avec NNUE | Moyenne | Élevé | HCE par défaut, NNUE optionnel, hash borné, tests sur appareils anciens | Crash lors de P-02 |
| Complexité du monorepo / outillage | Moyenne | Moyen | Migration par PR, shims temporaires, CI ajustée à chaque étape | Build web instable après C-01/C-15 |
| Coût CI iOS | Élevée | Moyen | EAS Build cloud, tests iOS limités aux nuits/releases | Facture macOS en hausse |
| Scope creep du MVP | Élevée | Moyen | Périmètre §5.1 verrouillé, tout ajout passe en phase 3 | Nouvelle fonction demandée en phase 2 |
| Divergence React 18/19 | Moyenne | Faible–moyen | Cœur sans API React spécifique, tests dans les deux apps, alignement en phase 1 | Peer dependency conflict |
| Refus store (4.2, confidentialité) | Faible | Élevé | Fonctionnalités natives réelles, manifeste de confidentialité, pré-soumission | Rejet d'une build |
| Équipe/capacité | Moyenne | Élevé | Jalons GO/NO-GO, périmètre réduit possible, pas de parallélisation | Retard > 3 semaines |

---

## 10. Journal des décisions

| ID | Décision | Statut | Date | Note |
|---|---|---|---|---|
| D1 | Web responsive avant le natif | ✅ Accepté | 2026-11-17 | Phase 0 |
| D2 | Deux applications + cœur partagé | ✅ Accepté | 2026-11-17 | Option C |
| D3 | React Native/Expo pour Android + iOS | ✅ Accepté | 2026-11-17 | Pas de Kotlin/Swift séparés |
| D4 | Pas de Capacitor comme cible finale | ✅ Accepté | 2026-11-17 | Repli possible seulement si report |
| D5 | `react-native-svg` d'abord, Skia sur seuil de profilage | ✅ Accepté | 2026-11-17 | Porte en phase 2 |
| D6 | Expo Modules API plutôt que JSI brut | ✅ Accepté | 2026-11-17 | UCI basse fréquence |
| D7 | HCE par défaut sur mobile, NNUE optionnel | ✅ Accepté | 2026-11-17 | Mémoire/taille |
| D8 | Moteur Playwright desktop-only | ✅ Accepté | 2026-11-17 | E2E mobile ciblé |
| D9 | Alignement des versions React web/natif | ⬜ À décider | — | Phase 1 |
| D10 | iOS minimum 16.4 pour les deux apps | ⬜ À décider | — | Cohérence avec Tailwind 4 |
| D11 | Architecture d'information mobile (accordéons vs onglets) | ⬜ À décider | — | Phase 0/2 |
| D12 | PWA installable | ⬜ Reporté | — | Après G4 |
| D13 | Monitoring (Sentry ou équivalent) | ⬜ À décider | — | Phase 4, opt-in |
| D14 | Identifiants et marque des apps | ⬜ À décider | — | Phase 2 |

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
| `src/modules/engine/` (parties pures) | `packages/core/engine` | déplacement |
| `src/modules/game-mode/` (fonctions pures) | `packages/core/game-mode` | déplacement |
| `src/modules/i18n/` (hors contextes) | `packages/core/i18n` | déplacement |
| `src/modules/board-ui/themes.ts` | `packages/design/themes.ts` | déplacement |
| Géométrie de `XiangqiBoard.tsx`, `BoardGrid.tsx`, `board-drawing.tsx` | `packages/design/geometry` | extraction |
| `src/modules/board-ui/PieceIcon.tsx` | `packages/design/icons` + renderers | conversion |
| `src/modules/board-ui/` (composants) | `apps/web/modules/board-ui` | déplacement |
| `src/App.tsx`, `index.html`, `vite.config.ts`, `public/` | `apps/web/` | déplacement (C-15) |
| `public/engine/` (WASM) | `apps/web/public/engine` | déplacement |
| — | `apps/mobile/` | nouveau |
| — | `packages/test-support/` | nouveau |

### Annexe D — Commandes

```bash
# Web (phase 0)
bun run dev -- --host 0.0.0.0
bun run typecheck
bun run test
bun run check:jsx-literals
bun run test:e2e
bun run test:e2e:mobile        # à ajouter (Pixel 7 + iPhone 14)

# Workspaces (phase 1)
bun install
bun --cwd apps/web run dev
bun --cwd packages/core run test

# Natif (phase 2)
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
