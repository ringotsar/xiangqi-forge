# Plans d'amélioration de l'architecture — Xiangqi Forge

> Document de travail. Base d'analyse : branche `arena/e7838a72-xiangqi-forge`
> (branchée sur `72eb051` de `main`), état au 2026-11-15.
> Les références de fichiers/lignes reflètent cette base ; vérifier avant d'appliquer.
>
> Convention de statut : `⬜ Planifié` · `🔄 En cours` · `✅ Livré` (avec le commit/PR).

## Synthèse

| # | Chantier | Effort | Risque | Prérequis | Statut |
|---|---|---|---|---|---|
| 5 | Build, configuration et docs obsolètes | 0,5–1 j | très faible | — | ✅ Livré (voir §5) |
| 1 | Dépendance inversée `xiangqi-core` → `board-ui` | 0,5–1 j | faible | — | ✅ Livré (`caa07df` sur `main`, vérifié) |
| 3 | Câblage `App.tsx` sans référence avant déclaration | 0,5–1 j | faible-moyen | avec 2a | ✅ Livré (câblage + test `app-wiring`) |
| 4 | I18n : littéraux français et défauts `t()` | ~3 j | moyen (PGN) | — | ⬜ |
| 2 | « God objects » (2a→2b→2c→2d) | ~6–8 j | élevé sur 2d | 3 avant 2a | ⬜ |

Séquence recommandée : **5 → 1 → 3 → 4 → 2**. Total ≈ 10–12 jours-homme en 5–7 PR
indépendantes, chacune avec tests verts et mise à jour d'`AGENTS.md` si une règle change
(le fichier l'exige).

Principes respectés partout (d'`AGENTS.md`) : client-only, pas de state library, pas de
routeur, pas de SSR, imports relatifs, tests centralisés dans `src/tests/`, aucun test
pré-existant affaibli, `AGENTS.md` tenu vrai à chaque changement de règle.

---

# Point 1 — Supprimer la dépendance inversée `xiangqi-core` → `board-ui`

**Statut : ✅ Livré dans `caa07df` sur `main` (« feat: refactor game-database structure and
adapt sample games for import UI », Ringo Tsar, 2026-11-15). Vérifié le même jour.**

## Note de vérification

- Déplacement `board-ui/sample-games.ts` → `game-database/sample-games.ts` (git rename),
  exports centralisés dans le barrel (`export * from './sample-games'`), re-export redondant
  `export { gameDatabase }` supprimé.
- Tous les importeurs migrés (`useXiangqiGameSession`, `PgnImportModal`, 6 suites de tests) ;
  `git grep "board-ui/sample-games" caa07df` → aucun résultat.
- Nouveau `src/tests/module-boundaries.test.ts` (103 lignes) : scanne `xiangqi-core`,
  `engine`, `pgn-parser` ; interdit les imports UI/modules haut niveau + `audio` hors
  `useXiangqiGameSession`. Documenter dans `AGENTS.md` §6 — fait dans le commit.
- Exécuté sur worktree détaché à `caa07df` (sans toucher à la branche de session) :
  `tsc --noEmit` clean ; `vitest run` **43 fichiers / 729 tests verts** ; test de mutation
  (import `board-ui` injecté dans `xiangqi-core/coordinates.ts`) → `module-boundaries`
  échoue comme attendu, revert → vert.
- ⚠️ Notre branche `arena/e7838a72-xiangqi-forge` ne contient PAS ce commit (basée sur
  `72eb051`) ; `origin/main` est à `caa07df`.
  **Décision 2026-11-15** : la branche de session est conservée telle quelle — elle ne
  couvrira que le point 5 ; le point 1 reste porté par `main`.

## Constat

- `src/modules/xiangqi-core/useXiangqiGameSession.ts:15` importe `SAMPLE_GAMES` depuis
  `../board-ui/sample-games` ; ligne 83 l'utilise pour la PGN par défaut
  (`options?.initialPgnString ?? SAMPLE_GAMES[0]?.pgn ?? ''`).
- `board-ui/sample-games.ts` est un **adaptateur de présentation** posé sur `game-database`
  (`gameDatabase.getSampleGames()` → `SampleGame` avec `description`).
- Le cœur (même via son hook, seul autorisé à toucher React) ne doit pas importer un
  module UI : sens des dépendances cassé, et un usage futur du cœur hors navigateur
  embarquerait `board-ui`.
- Importeurs de `SAMPLE_GAMES` : `PgnImportModal.tsx` (l. 28, 161, 600),
  `useXiangqiGameSession.ts`, et 6 fichiers de tests (`game-database`, `game-review`,
  `move-history`, `pgn-parser`, `xiangqi-game-session`).

## Objectif & argumentation

Rétablir le sens de dépendance : `board-ui` et `xiangqi-core` dépendent de `game-database`,
jamais l'inverse. `sample-games.ts` dérive de `game-database`, sans aucune dépendance UI
réelle — sa place naturelle est `game-database/`.

Options rejetées : réécrire le hook pour exiger `initialPgnString` (casse le comportement
par défaut et donc des tests verts sans bénéfice) ; dupliquer la PGN dans le hook (copie qui
dérirait).

## Plan

1. `git mv src/modules/board-ui/sample-games.ts src/modules/game-database/sample-games.ts` ;
   ajuster le docblock (`@packageDocumentation`, chemin relatif `./game-database`).
2. Exporter via le barrel : ajouter `export * from './sample-games'` dans
   `game-database/index.ts` ; supprimer le `export { gameDatabase }` redondant de
   `sample-games.ts` (déjà ré-exporté par le barrel) pour éviter les doubles exports.
3. Mettre à jour les imports (module root, convention AGENTS §4) :
   - `useXiangqiGameSession.ts` : `import { SAMPLE_GAMES } from '../game-database';`
   - `PgnImportModal.tsx` : `import { SAMPLE_GAMES } from '../game-database';`
   - Les 6 fichiers de tests : même source.
4. Ajouter un **test d'architecture** `src/tests/module-boundaries.test.ts` : scan récursif
   de `src/modules/xiangqi-core/**` (et des autres dossiers purs : `engine`, `pgn-parser`),
   assertion qu'aucun spécificateur d'import ne cible
   `board-ui|game-mode|solo-game|game-review|time-control|audio|theme|i18n|pgn-export`.
   ~30 lignes, verrouille la règle pour l'avenir.
5. Mettre à jour `AGENTS.md` §4/§6 si le chemin y apparaît ; README §Project Structure
   si mentionné.

## Risques & parades

- Double export `gameDatabase` via le barrel → résolu à l'étape 2, vérifié par `tsc`.
- `grep -rn "board-ui/sample-games"` doit être vide en fin de chantier.
- Comportement : aucun changement fonctionnel ; E2E `pgn-database.spec.ts` inchangé.

## Definition of done

`tsc --noEmit` clean ; `bun run test` vert (tests existants, chemins mis à jour) ; nouveau
test de boundaries vert ; `grep -rn "board-ui" src/modules/xiangqi-core src/modules/engine
src/modules/pgn-parser` vide ; `AGENTS.md` à jour.

**Effort** : 0,5–1 jour. **Dépendances** : aucune.

---

# Point 2 — Dégonfler les « god objects » (4 fichiers, 4 sous-chantiers)

**Statut : ⬜ Planifié**

## Constat global

| Fichier | Lignes | Responsabilités enchevêtrées |
|---|---|---|
| `board-ui/XiangqiBoard.tsx` | ~1 980 | SVG décoratif (`getHandDrawnLinePath:63`, `ChildDrawingRiver:95`, `ChildDrawingDoodles:196`), rendu pièces, highlights/coordonnées (~1 500-1 900), drag & drop + prévisualisation magnétique (~1 750-1 960), re-exports en tête (l. 23-27) |
| `engine/engine-service.ts` | ~1 299 | Façade publique + protocole UCI, 2 workers locaux, ChessDB (HTTP), Custom API (HTTP, l. 1111/1192), fallback, debounce `EVALUATION_DEBOUNCE_MS` (:74), LRU `completedAnalyses` (`COMPLETED_ANALYSIS_CAPACITY=2000`, :85), uci-debug-log, listeners |
| `game-mode/useGameModeController.ts` | ~1 221 | Modes, horloge, difficulté bot, fin de partie, undo/restart/resign/draw, ordonnancement des coups du bot |
| `App.tsx` | 688 | Coordinateur + ~150 lignes de dérivation joueurs/noms/horloges (l. ~146-260) |

Argumentation : coût cognitif et de conflits git élevé ; la règle `App.tsx` « keep it thin »
d'`AGENTS.md` §4 est contournée en pratique ; les zones les plus sensibles (engine-switch)
seraient testables unitairement si elles étaient isolées. Chaque extraction ci-dessous est un
**pur refactor** (comportement observable identique), incrémental, avec les `data-testid`
E2E inchangés.

## Sous-chantier 2a — `App.tsx` : extraire la dérivation joueurs (risque faible)

1. Créer `game-mode/player-display.ts` : fonction **pure**
   `derivePlayerViews({ gameMode, metadata, humanColor, botName, botElo, persona, difficulty, isBotThinking })`
   → `{ redPlayer, blackPlayer, isRedBot, isBlackBot, redClock, blackClock }`.
   Les chaînes localisées sont produites via clés i18n passées en paramètre (fonction
   testable en Node).
2. Créer `game-mode/usePlayerDisplay.ts` : hook fin consommant `useI18n()` + le
   contrôleur/session ; retourne la même forme que le code actuel.
3. `App.tsx` : remplacer le bloc ~146-260 par
   `const { redPlayer, blackPlayer, redClock, blackClock, ... } = usePlayerDisplay(...)`.
   Cible ≤ 450 lignes.
4. Tests : `src/tests/player-display.test.ts` couvrant les 5 modes × couleur du bot ×
   métadonnées présentes/absentes/`?`.

## Sous-chantier 2b — `XiangqiBoard.tsx` : découper (risque faible-moyen)

1. `board-ui/board-drawing.tsx` : `getHandDrawnLinePath`, `ChildDrawingRiver`,
   `ChildDrawingDoodles` (~350 lignes). Pur SVG, aucune prop de jeu.
2. `board-ui/useBoardDrag.ts` : machine à états du drag & drop (pointer events, pièce
   suspendue, origine, prévisualisation magnétique, `magnetic-*`). Le composant garde le
   rendu ; le hook expose `{ dragState, previewModel, handlersFor(c, r) }`.
3. Optionnel si résidu > 900 lignes : `board-ui/BoardCoordinates.tsx` et/ou
   `BoardHighlights.tsx` (highlights, cibles légales, flèche PV, avertissement échec
   `king-in-check-warning`).
4. **Garder les re-exports** en tête de `XiangqiBoard.tsx` (`PERSPECTIVE_FLIP_DURATION_MS`,
   `computeMaterialAnalysis`, `CapturedPiecesCompartment`, types) — des tests et Sonar en
   dépendent.
5. Critères : `board-animation`, `board-drag-drop`, `board-piece-theme`,
   `board-coordinates` verts **sans modifier un seul sélecteur E2E**. Cible
   `XiangqiBoard.tsx` ≤ 800 lignes.

## Sous-chantier 2c — `useGameModeController.ts` : extraire 3 hooks (risque moyen)

1. `useModeSwitch.ts` : `pendingModeChange`, `selectMode`, `applyModeChange`,
   `confirmPendingModeChange`, `cancelPendingModeChange`, `checkIsGameInProgress`
   (~200 lignes, dépendances étroites).
2. `useGameOverController.ts` : `gameResult` state/ref, `handleGameOver`,
   `gameOverModalTimerRef`, `isGameOverModalOpen`, `clearGameOverModalTimer`. Props étroites
   (`stopClock`, `setMatchStatus`, …) ; **ne pas inclure** `game-records.ts` (déjà pur).
3. `useBotMoveScheduler.ts` : `triggerBotMove`, `botRequestIdRef`, `botInFlightRef`,
   `isBotThinking`, `cancelPendingBot` (~180 lignes).
4. Le reste (start solo, `executeMove`, `handleSquareClick/Drop`, undo/restart/resign/draw)
   reste dans le contrôleur — `executeMove` est trop entrelacé avec `recordMove`/validations
   pour être sorti sans risque. Cible ≤ 700 lignes.
5. Les suites `game-mode-controller`, `game-flow`, `game-clock-integration`, `lab-mode`,
   `human-vs-human-local` passent **sans affaiblissement** (AGENTS §3).

## Sous-chantier 2d — `engine-service.ts` : fournisseurs derrière une interface
## (risque élevé, en dernier)

1. **Étape 1 (sûre)** : extraire `engine/providers/chess-db-provider.ts` et
   `engine/providers/remote-api-provider.ts` derrière une interface `AnalysisProvider`
   (`evaluate(fen, opts): Promise<EngineEvaluation>`, `cancel()`, `name`) ; le parsing
   (`parseChessDbResponse`, `RemoteEvaluationResponseSchema`) et `AbortController` suivent
   leurs fournisseurs. `EngineService` orchestre (debounce, LRU, listeners, status).
2. **Étape 2** : extraire `engine/providers/local-worker-provider.ts` : map `workers`,
   handshake UCI/ready, file « un search à la fois », routage `stop` via
   `workerSearchEngine` vs `activeWorkerEngine` (**invariant AGENTS §5.2**),
   `switchOrSpawnWorker`, `terminate`.
3. Ce qui **reste** dans `EngineService` : `EVALUATION_DEBOUNCE_MS` + debounce,
   `completedAnalyses` (jamais peuplé par fallback/coupés — invariant), listener fanout,
   `setStatus`, `rememberIfCompleted`, settings.
4. API publique **inchangée** : hooks et tests (`engine-switch.test`,
   `opponent-engine.test`, `engine-evaluation-attribution.test`, `engine-settings.test`,
   `safe-url.test`) n'en voient rien. Ne pas toucher au fallback ni au transport worker.
5. Si l'étape 2 s'avère trop invasive lors du découpage, l'arrêter après l'étape 1 (déjà un
   gain majeur : ~400 lignes réseau sorties de la façade).

## Risques & parades (point 2)

- Régressions comportementales sur le moteur → 2d en dernier, tests d'intégration happy-dom
  comme filet ; toute hypothèse cassée = retour arrière sur le sous-chantier, les autres
  restent indépendants (4 PR séparées).
- Renommage accidentel de testids → règle « zéro renommage » ; E2E vert comme garde.
- Charge de review → livrer 2a→2d dans cet ordre, un commit propre par extraction.

## Definition of done

Aucune suite de tests affaiblie ; `tsc --noEmit` clean ; `XiangqiBoard ≤ ~800`,
`App ≤ ~450`, `useGameModeController ≤ ~700`, `engine-service ≤ ~700` lignes ;
`data-testid` E2E inchangés ; `AGENTS.md` §4 mis à jour avec les nouvelles cibles.

**Effort** : 2a ≈ 0,5 j ; 2b ≈ 1,5–2 j ; 2c ≈ 1,5 j ; 2d ≈ 2–3 j → **~6–8 jours** en
4 PR indépendantes.

---

# Point 3 — Câbler l'application sans références avant déclaration

**Statut : ✅ Livré** sur `arena/2a080f27-xiangqi-forge` : `App.tsx` déclare désormais les
sessions dans l'ordre `gameSession` → `engineAnalysis` → `gameModeController` →
`gameReviewSession` → `usePgnExport` ; la paire mutuellement dépendante (contrôleur de mode ↔
revue de partie) est câblée via `reviewResetRef` / `modeResetRef` peuplés en `useEffect`
après création des deux hooks. Verrou : `src/tests/app-wiring.test.tsx` (monte le vrai
`App`, charge une autre partie via la boîte de dialogue d'import). Règle documentée dans
`AGENTS.md` §5.10 et dans l'en-tête d'`App.tsx`.

## Constat

`App.tsx` déclare dans cet ordre : `gameSession` (:98) → `gameModeController` (:101) →
`engineAnalysis` (:121) → `gameReviewSession` (:127) → `usePgnExport` (:140). Or :

- :112 — le contrôleur reçoit `getEvaluationUpTo: (ply) => engineAnalysis.getReliableEvaluationUpTo(ply)` :
  **référence à une valeur déclarée 19 lignes plus bas** ;
- :114-119 — `onResetAuxiliaryState` référence `gameReviewSession` (déclaré :127) ;
- :132-138 — `gameReviewSession.onReviewStarted` référence `gameModeController` (OK, déclaré :101) ;
- :141+ — `handleLoadPgn` référence `engineAnalysis`/`gameReviewSession` (fonctions, même piège).

Ça fonctionne par paresse des closures (jamais appelées pendant le rendu), mais c'est
**invisible pour le compilateur** : toute réorganisation (ex. extraction 2a/2b) peut
transformer ça en `ReferenceError`, et le graphe réel est difficile à reconstituer à la
lecture. `no-use-before-define` ne couvre pas le cas closure-in-object.

## Objectif & argumentation

Rendre le graphe de dépendances **visible et acyclique à la lecture** : chaque hook n'est
référencé que par des hooks déclarés après lui ; les dépendances mutuelles passent par des
refs explicites. Aucun changement de comportement.

## Plan

1. **Tri topologique** : `gameSession` → `engineAnalysis` → `gameModeController` →
   `gameReviewSession` → `usePgnExport`. Après le tri, `getEvaluationUpTo` capture une
   valeur déjà déclarée — la référence avant déclaration disparaît sans rien changer d'autre.
2. **Casser le cycle restant** `gameModeController` ↔ `gameReviewSession` :
   - créer **avant** les deux :
     ```ts
     const reviewResetRef = useRef<() => void>(() => {});
     const modeResetRef = useRef<() => void>(() => {});
     ```
   - `useGameModeController` reçoit `onResetAuxiliaryState: () => { engineAnalysis.clearEvalCache(); reviewResetRef.current(); }` ;
   - `useGameReviewSession` reçoit `onReviewStarted: () => { modeResetRef.current(); }` ;
   - peupler les refs dans deux `useEffect(..., [])` **après** création des sessions ;
   - invariant documenté au-dessus des refs : « appelées uniquement sur action utilisateur /
     chargement PGN, jamais pendant le rendu ; peuplées en useEffect après le premier rendu ».
3. Vérifier `handleLoadPgn` : toutes ses captures sont déclarées avant lui après le tri.
4. **Verrou de non-régression** : ajouter `src/tests/app-wiring.test.tsx` (happy-dom) —
   rendre `<App/>`, déclencher un chargement PGN, vérifier qu'aucune erreur n'est levée et
   que `clearEvalCache` et `resetGameReview` sont bien appelés (spies).
5. **Documentation** : `AGENTS.md` §4 (App.tsx — ordre des hooks imposé ; références croisées
   uniquement via refs peuplées en useEffect) + commentaire d'en-tête dans `App.tsx` listant
   le graphe.

## Risques & parades

- Ordre des hooks React modifié par accident → les `useRef` sont créés **avant** les
  sessions ; aucun hook n'est ajouté/retiré, seulement réordonné ; les tests
  `xiangqi-game-session`, `game-mode-controller`, `game-clock-integration` valident le
  comportement.
- Callback ref appelée trop tôt → les seuls appelants sont des handlers utilisateur ;
  assertion du test de wiring = aucune exception au premier rendu.
- Garde manuelle : `grep -n "engineAnalysis\|gameReviewSession\|gameModeController" src/App.tsx`
  ne doit lister que des usages après déclaration (hors bloc refs).

## Definition of done

`tsc --noEmit` clean ; tests existants verts sans affaiblissement ; `app-wiring.test.tsx`
vert ; plus aucune capture directe d'une const déclarée plus bas dans `App.tsx` ;
`AGENTS.md` §4 et commentaire d'en-tête mis à jour.

**Effort** : 0,5–1 jour. **Dépendances** : idéalement avant/avec 2a (même zone).

---

# Point 4 — I18n : supprimer les littéraux français et les défauts `t('key', 'fr')`

**Statut : ⬜ Planifié** — **Vagues A et B livrées** (PR dédiées ; vagues C/D à suivre, une PR par vague).

## Constat

1. **141 occurrences** de `t('clé', 'défaut français')` (gameControls ×29, themeModal ×24,
   soloGame ×21, humanVsHumanLocal ×17…). Or le typage `Record<SupportedLanguage,
   TranslationDictionary>` garantit la présence des clés à la compilation : le défaut est
   **redondant et silencieux** — une clé oubliée affiche le français même en anglais
   (`t` dans `i18n-context.tsx:148-168` : retourne `fallback ?? path`).
2. **Littéraux non traduits** : `App.tsx:173-190` (`'Joueur Humain'`, `'Joueur 1 (Rouge)'`,
   `'Camp Rouge'`, `'Joueur 2 (Noir)'`, `'Camp Noir'`) ; `GameReviewBanner.tsx:43-44`
   (`redName='Joueur Humain'`, `blackName='Fairy-Stockfish'`) ; `GameReviewModal.tsx:44-45`
   (`'Camp Rouge'`/`'Camp Noir'`).
3. **`GameResult.details` = phrases françaises** (~10 sites dans `game-flow.ts:130-311`) :
   persistées (i) dans le header PGN `Termination` via `useGameModeController.ts:314` et
   `usePgnExport.ts:51`, (ii) affichées brutes dans `GameOverModal.tsx:114`. Un PGN exporté
   par un utilisateur anglophone contient donc du français — et les tests assertent ces
   phrases (`game-flow.test.tsx`, `game-mode-controller.test.tsx:207,343,550`,
   `solo-game.test.ts:329`).
4. `memorable-games-data.ts` : annotations en français — c'est du **contenu éditorial**,
   pas du chrome UI (traitement séparé, vague D).
5. `AGENTS.md` §5.7 documente le choix (« details are French sentences ») → **la doc doit
   être mise à jour avec le code**, pas contournée (« keep this file true »).

## Objectif & argumentation

Une seule langue par rôle : la **clé i18n** pour l'affichage, un **code stable** pour les
données (PGN/export). Plus aucun texte utilisateur littéral dans le code ; plus aucun défaut
masquant une clé manquante.

## Plan — 4 vagues (1 commit/PR chacune)

**Vague A — interdire les défauts silencieux**

**Statut : ✅ Livrée** sur `arena/d5a55ea7-xiangqi-forge` (compte réel mesuré par AST :
**178** appels `t()` à ≥2 arguments, pas 141) :

1. `i18n-context.tsx` : signature `t: (path: string) => string` ; clé absente → en dev
   `console.warn('[i18n] missing key: %s', path)` + retour `⚠${path}` ; en prod retour `path`
   (factorisé dans `resolveTranslation`, partagé par le provider et le contexte isolé des
   tests). Aucun littéral français ne peut plus masquer une clé absente.
2. **171** retraits mécaniques du 2e argument (codemod AST TypeScript, `t(<string literal>,
   <…>)` → `t(<string literal>)`) ; **1** appel imbriqué absorbé par son enveloppant ;
   **6** sites (`Sidebar.tsx` ×5, `GameModeSelector.tsx` ×1) pointaient vers un top-level
   `sidebar.*` **inexistant** — le français s'affichait dans les 8 langues depuis toujours.
   Corrigés vers les clés existantes de `ui.sidebar` + **4 clés ajoutées** (`gameModes`,
   `tools`, `expand`, `collapse`) dans `TranslationDictionary` et les 8 locales.
   `describeLocalizedControl` (`time-control/clock.ts`) et son test alignés sur `(path) => string`.
3. Vérifié : `tsc --noEmit` clean ; **730/730** tests verts ; **0** clé manquante sur les
   17 templates dynamiques (`soloGame.bots.*`, `themeModal.presets|boards|pieces.*`,
   `ui.lab.aids.*`) — couvertes dans les 8 locales ; **0** appel `t()` à ≥2 arguments restant.
   `loadStoredBoardPieceTheme` valide désormais `presetId` contre le catalogue `ALL_PRESETS`
   (même patron que `boardThemeId`/`pieceThemeId`) pour qu'un id obsolète persisté ne clé
   jamais une entrée `themeModal.presets.<id>.*` absente.
4. (Optionnel, non fait) typer `path` en union de clés dot-notation dérivée de
   `TranslationDictionary` → typo = erreur de compilation.

**Vague B — littéraux non passés à `t()`**

**Statut : ✅ Livrée** sur `arena/739d46a1-xiangqi-forge` (branche de session ; vagues C/D à suivre) :

1. `App.tsx` : noms d'affichage 100 % `t()` (`playerRow.human/localRed/localBlack/redCamp/blackCamp`,
   `moveHistory.red/black`) ; les call sites GameReviewBanner/Modal passent les noms localisés
   (plus aucun `|| 'Rouge'` / `|| 'Noir'`).
2. `GameReviewBanner` / `GameReviewModal` : default props français supprimés, props devenues
   requises ; le parent passe des noms déjà localisés.
3. Balayage JSX : `grep -rn -E "'[^']*(Joueur|Camp|Rouge|Noir|Échec|nulle|Pat)[^']*'" src --include=*.tsx`
   → **0 hit** hors tests (les asserts français restants dans `game-flow.test.tsx`,
   `game-clock-integration.test.tsx` enshrine `GameResult.details` → prérogative de la vague C).
   Au-delà du grep du plan, les littéraux utilisateur hors `t()` trouvés et corrigés :
   - `CapturedPiecesCompartment` : `FRENCH_PIECE_NAMES` + tooltip → clés `ui.pieces.*` (× 8 locales) ;
     ternaries fr/de/en d'état vide → `ui.captured.emptyCaptured/emptyEliminated` ; texte d'avantage
     construit via `ui.captured.advantageText` + `formatDiffValue` (plus de phrase pré-formatée côté
     module) ; aria-label d'horloge localisé ; « pc/pcs » → `ui.captured.pieceCount`.
   - `captured-pieces.ts` : champ **`formattedAdvantage` supprimé** de `MaterialAnalysis` ;
     `computeMaterialAnalysis(board)` à un seul argument (l'avantage est rendu en données :
     `advantageCamp`/`advantageValue` — la phrase est construite à la frontière UI).
   - `MoveHistoryTable.getNagInfo` : paramètre `translate` **requis**, fallback français supprimés ;
     `piece-theme.test.ts` : `ICON_PIECE_LABELS` (français) supprimée, le test assert désormais
     `ui.pieces.*` dans les 8 locales ; `move-history.test.ts` assert les **clés** i18n
     (translate factice), jamais le français.
   - `PgnImportModal` : 4 littéraux → `pgnModal.databaseBadge/databaseSubtitle`, `ui.database.modernMasters/noResults`.
   - `GameContextBar` : fallback `'Partie de Xiangqi'` → `ui.app.matchTitle`.
   - `flags.tsx` : titres par défaut (fr/de/ru/en) supprimés — flags décoratifs (`aria-hidden`),
     nommés uniquement via la prop `title` (les labels voisins nomment le choix de langue).
   - `EngineBanner` : nom du mode via `translations.engineModal.modes` (custom-api affichait
     « API Personnalisée » partout, et le nom de mode écrasait le nom de modèle localisé).
   - `CustomDifficultyModal` : nom/badge de modèle via `translations.engineModal.model.models[*]`
     (au lieu des `ENGINE_MODELS_INFO` français).
   - `SoloGamePanel` : erreur de cadence personnalisée → `t('ui.timeControl.validationError')` ;
     title du bouton nulle → `soloGame.offerDrawTooltip` (`{bot}`).
   - Nouvelles clés (× 8 locales) : `ui.app.matchTitle`, `ui.database.modernMasters/noResults`,
     `ui.pieces.*` (+`tooltip`), `ui.captured.*` (+`pieceCount`), `playerRow.human/localRed/localBlack`,
     `pgnModal.databaseBadge/databaseSubtitle`, `soloGame.offerDrawTooltip`. Placeholders
     simple-accolade `.replace()` (style maison).
4. Vérifié : `tsc --noEmit` clean ; **730/730** tests verts (44 fichiers ; assertions inchangées
   en nombre, reformulées, jamais affaiblies) ; e2e **non rejouée** ici.
5. Observé, volontairement hors vague B (à documenter/traiter ailleurs) : littéraux français dans
   `engine/settings.ts` (`ENGINE_MODES_INFO`/`ENGINE_MODELS_INFO`, aujourd'hui morts côté UI —
   tests uniquement), `theme-context.tsx` `THEME_OPTIONS` (export mort, français enshrine par un
   test), `time-control/clock.ts` `TIME_CONTROL_LABELS`/`describeControl` (morts),
   `game-database.getCategories()` (aucun appelant), noms de thèmes `themes.ts` (rendus via `t()`),
   `pgn-parser` (messages d'erreur français remontés à `PgnImportModal` — relève d'un travail de
   codes structurés type vague C), `BOT_PERSONAS` (rendus via `t()` ; noms propres enshrine par
   tests), `termination.ts` (détails français → vague C), `memorable-games-data.ts` (éditorial → vague D).

**Vague C — `GameResult.details` → codes structurés**

**Statut : ✅ Livrée** sur `arena/ecc587f2-xiangqi-forge` (branche de session ; vagues B livrée en amont) :

1. `solo-game/types.ts` : `GameResult.details` (phrase française) **supprimé** ; nouvelle
   constante `TerminationCode` (`checkmate | stalemate | timeout | resignation | draw_agreed |
   draw_claim_60 | draw_auto_80 | repetition`) posée en `terminationCode: TerminationCode`, plus
   `terminationParams?: Record<string, string>` (`player` = nom affiché du bot, uniquement pour
   `draw_agreed` / `draw_claim_60` revendiquée ou acceptée par lui). `reason` inchangé (porte
   `data-reason`, GameOverModal et le review).
2. `game-flow.ts` : les constructeurs posent le code (+ params) ; `colourName` et le `botName`
   de `MoveContext` supprimés (inutiles sans phrases) ; `useGameModeController` et `usePgnExport`
   écrivent `Termination: <code>` ; l'import de PGN relit le header tel quel (orthogonal).
3. `GameOverModal` : badge rendu via `ui.gameOver.reasons.<code>` (× 8 langues ; variantes
   `*_bot` avec `{player}` pour les deux nulles "personnelles") ; selecteurs `data-winner` /
   `data-reason` inchangés (E2E préservés). Section `reasons` ajoutée dans `TranslationDictionary`
   (compile-time × 8 locales) — pas une section top-level `gameOver.*` (convention maison = `ui.*`).
4. Tests : `game-flow.test.tsx`, `game-mode-controller.test.tsx`, `game-clock-integration.test.tsx`,
   `solo-game.test.ts` assertent désormais `terminationCode` (+ `terminationParams?.player`) et
   `resultScore` ; les asserts PGN `[Termination …]` portent le code. Nouveau
   `game-over-modal.test.tsx` (4 tests) vérifie que le badge vient des clés i18n, avec/sans le
   nom du bot — les règles sont testées, jamais le rendu d'une langue précise au-delà du fr
   par défaut. Aucune assertion affaiblie ou supprimée.
5. `AGENTS.md` §5.7 : note « details are French sentences » remplacée par la règle codes + i18n.

6. `xiangqi-core/termination.ts` : champ `description` (phrases françaises remontant à l'origine du
   repo ; **aucun consommateur** — audité par grep ; aucune assertion dans `game-termination.test.ts`)
   supprimé de `GameTermination` et de `GameTerminationParams` ; `chineseDescription` conservé
   (terme chinois du domaine, asserté par les tests existants). Le commentaire « user-facing
   localization belongs to higher layers » est désormais vrai.

Vérifié : `tsc --noEmit` clean ; **747/747** tests verts (47 fichiers) ; e2e **non rejouée**.
Risque résiduel documenté : le header PGN `Termination` change de contenu (code, pas phrase) —
audité `pgn-database.spec.ts` + `pgn-export` : aucun ne lit ce header.

**Vague D — hygiène & documentation**

1. `i18n.test.ts` : étendre (i) « aucune locale ne contient une chaîne vide », (ii) en dev,
   une clé absente produit `⚠`.
2. `memorable-games-data.ts` : annoter le module comme **contenu éditorial français**
   (commentaire + note `AGENTS.md`) ; migration éventuelle vers
   `annotations: Record<SupportedLanguage, string>` = chantier séparé, non inclus ici.
3. CI/script artisanal (optionnel) : job `grep` listant les littéraux JSX hors `t()` —
   informatif.

## Risques & parades

- PGN exportés : header `Termination` change de contenu → vérifier `pgn-database.spec.ts`
  (aucun testid ne lit ce header) et `pgn-export` tests ; documenter dans le changelog PR.
- Volume mécanique de la vague A (141 sites) → migration en une passe + `tsc` comme filet.
- Oubli de traduction d'une nouvelle clé → compile error (`Record<SupportedLanguage, …>`).

## Definition of done

`grep -rn "t('[^']*', *'" src --include=*.ts*` vide ; plus de littéraux français hors
contenu éditorial documenté ; PGN exporté en contexte EN sans français ; 727+ tests verts
(assertions renforcées) ; 8 locales complètes (tsc) ; `AGENTS.md` §5.3/§5.7 à jour.

**Effort** : A ≈ 1 j, B ≈ 0,5 j, C ≈ 1–1,5 j, D ≈ 0,5 j → **~3 jours**.
**Dépendances** : aucune ; C avant B si les deux touchent les mêmes fichiers.

---

# Point 5 — Configuration de build et docs obsolètes

**Statut : ✅ Livré** (branchée sur ce dépôt, vérifié : `tsc --noEmit` clean,
`vitest run` vert, `bun run build` OK, dev sans git fonctionnel)

## Constat

1. **`vite.config.ts`** :
   - `getDevelopmentMetadata()` exécute `execFileSync('git', …)` à **chaque `vite dev`** ;
     git absent ou HEAD invalide (tarball sans `.git`) → exception → **le serveur de dev ne
     démarre pas** ;
   - contradiction avec `AGENTS.md` §3.5 : « Production builds drop `console`/`debugger` »
     alors que le config pose `dropConsole: false` (seul `dropDebugger: true`) →
     `console.*` survit en production.
2. **Alias mort** `@/*` : déclaré dans `tsconfig.json` (`paths`) et `vite.config.ts`
   (`resolve.alias`), jamais utilisé (`grep "from '@/"` → 0) ; AGENTS §8 interdit de commencer
   une deuxième convention → la config est un piège.
3. **README obsolète** : badges faux (TypeScript 5.7.3 → installé 5.9.3 ; Vite 6.1 → 8.3.7 ;
   Tailwind 3.4.17 → 4.3.5 ; Zod 3.24.2 → 4.6.7) ; arborescence mentionnant
   `tailwind.config.js` **inexistant** ; compteurs figés (« 727 tests / 42 fichiers ») ;
   aucune mention de `packageManager` alors que le lockfile impose Bun ≥ 1.4.4.
4. **`package.json`** : ni `packageManager` ni `engines` → un contributeur avec Bun 1.3
   obtient des erreurs de lockfile cryptiques (le README documente pourtant
   `BUN_VERSION=1.4.4` pour Cloudflare Pages).
5. `AGENTS.md` §3 item 5 décrit un comportement prod qui n'existe pas — la doc de référence
   ment sur le code actuel.

## Objectif & argumentation

Build résilient (aucune dépendance dure à `.git`), doc alignée sur le réel, une seule
convention d'imports, toolchain déclarée explicitement. Zéro risque fonctionnel — chantier
purement outillage.

## Plan (exécuté)

1. **Git metadata jamais fatale** : `getGitExecutablePath()` retourne `null` au lieu de
   throw ; `getDevelopmentMetadata()` enveloppe `execFileSync` dans try/catch → fallback
   `{ hash: '', timestamp: '', hasUncommittedChanges: false }` + `console.warn` de dev.
   Vérification : `vite dev` avec un git factice en erreur via un PATH shim → démarrage OK,
   `__APP_COMMIT__` vaut `''`.
2. **Aligner prod sur la doc** : `dropConsole: true` en production (les erreurs passent par
   l'ErrorBoundary/UI ; aucun `console.*` intentionnel en prod). `console` conservé en dev
   (minify seulement en production). AGENTS §3.5 redevient vrai sans modification.
3. **Supprimer l'alias mort** : `paths` de `tsconfig.json` et `resolve.alias` de
   `vite.config.ts` ; AGENTS §8 mis à jour.
4. **package.json** : `"packageManager": "bun@1.4.4"` et `"engines": { "node": ">=18" }` ;
   aucun changement de dépendances.
5. **README** : badges corrigés (TS 5.9, Vite 8, Tailwind 4, Zod 4), arborescence sans
   `tailwind.config.js`, compteurs remplacés par une formulation évolutive, note sur les
   builds sans `.git`.
6. **Vérification finale** : `tsc --noEmit`, `bun run test`, `bun run build`,
   `bun run preview` + en-têtes COOP/COEP, dev avec git cassé (shim).

## Risques & parades

- `dropConsole: true` masque un futur log de debug → sans impact, c'est le but ;
  les erreurs utiles passent par l'ErrorBoundary/UI.
- Suppression d'`@/*` → uniquement après `grep -rn "from '@/" src` vide (vérifié).
- README : zéro risque code.

## Definition of done

Dev démarre sans git fonctionnel (vérifié par shim) ; `bun run build` et `preview` OK
(en-têtes COOP/COEP présents) ; aucun usage `@/` ; `package.json` déclare `packageManager` ;
README et AGENTS §2/§3/§8 reflètent la réalité ; tests verts.

**Effort** : 0,5–1 jour + vérifications. **Dépendances** : aucune.

---

## Décisions prises (2026-11-15)

- **Intégration du point 1** : laissée à `main` ; la branche de session reste dédiée aux
  chantiers qu'elle porte (aujourd'hui : point 5). Aucun merge prévu.
- **Diagnostic d'erreurs en production** : décision reportée. Options envisagées (voir
  discussion) : A. ring buffer en mémoire + bouton « Copier le diagnostic » dans
  l'ErrorBoundary (client-only, recommandé) ; B. `dropConsole: false` (parité Gmail/Amazon,
  bruit assumé) ; C. Sentry/RUM externe (dépendance, ouverture réseau, RGPD) ;
  D. beacon auto-hébergé (réintroduit un backend). Rien n'est implémenté pour l'instant ;
  `dropConsole: true` (point 5) reste la convention en vigueur.

## Note d'implémentation (point 5)

Modifications livrées et vérifiées :

- `vite.config.ts` : `getGitExecutablePath()` retourne `null` au lieu de lever ;
  `getDevelopmentMetadata()` try/catch → fallback sans version + `console.warn` dev
  uniquement ; suppression de `resolve.alias` (`@/`) ; `dropConsole: true` en production.
- `tsconfig.json` : `paths` supprimé.
- `package.json` : `packageManager: bun@1.4.4` + `engines.node >=18`.
- `README.md` : badges et arborescence corrigés (plus de `tailwind.config.js`, ajout
  `wrangler.json`, `sonar-project.properties`, `docs/`), compteurs de tests défigés,
  note « build/dev sans .git » + en-têtes COOP/COEP rappelés.
- `AGENTS.md` : §8 (alias supprimé) et ligne « Last verified » alignées.

Vérifications effectuées (via npm — Bun n'est pas installé dans le sandbox ; le dépôt
reste aligné `bun.lock`, `bun run test`/`build` en CI) :

- `tsc --noEmit` clean ; `vitest run` : **42 fichiers / 727 tests verts** ;
- `vite build` OK ; le bundle de production ne contient **aucun** `console.*`
  (`dropConsole` vérifié par grep dans `dist/assets/*.js`) ;
- `vite preview` et `vite dev` répondent 200 avec les en-têtes
  `Cross-Origin-Opener-Policy: same-origin` / `Cross-Origin-Embedder-Policy: require-corp` ;
- `vite dev` avec un `git` factice en erreur (PATH shim, exit 128) : le serveur démarre
  normalement avec l'avertissement `[vite] Git metadata unavailable` ;
- E2E Playwright non ré-exécutées (navigateurs non installés dans le sandbox) — aucune
  spécification affectée par le changement.

`package-lock.json` généré par l'installation npm n'est pas conservé (le dépôt utilise
`bun.lock`).

**Addendum du 2026-11-15 (correction de la PR #14)** : la promesse « badges corrigés »
ci-dessus n'était pas tenue par la PR #14 telle que fusionnée — l'édition des badges
s'est perdue en session sans échec d'outil, le diff de la PR ne la contenait pas, et le
message de merge sur `main` la revendiquait à tort. Constaté le même jour via la fusion
(badges `5.7.3`/`6.1.0`/`3.4.17`/`1.65.0`/`3.24.2` encore sur `main`), corrigé sur la
branche `arena/3208c715-xiangqi-forge` avec les compteurs restants défigés (README:123,
« Run the 7 E2E specs ») et `AGENTS.md` (§2 stack Vite 8 / TypeScript 5, ligne
« Last verified » sans compte figé). Leçons consignées ici par honnêteté de journal :
(1) relire le bloc concerné après toute édition en lot, (2) vérifier `git diff` final
contre chaque revendication de la PR avant de l'ouvrir.

# Point 6
Pas de CI. Aucun .github/workflows : les commandes de « definition of done » ne sont imposées par rien. Une CI (tsc + vitest + playwright chromium, éventuellement Sonar, config présente) bloquerait les régressions.

# Point 7
URL de deploy hook Cloudflare commitée dans package.json (deploy:prod). Quiconque lit le repo peut déclencher des déploiements → passer par une variable d'environnement/secret.

# Point 8
Polices Google Fonts externes dans index.html : pour une app vendue « 100% hors-ligne » en HCE, c'est une dépendance réseau et une fuite de vie privée. Auto-héberger via @fontsource-*. Et public/_headers (COOP/COEP) n'ajoute pas de CSP — une Content-Security-Policy (default-src 'self' + connect-src chessdb.cn) compléterait le dispositif.

# Point 9
Persistance localStorage dispersée (≥ 51 accès, 2 namespaces xiangqi_* / xiangqi-forge_*, try/catch réécrits partout) : centraliser dans un storage.ts unique avec lecture validée Zod + migration versionnée des clés.

# Point 10
safe-url.ts incomplet (point déjà noté dans AGENTS.md) : la garde ne couvre que 169.254.* ; étendre à RFC1918, ::ffff:169.254.169.254, 0.0.0.0, loopback IPv6 — avec tests.

# Point 11
Pas de code-splitting : memorable-games-data (~36 Ko), 8 locaux (~270 Ko), modales lourdes (EngineSettingsModal 48 Ko, ThemeSelector 38 Ko) sont chargés d'emblée ; React.lazy + import dynamique des locales allégeraient fortement le premier rendu.

# Point 12
Cache d'analyses complétées purement en mémoire (2 000 entrées) — un miroir IndexedDB rendrait l'app instantanée au rechargement.

# Point 13
CachedGameSnapshots reconstruit un XiangqiGame cloné par ply à chaque édition du PGN — OK en pratique, mais une mise à jour incrémentale scalerait mieux sur les très longues parties.

# Point 14
Accessibilité : le plateau est du SVG cliquable sans véritable navigation clavier — transverse et mériterait un traitement.

# Point 15
GameResult.details et tests assertant des chaînes françaises : fragiles à toute future évolution i18n.
