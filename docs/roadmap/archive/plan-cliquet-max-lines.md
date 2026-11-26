# Plan d'implémentation — suppression du cliquet `max-lines`

**État vérifié sur** : branche `arena/b085fc16-xiangqi-forge`, base `main` `91e9c14` ·
**Lots 1 à 3** (peu risqués) : ✅ livrés le 2026-11-26 · **Lots 4 à 8** : ✅ livrés le 2026-11-26 ·
**Lot 9** : ✅ livré le 2026-11-26 · **Lot 10** : ✅ livré le 2026-11-26 — **chantier terminé** ·
**Règle ajoutée** : `package-lock.json` reste hors de Git (`AGENTS.md` §3.1).

**Décisions de lancement**, validées le 2026-11-26 :

* La refonte graphique (charte [`docs/reference/design-system.html`](../../reference/design-system.html),
  [`ADR-026`](../../decisions/ADR-026-visual-design-reference.md)) est **mise en pause** pour ce
  chantier. Elle reprendra sur des fichiers rangés.
* Les **pull requests** sont explicites et fusionnées par étape, avec **un engagement par lot** : la
  première (lots 1 à 6) est ouverte et fusionnée le 2026-11-26 ; la deuxième (lot 7, passe d'avis
  `lint:size`, lot 8) est ouverte et fusionnée le 2026-11-26 ; la troisième (lots 9 et 10) est
  ouverte et fusionnée le 2026-11-26.
* Les exclusions de la règle `max-lines` (tests, dictionnaires de langue,
  `memorable-games-data.ts`) **restent inchangées** : ce sont des données et des tests, pas de la
  dette de découpage. Seuls les dix plafonds du cliquet sont traités.

Le plan couvre dix lots, exécutables dans l'ordre **1 → 2 → … → 10**. Aucun lot ne dépend d'un
autre : la position suit le risque croissant (du plus mécanique au plus câblé), pas une contrainte.
La règle de lotissement est écrite dans `AGENTS.md` §0.13.

## Ce que « sous les 500 lignes » veut dire

La règle ESLint `max-lines` (`eslint.config.mjs`, propriétaire du fait) plafonne les fichiers de
production à **500 lignes de code**, en ne comptant ni les lignes vides ni les lignes de
commentaire. Les dix fichiers au-dessus de la cible sont gelés par un **cliquet** : chacun a un
plafond égal à son nombre de lignes brutes au moment du gel. La règle du dépôt (`AGENTS.md` §8,
[`module-responsibilities.md`](../../reference/module-responsibilities.md) §1) : **ne jamais relever
un plafond** — découper le fichier, puis retirer l'entrée dans la même livraison.

Supprimer une exception veut donc dire : faire passer le fichier sous 500 lignes de code, puis
effacer sa ligne du cliquet. À la fin du lot 10, le bloc « Ratchet » d'`eslint.config.mjs` et la
section « God objects connus » de la carte des modules disparaissent entièrement.

## État des lieux (relevé du 2026-11-26)

Lignes de code mesurées par un script retirant les lignes vides et les lignes de commentaire ;
ordre de grandeur, le décompte exact appartient à ESLint. Les plafonds bruts courants sont ceux
d'`eslint.config.mjs`.

| Fichier | Lignes brutes | Lignes de code ≈ | À retirer ≈ | Lot |
|---|---|---|---|---|
| `src/modules/board-ui/Sidebar.tsx` | 578 | 535 | 40 | 1 |
| `src/modules/board-ui/BoardGrid.tsx` | 623 | 564 | 65 | 2 |
| `packages/core/src/i18n/types.ts` | 774 | 753 | 255 | 3 |
| `src/modules/board-ui/ThemeSelector.tsx` | 674 | 606 | 110 | 4 |
| `src/modules/solo-game/SoloGamePanel.tsx` | 700 | 639 | 140 | 5 |
| `src/modules/board-ui/PgnImportModal.tsx` | 722 | 665 | 170 | 6 |
| `src/modules/engine/engine-service.ts` | 914 | 621 | 125 | 7 |
| `src/modules/board-ui/XiangqiBoard.tsx` | 782 | 701 | 205 | 8 |
| `src/modules/game-mode/useGameModeController.ts` | 974 | 819 | 320 | 9 |
| `src/App.tsx` | 1123 | 1002 | 505 | 10 |

Plusieurs fichiers sont **exactement** à leur plafond (`SoloGamePanel.tsx` 700/700, `App.tsx`
1123/1123…) : toute ligne ajoutée casse aujourd'hui la vérification. Ce chantier lève cette
contrainte.

## Ce que ce plan ne touche pas

* **Ni le rendu, ni le comportement.** Chaque lot est un découpage : structure DOM, identifiants de
  test (`data-testid`), rôles accessibles et copies d'écran inchangés. Les instantanés visuels
  (`npm run test:e2e:visual`) doivent rester identiques — c'est la preuve que la refonte graphique
  n'est pas affectée.
* **Les exclusions de la règle** (`src/tests/**`, `packages/core/src/i18n/locales/**`,
  `src/modules/game-database/memorable-games-data.ts`) : décision distincte, non reprise ici.
* **L'API publique des façades.** `EngineService`, `useGameModeController` et le câblage des
  sessions (`AGENTS.md` §5.10) gardent leurs exports et leur ordre ; les découpages fournissent au
  besoin un réexport compatible.

## Exigences transverses, valables dans chaque lot

1. **Fichiers communs.** Chaque lot retire l'entrée du fichier dans `eslint.config.mjs` et met à
   jour [`module-responsibilities.md`](../../reference/module-responsibilities.md) (carte et §5)
   dans la même livraison.
2. **Fichiers nouveaux.** Exports nommés, chemins relatifs, bloc TSDoc `@packageDocumentation`
   (`AGENTS.md` §8.1), et fichier `index.ts` du module mis à jour quand il existe.
3. **Vérification.** Entre deux modifications, seulement les suites concernées
   (`npx vitest run <fichier>`). Une fois avant la pull request, le contrôle complet de la §3.1 —
   ici sans Bun, donc la colonne npm du tableau : `npm run typecheck && npx prettier --check . &&
   npm run lint && npm run test` — et la réponse nomme la colonne utilisée.
4. **Réécriture des tests.** Un test qui casse signale un comportement changé : il n'est jamais
   adapté en silence pour repasser au vert.

---

## Lot 1 — `Sidebar.tsx` sous les 500 lignes de code — ✅ livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Le panneau latéral (`src/modules/board-ui/Sidebar.tsx`, la
navigation et les panneaux de configuration) perd deux morceaux autonomes : la table
`modeDefinitions` (les cinq modes affichés, avec leurs couleurs et leurs libellés) et la fonction
`formatCommitTimestamp` (mise en forme de la date de version dans le pied de développement).
`Sidebar.tsx` passe de 578 à 499 lignes brutes ; son plafond (604) est retiré du cliquet.

**Fichiers.** Création de `src/modules/board-ui/sidebar-modes.ts`
(`buildModeDefinitions(t)`) et `src/modules/board-ui/format-commit-timestamp.ts` ; `Sidebar.tsx`
les appelle sans changer son rendu. `eslint.config.mjs`, `module-responsibilities.md`, ce plan.

**Garde-fou.** `t` est de type `(path: string) => string` (`src/modules/i18n/i18n-context.tsx`) :
la table extraite prend ce type, sans dépendre de React.

**Tests à passer.** `sidebar.test.tsx`, `sidebar-drawer.test.tsx` — inchangés, c'est la preuve.
**Tests à écrire.** Un test unitaire de `formatCommitTimestamp` (format et décalage horaire).

**Lot préalable.** Aucun.

## Lot 2 — `BoardGrid.tsx` sous les 500 lignes de code — ✅ livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Les calques inertes du plateau
(`src/modules/board-ui/BoardGrid.tsx` : fond, grille, rivière, palais, repères) gardent le rendu ;
sortent les repères en croix (leur tracé et la table `starPoints`), le calcul des diagonales des
deux palais, et les décorations dessinées à la main du thème enfantin (bordures externes et
châteaux). `BoardGrid.tsx` passe de 623 à 292 lignes brutes ; son plafond (623) est retiré du
cliquet.

**Fichiers.** Création de `src/modules/board-ui/board-grid-markings.tsx` (composant `CrossMarker`,
table `STAR_POINTS`, fonction `palaceDiagonalLines`) et de `src/modules/board-ui/child-drawing-grid.tsx`
(composants `ChildGridOuterBorders`, `ChildDrawingChateaux`) ; `BoardGrid.tsx` les consomme.
`eslint.config.mjs`, `module-responsibilities.md`, ce plan.

**Garde-fou.** L'ordre des éléments SVG est un invariant de rendu (les tests de parité s'y
accrochent) : le fragment de `BoardGrid` ne change pas d'ordre, seulement de provenance.

**Tests à passer.** `board-drawing.test.tsx`, `board-layers.test.tsx`, `board-coordinates.test.ts`,
`board-markup-parity.test.tsx`.
**Tests à écrire.** Un test unitaire de `palaceDiagonalLines` et de la table `STAR_POINTS`.

**Lot préalable.** Aucun.

## Lot 3 — `packages/core/src/i18n/types.ts` sous les 500 lignes de code — ✅ livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `TranslationDictionary`, le contrat de toutes les traductions
(une interface de ~750 lignes), est composé d'interfaces nommées par domaine, réparties dans des
fichiers voisins. `types.ts` garde `SupportedLanguageSchema`, `SupportedLanguage`, `LanguageInfo`
et la composition de `TranslationDictionary` : la façade et les chemins d'import restent stables.
`types.ts` passe de 774 à 120 lignes brutes ; son plafond (774) est retiré du cliquet.

**Fichiers.** Création de `packages/core/src/i18n/translation-ui.ts` (le groupe `ui`),
`translation-game-screen.ts` (en-tête, barres d'état, contrôles, historique, évaluation) et
`translation-modals.ts` (les six fenêtres modales). `eslint.config.mjs`, `module-responsibilities.md`,
ce plan.

**Garde-fou.** Les huit dictionnaires de langue (`packages/core/src/i18n/locales/**`, non modifiés)
sont affectés à `Record<SupportedLanguage, TranslationDictionary>` dans `translations.ts` : le
contrôle de typage vérifie lui-même qu'aucune clé n'a été perdue ni inventée pendant la
composition.

**Tests à passer.** `i18n.test.ts`, `core-package.test.ts`, `module-boundaries.test.ts`,
`docs-integrity.test.ts`.
**Tests à écrire.** Aucun — le compilateur est le test de ce lot.

**Lot préalable.** Aucun.

## Lot 4 — `ThemeSelector.tsx` sous les 500 lignes de code — ✅ livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** La fenêtre d'apparence (`src/modules/board-ui/ThemeSelector.tsx` :
onglets, grilles d'aperçu, libellés de presets) est découpée en sous-composants de présentation ;
les fonctions de libellé (`getPresetName`, `getBoardName`…) sortent dans un module voisin.
`ThemeSelector.tsx` passe de 674 à 504 lignes brutes ; son plafond (716) est retiré du cliquet.

**Fichiers.** Création de `src/modules/board-ui/ThemePersonalizedPanel.tsx` (sélecteurs
indépendants plateau et pièces) et de `src/modules/board-ui/theme-selector-labels.ts` (libellés) ;
`ThemeSelector.tsx` garde l'état de la fenêtre et les onglets. `eslint.config.mjs`,
`module-responsibilities.md`, ce plan.

**Garde-fou.** La carte des modules demande de découper ce fichier « avec prudence pendant la
refonte IHM » ; la refonte étant en pause, la prudence veut dire : DOM, `data-testid` et structure
des onglets strictement figés, pour que la refonte ne s'exerce que sur du style.

**Tests à passer.** `theme.test.ts`, `theme-color.test.tsx`, `desktop-layout-storage.test.ts`,
`preferences.test.ts`.
**Tests à écrire.** Aucun obligatoire ; un test des libellés si une logique de repli en sort.

**Lot préalable.** Aucun.

## Lot 5 — `SoloGamePanel.tsx` sous les 500 lignes de code — ✅ livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Le panneau solo (`src/modules/solo-game/SoloGamePanel.tsx`)
contient deux vues séparées par ses propres commentaires : le salon avant la partie (« LOBBY
VIEW ») et l'affichage en partie (« IN-GAME VIEW »). Le salon et le formulaire de cadence
personnalisée sortent en sous-composants. `SoloGamePanel.tsx` passe de 700 à 271 lignes brutes ;
son plafond (700) est retiré du cliquet.

**Fichiers.** Création de `src/modules/solo-game/SoloGameLobby.tsx` (salon et formulaire de
cadence personnalisée) ; `SoloGamePanel.tsx` garde l'arbitrage des deux vues et la vue en partie.
`eslint.config.mjs`, `module-responsibilities.md`, ce plan.

**Garde-fou.** Le formulaire de cadence personnalisée a ses propres états d'erreur : ils suivent le
formulaire, pas le panneau.

**Tests à passer.** `solo-game.test.ts`, `custom-difficulty-modal.test.tsx`, `simulation-setup.test.ts`.
**Tests à écrire.** Aucun obligatoire.

**Lot préalable.** Aucun.

## Lot 6 — `PgnImportModal.tsx` sous les 500 lignes de code — ✅ Livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** La fenêtre d'import (`src/modules/board-ui/PgnImportModal.tsx`,
722 → 170 lignes brutes) sépare ses deux onglets : `PgnDatabaseBrowser.tsx` (recherche, filtres,
détail, aperçu) et `PgnImportTab.tsx` (coller, glisser-déposer, fichier, échantillons). La modale
garde l'état des onglets et la soumission (`submitPgn` centralise le motif « charger → erreurs ou
fermeture » répété quatre fois). Son plafond (722) est retiré du cliquet.

**Fichiers.** `PgnDatabaseBrowser.tsx` et `PgnImportTab.tsx` créés ; `PgnImportModal.tsx`,
`eslint.config.mjs`, `module-responsibilities.md`, ce plan.

**Garde-fou.** Même prudence que le lot 4 : DOM et identifiants de test figés (la carte des modules
vise ce fichier au même titre que `ThemeSelector.tsx`).

**Tests à passer.** `game-database.test.ts`, `pgn-parser.test.ts`, `modal-shell.test.tsx`.
**Tests à écrire.** Aucun obligatoire.
**Vérification.** ESLint et `npm run typecheck` OK · 81 tests verts (`game-database`, `pgn-parser`,
`modal-shell`, `home-screen`, `i18n`).

**Lot préalable.** Aucun.

## Lot 7 — `engine-service.ts` sous les 500 lignes de code — ✅ Livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `EngineService` (`src/modules/engine/engine-service.ts`,
914 → 719 lignes brutes, 464 lignes de code) garde **exactement** son API publique. Sortent en
modules internes le cache des analyses terminées (`completed-analysis-cache.ts`), les registres
d'écouteurs (`engine-listeners.ts`), la construction des commandes UCI (`uci-commands.ts`), le
dispatch d'une ligne UCI (`apply-uci-line.ts`) et l'exécution d'une requête d'analyse
(`evaluation-runners.ts` : worker local, fournisseur distant, repli). Son plafond (914) est retiré
du cliquet.

**Fichiers.** Cinq modules internes créés dans `src/modules/engine/` ; `engine-service.ts` les
compose. `eslint.config.mjs`, `module-responsibilities.md`,
[`engine-boundary.md`](../../reference/engine-boundary.md), ce plan.

**Garde-fou.** Rien ne change aux frontières des deux instances de moteur ni au cycle de vie des
workers (`AGENTS.md` §5.2) : c'est un déplacement de mémoire, pas de responsabilité.

**Tests à passer.** `engine.test.ts`, `engine-idle-release.test.tsx`, `engine-switch.test.ts`,
`local-worker-contract.test.ts`.
**Tests à écrire.** Un test unitaire du cache des analyses terminées.
**Vérification.** ESLint et `npm run typecheck` OK · 289 tests verts de la batterie moteur
(`engine*`, `local-worker*`, `opponent-engine`, `analysis-display`), dont les 5 du nouveau
`completed-analysis-cache.test.ts`.

**Lot préalable.** Aucun.

## Lot 8 — `XiangqiBoard.tsx` sous les 500 lignes de code — ✅ Livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Le plateau (`src/modules/board-ui/XiangqiBoard.tsx`,
782 → 542 lignes brutes, 478 lignes de code) garde le rendu. Sortent la géométrie
(`use-board-geometry.ts` : conversions `posToCoords`/`coordsToPos`, dimensions), l'animation de
retournement de perspective (`use-perspective-flip.ts`) et les calques d'aperçu du glissement
(`BoardDragPreviews.tsx` : origine, magnétique, pièce flottante). Son plafond (782) est retiré du
cliquet.

**Fichiers.** Trois fichiers créés dans `src/modules/board-ui/` ; `XiangqiBoard.tsx` les appelle,
`useBoardDrag.ts` exporte ses types (`DragState`, nouveau `DragPreviewModel`). `eslint.config.mjs`,
`module-responsibilities.md`, ce plan.

**Garde-fou.** L'ordre des nœuds DOM des pièces est garanti par un registre dédié (« stable DOM
node order ») : le registre ne bouge pas dans ce lot.

**Tests à passer.** `board-animation.test.ts`, `board-drag-interaction.test.tsx`,
`board-markup-parity.test.tsx`, `use-board-viewport.test.ts`.
**Tests à écrire.** Un test unitaire des conversions de `use-board-geometry`.
**Vérification.** ESLint et `npm run typecheck` OK · 113 tests verts (batterie du plateau,
`use-board-geometry` compris ses 6 nouveaux tests).

**Lot préalable.** Aucun.

## Lot 9 — `useGameModeController.ts` sous les 500 lignes de code — ✅ Livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Le contrôleur des modes
(`src/modules/game-mode/useGameModeController.ts`, 974 → 569 lignes brutes, 495 lignes de code)
garde l'état de session, le bloc pendule et l'exposition publique. Sortent les interfaces
publiques (`game-mode-controller-types.ts` : `UseGameModeControllerOptions`, `GameModeController`,
ré-exportées par le contrôleur), les entrées du plateau (`useMoveHandlers.ts` : exécution de coup,
clic, dépôt), la capture de reprise solo (`useSoloMatchSnapshot.ts`), la démission et sa
confirmation (`useResignationControls.ts`), la pause/reprise de la simulation autonome
(`useSimulationControls.ts` : bascule, continuation après coup engagé) et son drapeau de pause
partagé avec l'ordonnanceur (`useSimulationPauseState.ts`). Son plafond (974) est retiré du
cliquet.

**Fichiers.** Six fichiers créés dans `src/modules/game-mode/` ; `useGameModeController.ts` les
appelle et ré-exporte ses types. `eslint.config.mjs`, `module-responsibilities.md`, ce plan.
(`game-modes.md` n'avait rien à modifier : il ne documente pas le contrôleur.)

**Garde-fou.** L'ordre des crochets et les liaisons par refs entre sessions (`AGENTS.md` §5.10)
sont des invariants : les sous-crochets reçoivent leurs dépendances en paramètres, sans capturer
d'état déclaré plus bas. Le bloc pendule reste au corps du contrôleur, car son gestionnaire
`handleGameOver` est déclaré après `useGameClock` (impossible à passer en paramètre sans
avancer la déclaration) ; le drapeau de pause est dans un sous-crochet précoce précisément parce
que l'ordonnanceur bot en a besoin avant les contrôles de simulation.

**Tests à passer.** `game-mode-controller.test.tsx`, `simulation-setup.test.ts`, `game-flow.test.tsx`,
`game-clock-integration.test.tsx`.
**Tests à écrire.** Aucun obligatoire ; chaque sous-crochet sorti garde la couverture du domaine.
**Vérification.** ESLint (dont la règle `max-lines` 500 sans plafond) et `npm run typecheck` OK ·
164 tests verts (les quatre fichiers cibles) · suite complète 1428/1430 (2 échecs connus hors Bun).

**Lot préalable.** Aucun.

## Lot 10 — `App.tsx` sous les 500 lignes de code — ✅ Livré le 2026-11-26

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `App.tsx` (1123 → 420 lignes brutes, 336 lignes de code) ne
garde que la coordination : déclaration des sessions (ordre inchangé, liaisons par refs du §5.10
intactes), données dérivées et routage vers trois composants de route. Sortent dans
`src/modules/app-shell/` : les fenêtres partagées (`AppSharedModals.tsx`), la barre mobile
(`MobileAppHeader.tsx`), l'espace de travail du plateau (`BoardWorkspace.tsx` : scène, colonne
desktop, barre et tiroir mobiles), l'écran de configuration (`SetupRoute.tsx`), les fenêtres de fin
de partie (`MatchResultModals.tsx`), les états de fenêtres (`useAppWindows.ts`), le modèle de
commandes partagé (`useBoardCommandModel.ts`) et les brouillons/suspensions solo
(`useSoloSuspense.ts`). Le DOM et les `data-testid` sont inchangés. Le bloc « Ratchet »
d'`eslint.config.mjs` est supprimé : la règle 500 s'applique désormais à tous les fichiers de
production.

**Fichiers.** Neuf fichiers créés dans `src/modules/app-shell/` ; `App.tsx` reste le coordinateur et
le seul export par défaut du dépôt. `eslint.config.mjs`, `module-responsibilities.md`,
[`session-wiring.md`](../../reference/session-wiring.md), ce plan.

**Garde-fou.** `AGENTS.md` §5.10 : les sessions se déclarent dans l'ordre de dépendance
(`gameSession` → `gameModeController` → `engineAnalysis` → `gameReviewSession` → `usePgnExport`,
l'ordre réel du code, que [`session-wiring.md`](../../reference/session-wiring.md) documente
désormais), les deux liaisons inverses passent par refs remplies dans un effet, jamais pendant le
rendu. `app-wiring.test.tsx` est le gardien de ce câblage.

**Tests à passer.** `app-wiring.test.tsx`, `home-screen.test.tsx`, `game-flow.test.tsx`,
`error-boundary.test.ts`, `lab-mode.test.tsx`.
**Tests à écrire.** Aucun obligatoire.
**Vérification.** ESLint (règle `max-lines` 500 sans aucun plafond) et `npm run typecheck` OK ·
97 tests verts (les cinq fichiers cibles) · suite complète 1428/1430 (2 échecs connus hors Bun) ·
`npm run lint:size` : 28 avertissements (non bloquant, fichiers >300 lignes de code).

**Lot préalable.** Aucun — mais le lot 10 est volontairement en fin de liste : les fichiers qu'il
compose sont alors déjà stabilisés.

---

## Chantier terminé

Les dix fichiers de production sont sous les 500 lignes de code (mesurés à la règle `max-lines`
`skipComments`+`skipBlankLines`). Le cliquet est éteint : plus aucun plafond dans
`eslint.config.mjs`, la règle 500 s'applique partout, `bun run lint` bloque toujours à 500 et
`npm run lint:size` reste l'avis à 300. La section « God objects » de
[`module-responsibilities.md`](../../reference/module-responsibilities.md) est supprimée. La
refonte graphique (ADR-026) peut reprendre sur des fichiers rangés.

## Passe d'avis à 300 — état du 2026-11-26

`npm run lint:size` (avertissement non bloquant au-delà de 300 lignes de code) signalait
**28 fichiers** à la clôture du chantier. Instantané à régénérer avec la commande ci-dessus :

| Fichier | Lignes de code |
|---|---|
| `packages/core/src/game-review/accuracy.ts` | 354 |
| `packages/core/src/i18n/translation-ui.ts` | 350 |
| `packages/core/src/pgn-parser/parser.ts` | 351 |
| `src/App.tsx` | 336 |
| `src/modules/app-shell/BoardWorkspace.tsx` | 462 |
| `src/modules/board-ui/CapturedPiecesCompartment.tsx` | 318 |
| `src/modules/board-ui/EngineAdvancedSettings.tsx` | 402 |
| `src/modules/board-ui/GameControls.tsx` | 498 |
| `src/modules/board-ui/HomeScreen.tsx` | 373 |
| `src/modules/board-ui/MobileBoardActionBar.tsx` | 463 |
| `src/modules/board-ui/MobileBoardSheet.tsx` | 464 |
| `src/modules/board-ui/MoveHistoryTable.tsx` | 340 |
| `src/modules/board-ui/PgnDatabaseBrowser.tsx` | 340 |
| `src/modules/board-ui/SetupScreen.tsx` | 316 |
| `src/modules/board-ui/Sidebar.tsx` | 458 |
| `src/modules/board-ui/ThemeSelector.tsx` | 447 |
| `src/modules/board-ui/XiangqiBoard.tsx` | 478 |
| `src/modules/board-ui/themes.ts` | 419 |
| `src/modules/engine/engine-service.ts` | 464 |
| `src/modules/engine/opponent-engine.ts` | 385 |
| `src/modules/engine/providers/local-worker-provider.ts` | 337 |
| `src/modules/game-mode/HumanVsHumanLocalPanel.tsx` | 319 |
| `src/modules/game-mode/useGameModeController.ts` | 495 |
| `src/modules/game-mode/useMatchActions.ts` | 301 |
| `src/modules/game-mode/useMatchSetup.ts` | 455 |
| `src/modules/game-review/GameReviewModal.tsx` | 347 |
| `src/modules/solo-game/CustomDifficultyModal.tsx` | 379 |
| `src/modules/solo-game/SoloGameLobby.tsx` | 427 |

---

## État final attendu

* `eslint.config.mjs` ne porte plus aucune exception : le bloc « Ratchet » et ses dix entrées ont
  disparu ; la règle générale (500 lignes de code) reste.
* La section « God objects connus » de `module-responsibilities.md` disparaît, et la phrase
  « Les autres restent à découper avec prudence pendant la refonte IHM » est remplacée par l'état
  final.
* La refonte graphique reprend sur des fichiers tous sous la cible.
