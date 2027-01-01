# Carte des modules et responsabilités TypeScript

Ce document donne une vue d'ensemble des principaux modules, fichiers et classes TypeScript du
projet, avec leur responsabilité. Il sert de repère lors des découpages, revues et refontes.

> **Maintenance obligatoire.** Toute modification de code TypeScript qui change un découpage, une
> frontière de module, une responsabilité principale ou un nom de classe/fichier exporté doit mettre
> ce document à jour dans la même PR. Les sous-systèmes disposant déjà d'une référence dédiée
> (`engine-boundary.md`, `session-wiring.md`, `game-modes.md`, etc.) doivent aussi être mis à jour ;
> ce document reste la carte transversale.

## 1. Principes de découpage

- **Le domaine pur va dans `packages/core` et les jetons visuels purs dans `packages/design`.** Pas de DOM, React, Node, Worker ni stockage dans `packages/core/src/**` ni `packages/design/src/**`.
- **`packages/ui` (`@xiangqi-forge/ui`) est une feuille web React partagée.** Elle importe `react`, `react-dom`, `lucide-react`, `@xiangqi-forge/design` et les données de présentation d'`@xiangqi-forge/core` (noms de pièces, types de groupes capturés) — jamais `time-control` : les chaînes localisées et l'heure d'horloge formatée lui sont fournies en props par l'appelant ; fournit les primitives UI communes — dont `Select.tsx` (liste déroulante accessible ; rangée d'option dans `select-option-row.tsx`, navigation clavier dans `select-keyboard.ts`, issue #347, lot 10) —, la constante `LOGO_SVG_URL` (`brand-assets.ts`) et la feuille `packages/ui/src/styles.css` (jetons Tailwind v4 et classes `.ui-*`), et n'importe aucun module de `src/`.
- **`apps/design-system/` est l'application compilée de la charte graphique.** Elle consomme exclusivement `@xiangqi-forge/core/*`, `@xiangqi-forge/design` et `@xiangqi-forge/ui` (jamais `src/`), héberge les prototypes cibles non encore refondus dans `apps/design-system/src/targets/`, et exclut `public/engine/` via une liste blanche d'actifs de marque dans `apps/design-system/vite.config.ts`.
- **La couche web va dans `src/modules`.** UI React, hooks navigateur, workers, `localStorage`,
  audio, intégration DOM.
- **Un fichier = une responsabilité principale.** Les fichiers au-dessus du plafond `max-lines`
  (règle de `bun lint`) sont des dettes de découpage suivies par cliquet dans `bunfig.toml` ; ne pas
  relever un plafond, découper puis retirer le fichier du cliquet.
- **Les façades publiques restent stables.** Lors d'un découpage, préserver les exports publics et
  les chemins d'import consommés, ou fournir un réexport compatible.

Le contrôle de `packages/core/tsconfig.json` utilise la bibliothèque `ES2022` sans DOM ;
`packages/core/env.d.ts` fournit les déclarations portables minimales de `fetch`, `URL` et
`AbortController`. Les fonctions pures partagées entre paquets et scripts sont exposées par
`@xiangqi-forge/core/utils` : `trimTrailingSlashes`, en temps linéaire, sert à la validation
d'URL du moteur et à `scripts/ci/verify-deployment.ts`.

Les images sources de l'accueil sont dans `assets-src/home-backdrop/` (et l'archive historique
du logo dans `assets-src/logo/`), avec leur fiche `PROVENANCE.md` et l'empreinte SHA-256 de
chaque fichier ; elles ne sont ni servies ni compilées. Les versions servies se trouvent dans
`public/images/`. L'audio de l'application est produit par Web Audio, sans fichier audio embarqué.

Vite copie `public/` verbatim dans `dist/` : n'y laisser que les ressources demandées par
l'application. Les ressources sources vont dans `assets-src/`, avec leur fiche de provenance.
`public/engine/` est réservé aux fichiers tiers du moteur ; ne pas les modifier.

## 2. `packages/core` — domaine pur

### 2.1 `xiangqi-core/` — règles et état du jeu

| Fichier | Responsabilité principale |
|---|---|
| `types.ts` | Types fondamentaux : pièces, couleurs, positions, coups, état, schéma métadonnées PGN. |
| `constants.ts` | Constantes du plateau, FEN initiale, bornes palais/rivière, tables de noms, règles 60 coups. |
| `coordinates.ts` | Conversions coordonnées/UCI/WXF/notation chinoise. |
| `board.ts` | Création/clonage du plateau, lecture/écriture FEN, recherche du roi, utilitaires géométriques. |
| `rules.ts` | Génération pseudo-légale/légale, détection d'échec, général volant. |
| `game.ts` | `XiangqiGame` : moteur de partie pur (état, coups légaux, application, historique, terminaison). |
| `termination.ts` | `GameTermination` / raisons et paramètres de fin de partie. |
| `repetition.ts` | Normalisation FEN positionnelle et détection de répétition. |
| `material.ts` | Valeurs matérielles, comptage, analyse du matériel capturé. |

### 2.2 `engine/` — contrats et logique d'analyse pure

| Fichier | Responsabilité principale |
|---|---|
| `types.ts` | Types d'évaluation, score, PV, statut moteur, options. |
| `settings.ts` | Schémas Zod des réglages moteur, modes, ressources, bornes mobiles, valeurs par défaut. |
| `parser.ts` | Décodage UCI (`info`, `bestmove`), formatage de score. |
| `uci-evaluation.ts` | Fusion/assemblage des lignes UCI MultiPV en `EngineEvaluation`. |
| `analysis-display.ts` | Règles pures d'affichage des évaluations (fiabilité, profondeur minimale, rafraîchissement). |
| `fallback-evaluator.ts` | Évaluateur statique/repli local quand aucun moteur n'est disponible. |
| `opponent-level.ts` | Choix de coup par niveau parmi les lignes MultiPV (distribution de Boltzmann). |
| `elo-estimator.ts` | Estimation/catégorisation Elo à partir des réglages moteur. |
| `safe-url.ts` | Validation stricte des URL/FEN réseau autorisées. |
| `local-engine-names.ts` | Noms d'affichage des moteurs locaux. |
| `providers/*.ts` | Contrat `AnalysisProvider`, providers ChessDB/Custom API, parsing réponse, garde d'annulation. |

### 2.3 `game-mode/` — règles et modèles de modes

| Fichier | Responsabilité principale |
|---|---|
| `types.ts` | Types de modes, résultats, joueurs, difficulté, état de partie. |
| `constants.ts` | Définitions statiques des modes et présélections bot. |
| `app-screen.ts` | Résolution écran/mode (`home`, `setup`, `board`) et modes associés. |
| `analysis-aids.ts` | Définition déclarative des aides d'analyse et politique d'affichage par mode. |
| `bot-move.ts` | Résolution du coup bot et rythme minimal d'affichage. |
| `game-flow.ts` | Enregistrement de coup, issue après coup, résultats nulle/abandon/temps. |
| `game-records.ts` | Construction des enregistrements PGN/partie selon le contexte. |
| `player-display.ts` | Calcul pur des libellés/identités joueurs affichés. |
| `opponent-choice.ts` | Choix/normalisation des options adversaire. |
| `simulation-setup.ts` | Modèle pur de configuration simulation/bot-vs-bot. |
| `human-vs-bot-snapshot.ts` | Instantané sérialisable d'une partie `humanVsBot` (suspension puis reprise). |

### 2.4 Autres domaines `core`

| Module | Responsabilité principale |
|---|---|
| `game-review/` | Classification des coups, précision et codes structurés d'explication `ReviewExplanationCode`. |
| `game-database/` | Catalogue de parties et adaptateur de parties d'exemple (données vérifiées uniquement). |
| `time-control/` | État d'horloge, présélections, validation Zod, incréments/délais. |
| `pgn-parser/` | Tokenisation/parsing PGN vers arbre de coups/notations. |
| `pgn-export/` | Sérialisation PGN pure (`exportXiangqiPgn`). |
| `solo-game/` | Difficultés/personas bot côté domaine. |
| `i18n/` | Dictionnaires, formatters, lookup, sous-catalogues paresseux, types. `types.ts` assemble les groupes de `TranslationDictionary` définis dans `translation-ui.ts`, `translation-game-screen.ts` et `translation-modals.ts`. |
| `utils/` | Utilitaires purs partagés entre `core` et scripts CI (`trimTrailingSlashes`, etc.). |

## 3. `src/modules` — application web

### 3.1 `engine/` — intégration moteur navigateur

| Fichier / classe | Responsabilité principale |
|---|---|
| `engine-service.ts` / `EngineService` | Façade d'analyse web : orchestration, état public, publication et arbitrage des requêtes ; compose les modules internes ci-dessous, dont `settings-transition.ts` (réglages), `worker-failure.ts` (échec de moteur) et le choix du lanceur dans `evaluation-runners.ts` (issue #347, lot 8). |
| `completed-analysis-cache.ts` | Mémoire des analyses terminées : admission, éviction à capacité fixe, oubli au changement de réglages. |
| `engine-listeners.ts` | Registres d'écouteurs de la façade : abonnement avec rejeu de la valeur courante, notification synchrone. |
| `uci-commands.ts` | Construction pure des commandes UCI `setoption`/`go` à partir des réglages. |
| `apply-uci-line.ts` | Dispatch d'une ligne UCI `info`/`bestmove` vers l'état qu'elle décrit. |
| `evaluation-runners.ts` | Exécution d'une requête d'analyse : worker local, fournisseur distant, repli, et choix du lanceur selon les réglages. |
| `settings-transition.ts` | Mise à jour des réglages moteur et transition vers le moteur nommé (issue #347, lot 8). |
| `worker-failure.ts` | Récupération après échec d'un moteur local : repli et rejeu de la position. |
| `engine-switch.ts` / `EngineSwitchController` | Basculement sûr entre moteurs locaux, état de progression, annulation. |
| `uci-search-tracker.ts` / `UciSearchTracker` | Corrélation debug des recherches UCI et attribution des réponses. |
| `opponent-engine.ts` / `OpponentEngine` | Moteur adverse dédié aux coups bot ; cycle de vie worker, recherche, repli. Le verrou de kind moteur par camp vit dans `opponent-engine-kind.ts` (`MoveEngineKindLatch`) et le cycle de vie du slot worker dans `opponent-engine-slots.ts` (`OpponentEngineSlots`) — issue #356, lot 8. |
| `opponent-engine.shared.ts` | Types/constants/helpers purs du moteur adverse, `opponentResourcesFrom`. |
| `providers/local-worker-provider.ts` | Réserve de workers locaux, handshake UCI, file de recherche, propriété stop/bestmove. |
| `settings-storage.ts` | Persistance `localStorage` des réglages moteur. |
| `uci-debug-log.ts` | Tampon de debug UCI activé en développement. |
| `useEngineAnalysis.ts` | Hook React : abonnement moteur, cache FEN, règles d'affichage, état exposé à l'UI. |
| `useEngineIdleRelease.ts` | Libération/arrêt du moteur après inactivité/visibilité. |

Référence détaillée : [`docs/reference/engine-boundary.md`](./engine-boundary.md).

### 3.2 `game-mode/` — orchestration des modes

| Fichier / hook | Responsabilité principale |
|---|---|
| `useGameModeController.ts` | Contrôleur principal des modes : état de session, pendule, sous-contrôleurs ; l'assemblage de l'objet retourné vit dans `game-mode-controller-result.ts` (issue #347, lot 3), les types publics dans `game-mode-controller-types.ts`, ré-exportés. |
| `useMatchSetup.ts` | Configuration de partie/setup, choix des paramètres de match, réinitialisation commune de session et démarrage solo (`startSoloGame`, modes `humanVsBot` et `lab`) ; les salons et démarrages `humanVsHumanLocal` et `botVsBot` et le salon solo (`setupSoloLobby`) vivent dans `useMatchLobbies.ts` (issue #347, lot 7). |
| `useMatchActions.ts` | Actions utilisateur de partie (nouvelle partie, abandon, nulle, reprise, etc.). |
| `useModeSwitch.ts` | Transition entre modes/écrans avec règles de confirmation/interruption. |
| `useBotMoveScheduler.ts` | Planification des coups bot, porte anti-concurrence, rythme. Les fonctions pures (saut de tour, nulle en 60 coups, validation du coup, budgets de pendule, enregistrement) vivent dans `bot-move-helpers.ts` (issue #356, lot 4). |
| `useGameOverController.ts` | Gestion de fin de partie et modales associées. |
| `usePlayerDisplay.ts` | Adaptation des infos joueur domaine → affichage UI. |
| `useMoveHandlers.ts` | Entrées du plateau : exécution de coup, clic, dépôt. |
| `useHumanVsBotMatchSnapshot.ts` | Capture de l'instantané de reprise d'une partie `humanVsBot` en cours. |
| `useHumanVsBotPauseState.ts` | Drapeau de pause `humanVsBot` : état React + ref partagée lue par les handlers. |
| `useHumanVsBotPauseControls.ts` | Bascule de pause : gel de l'horloge d'abord, annulation du bot ensuite ; reprise et réarmement. |
| `useModeResetState.ts` | Nettoyage des états de session au changement de mode (reset de pause inclus) ; déplacé depuis `useGameModeController.ts` (PMB-06/07). |
| `useSoloSelectionState.ts` | Choix solo partagés (camp/difficulté) pour `humanVsBot` et `lab`. |
| `useTimeControlState.ts` | Cadence sélectionnée et options de temps, extraites du contrôleur. |
| `useResignationControls.ts` | Offre d'abandon, confirmation et annulation. |
| `useSimulationControls.ts` | Pause/reprise d'une simulation bot contre bot et continuation après coup engagé. |
| `useMatchPauseControls.ts` | Composition des pauses (simulation, `humanVsBot`) et de l'offre d'abandon, appelée par le contrôleur à la place des trois crochets séparés (issue #347, lot 3). |
| `game-mode-controller-result.ts` | Assemblage de l'objet retourné par le contrôleur, accesseurs de miroirs compris ; ne possède aucun état (issue #347, lot 3). |
| `useSimulationPauseState.ts` | Drapeau de pause de la simulation, partagé avec l'ordonnanceur bot. |
| `solo-opponent.ts` | Adaptateur entre snapshot solo et requête moteur adverse. |
| Composants (`GameModeSelector`, `LabAnalysisPanel`, etc.) | Panneaux/modales spécifiques aux modes. |

Référence détaillée : [`docs/reference/game-modes.md`](./game-modes.md).

### 3.3 `board-ui/` — plateau, contrôles et shell visuel

Zone à fort recouvrement avec les refontes IHM ; privilégier les extractions neutres ou les
découpages faits pendant la refonte.

| Groupe | Fichiers principaux | Responsabilité |
|---|---|---|
| Plateau | `XiangqiBoard.tsx`, `BoardGrid.tsx`, `BoardCoordinates.tsx`, `BoardHighlights.tsx`, `BoardDefs.tsx`, `PieceView.tsx`, `PieceIcon.tsx` | Rendu du plateau, pièces, coordonnées, surbrillances. `XiangqiBoard.tsx` compose `use-board-geometry.ts` (dimensions et conversions position ↔ SVG), `use-perspective-flip.ts` (animation de retournement) et `BoardDragPreviews.tsx` (calques d'aperçu du glissement : origine, magnétique, pièce flottante), `use-stable-piece-list.ts` (ordre DOM stable des pièces), `BoardDefs.tsx` (définitions SVG statiques) et `piece-movement.ts` (trajectoires pures canon/cheval, issue #347, lot 4). `PieceIcon.tsx` garde le jeu d'icônes « échecs » et ré-exporte `ChildDrawingPieceIcon.tsx` (palette dans `child-drawing-palette.ts`, dessins dans `ChildDrawingCourtPieces.tsx` / `ChildDrawingArmyPieces.tsx`, props dans `piece-icon-props.ts`). `BoardGrid.tsx` s'appuie sur `board-grid-markings.tsx` (repères en croix, diagonales de palais) et `child-drawing-grid.tsx` (bordures et châteaux du thème enfantin). |
| Interaction plateau | `useBoardDrag.ts`, `useBoardViewport.ts`, `board-drawing.tsx`, `board-commands.ts` | Glisser/déposer, viewport, dessin, commandes clavier/souris exposées. |
| Analyse UI | `EvaluationBar.tsx`, `EvaluationGraph.tsx`, `EngineBanner.tsx`, `CompactEvalStrip.tsx` | Affichage des signaux d'analyse moteur. |
| Contrôles/navigation | `GameControls.tsx` (composite), `PlaybackControls.tsx`, `BoardToolbar.tsx`, `MobileBoardActionBar.tsx` (composite ; groupes `mobile-playback-simulation-actions.tsx` / `mobile-match-state-actions.tsx`, type partagé `mobile-buttons-props.ts`), `HumanVsBotMobileActionBar.tsx`, `HumanVsBotPauseDialog.tsx`, `mobile-bar-classes.ts`, `MobileBoardSheet.tsx` (composite ; panneaux `MobileSheetMovesActions.tsx` / `MobileSheetOptionsPanel.tsx`), `MobileMoveStrip.tsx` | Actions de partie, navigation mobile, feuilles/modales de contrôle. |
| Setup/modales | `SetupScreen.tsx`, `EngineSettingsModal.tsx`, `PgnImportModal.tsx`, `GeneralSettingsDialog.tsx`, `ThemeSelector.tsx` | Écrans de configuration et modales. `SetupScreen.tsx` orchestre `SetupHumanVsBotBody.tsx` (étapes bot puis réglages de `humanVsBot` — issue #356, lot 5), `SetupSidePicker.tsx`, `SetupCadencePicker.tsx` (cadence + modale personnalisée), `SetupBotPersonaPicker.tsx` et `SetupLabCards.tsx`. `EngineSettingsModal.tsx` orchestre `EngineModeChoice.tsx`, `EngineAdvancedSettings.tsx` (qui orchestre `EngineThreadsSetting.tsx` et `EngineHashSetting.tsx` — issue #356, lot 3), `EngineEloEstimationCard.tsx` et `EngineSwitchWaitingWindow.tsx` (qui possède `ENGINE_SWITCH_CANCEL_DELAY_MS`). `PgnImportModal.tsx` orchestre `PgnDatabaseBrowser.tsx` (recherche, filtres, détail) et `PgnImportTab.tsx` (coller, glisser-déposer, fichier, échantillons), et centralise la soumission. Les autres restent à découper avec prudence pendant la refonte IHM. |
| Thème/layout | `packages/design/src/` (`themes.ts`, `theme-types.ts`, `theme-presets.ts`, `overlay-tokens.ts`, `ui-tokens.ts`) + `board-ui/` (`themes.ts` façade et stockage, `board-theme-context.tsx`, `ThemePreviewMini.tsx`, `DarkModeToggle.tsx`, `Sidebar.tsx`) | Catalogues, types, préréglages, capacités, jetons de surbrillance (`resolveBoardOverlayTokens`) et jetons sémantiques d'interface (`UI_INTERFACE_TOKENS`, Option B2 du plan tokens) et résolveurs purs vivent dans `@xiangqi-forge/design` ; `board-ui/themes.ts` conserve la façade web et la persistance jusqu'à `C-03`. `Sidebar.tsx` (navigation et panneaux ; en-tête `SidebarHeader.tsx`, outils `SidebarTools.tsx`, tiroir mobile `useSidebarMobileDrawer.ts` — issue #347, lot 9) s'appuie sur `sidebar-modes.ts` (table des modes) et `format-commit-timestamp.ts` (date de version du pied de développement). `ThemeSelector.tsx` (fenêtre d'apparence, onglets) s'appuie sur `ThemePresetGrid.tsx` (grilles de presets par catégorie, accents inclus — issue #356, lot 2), `ThemePersonalizedPanel.tsx` (sélecteurs indépendants plateau et pièces) et `theme-selector-labels.ts` (libellés). |
| Utilitaires UI | `constants.ts`, `types.ts`, `pv-arrow.ts`, `captured-pieces.ts` | Contrats et helpers de présentation du plateau. |

`ThemeSelectorFooter.tsx` affiche le thème courant et les actions de la fenêtre d'apparence ;
`ThemeSelector.tsx` conserve les choix de thèmes. `EngineChoiceCheck.tsx` réserve la place de la
coche des choix de moteur affichés par `EngineSettingsModal.tsx`.

Dans le plateau, `board-drawing.tsx` possède les tracés statiques à main levée, les lettres et
poissons de la rivière et les décorations de marge. `BoardGrid.tsx` assemble fond, lignes,
rivière, palais et repères ; `BoardHighlights.tsx` dessine les échecs, coups, sélections,
destinations légales et flèche de la variante principale ; `BoardCoordinates.tsx` affiche les
coordonnées. `XiangqiBoard.tsx` fournit leur géométrie, les définitions SVG communes, les cibles,
les pièces, le registre stable, l'animation du cheval, le rendu du glissement et les réexports
publics. Il tient compte de la perspective dans les conversions. Ces calques restent sous les
cibles et pièces, sauf les coordonnées au-dessus ; les `data-testid` restent présents.

`useBoardDrag.ts` porte l'état du geste, les seuils souris et tactile, la capture du pointeur SVG,
la suppression du clic retardé, l'aimantation et le modèle d'aperçu. Il filtre les destinations
légales reçues mais ne valide pas les règles. `PieceView.tsx` enveloppe l'illustration interactive
et animée ; `PieceArtwork.tsx` partage disque, bord, lettres et icônes avec `MiniPieceToken`. Le
mode d'icône ne se déduit pas de l'option facultative `iconSet` : les icônes d'échecs par défaut
n'ont pas de jeu explicite.

`PlayerCompartment.tsx` (anciennement `CapturedPiecesCompartment.tsx`, renommé le 2026-12-28
car il rend tout le bloc du joueur, pas seulement les captures) dispose identités, horloges, pièces prises et multiplicateurs dans
la largeur disponible. Il ne faut pas masquer le débordement de page pour cacher des prises
coupées ; `mobile-layout.spec.ts` contrôle leur contenu et la largeur du document après des
prises, avec des noms longs et les deux orientations du plateau. Les identités et horloges sont
calculées par `game-mode/player-display.ts` depuis les données de session et les libellés déjà
traduits, puis adaptées à React par `game-mode/usePlayerDisplay.ts` ; la coque branche ce hook
après la session de jeu et le contrôleur de mode.

### 3.4 Autres modules `src`

| Module | Fichiers/classes principaux | Responsabilité |
|---|---|---|
| `app-shell/` | `AppSharedModals.tsx`, `MobileAppHeader.tsx`, `BoardWorkspace.tsx`, `BoardWorkspaceMobileShell.tsx`, `HomeScreen.tsx`, `HomeMoreSheet.tsx`, `SetupRoute.tsx`, `MatchResultModals.tsx`, `useAppWindows.ts`, `useBoardCommandModel.ts`, `useHumanVsBotSuspense.ts`, `BoardSideColumn.tsx`, `HumanVsBotResumeChoiceDialog.tsx` | Écrans et fenêtres de la coque, états de fenêtres et modèle de commandes partagé. `BoardWorkspace.tsx` (scène, colonne bureau, branches mobile) s'appuie sur `useBoardWorkspaceMobileShell` (assemblage de la coque mobile : barre d'actions, bande, alerte, rail — issue #356, lot 7). `App.tsx` reste le seul à déclarer les sessions (AGENTS §5.10). La feuille « More » de l'écran d'accueil vit dans `HomeMoreSheet.tsx` (issue #356, lot 9). |
| `xiangqi-core/` (web) | `useXiangqiGameSession.ts` | Hook React/session autour du moteur de règles pur. Importe `game-database/dan-ti-pao-game` en profondeur : voir l'exception ci-dessous. |
| `game-review/` | `useGameReviewSession.ts`, `GameReviewBanner.tsx`, `GameReviewModal.tsx` | Session de revue, calcul UI, affichage des résultats. |
| `game-database/` | `game-database.ts`, `memorable-games-data.ts`, `dan-ti-pao-game.ts` | Accès catalogue côté web, données de démonstration quarantinées selon provenance. |
| `time-control/` | `useGameClock.ts` | Horloge de partie côté UI, ticks, pauses, synchronisation. |
| `audio/` | `audio-service.ts`, `useXiangqiAudio.ts` | Effets sonores procéduraux Web Audio et réglages associés. |
| `pgn-export/` | hook/export web | Export/téléchargement PGN côté navigateur. |
| `preferences/` | registre/stockage | Inventaire unique des préférences persistées. |
| `keyboard/` | `shortcuts.ts` | Gardes partagés pour raccourcis globaux. |
| `i18n/` | contexte de langue, chargeur de dictionnaires, drapeaux SVG | Contexte langue, chargement/détection, accès aux traductions. |
| `theme/` | contexte thème | Mode clair/sombre et préférences visuelles. |
| `solo-game/` | panneau/modale | UI spécifique au jeu solo. `SoloGamePanel.tsx` arbitre les deux vues ; `SoloGameLobby.tsx` porte le salon avant la partie (adversaire, camp, cadence) ; la section cadence et son formulaire personnalisé vivent dans `SoloLobbyCadenceSection.tsx` (issue #356, lot 6). `human-vs-bot-match-storage.ts` porte les parties suspendues par persona (validation renforcée à la lecture). |

**Exception assumée — import profond hors barrel.** `xiangqi-core/useXiangqiGameSession.ts`
importe `../game-database/dan-ti-pao-game` et non le barrel `game-database` : le barrel instancie
`GameDatabase` sur `MEMORABLE_GAMES_DATA` et construit `SAMPLE_GAMES` à partir de tout le
catalogue, si bien que l'importer depuis ce hook — chargé dès le démarrage par `App.tsx` — place
chaque partie éditorialisée dans le chunk d'entrée. Mesure de la PR #327 : −31,8 ko bruts d'eager, le
catalogue repart dans le chunk paresseux `AppSharedModals`. C'est le même motif que les huit
dictionnaires i18n, tenus hors du barrel `i18n` (lot B) ; les deux sont verrouillés par
`src/tests/module-boundaries.test.ts`. Toute autre entorse à la règle « importer via les barrels »
d'AGENTS §4 doit être documentée ici et gardée par un test.

## 4. Points d'assemblage

| Fichier | Responsabilité | Risque |
|---|---|---|
| `src/App.tsx` | Coordinateur d'écran, câblage des hooks/sessions, composition layout. | Moyen : découpé en composants `app-shell/` (lot 10) ; garder l'ordre de déclaration des sessions (§5.10 AGENTS). |
| `src/modules/engine/engine-service.ts` | Façade moteur. | Moyen : beaucoup d'état et de contrats ; garder l'API publique stable. |
| `src/modules/game-mode/useGameModeController.ts` | Contrôleur de mode. | Moyen : orchestration centrale découpée en sous-crochets (lot 9) ; garder l'exposition publique stable. |

## 5. Références détaillées

- [`AGENTS.md`](../../AGENTS.md) — contrat d'agent, règles transverses, checklist.
- [`engine-boundary.md`](./engine-boundary.md) — frontière moteur analyse/adversaire.
- [`session-wiring.md`](./session-wiring.md) — câblage des sessions dans `App.tsx`.
- [`game-modes.md`](./game-modes.md) — modes de jeu.
- [`settings-taxonomy.md`](./settings-taxonomy.md) — taxonomie des réglages.
- [`provenance.md`](./provenance.md) — provenance code/données.
