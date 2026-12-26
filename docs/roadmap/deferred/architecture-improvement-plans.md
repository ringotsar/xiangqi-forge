# Plans d'amélioration de l'architecture — Xiangqi Forge

> Document de travail. Base d'analyse : branche `arena/e7838a72-xiangqi-forge`
> (branchée sur `6778371` de `main`), état au 2026-11-15.
> Les références de fichiers/lignes reflètent cette base ; vérifier avant d'appliquer.
>
> Convention de statut : `⬜ Planifié` · `🔄 En cours` · `✅ Livré` (avec le commit/PR).

## Synthèse

| # | Chantier | Effort | Risque | Prérequis | Statut |
|---|---|---|---|---|---|
| 5 | Build, configuration et docs obsolètes | 0,5–1 j | très faible | — | ✅ Livré (voir §5) |
| 1 | Dépendance inversée `xiangqi-core` → `board-ui` | 0,5–1 j | faible | — | ✅ Livré (`ee8ac6a` sur `main`, vérifié) |
| 3 | Câblage `App.tsx` sans référence avant déclaration | 0,5–1 j | faible-moyen | avec 2a | ✅ Livré (câblage + test `app-wiring`) |
| 4 | I18n : littéraux français et défauts `t()` | ~3,5 j | moyen (PGN) | — | ✅ Livré (A #17, B #18, C #20, D #21, E #22) |
| 2 | « God objects » (2a→2b→2c→2d) | ~6–8 j | élevé sur 2d | 3 avant 2a | 🔄 En cours (2a–2c fusionnés via #25–#27, #29, #30 ; 2d étape 1 via #31 ; caractérisation #32 et pool/handshake #33 fusionnés ; file/routage en extraction) |
| 6 | CI et checks requis | 1–2 j | moyen (E2E) | droits admin pour protection | ✅ Livré (ci.yml + E2E + deploy) |
| 7 | Rotation du deploy hook exposé | 0,5–1 j | sécurité / déploiement | accès Cloudflare | ✅ Livré (ancien hook supprimé côté Cloudflare, confirmé par l'utilisateur le 2026-11-16) |
| 8 | Polices locales et CSP | 2–3 j | moyen (WASM/API) | — | ⬜ |
| 9 | Persistance des préférences centralisée | 2–3 j | moyen (migration) | — | ⬜ |
| 10 | Validation des endpoints distants | 1–2 j | moyen (API locales) | politique réseau local | ⬜ |
| 11 | Chargement à la demande | 3–4 j | moyen (i18n/chargement) | — | ⬜ |
| 12 | Cache d'analyses IndexedDB | 3–4 j | moyen-élevé (courses) | décision persistance ; 9 ; 2d recommandé | ⬜ |
| 13 | Audit du cache incrémental PGN existant | 1–2 j | faible pour l'audit | — | ⬜ |
| 14 | Accessibilité du plateau | 3–5 j | transverse | 2b recommandé | ⬜ |
| 15 | Résultats de partie structurés | 1–2 j hors recouvrement | moyen (PGN) | avec 4 ; coordination 2c | ⬜ |

Séquence initiale (points 1 à 5) : **5 → 1 → 3 → 4 → 2**. Total initial ≈ 10–12 jours-homme en 5–7 PR
indépendantes, chacune avec tests verts et mise à jour d'`AGENTS.md` si une règle change
(le fichier l'exige).

Pour les points 6 à 15, la priorité historique **7 → 6** est traitée (voir §7 et §6).
Coordonner **4 et 15**, **9 avant 12**, et les travaux UI avec le découpage du point 2.
Les autres chantiers peuvent être livrés indépendamment selon leurs dépendances détaillées.
Ne pas additionner mécaniquement les estimations : 4/15 se recouvrent, 12 reste une
extension à valider et 13 porte d'abord sur l'audit d'une optimisation déjà présente.

Principes respectés partout (d'`AGENTS.md`) : client-only, pas de state library, pas de
routeur, pas de SSR, imports relatifs, tests centralisés dans `src/tests/`, aucun test
pré-existant affaibli, `AGENTS.md` tenu vrai à chaque changement de règle.

---

# Point 1 — Supprimer la dépendance inversée `xiangqi-core` → `board-ui`

**Statut : ✅ Livré dans `ee8ac6a` sur `main` (« feat: refactor game-database structure and
adapt sample games for import UI », Ringo Tsar, 2026-11-15). Vérifié le même jour.**

## Note de vérification

- Déplacement `board-ui/sample-games.ts` → `game-database/sample-games.ts` (git rename),
  exports centralisés dans le barrel (`export * from './sample-games'`), re-export redondant
  `export { gameDatabase }` supprimé.
- Tous les importeurs migrés (`useXiangqiGameSession`, `PgnImportModal`, 6 suites de tests) ;
  `git grep "board-ui/sample-games" ee8ac6a` → aucun résultat.
- Nouveau `src/tests/module-boundaries.test.ts` (103 lignes) : scanne `xiangqi-core`,
  `engine`, `pgn-parser` ; interdit les imports UI/modules haut niveau + `audio` hors
  `useXiangqiGameSession`. Documenter dans `AGENTS.md` §6 — fait dans le commit.
- Exécuté sur worktree détaché à `ee8ac6a` (sans toucher à la branche de session) :
  `tsc --noEmit` clean ; `vitest run` **43 fichiers / 729 tests verts** ; test de mutation
  (import `board-ui` injecté dans `xiangqi-core/coordinates.ts`) → `module-boundaries`
  échoue comme attendu, revert → vert.
- ⚠️ Notre branche `arena/e7838a72-xiangqi-forge` ne contient PAS ce commit (basée sur
  `6778371`) ; `origin/main` est à `ee8ac6a`.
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

**Statut : 🔄 En cours** — 2a fusionné via la PR #25 ; 2b livré via les PR #26
et #27 (cible atteinte). 2c livré via les PR #29 et #30 (cible ≤700 atteinte).
2d : étape 1 fusionnée via la PR #31 ; caractérisation et correction #32, puis
pool/handshake #33 fusionnés ; extraction de la file/routage des recherches locales
en cours dans une PR séparée.

## Avancement 2a

- `game-mode/player-display.ts` calcule sans React les vues des joueurs, noms et horloges
  depuis les données de session et des libellés déjà traduits ; `usePlayerDisplay.ts`
  traduit ces libellés et mémorise le calcul. `App.tsx` ne fait plus cette dérivation.
- Couverture : cinq modes, deux couleurs, métadonnées nommées/vides/`?`, traductions
  FR/EN, bot qui réfléchit, cadrans en cours/terminés, changement de langue et test
  d'architecture. L'interface publique du plateau et ses `data-testid` sont inchangés.
- `App.tsx` passe de **717 à 618 lignes**. La cible initiale ≤450 lignes n'était pas
  atteignable par l'extraction de ce seul bloc ; descendre davantage demanderait un
  découpage JSX distinct, à évaluer sans rendre le câblage plus opaque.

## Avancement 2b — découpage du plateau

- **Étape 1 (PR #26, fusionnée)** : `board-ui/board-drawing.tsx` regroupe
  `getHandDrawnLinePath`, `ChildDrawingRiver` et `ChildDrawingDoodles` sans dépendance
  à l'état de jeu. Rendu SVG et attributs `data-testid` inchangés ; les deux soleils
  partagent leur géométrie pour éviter la duplication signalée par SonarCloud.
  Tests ciblés : `board-drawing.test.tsx`. `XiangqiBoard.tsx` : **1 976 → 1 693 lignes**.
- **Étape 2 (commit `624a824` sur cette branche)** : `useBoardDrag.ts` reçoit la
  géométrie/orientation du plateau et gère `pointerdown/move/up/cancel`, souris/tactile,
  capture du pointeur, suppression des clics natifs différés, aimantation et
  `previewModel`. Le plateau conserve les SVG de prévisualisation, les props et
  re-exports publics ; la validation des règles reste en dehors du hook. Tests
  d'interaction DOM (12 cas) et parcours Playwright de glisser-déposer ajoutés sans
  modifier les sélecteurs existants. `XiangqiBoard.tsx` : **1 693 → 1 458 lignes**.
- **Étape 3 (PR #27, après fusion de `main` dans `08c80f3`)** : les animations
  en L des chevaux introduites sur `main` sont conservées, puis les coordonnées
  (`BoardCoordinates.tsx`), les surbrillances/cibles/flèche PV (`BoardHighlights.tsx`)
  et la grille/décoration de plateau (`BoardGrid.tsx`) sont extraites. Les fragments
  SVG ne rajoutent pas de groupe et gardent l'ordre des éléments et des sélecteurs.
  `XiangqiBoard.tsx` passe de **1 506 à 648 lignes** : cible **≤800 atteinte**.
  `board-markup-parity.test.tsx` compare le HTML exact (3 configurations : classique,
  dessin d'enfant retourné, coordonnées masquées) avec les empreintes avant extraction
  et `board-layers.test.tsx` vérifie les couches et leurs attributs. Un 13ᵉ test
  d'interaction monte le plateau, déplace un cheval et vérifie sur le même nœud
  l'animation en L **et** la réponse au pointeur. Le rendu statique
  n'est utilisé que dans les tests : l'application reste client-only.
- 2c et 2d étaient hors de cette PR. La CI de la PR #27, puis celle de `main`, ont
  exécuté avec succès Playwright (Chromium non installé localement).

## Avancement 2c — découpage prudent du contrôleur (étape de suivi)

- **Étape 1 (PR #29, fusionnée)** : `useGameModeController.ts` **1 247 → 1 019 lignes**
  après la PR #27. Trois hooks extraits sans changer l'API `GameModeController` :
  `useModeSwitch.ts` (confirmations et transitions), `useGameOverController.ts`
  (résultat synchrone, PGN, timer de modale), `useBotMoveScheduler.ts` (requêtes,
  temporisation et annulation du bot). `useBotRequestGate` précède le hook de résultat,
  et l'ordonnanceur le suit pour éviter le cycle `handleGameOver` ↔
  `cancelPendingBot` / `triggerBotMove`. Quatre tests d'intégration supplémentaires ;
  typecheck, **842 tests / 56 fichiers**, build et CI (Playwright compris) verts.
  Décision utilisateur : livrer cette étape en **PR incrémentale** et traiter la cible
  ≤700 dans une étape distincte, sans déplacer `executeMove` pour le seul métrique.
- **Étape de suivi (PR #30, ouverte)** : `useMatchSetup.ts` (`1cd6f78`) reprend la
  préparation des lobbies et parties, les records déjà localisés et la transition
  effective vers l'analyse. Il annule l'ancienne requête bot, remet le résultat à
  zéro et synchronise mode, statut, camp et ply avant le rendu ; le bot démarre après
  l'horloge s'il joue Rouge au premier tour. `useMatchActions.ts` (`751d08f`) reprend les
  commandes undo/restart/resign/draw : undo rétablit l'horloge avant le PGN, restart
  réutilise le même setup et les issues passent par `useGameOverController` et
  `game-flow.ts` purs. Les deux extractions répondent à des responsabilités du jeu,
  pas à un découpage mécanique par lignes.
- Onze tests de régression supplémentaires couvrent démarrage aléatoire, lobby/PGN,
  mode solo mémorisé, bot tardif après restart (solo et bot-vs-bot), analyse, undo,
  notification de nulle et premier résultat dans le même tick. L'API publique,
  `executeMove`, la sélection et les coups du plateau, les refs synchrones et
  l'annulation du bot restent sous l'orchestration du contrôleur. Hook order : gate,
  résultat, ordonnanceur, setup, transitions, commandes (voir `AGENTS.md` §5.7).
- **Cible ≤700 atteinte : 671 lignes**. Typage, **853 tests / 56 fichiers**,
  build et contrôle i18n passent ; couverture ciblée : `useMatchSetup.ts` et
  `useMatchActions.ts` à **100 % des lignes**. CI de la PR #30 verte (Playwright,
  SonarCloud et Workers Builds inclus) ; Chromium reste absent localement.
  2d se poursuit séparément : fournisseurs distants extraits à l'étape 1,
  extraction des workers planifiée à l'étape 2.

## Constat global

| Fichier | Lignes | Responsabilités enchevêtrées |
|---|---|---|
| `board-ui/XiangqiBoard.tsx` | 1 976 → 1 693 (SVG) → 1 458 (drag) → 1 506 (merge `main`, animation cheval) → **648** (couches) | Dessin dans `board-drawing.tsx`, grille dans `BoardGrid.tsx`, highlights dans `BoardHighlights.tsx`, coordonnées dans `BoardCoordinates.tsx`, gestuelle dans `useBoardDrag.ts` ; pièces, animations, overlays de drag et re-exports publics restent dans le plateau |
| `engine/engine-service.ts` | 1 299 → 1 194 (2d étape 1) → 1 238 (#32) → 1 026 (#33) → **951** (file/routage) | Façade publique + attribution UCI/FEN, fallback, debounce `EVALUATION_DEBOUNCE_MS`, cache `completedAnalyses` (`COMPLETED_ANALYSIS_CAPACITY=2000`), uci-debug-log, listeners ; pool/handshake/file HCE/NNUE et fournisseurs HTTP dans `engine/providers/` |
| `game-mode/useGameModeController.ts` | 1 247 → 1 019 (PR #29) → **671** (PR #30 fusionnée, cible atteinte) | Transitions dans `useModeSwitch.ts`, résultat/modale dans `useGameOverController.ts`, bot dans `useBotMoveScheduler.ts`, lobbies/records dans `useMatchSetup.ts`, undo/restart/resign/draw dans `useMatchActions.ts` ; `executeMove`, interactions du plateau, horloge et API restent dans le contrôleur |
| `App.tsx` | 717 avant 2a → 618 après | Coordinateur ; dérivation joueurs/noms/horloges extraite en 2a, JSX encore volumineux |

Argumentation : coût cognitif et de conflits git élevé ; la règle `App.tsx` « keep it thin »
d'`AGENTS.md` §4 est contournée en pratique ; les zones les plus sensibles (engine-switch)
seraient testables unitairement si elles étaient isolées. Chaque extraction ci-dessous est un
**pur refactor** (comportement observable identique), incrémental, avec les `data-testid`
E2E inchangés.

## Sous-chantier 2a — `App.tsx` : extraire la dérivation joueurs (risque faible)

1. Créer `game-mode/player-display.ts` : fonction **pure**
   `derivePlayerViews({ gameMode, metadata, humanColor, botName, difficulty, persona,
   currentTurn, isBotThinking, matchStatus, clock, labels })`
   → `{ redPlayer, blackPlayer, redDisplayName, blackDisplayName, isRedBot,
   isBlackBot, redClock, blackClock }`. Les libellés déjà localisés sont fournis
   en paramètre (fonction testable en Node).
2. Créer `game-mode/usePlayerDisplay.ts` : hook fin consommant `useI18n()` et les
   données du contrôleur/session fournies par `App` ; retourne la même forme que
   le code actuel.
3. `App.tsx` : remplacer le bloc de dérivation par
   `const { redPlayer, blackPlayer, redClock, blackClock, ... } = usePlayerDisplay(...)`.
   Cible de 2a : ~620 lignes ; ≤450 nécessite une extraction JSX supplémentaire, hors 2a.
4. Tests : `src/tests/player-display.test.ts` couvre les 5 modes × couleur du bot ×
   métadonnées nommées/vides/`?` ; `player-display-hook.test.tsx` vérifie le
   changement de langue et les recalculs ; `module-boundaries.test.ts` verrouille
   l'absence de dépendance UI/i18n dans le calcul pur.

## Sous-chantier 2b — `XiangqiBoard.tsx` : découper (risque faible-moyen)

1. ✅ `board-ui/board-drawing.tsx` : `getHandDrawnLinePath`, `ChildDrawingRiver`,
   `ChildDrawingDoodles` (279 lignes). Pur SVG, aucune prop de jeu ; extraction réalisée
   séparément avant le travail sur les interactions.
2. ✅ `board-ui/useBoardDrag.ts` : machine à états du drag & drop (pointer events, pièce
   suspendue, origine, prévisualisation magnétique, `magnetic-*`). Le composant garde le
   rendu ; le hook expose `{ dragState, previewModel, handlersFor(c, r, piece?), svgRef,
   handleBoardPointerMove, handleBoardPointerUp, handleBoardPointerCancel }`.
3. ✅ `board-ui/BoardCoordinates.tsx`, `BoardHighlights.tsx` (highlights, cibles légales,
   flèche PV, avertissement échec `king-in-check-warning`) et `BoardGrid.tsx` (fond,
   grille, fleuve, palais, marqueurs) : composants SVG sans gestion des gestes.
4. **Garder les re-exports** en tête de `XiangqiBoard.tsx` (`PERSPECTIVE_FLIP_DURATION_MS`,
   `computeMaterialAnalysis`, `CapturedPiecesCompartment`, types) — des tests et Sonar en
   dépendent.
5. Critères : `board-animation`, `board-drag-drop`, `board-piece-theme`,
   `board-coordinates`, `board-markup-parity`, `board-layers` verts **sans modifier un seul
   sélecteur E2E**. Cible `XiangqiBoard.tsx` ≤ 800 lignes : **648 lignes** sur cette branche.

## Sous-chantier 2c — `useGameModeController.ts` : extractions par responsabilités (risque moyen)

**Statut : ✅ PR #29 et #30 fusionnées.** Cinq hooks au total ; cible
**671 ≤700 lignes atteinte** dans l'étape distincte.

1. ✅ `useModeSwitch.ts` : `pendingModeChange`, `selectMode`, `applyModeChange`,
   `confirmPendingModeChange`, `cancelPendingModeChange`, `checkIsGameInProgress`.
   La transition effective vers l'analyse est fournie par `useMatchSetup`.
2. ✅ `useGameOverController.ts` : `gameResult` state/ref, `handleGameOver`,
   `gameOverModalTimerRef`, `isGameOverModalOpen`, `clearGameOverModalTimer` ;
   `game-records.ts` reste pur et séparé.
3. ✅ `useBotMoveScheduler.ts` : `triggerBotMove`, `botRequestIdRef`, `botInFlightRef`,
   `isBotThinking`, `cancelPendingBot` ; le petit hook `useBotRequestGate` précède
   celui de fin de partie pour rompre le cycle de callbacks.
4. ✅ `useMatchSetup.ts` : reset commun, `soloModeRef`, records localisés, lobbies,
   départ des trois types de parties et retour à l'analyse. Le hook suit l'ordonnanceur
   pour démarrer le bot sans cycle et précède `useModeSwitch` qui appelle ses actions.
5. ✅ `useMatchActions.ts` : undo avec horloge et annulation de bot, restart via le
   setup commun, abandon, offre de nulle et réclamation des 60 coups. Résultats purs
   construits dans `game-flow.ts`, jamais dans le hook.
6. ✅ Le contrôleur conserve `executeMove`, `handleSquareClick/Drop`, refs et horloge,
   `resetModeState`, effets bot-vs-bot et API publique ; aucune extraction artificielle
   du cœur d'exécution. **Cible initiale ≤700 atteinte**.
7. ✅ Les suites `game-mode-controller`, `game-flow`, `game-clock-integration`, `lab-mode`,
   `human-vs-human-local` passent (154 tests) ; 853 tests au total et build local
   verts, aucune suite affaiblie (AGENTS §3). Playwright et SonarCloud verts dans la CI #30.

## Sous-chantier 2d — `engine-service.ts` : fournisseurs derrière une interface
## (risque élevé, en dernier)

1. **Étape 1 (sûre)** : extraire `engine/providers/chess-db-provider.ts` et
   `engine/providers/remote-api-provider.ts` derrière une interface `AnalysisProvider`
   (`evaluate(fen, opts): Promise<EngineEvaluation>`, `cancel()`, `name`) ; le parsing
   (`parseChessDbResponse`, `RemoteEvaluationResponseSchema`) et `AbortController` suivent
   leurs fournisseurs. `EngineService` orchestre (debounce, LRU, listeners, status).
2. **Étape 2 (PR séparées)** : après la caractérisation #32, déplacer d'abord le pool
   HCE/NNUE, `switchOrSpawnWorker`, handshake UCI/ready, erreurs et `terminate` dans
   `engine/providers/local-worker-provider.ts` ; puis déplacer la file « un search à
   la fois » et le routage `stop` via le propriétaire du `go` plutôt que le moteur
   sélectionné (**invariant AGENTS §5.2**). Valider chaque frontière avant la suivante.
3. Ce qui **reste** dans `EngineService` : `EVALUATION_DEBOUNCE_MS` + debounce,
   `completedAnalyses` (jamais peuplé par fallback/coupés — invariant), listener fanout,
   `setStatus`, `rememberIfCompleted`, settings.
4. API publique **inchangée** : hooks et tests (`engine-switch.test`,
   `opponent-engine.test`, `engine-evaluation-attribution.test`, `engine-settings.test`,
   `safe-url.test`) n'en voient rien. Ne pas toucher au fallback ni au transport worker.
5. Si l'étape 2 s'avère trop invasive lors du découpage, l'arrêter après l'étape 1 :
   la frontière réseau est alors isolée, mais l'objectif ≤700 lignes attend toujours
   l'extraction des workers (l'estimation initiale de ~400 lignes réseau était excessive).

### Avancement de l'étape 1 (PR incrémentale)

- `providers/analysis-provider.ts` définit `evaluate(fen, opts): Promise<EngineEvaluation>`,
  `cancel()` et `name` ; les options incluent deux callbacks typés pour chaque progrès
  MultiPV et chaque meilleur coup. ChessDB et Custom API détiennent chacun leur
  `AbortController`, leur validation d'URL au point d'appel réseau et le parsing de
  leurs réponses (`chess-db-response.ts` et schéma Zod dans `remote-api-provider.ts`).
  L'export historique de `parseChessDbResponse` depuis `parser.ts` reste disponible.
- `uci-evaluation.ts` centralise l'assemblage UCI/MultiPV pour les deux fournisseurs et
  la façade. `EngineService` garde l'orchestration et le repli local ; le couple
  identifiant de requête/FEN, plus l'`AbortSignal` côté fournisseur, écarte les
  résultats tardifs après `stop()`, nouvelle requête pour le **même FEN** ou changement
  de fournisseur. Les résultats partiels ne remplissent pas le cache ; ni les
  résultats de repli, ni les réponses API sans évaluation exploitable.
- `engine-providers.test.ts` ajoute 19 cas (requêtes, progression, cache, annulations,
  sécurité, repli) ; les tests UI réseau passent par l'API publique `evaluate()`.
  **872 tests sur 57 suites**, typecheck et build verts localement ; transport et
  file des workers inchangés. Façade : **1 299 → 1 194 lignes**. L'étape 2 et la
  cible ≤700 restent distinctes, sans promesse de les livrer dans cette PR.

### Préparation de l'étape 2 — contrat worker (PR #32 fusionnée)

- `src/tests/local-worker-contract.test.ts` fige 18 scénarios via de faux workers et des
  timers contrôlés : handshake UCI, pool HCE/NNUE, propriétaire de `go`/`stop`,
  position et même FEN remplacés, détour ChessDB, erreurs, timeout et terminaison.
- Ces tests ont révélé un défaut préexistant : un worker défaillant n'émet jamais le
  `bestmove` attendu après `stop`. Le correctif le retire et libère la file, ignore
  ses messages retardés, reprend en fallback la position courante non interrompue,
  et préserve un autre worker actif en bonne santé. `stop` vise encore le worker
  propriétaire après activation du fallback. Les changements sont séparés en un
  commit de caractérisation et un commit de correction.
- **890/890 tests / 58 fichiers**, typecheck, build et CI Playwright verts. Aucun
  worker n'était extrait dans cette PR ; découpage différé aux PR suivantes.

### Étape 2 — pool et handshake locaux (PR #33 fusionnée)

- `providers/local-worker-provider.ts` détient désormais les deux workers, leur sélection
  et réutilisation, le handshake `uci`/`uciok`/`isready`/`readyok`, l'attente de disponibilité,
  les erreurs, le délai d'initialisation et `quit`/`terminate`. La façade garde ses
  getters/setters publics et délègue ces responsabilités ; les callbacks bornent les
  effets de statut, fallback, options UCI, journalisation et notification d'échec.
- Après #33, la file, son propriétaire `workerSearchEngine`, le routage des lignes
  `info`/`bestmove`, le debounce, le cache et les listeners restaient dans `EngineService`.
  Le contrat `AnalysisProvider` continue de concerner seulement les deux fournisseurs distants ;
  `public/engine/engine-worker.js` et l'API publique ne changent pas.
- Quatre tests directs du nouveau fournisseur complètent les 18 scénarios de la façade.
  **894/894 tests / 59 fichiers**, typecheck, build et contrôle JSX verts localement ;
  la façade passe de 1 238 à **1 026 lignes**. L'étape suivante est la file/routage,
  séparée, sans sacrifier les invariants pour atteindre artificiellement ≤700 lignes.

### Étape 2 — file et routage des recherches locales (PR séparée)

- Avant déplacement, un test a reproduit un défaut : un `bestmove` inattendu du worker
  nouvellement sélectionné pouvait libérer la file alors que l'ancien worker détenait
  encore `go`. Une garde de routage l'écarte dans un commit de correction distinct.
- `LocalWorkerProvider` possède maintenant le slot unique (`search.engine`), la promesse
  d'attente, `stop` envoyé au propriétaire, le filtrage des lignes des autres workers,
  l'état « remplacé » et la libération sur `bestmove`, panne ou `terminate`. La façade
  conserve l'identité de requête/FEN, le debounce, les options, les fournisseurs HTTP,
  le repli, l'assemblage MultiPV, le cache, les listeners et le journal UCI. L'API
  publique, le worker JS et les `data-testid` ne changent pas.
- Trois tests directs du fournisseur, le test de régression du `bestmove` non
  propriétaire et une trace UCI du changement HCE→NNUE complètent la caractérisation.
  **899/899 tests / 59 fichiers**, typecheck, build et contrôle JSX verts localement.
  La façade passe à **951 lignes** ;
  la cible ≤700 demande une frontière distincte (p. ex. journal UCI/assemblage),
  à étudier sans déplacer l'orchestration ni affaiblir les invariants.

## Risques & parades (point 2)

- Régressions comportementales sur le moteur → 2d en dernier, tests d'intégration happy-dom
  comme filet ; toute hypothèse cassée = retour arrière sur le sous-chantier, les autres
  restent indépendants (plusieurs PR incrémentales pour 2b et 2c).
- Renommage accidentel de testids → règle « zéro renommage » ; E2E vert comme garde.
- Charge de review → livrer 2a→2d dans cet ordre, un commit propre par extraction.

## Definition of done

Aucune suite de tests affaiblie ; `tsc --noEmit` clean ; `XiangqiBoard ≤ ~800`,
`useGameModeController ≤ ~700`, `engine-service ≤ ~700` lignes ; `App` sans dérivation
joueurs/horloges (~620 lignes après 2a ; ≤450 seulement si un découpage JSX séparé
s'avère utile) ; `data-testid` E2E inchangés ; `AGENTS.md` §4 aligné sur les responsabilités.

**Effort estimé initialement** : 2a ≈ 0,5 j ; 2b ≈ 1,5–2 j ; 2c ≈ 1,5 j ;
2d ≈ 2–3 j → **~6–8 jours** ; sous-chantiers indépendants, avec plusieurs PR pour 2b/2c.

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

**Statut : ✅ Livré** — vagues A (#17), B (#18), C (#20), D (#21) et E (#22) mergées (2026-11-15). Plan exécuté.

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

## Plan — 5 vagues (1 commit/PR chacune)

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

**Statut : ✅ Livrée** sur `arena/8dc2bd69-xiangqi-forge`, mergée via la **PR #21** (2026-11-15, rebase, parent unique `372771c`) :

1. `i18n.test.ts` : (i) nouveau test « whole-dictionary audit » — aucune locale ne contient
   une chaîne vide ou blanche, **aucun leaf du dictionnaire entier** (pas seulement `ui.*`) ;
   (ii) nouveau describe « Missing translation keys » — clé absente = `⚠<path>` en dev
   (`vi.stubEnv('DEV', true)`), chemin brut en prod (`DEV=false`), contre le fallback
   `useI18n()` hors provider (même chemin que l'app : `resolveTranslation`/`reportMissingKey`).
   **L'audit a révélé** `themeModal.presets.bamboo-garden.badge = ''` (×8 locales) : entrée
   morte (id hors catalogue `ALL_PRESETS`). Audit complet de `themeModal` : **17 clés mortes**
   par locale supprimées (presets hors catalogue ×9 — dont `bamboo-garden` —, `boards` hors
   `BOARD_THEMES` ×3, `pieces` hors `PIECE_THEMES` ×5) ; les 7 assertions `i18n.test.ts`
   enshrine les mortes (`presets.classic-wood|chess-icons`) reformulées sur les clés vivantes
   (`chinese-classic`, `western-tournament`) avec les traductions exactes — assertions
   inchangées en nombre, portant sur du contenu réel. Les entrées `boards`/`pieces` des ids
   catalogue (et `boards.walnut`, `pieces.chess-icons`) sont conservées.
2. `memorable-games-data.ts` : en-tête de module documente le caractère **contenu
   éditorial français, non localisé volontairement** ; note §5.3 dans `AGENTS.md` (avec la
   règle clé-absente `⚠`/chemin brut + appel au test). Migration per-langue = chantier séparé,
   toujours hors périmètre.
3. Script artisanal (optionnel) : **`scripts/check-jsx-literals.mjs`** — scan informatif des
   textes JSX hors `t()` (heuristique « deux mots »), **toujours exit 0**, documenté dans
   `scripts/README.md`, `npm run check:jsx-literals`. Aucune CI ajoutée (aucun workflow
   GitHub Actions dans le repo — seul le check plateforme Cloudflare Workers Builds existe) ;
   l'option CI reste ouverte si une CI devait être créée un jour. État au moment de la
   livraison : 4 candidats, dont 3 noms propres de moteurs (ChessDB Cloud, Fairy NNUE,
   Fairy HCE) et 1 faux positif (`LanguageSelector.tsx:20`, fragment de code).

Vérifié : `tsc --noEmit` clean ; tests i18n **34/34** ; suite complète **751/751** (47 fichiers) ;
e2e **non rejouée** (aucun sélecteur touché).

**Vague E — PGN exporté en contexte EN sans français** — ✅ Livrée sur `arena/2034c477-xiangqi-forge`, mergée via la **PR #22** (2026-11-15, rebase, parent unique `4b1e3e9`).

### Vague E — journal (2026-11-15)

Portée décidée après le hors-périmètre de la vague D : localiser les chaînes utilisateur embarquées
dans les records PGN (titres d'événement, noms de joueurs), pas le contenu éditorial ni les marques.

1. `game-records.ts` : fini les littéraux — nouveaux `RecordLabels` (`humanName`, `localRedName`,
   `localBlackName`, `eventVsBot` avec placeholder `{bot}`, `eventLocal`, `eventSimulation`,
   `sideRed`/`sideBlack`), fournis par l'appelant via `RecordContext.labels` ; les builders restent
   purs. `HUMAN_PLAYER_NAME` supprimé ; `BOT_ENGINE_NAME = 'Fairy-Stockfish 14'` conservé (nom
   propre du moteur, pas du chrome UI). Commentaire d'en-tête et TSDoc alignés.
2. Nouvelle section `gameRecord.*` (`eventVsBot`, `eventLocal`, `eventSimulation`) ajoutée au type
   `TranslationDictionary` et aux **8 locales** (FR/EN réutilisent/traduisent ; DE/ES/RU/VI/ZH-CN/ZH-TW).
   Les noms de joueurs réutilisent `playerRow.human|localRed|localBlack` et les côtés
   `moveHistory.red|black` — aucune duplication.
3. `useGameModeController.ts` (au moment de la vague E ; depuis 2c, `useMatchSetup.ts`) :
   `recordLabels()` (useCallback, dépendance `t`) construit les labels une fois par
   enregistrement ; tous les call sites (`soloGameRecord` started/lobby,
   `twoPlayerGameRecord` ×2, `botVsBotGameRecord`) passent `labels` + tableaux de dépendances
   mis à jour. `recordedBot` localise nom/titre du bot via `soloGame.bots.*`.
4. `usePgnExport.ts` : fallbacks localisés (`t('gameRecord.event*')`, `t('playerRow.human')`,
   `BOT_ENGINE_NAME` pour le noir) au lieu de français codé en dur ; dépendance `t` ajoutée au
   `useMemo` ; filename `partie_xiangqi_…` → `xiangqi_…` (neutre, sans langue).
   `pgn-export.ts` : fallback `Event` par défaut `'Xiangqi Game'` (neutre, aligné sur le fallback du
   parser et du schéma zod). `GameOverModal.tsx` : filename `xiangqi_vs_stockfish_…`.
5. `game-flow.test.tsx` : migre sur des `RecordLabels` injectés (FR de test, identiques aux valeurs
   FR par défaut) — asserts renforcés/inchangés en intention ; `HUMAN_PLAYER_NAME` retiré des imports.
   Ajout d'un bloc « record of a new game in another language » qui construit les labels depuis le
   dictionnaire EN (miroir exact du controller) et asserte qu'aucun français ne subsiste dans les
   headers/métadonnées, plus une vérification de cohérence FR pour les 8 locales (event + red).
6. Hors périmètre conservé : contenu éditorial `memorable-games-data.ts` (FR par conception),
   `Termination` (déjà un `terminationCode` stable, localisé à l'affichage via `ui.gameOver.reasons.*`),
   nom propre `Fairy-Stockfish 14`, `Site` (`Xiangqi Forge[ Web]`, marque).
   Filenames : passés en neutre `xiangqi_…` plutôt que localisés — pas de casse e2e, aucune
   dépendance au préfixe français.

Vérifié : `tsc --noEmit` clean ; suite complète **753/753** (47 fichiers) ; i18n 34/34 ; e2e
**non rejouée** (aucun sélecteur touché). Fichier-journal : ce point du document.

**Définition of done « grep `t('…', '…')` vide »** : vérifiée — 0 occurrence dans `src` (le seul
hit `safe-url.ts` est un `searchParams.set`, pas un appel `t`).

## Risques & parades

- PGN exportés : header `Termination` change de contenu → vérifier `pgn-database.spec.ts`
  (aucun testid ne lit ce header) et `pgn-export` tests ; documenter dans le changelog PR.
- Volume mécanique de la vague A (141 sites) → migration en une passe + `tsc` comme filet.
- Oubli de traduction d'une nouvelle clé → compile error (`Record<SupportedLanguage, …>`).

## Definition of done

`grep -rn "t('[^']*', *'" src --include=*.ts*` vide ; plus de littéraux français hors
contenu éditorial documenté ; PGN exporté en contexte EN sans français (vague E, 2026-11-15) ;
727+ tests verts (assertions renforcées) ; 8 locales complètes (tsc) ; `AGENTS.md` §5.3/§5.7 à jour.

**Effort** : A ≈ 1 j, B ≈ 0,5 j, C ≈ 1–1,5 j, D ≈ 0,5 j, E ≈ 0,5 j → **~3,5 jours**.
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

# Point 6 — Automatiser les contrôles de qualité en CI

**Statut : ✅ Livré** (2026-11-16)

## Note de livraison et de vérification

1. **Workflow unique `.github/workflows/ci.yml`** orchestré sur push et pull requests ciblant `main` :
   - Permissions minimales `contents: read` et annulation préemptive des runs obsolètes (`concurrency` avec `cancel-in-progress: true`).
   - Environnement `ubuntu-latest` avec Node.js 20 LTS et Bun 1.4.4 (`bun install --frozen-lockfile`).
   - Job `quality` : typage strict (`tsc --noEmit`), tests unitaires et d'intégration (`bun run test`), compilation de production (`bun run build`), installation Chromium Playwright (`bunx playwright install --with-deps chromium`) et validation E2E (`bun run test:e2e`).
   - Archivage du rapport Playwright (`actions/upload-artifact@v4`) en cas d'échec (rétention 7 jours).
2. **Déploiement continu conditionnel (Job `deploy`)** :
   - Dépendance explicite sur `quality` (`needs: quality`).
   - Déclenché uniquement sur `push` vers la branche `main`.
   - Utilise le secret GitHub `CLOUDFLARE_DEPLOY_HOOK_URL` via `bun run deploy:prod`.
3. Documentation mise à jour dans `AGENTS.md` §3. Protection de branche GitHub (`require status checks to pass before merging`) recommandée dans les paramètres du dépôt.

## Constat

- Aucun dossier `.github/workflows` : les commandes de la « definition of done »
  d'`AGENTS.md` ne sont pas exécutées automatiquement sur les PR.
- TypeScript, Vitest et Playwright existent déjà ; le manque porte sur leur orchestration,
  pas sur l'ajout d'un nouveau framework de tests.
- Une configuration Sonar existe, mais son intégration nécessite de décider du service et
  des secrets disponibles ; elle ne doit pas bloquer la mise en place du socle.

## Objectif & argumentation

Rendre les régressions visibles avant fusion avec une CI reproductible. Un workflow seul
ne bloque pas les merges : les checks devront aussi être requis dans les règles GitHub.
Conserver le build client-only et ne pas déclencher la reconstruction des moteurs WASM.

## Plan

1. Créer `.github/workflows/ci.yml` sur les PR et les push vers `main`, avec permissions
   minimales (`contents: read`) et annulation des exécutions devenues obsolètes.
2. Installer une version de Node compatible avec Vite 8 et Bun 1.4.4 ; installer avec
   `bun install --frozen-lockfile`. Ne pas déduire la version Node du seul minimum `>=18`
   déclaré dans `package.json` : vérifier les contraintes des outils réellement installés.
3. Exécuter `tsc --noEmit`, `bun run test` et `bun run build` ; séparer les jobs seulement
   si le temps gagné justifie de répéter l'installation.
4. Installer Chromium et ses dépendances via Playwright, puis lancer `bun run test:e2e`.
   Laisser `playwright.config.ts` gérer son serveur ; publier rapport et traces en cas
   d'échec, avec rétention limitée.
5. Rendre les checks requis sur `main` via les règles du dépôt (action d'administration
   distincte du fichier YAML). Ajouter Sonar ensuite, si les accès nécessaires existent ;
   ne jamais exposer de secrets aux PR provenant de forks.
6. Documenter les checks, leur reproduction locale et les prérequis dans `AGENTS.md`/README.

## Risques & parades

- Tests moteur sensibles aux délais → diagnostiquer avec les traces ; ne pas masquer les
  échecs par des retries illimités ni affaiblir les assertions.
- Installation des navigateurs coûteuse → cache adapté à la version Playwright, sans
  réutiliser aveuglément des binaires incompatibles.
- Workflow vert mais fusion non protégée → vérifier explicitement les règles GitHub.

## Definition of done

Une PR exécute typage, tests unitaires, build et E2E Chromium ; une régression volontaire
fait échouer le check concerné, puis son retrait rétablit le vert ; rapports disponibles
en cas d'échec ; checks requis configurés ou limitation d'accès explicitement documentée.

**Effort** : 1–2 jours. **Dépendances** : aucune pour le workflow ; droits d'administration
pour les checks requis ; Sonar optionnel et séparé.

---

# Point 7 — Retirer et renouveler le deploy hook Cloudflare exposé

**Statut : ✅ Livré** (2026-11-16). L'utilisateur confirme le 2026-11-16 la suppression
côté Cloudflare de l'ancien hook exposé ; cette confirmation n'a pas pu être vérifiée
indépendamment depuis le sandbox (connexion à `api.cloudflare.com` indisponible).

> **Note du 21 novembre 2026.** Un **autre** deploy hook, nommé `Deploy-Main-To-Prod` (branche
> `main`, dernière sollicitation le 18 novembre 2026), a été constaté dans les réglages du Worker de
> production ; l'utilisateur l'a **supprimé le 21 novembre 2026**. La connexion Git *Workers Builds*
> du même Worker restait configurée à cette date (`bun run build` puis `bunx wrangler deploy`, sans
> `--env`, donc la production), avec cinq déploiements portant la mention *Manually deployed* le
> 19 novembre 2026 ; la connexion a été **déconnectée le 21 novembre 2026** (confirmé par
l'utilisateur). Détail :
> `docs/reference/cloudflare-deployment.md`, section « État de la publication de Production au
> 21 novembre 2026 ».

## Note de livraison et de vérification

1. **Script de déploiement sécurisé** : création de `scripts/deploy-prod.mjs` et son fichier de types `scripts/deploy-prod.d.mts`.
   - Lit l'URL strictement via `CLOUDFLARE_DEPLOY_HOOK_URL` (aucun préfixe `VITE_` pour éviter toute exposition dans le bundle Vite).
   - Valide le protocole HTTPS, l'hôte `api.cloudflare.com` et le préfixe `/client/v4/`.
   - Masque systématiquement l'identifiant du token dans les logs console (`stdout` et `stderr`) pour prévenir toute fuite en CI.
   - En cas d'erreur de transport, désinfecte les messages d'erreur réseau pour ne pas faire fuiter l'URL brute.
   - Échoue avec un code de sortie 1 si la variable est absente ou si Cloudflare renvoie une erreur HTTP.
2. **Nettoyage de `package.json`** : remplacement de l'appel `curl` hardcodé par `node scripts/deploy-prod.mjs`. Aucun secret actif n'est plus suivi par Git.
3. **Tests unitaires exhaustifs** : `src/tests/deploy-prod.test.ts` (12 tests verts couvrant URL absente, URL malformée, mauvais hôte, non-HTTPS, succès 200 avec token masqué, erreur HTTP 404/500, exception réseau désinfectée).
4. **Documentation** : `scripts/README.md` et `README.md` mis à jour avec les consignes d'export de `CLOUDFLARE_DEPLOY_HOOK_URL`.
5. ✅ **Ancien hook supprimé côté Cloudflare** : confirmation de l'utilisateur le 2026-11-16. Son URL reste dans l'historique Git, mais l'action de suppression côté Cloudflare est close ; ne pas redemander sa révocation. Aucun appel au hook n'a été effectué depuis ce sandbox (hôte inaccessible). Cette confirmation ne porte pas sur la configuration ni sur un test de déploiement d'un éventuel nouveau hook.

## Constat

- Avant ce chantier, `package.json` contenait dans `deploy:prod` une URL complète de deploy
  hook Cloudflare. Cette URL constituait une capacité de déclenchement, pas une simple adresse publique.
- Retirer l'URL du code ne l'efface pas de l'historique ni des clones existants : il fallait
  aussi supprimer l'ancien hook côté Cloudflare. L'utilisateur confirme que c'est fait
  (2026-11-16 ; voir note de livraison ci-dessus).

## Objectif & argumentation

Réserver le déploiement aux personnes et automatisations autorisées, sans secret dans
le dépôt ni dans le bundle Vite. Aucune modification du fonctionnement de la SPA.

## Plan initial (historique)

1. Révoquer le hook exposé dans Cloudflare, puis en créer un nouveau ; coordonner cette
   opération avec le propriétaire du déploiement. Ne pas recopier l'ancienne URL ici.
2. Remplacer la valeur littérale de `deploy:prod` par un script lisant une variable
   `CLOUDFLARE_DEPLOY_HOOK_URL` ; refuser clairement son absence avant tout appel réseau.
3. Stocker la valeur dans l'environnement local ou dans un secret d'environnement GitHub
   si un workflow de déploiement est retenu. Ne jamais utiliser le préfixe `VITE_`, qui
   rendrait la valeur accessible au code navigateur.
4. Faire échouer le script sur les erreurs HTTP/réseau, sans afficher l'URL dans les logs
   ni activer de trace shell. Ajouter un exemple de variable sans valeur secrète et
   documenter les droits et la procédure de rotation.
5. Tester le script avec un appel réseau simulé : variable absente, succès, erreur HTTP.
   Vérifier séparément que l'ancien hook n'est plus utilisable, sans lancer de déploiement
   réel non convenu. Un nettoyage d'historique éventuel ne remplace pas la révocation.

## Risques & parades

- Rotation interrompant les déploiements → bascule coordonnée et test contrôlé du nouveau
  chemin ; ne pas réactiver le secret compromis comme solution de repli.
- Fuite via les logs CI → secret masqué, aucune impression de la commande avec sa valeur.
- Secret intégré au bundle → variable réservée au script hors `src/`, contrôle du build.

## Definition of done

Ancien hook révoqué ; aucune URL de hook active suivie par Git ; script testé et en échec
explicite sans configuration ; déploiement autorisé vérifié avec le propriétaire ; README
et éventuelle configuration CI décrivent le stockage du secret sans en révéler la valeur.

**Effort** : 0,5–1 jour. **Dépendances** : accès Cloudflare ; point 6 seulement si le
déploiement passe par GitHub Actions.

---

# Point 8 — Auto-héberger les polices et définir une CSP compatible

**Statut : 🔄 En cours (polices auto-hébergées faites ; reste la CSP)**

## Constat

- *(Fait en PR #323)* Les cinq familles de polices (`Cinzel`, `Inter`, `JetBrains Mono`,
  `Noto Serif SC`, `Outfit`) sont auto-hébergées sous `public/fonts/` avec `OFL-1.1.txt` et
  leurs en-têtes `Cache-Control` dans `public/_headers` ; `index.html` ne contacte plus
  Google Fonts.
- `public/_headers` pose COOP/COEP et les règles de cache des polices, mais pas encore de
  Content-Security-Policy.
- Une CSP limitée à `default-src 'self'` et `connect-src chessdb.cn` casserait des usages :
  Custom API configurable, workers/WASM, script inline d'initialisation du thème et styles
  dynamiques doivent être inventoriés avant de choisir les directives.

## Objectif & argumentation

Supprimer les requêtes de polices externes et limiter les ressources autorisées sans
casser les deux moteurs locaux ni les fournisseurs distants. Distinguer « moteur HCE
sans réseau après chargement » et disponibilité de l'application hors ligne : ce chantier
n'ajoute pas à lui seul de service worker ni de cache de l'application.

## Plan

1. *(Fait en PR #323)* Inventorier les familles, graisses et caractères réellement utilisés ;
   versionner les fichiers WOFF2 locaux sous `public/fonts/` avec `OFL-1.1.txt` et
   `assets-src/fonts/PROVENANCE.md` (15 fichiers WOFF2, ~380 Kio).
2. *(Fait en PR #323)* Charger les polices depuis `/fonts/fonts.css` avec `font-display: swap`,
   en-têtes `Cache-Control` dans `public/_headers`, et supprimer les liens Google Fonts et
   les `preconnect` d'`index.html`.
3. Inventorier les besoins CSP du build de production : scripts, styles, images, polices,
   workers, compilation WASM et connexions aux moteurs distants. Choisir explicitement
   comment autoriser les endpoints Custom API arbitraires sans promettre une allowlist
   stricte incompatible avec cette fonctionnalité.
4. Externaliser le script inline du thème ou maintenir son hash ; prévoir une stratégie
   pour les styles React dynamiques. Éviter `unsafe-eval` si `wasm-unsafe-eval` suffit
   sur les navigateurs pris en charge ; n'autoriser `blob:` que si nécessaire.
5. Déployer d'abord une politique `Content-Security-Policy-Report-Only` pour observation
   manuelle, sans collecteur externe implicite, puis la politique restrictive validée.
   Conserver COOP/COEP et documenter l'écart éventuel entre dev Vite et production.
6. Tester sur un hébergement appliquant réellement `_headers` : moteurs HCE/NNUE,
   ChessDB, Custom API, thèmes et huit langues ; contrôler les requêtes réseau de polices.

## Risques & parades

- Polices CJK volumineuses ou glyphes absents → sous-ensembles mesurés, revue visuelle et
  fallbacks système ; conserver les notices de licence.
- CSP cassant WASM, styles ou API personnalisée → validation sur build déployé avant
  enforcement ; ne pas déduire les en-têtes de production du seul serveur Vite.
- Flash de thème après externalisation → script exécuté avant le rendu initial.

## Definition of done

Aucune requête à Google Fonts ; textes et pièces correctement rendus ; CSP effective
validée sans violation bloquante sur les parcours retenus ; COOP/COEP et moteurs
fonctionnels ; tests verts ; promesse hors-ligne et politique réseau documentées.

**Effort** : 2–3 jours. **Dépendances** : aucune ; coordonner avec le point 11 pour les
mesures de poids et avec le point 10 pour la politique Custom API.

---

# Point 9 — Centraliser la persistance des préférences

**Statut : ⬜ Planifié**

## Constat

- Les accès `localStorage` sont dispersés entre thème, langue, moteur, audio, sidebar et
  réinitialisation de l'ErrorBoundary ; deux familles de clés coexistent (`xiangqi_*`
  et `xiangqi-forge_*`). Le relevé initial indiquait au moins 51 accès, à recompter.
- Les gardes d'accès et les `try/catch` sont répétés ; plusieurs schémas Zod existent déjà,
  mais les formats simples et les valeurs par défaut restent gérés séparément.
- `index.html` lit le thème avant React : ce bootstrap doit rester compatible avec toute
  migration, sinon un flash de thème ou une préférence perdue est possible.

## Objectif & argumentation

Unifier l'accès sûr et la validation sans déplacer les préférences dans une bibliothèque
de state management. Préserver les réglages existants et le démarrage si le stockage est
absent, interdit, corrompu ou saturé. Le cœur pur ne doit pas dépendre de cette couche.

## Plan

1. Inventorier clés, formats, schémas, valeurs par défaut, consommateurs et chemins de reset.
   Distinguer préférences utilisateur et caches ; ne pas renommer les clés par esthétique.
2. Créer un module bas niveau `storage` avec barrel, sans React et sans dépendance aux
   modules métier : adaptateur injectable, lecture validée Zod, écriture et suppression
   sûres. Les schémas et defaults restent fournis par les modules propriétaires.
3. Définir une version de format et des migrations idempotentes pour les clés qui en ont
   besoin. Valider la destination avant de supprimer la source ; en cas d'échec d'écriture,
   conserver les anciennes données et utiliser une valeur sûre en mémoire.
4. Migrer les consommateurs progressivement, y compris audio et ErrorBoundary. Conserver
   la clé de thème lue par `index.html` ou assurer une compatibilité explicite du bootstrap,
   sans importer toute l'application dans ce script.
5. Ajouter `src/tests/storage.test.ts` : stockage indisponible, JSON invalide, valeur hors
   schéma, quota dépassé, migrations répétées, données existantes et reset ciblé.
6. Mettre à jour les règles de persistance d'`AGENTS.md` et tester un rechargement après
   modification de chaque famille de préférences.

## Risques & parades

- Perte de préférences → fixtures des anciens formats et migration non destructive.
- Dépendances circulaires → le module générique reçoit schémas et defaults, il n'importe
  ni thème, ni moteur, ni i18n.
- Reset trop large → supprimer uniquement les clés de l'application, jamais `clear()`.

## Definition of done

Accès applicatifs centralisés, exception de bootstrap documentée ; anciennes préférences
relues ; erreurs de stockage non fatales ; migrations et reset testés ; typage, tests et
parcours de rechargement verts ; `AGENTS.md` aligné.

**Effort** : 2–3 jours. **Dépendances** : aucune ; établir cette convention avant le point
12, sans confondre son stockage IndexedDB avec les préférences localStorage.

---

# Point 10 — Renforcer la validation des endpoints distants

**Statut : ⬜ Planifié**

## Constat

- `src/modules/engine/safe-url.ts` centralise les constructeurs d'URL. Pour Custom API,
  `buildSafeRemoteEvaluateUrl()` refuse notamment les credentials, les protocoles non HTTP
  et les adresses dont le hostname commence par `169.254.`.
- Cette garde ne couvre pas les autres réseaux privés/réservés ni leurs représentations
  IPv6. L'allowlist ChessDB est une politique séparée à préserver.
- L'application est client-only : il s'agit de limiter les requêtes depuis le navigateur
  vers le réseau local, pas de garantir une protection SSRF côté serveur inexistant.

## Objectif & argumentation

Rendre la politique explicite et testable, notamment pour les adresses normalisées par
`URL`. Arbitrer l'usage légitime d'un moteur local avant de bloquer RFC1918/loopback ;
ne pas introduire silencieusement une régression pour les utilisateurs de Custom API.

## Plan

1. Documenter la politique choisie : blocage par défaut des destinations locales/privées ;
   si un usage local est conservé, prévoir une autorisation explicite et clairement signalée,
   jamais un contournement implicite de validation.
2. Extraire un prédicat pur sur le hostname normalisé par `URL`. Couvrir IPv4 : RFC1918,
   loopback, link-local et adresse non spécifiée ; IPv6 : `::`, `::1`, link-local, ULA et
   IPv4 mappées, dont `::ffff:169.254.169.254`. Traiter les crochets IPv6 correctement.
3. Tester aussi les notations IPv4 alternatives normalisées par le parseur (entier,
   hexadécimal, formes abrégées), `localhost` et les domaines explicitement locaux retenus
   par la politique ; ne pas se limiter à une comparaison sur la chaîne d'origine.
4. Étendre `src/tests/safe-url.test.ts` avec une table d'acceptation/refus : IP publiques,
   domaines publics, protocoles, credentials, ports et construction de `/evaluate`.
   Conserver les tests d'allowlist ChessDB et de validation FEN.
5. Vérifier que les erreurs sont affichées par les réglages et que les appels réseau
   utilisent toujours le constructeur central. Documenter les limites : résolution DNS
   privée, rebinding et redirections ne sont pas éliminés par un filtre textuel client.
6. Actualiser `AGENTS.md` et les textes d'erreur dans les huit langues si nécessaire.

## Risques & parades

- Rupture des moteurs LAN/localhost → décision produit préalable et tests de la politique.
- Faux sentiment de sécurité → limites DNS/redirections écrites, aucun discours de
  protection serveur complète.
- Faux positifs → parser les adresses, ne pas bloquer un domaine public parce qu'il
  contient simplement une sous-chaîne ressemblant à une IP privée.

## Definition of done

Matrice IPv4/IPv6 verte, dont formes mappées et alternatives ; ChessDB inchangé ; URLs
refusées jamais utilisées pour `fetch` ; politique de moteur local et limites documentées ;
typage, tests et parcours Custom API verts.

**Effort** : 1–2 jours. **Dépendances** : décision sur les endpoints locaux ; coordination
avec la CSP du point 8, sans attendre la décomposition du point 2d.

---

# Point 11 — Charger à la demande les ressources non critiques

**Statut : ⬜ Planifié**

## Constat

- Le relevé initial signale des données de parties (~36 Ko), huit dictionnaires (~270 Ko)
  et des modales volumineuses (`EngineSettingsModal`, `ThemeSelector`) chargés statiquement.
  Ces tailles de sources ne représentent pas le poids compressé réellement transféré.
- `i18n/translations.ts` importe et ré-exporte les huit locales via un agrégateur : ajouter
  un import dynamique ailleurs ne suffit pas si ce chemin statique reste dans le bundle.
- Les parties d'exemple alimentent aussi la session initiale : différer toutes les données
  sans distinguer ce besoin pourrait retarder le plateau.

## Objectif & argumentation

Réduire le JavaScript nécessaire au premier rendu, avec des gains mesurés sur le build
production. Garder le plateau et la locale active disponibles sans attente évitable ;
aucun routeur ni framework supplémentaire n'est nécessaire.

## Plan

1. Mesurer le build de référence : chunks, tailles brutes/compressées, requêtes et temps
   de premier rendu dans un scénario reproductible. Identifier les imports qui retiennent
   réellement chaque ressource dans le graphe initial.
2. Charger les modales non critiques via `React.lazy` et `Suspense` ; prévoir un fallback
   localisé et une erreur de chargement récupérable, sans casser focus ni fermeture.
3. Séparer métadonnées de langues et dictionnaires ; créer une table typée de loaders par
   locale. Garder une locale de secours immédiatement disponible et mémoriser les locales
   chargées ; supprimer les imports/ré-exports statiques qui annuleraient le découpage.
4. Adapter le provider i18n : restaurer la langue persistée, conserver une UI cohérente
   pendant le chargement, ignorer une réponse devenue obsolète après un changement rapide
   et gérer l'échec sans écran vide. Conserver la vérification TypeScript des huit dictionnaires.
5. Séparer les données historiques du minimum requis par la session initiale ; charger le
   catalogue complet à l'ouverture de l'import/recherche, avec état d'attente explicite.
6. Ajouter tests de chargement/échec/course de locales et E2E d'ouverture des modales et
   d'import PGN ; comparer les mesures finales à la référence et documenter le compromis
   hors-ligne pour les chunks pas encore téléchargés.

## Risques & parades

- Barrel réimportant les ressources → vérifier les chunks produits, pas seulement le code.
- Échec réseau après déploiement ou hors ligne → fallback et relance explicites ; ne pas
  prétendre que le découpage fournit une installation hors-ligne complète.
- Gain minime au prix d'une UI complexe → livrer par ressource avec mesure avant/après.

## Definition of done

Build prouvant la séparation des ressources visées ; gain initial chiffré ; aucune chaîne
manquante lors des changements de langue ; modales et import fonctionnels en chargement
comme en erreur ; typage, tests, build et E2E concernés verts ; documentation alignée.

**Effort** : 3–4 jours. **Dépendances** : aucune stricte ; coordonner avec les points 2b,
4 et 8 pour limiter les conflits sur UI, i18n et mesures de chargement.

---

# Point 12 — Persister les analyses terminées dans IndexedDB

**Statut : ⬜ Planifié — extension à valider**

## Constat

- `engine-service.ts` conserve jusqu'à `COMPLETED_ANALYSIS_CAPACITY = 2000` évaluations
  terminées dans `completedAnalyses`, une `Map` en mémoire indexée par FEN.
- Les résultats disparaissent au rechargement. Une FEN seule ne suffit cependant pas à
  identifier durablement un résultat : moteur, version, paramètres et profondeur comptent.
- IndexedDB n'est pas utilisé ; son ajout change la règle « localStorage only »
  d'`AGENTS.md` et introduit des lectures asynchrones dans un flux sensible aux courses.

## Objectif & argumentation

Réutiliser des analyses compatibles après rechargement sans bloquer l'interface ni
attribuer un résultat à la mauvaise position. C'est une optimisation opportuniste, pas
une source de vérité ni une promesse d'instantanéité pour toute position.

## Plan

1. Mesurer le bénéfice attendu et définir la clé : version du schéma/cache, FEN complète,
   identité/version du moteur et paramètres influant sur le résultat. Fixer les règles de
   compatibilité de profondeur ; exclure d'abord les fournisseurs distants si leur version
   ou leur politique de cache n'est pas maîtrisée.
2. Créer un adaptateur IndexedDB isolé et injectable : ouverture/migration, lecture,
   écriture, purge et limite de volume/ancienneté ; aucune dépendance DOM dans le cœur.
   Prévoir une désactivation propre si l'API est absente ou refuse l'accès.
3. Conserver le cache mémoire comme chemin rapide. Consulter le miroir de façon asynchrone
   et vérifier FEN, génération de requête et signature moteur au retour ; une lecture
   tardive ne doit ni remplacer une meilleure évaluation ni toucher une recherche obsolète.
4. Persister seulement les analyses terminées et validées, hors chemin critique ; aligner
   invalidation mémoire/disque lors des changements de moteur, réglages et version.
5. Ajouter une commande de purge et une politique bornée d'éviction. Tester données
   corrompues, quota, changement de schéma, onglets concurrents et échec d'ouverture via
   adaptateur simulé ; vérifier réellement un rechargement dans un test navigateur.
6. Mettre à jour `AGENTS.md` §1 et la documentation des données locales ; garder un mode
   de fonctionnement strictement en mémoire en cas d'échec.

## Risques & parades

- Résultat incompatible réutilisé → clé versionnée, validation et invalidation explicites.
- Course lecture moteur/cache → identité de requête et priorité au résultat courant.
- Stockage évincé par le navigateur → cache facultatif, jamais nécessaire au jeu.

## Definition of done

Une analyse compatible est réutilisée après rechargement ; réglages/moteur incompatibles
ne produisent aucun hit ; cache borné et effaçable ; pannes IndexedDB non fatales ; tests
d'attribution FEN inchangés et verts ; documentation de persistance mise à jour.

**Effort** : 3–4 jours. **Dépendances** : décision d'étendre la persistance ; point 2d
recommandé avant intégration ; convention du point 9 à établir au préalable.

---

# Point 13 — Vérifier et consolider le cache incrémental des snapshots PGN

**Statut : ⬜ Planifié — diagnostic initial à corriger**

## Constat

- Le diagnostic initial évoquait une reconstruction de tous les `XiangqiGame` à chaque
  édition PGN. Sur la base actuelle, `useXiangqiGameSession.ts` fait **déjà une mise à jour
  incrémentale** : comparaison de `initialFen` et des signatures de coups, réutilisation
  du préfixe valide, puis clonage des seuls snapshots du suffixe modifié.
- Il reste un parcours des signatures et une copie du tableau de préfixe ; conserver un
  snapshot complet par ply a aussi un coût mémoire. Cela ne prouve pas un problème réel.
- L'enjeu est donc de verrouiller et mesurer l'existant avant de proposer un autre modèle.

## Objectif & argumentation

Préserver la navigation en O(1) et vérifier le coût sur les longues parties. Ne pas
réimplémenter une optimisation déjà présente ni remplacer les snapshots par des checkpoints
sans preuve d'un gain utile face au coût de complexité.

## Plan

1. Ajouter des tests ciblant le nombre de reconstructions et l'identité des snapshots :
   ajout d'un coup, undo, modification au milieu, nouveau FEN et édition des seuls commentaires.
2. Vérifier qu'un snapshot réutilisé ne peut pas être muté par une opération ultérieure ;
   comparer chaque FEN à une reconstruction de référence indépendante du cache.
3. Mesurer CPU et mémoire sur des séquences légales longues reproductibles ; distinguer
   parsing PGN, comparaison des signatures, clonage et calcul des FEN dérivées.
4. Si les mesures montrent un dépassement d'un budget documenté, extraire un calculateur
   pur de cache et optimiser uniquement le poste dominant. Étudier checkpoints ou structures
   partagées dans une PR séparée si la mémoire, plutôt que le clonage, est le problème.
5. Tester navigation, branches, import, play-out et annulation ; documenter les invariants
   et les mesures. Si l'existant suffit, clore avec tests et diagnostic corrigé, sans refactor.

## Risques & parades

- Optimisation inutile → benchmark avant modification algorithmique.
- Réutilisation d'un mauvais préfixe → FEN initiale et signatures des coups dans les tests.
- Mutation partagée → assertions de stabilité des anciens snapshots après édition.

## Definition of done

Tests de préfixe/suffixe et d'immuabilité verts ; mesures reproductibles consignées ;
aucun clonage de préfixe inchangé lors d'un ajout ; FEN identiques à la référence ; tests
session/PGN et E2E de navigation verts ; décision motivée d'optimiser ou non.

**Effort** : 1–2 jours pour audit, tests et mesures ; éventuelle refonte à rechiffrer.
**Dépendances** : aucune ; coordonner avec le point 2 si le hook de session est touché.

---

# Point 14 — Rendre le plateau utilisable au clavier et aux lecteurs d'écran

**Statut : ⬜ Planifié**

## Constat

- Le plateau est un SVG interactif centré sur clic et drag & drop ; il manque un parcours
  clavier complet et une représentation sémantique des cases/pièces.
- L'accessibilité concerne aussi la sélection, les coups légaux, la perspective, les
  changements de tour, les modales et le retour du focus : un `tabIndex` seul ne suffit pas.

## Objectif & argumentation

Permettre de sélectionner et jouer un coup légal sans souris, avec un focus visible et
une information compréhensible au lecteur d'écran. Réutiliser les actions/règles existantes
pour ne pas créer un second moteur de validation propre au clavier.

## Plan

1. Définir le modèle sémantique (grille HTML accessible associée au SVG ou structure ARIA
   compatible) et le vérifier avec un lecteur d'écran avant généralisation. Éviter 90
   cases ajoutées à l'ordre de tabulation : utiliser un focus mobile unique.
2. Flèches : déplacement entre cases ; Entrée/Espace : sélection puis tentative de coup ;
   Échap : annulation ; Tab : sortie normale du plateau. Définir les coordonnées et le
   déplacement en perspective inversée, sans piège clavier ni raccourci global intrusif.
3. Brancher ces commandes sur les handlers existants ; respecter modes de jeu, tour du
   bot, coups illégaux et état de fin de partie. Garder clic et drag & drop inchangés.
4. Ajouter labels localisés (case, pièce, couleur, sélection), focus visible indépendant
   des highlights et annonces sobres via région live (coup, échec, résultat), sans annoncer
   chaque mise à jour moteur. Traduire toutes les nouvelles clés dans les huit locales.
5. Vérifier ouverture/fermeture et restitution du focus des modales, contraste des thèmes
   et absence d'information uniquement portée par la couleur.
6. Ajouter tests Vitest des commandes et E2E d'une partie jouée au clavier, y compris plateau
   inversé ; compléter par une vérification manuelle lecteur d'écran documentée.

## Risques & parades

- Rôles ARIA inefficaces sur SVG → prototype et essai réel, pas seulement inspection DOM.
- Divergence clavier/souris → handlers et validation communs, suites de non-régression.
- Annonces trop fréquentes → annoncer les actions de jeu, pas le flux d'analyse.

## Definition of done

Un utilisateur peut entrer sur le plateau, jouer, annuler une sélection et en sortir au
clavier dans les deux perspectives ; focus toujours visible ; annonces et labels cohérents
dans les huit langues ; vérification lecteur d'écran consignée ; tests existants de drag,
règles et modes inchangés et verts ; Page Object mis à jour si nécessaire.

**Effort** : 3–5 jours. **Dépendances** : aucune stricte ; point 2b recommandé avant les
changements structurels du plateau ; coordination avec les points 4 et 11 pour i18n/focus.

---

# Point 15 — Découpler les résultats de partie de leur formulation française

**Statut : ⬜ Planifié — complément du point 4**

## Constat

- `AGENTS.md` signale que `GameResult.details` et certains noms des records restent en
  français. Des tests s'appuient sur ces chaînes, couplant règle métier et rédaction UI.
- Le point 4 prévoit déjà une migration i18n des textes de fin de partie et du PGN ;
  ce point précise le contrat métier et les tests, il ne doit pas dupliquer cette migration.

## Objectif & argumentation

Représenter la cause d'une fin de partie par des données stables, indépendantes de la
langue. Produire la formulation au niveau présentation/export, tout en continuant à tester
les traductions : remplacer les assertions françaises par de simples tests de présence
masquerait des régressions.

## Plan

1. Inventorier les producteurs de résultats et consommateurs de `details` : règles,
   contrôleur, records, modal et export PGN. Distinguer causes structurées et commentaires
   libres ou métadonnées importées, qui ne doivent pas être traduits automatiquement.
2. Définir une union discriminée des causes et paramètres nécessaires (vainqueur, camp
   ayant abandonné ou perdu au temps, type de nulle, etc.), alignée sur les causes réellement
   supportées. Ne pas importer i18n/React dans le cœur ; garder `game-records.ts` pur.
3. Faire produire cette structure par les points d'entrée existants, sans construire des
   résultats ad hoc dans les composants. Prévoir un adaptateur transitoire si un consommateur
   exige encore `details`, puis le retirer après migration complète.
4. Centraliser la présentation localisée des causes ; garder les données métier stables
   lors d'un changement de langue. Définir séparément la sérialisation PGN (`Result`,
   `Termination`) pour ne pas casser l'interopérabilité en traduisant aveuglément les headers.
5. Remplacer les assertions métier sur du français par des assertions de cause, résultat,
   camp et paramètres. Ajouter des tests dédiés de rendu au moins FR/EN et conserver les
   contrôles de complétude des huit locales ; tester tous les motifs de fin existants.
6. Vérifier export/réimport et E2E de fin de partie ; mettre à jour `AGENTS.md` pour retirer
   l'exception française seulement quand tous les consommateurs sont migrés.

## Risques & parades

- Perte d'information lors de la structuration → inventaire exhaustif et union typée,
  pas de code générique qui écrase toutes les causes.
- Modification du PGN → tests de sérialisation et décision explicite sur `Termination`.
- Travail en double avec le point 4 → un seul contrat de résultat et une seule série de
  clés ; réduire ce chantier à une vérification si le point 4 couvre déjà tout le besoin.

## Definition of done

Aucune règle métier ni test de règle ne dépend de la rédaction française ; chaque cause
est couverte ; UI localisée et réactive au changement de langue ; export PGN validé ;
aucun texte libre importé altéré ; typage, tests et E2E concernés verts ; `AGENTS.md` aligné.

**Effort** : 1–2 jours hors travail déjà réalisé au point 4 (ne pas cumuler sans réévaluer).
**Dépendances** : à concevoir avec le point 4, avant la migration de ses consommateurs ;
coordination avec le point 2c pour les résultats produits par le contrôleur.
