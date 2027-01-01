# Plan d'implémentation — découpage préventif des fichiers entre 400 et 500 lignes

**Clôturé le** : 2027-01-01 (issue #356) · **État vérifié au départ** : branche
`arena/aa3547ec-xiangqi-forge`, base `main` `9701051` (fusion de la PR #355) ·
**Relevé du** : 2027-01-01 · **Suivi** : issue #356 fermée à la fusion ; `TD-004` résolu.
**Commits de livraison** : `ad5c3e8` (lot 1), `0d79543` (lot 2), `e0f0150` (lot 3), `d31ec56` (lot 4), `1d9de29` (lot 5), `8d3253b` (lot 6), `612d831` (lot 7), `79af935` (lot 8), `fc69d68` (lot 9), lot 10 = archivage (`778fc36`), correctif de revue `a992595` (harmonisation des chiffres, PR #357).
**Critère de clôture tenu** : `bun run lint:size` ne remonte plus aucun fichier de production
entre 400 et 500 lignes de code, et la porte complète est verte sur l'arbre clos. Mesure finale
relevée sur l'arbre clos : 21 avertissements sur 373 fichiers, plus gros fichier
`engine-service.ts` à 393 lignes de code.

**Décisions arbitrées le 2027-01-01** : D1 = chantier dédié, D2 = ≤ 400 lignes de code,
D3 = `HomeScreen.tsx` inclus en préventif (lot 9), D4 = verrou de kind moteur
(`MoveEngineKindLatch`, mécanisme extensible conservé pour le futur moteur Rust). Voir
« Décisions » ci-dessous.

Le plan couvre dix lots, exécutables dans l'ordre **1 → 2 → … → 10**. La seule dépendance
écrite est « le lot 1 précède tous les autres » : il gèle la mesure officielle et la référence
de tests avant le premier découpage ; le lot 10 suit tous les autres (clôture). Entre les lots
2 et 9, aucun lot n'en attend un autre ; la position suit le risque croissant (du plus
mécanique au plus câblé), pas une contrainte. La règle de lotissement est écrite dans
[`AGENTS.md`](../../../AGENTS.md) §0.13. Le précédent direct est le chantier #347 (PR #355,
plan archivé [`plan-extraction-fichiers-500-lignes.md`](../archive/plan-extraction-fichiers-500-lignes.md)) :
même méthode, même porte, alors que onze fichiers approchaient le plafond de 500 lignes. Ici,
aucun fichier ne le dépasse — le risque est le prochain ajout, pas l'existant.

## Ce que « 400 lignes » veut dire

La règle `max-lines` de `bun lint` ([`bunfig.toml`](../../../bunfig.toml), propriétaire du
fait, `AGENTS.md` §8) plafonne les fichiers de production à **500 lignes de code** — une ligne
de code n'est ni vide ni un commentaire — et échoue si le plafond est franchi. La commande
`bun run lint:size` (`package.json`) applique la même comptabilité avec un seuil d'avertissement
à **300 lignes** ; ses avertissements ne bloquent pas. Sont exclus des deux comptages, et ce
plan ne change pas ces exclusions : les tests (`src/tests/**`), les dictionnaires de langue
exclusivement utilisés (`packages/core/src/i18n/locales/**`) et le catalogue éditorial de
parties (`src/modules/game-database/memorable-games-data.ts`) — des données et des tests,
pas une dette de découpage.

L'objectif de l'issue #356 est de ramener chacun des sept fichiers de la bande 400–500
**sous 400 lignes de code** par extraction d'une tranche cohérente (composant, crochet ou
fonction), pour restaurer au moins 100 lignes de marge avant le plafond bloquant. La cible de
300 lignes (seuil d'avertissement) n'est pas retenue : le relevé de base compte déjà
26 avertissements `lint:size` au-dessus de 300 lignes, et les ramener tous sous ce seuil serait un chantier bien plus large
que l'issue (voir décision D2).

## État des lieux (relevé du 2027-01-01)

Comptabilité officielle : celle de `bun run lint:size` (`max-lines`, hors lignes vides et
commentaires, exclusions ci-dessus). Les nombres ci-dessous sont ceux de l'issue #356.

**Mesure.** Bun n'est pas disponible dans l'environnement de rédaction de ce plan ; les
nombres ont été reproduits par un comptage Python de la même comptabilité (lignes non vides,
non commentées), qui retrouve exactement les nombres officiels pour sept fichiers sur huit
(`BoardWorkspace.tsx` : 427 reproduits contre 425 officiels, écart de 2 lignes dû au traitement
des lignes de commentaire). Le lot 1 re-mesure avec l'outil officiel et corrige ce tableau
avant tout découpage.

| Lignes de code | Fichier | Marge avant 500 | Lot |
|---:|---|---:|---:|
| 448 | `src/modules/board-ui/ThemeSelector.tsx` | 52 | 2 |
| 429 | `src/modules/solo-game/SoloGameLobby.tsx` | 71 | 6 |
| 425 | `src/modules/app-shell/BoardWorkspace.tsx` | 75 | 7 |
| 424 | `src/modules/game-mode/useBotMoveScheduler.ts` | 76 | 4 |
| 418 | `src/modules/engine/opponent-engine.ts` | 82 | 8 |
| 415 | `src/modules/app-shell/SetupScreen.tsx` | 85 | 5 |
| 402 | `src/modules/board-ui/EngineAdvancedSettings.tsx` | 98 | 3 |
| 399 | `src/modules/app-shell/HomeScreen.tsx` (surveillance) | 101 | 9 (préventif) |

Lecture : la marge est le nombre de lignes de code qui peuvent encore être ajoutées avant
l'échec du lint. À 52 lignes, le prochain ajout fonctionnel sur le sélecteur de thèmes peut
encore passer, mais deux ajouts ordinaires le feront échouer — et forceront une extraction
dans l'urgence, au milieu d'un autre chantier, plutôt que choisie. C'est déjà arrivé une fois
dans le cycle de la PR #338 (voir plan #347, « État des lieux »).

`HomeScreen.tsx` (399) est juste sous le seuil : premier entrant probable dans la bande 400–500.
Il n'entre pas dans le critère de clôture de l'issue, mais le lot 9 le traite en préventif
pour que l'issue ne se rouvre pas dès le prochain ajout qui le touche (décision D3). Côté
charte graphique (`apps/design-system/src/`), tous les fichiers sont sous la cible de 300 lignes
définie par #347 : hors périmètre ici, comme dans l'issue.

## Décisions à arbitrer avant exécution

| Décision | Option | Avantages | Inconvénients | Réversible ? |
|---|---|---|---|---|
| **D1 — Mode** | Au fil de l'eau (une tranche à chaque MR qui touche significativement l'un des fichiers) | Zéro demande de fusion dédiée ; le découpage se fait dans un contexte déjà ouvert | Le risque visé survit : le prochain ajout sur `ThemeSelector.tsx` (52 lignes de marge) peut franchir 500 au milieu d'autre chose ; l'issue reste ouverte sur une liste de surveillance | Oui, un chantier dédié peut être ouvert à tout moment |
| | Chantier dédié (les sept fichiers, en lots séquentiels) | Critère de clôture de l'issue vérifiable ; méthode déjà prouvée par #347 ; aucune extraction ne dépend d'un futur chantier | Une suite de livraisons sans rien de visible pour l'utilisateur ; effort concentré | Oui, chaque lot est un commit indépendant |
| **D2 — Cible** | ≤ 400 lignes après découpage | C'est l'objectif écrit de l'issue ; marge d'au moins 100 lignes restaurée ; les tranches proposées atteignent cette cible sans découpage artificiel | Le relevé de base compte 26 avertissements `lint:size` au-dessus de 300 lignes ; la fatigue d'avertissement subsiste en grande partie | Oui, un second passage peut suivre |
| | ≤ 300 lignes pour tous les fichiers au-dessus | Plus aucun avertissement `lint:size` | Chantier très large (26 avertissements au relevé de base), bien au-delà de l'issue ; risque de tranches artificielles là où un fichier a une seule responsabilité | Oui, au prix de l'effort déjà fourni |
| **D3 — `HomeScreen.tsx`** | Inclus en préventif (lot 9) | L'issue ne se rouvre pas dès le prochain ajout sur l'accueil ; la tranche (feuille « More ») est déjà identifiée | Un lot de plus, pour un fichier hors critère de clôture | Oui, le lot peut être abandonné |
| | Exclu (périmètre strict de l'issue) | Périmètre minimal ; le critère de clôture est exactement celui de l'issue | `HomeScreen.tsx` à 399 lignes entrera dans la bande 400–500 au prochain ajout qui le touche | Oui, le lot peut être ajouté plus tard |
| **D4 — `opponent-engine.ts`** | Verrou de kind moteur (lot 8, recommandé) | Tranche la plus cohésive et la plus petite : quatre méthodes et deux champs, sans toucher au cycle de vie worker ni à la machine à états de recherche | Ne restaure que ~50 lignes (418 → ~370) | Oui, une seconde tranche peut suivre |
| | Cycle de vie du slot worker (`acquireSlot`, `failSlot`, `discardSlot`, `whenReady`, `whenIdle`) | Tranche plus grosse (~100 lignes) | Touche au cœur du cycle de vie worker : risque d'ordre des messages et de temporisations | Oui |
| | Traitement des lignes UCI (`handleLine`, `handleHandshake`, `recordLine`, `conclude`) | Tranche plus grosse (~120 lignes) | Mute l'état de recherche (`Search`) depuis l'extérieur : couplage fort, risque de régression sur le choix des coups | Oui |

**Décisions.** D1, D2, D3 et D4 sont arbitrées le 2027-01-01 conformément aux recommandations
ci-dessous. La raison de D1 est celle de #347 : le mode opportuniste seul laisse
le risque exactement là où il a déjà mordu une fois, et le chantier du cliquet de novembre 2026
puis #347 ont déjà prouvé cette méthode. L'inconvénient accepté est l'absence de livraison visible
pendant les lots. Si l'utilisateur préfère le fil de l'eau (D1), ce plan reste valable lot par
lot : chaque lot est indépendant et peut être exécuté dans un MR qui touche déjà le fichier visé.

## Exigences transverses

1. **Comportement inchangé.** Extractions au plus près du verbatim : aucun littéral, aucune clé
   de traduction, aucun attribut, aucun `data-testid` ne change de valeur. Aucun texte
   d'interface nouveau (donc aucune entrée dans les 8 dictionnaires de langue, `AGENTS.md` §5.3),
   aucune dépendance nouvelle (§2), aucun changement E2E (aucun comportement ne change).
2. **Pas de réexport-passerelle laissé derrière.** Les appelants internes migrent vers les
   nouveaux fichiers dans le même changement (commit d'imports séparé du même lot si besoin,
   comme aux lots de #347). Seul le chemin du composant ou du crochet conservé reste inchangé.
3. **Porte complète verte à chaque tranche** (issue #356) : `bun run typecheck`,
   `bun run format:check`, `bun run lint`, `bun run test` (colonne Bun, `AGENTS.md` §3.1).
   `design:build` n'est pas requis : la charte graphique n'est pas touchée par ce chantier.
   Entre deux lots, seules les suites concernées sont relancées
   (`bun test --isolate=global --environment=happy-dom --preload ./src/tests/setup.ts <fichier>`).
4. **Un lot, un commit.** Le message du commit nomme la tranche déplacée et la marge restaurée
   (« après » mesuré par `bun run lint:size`). La revue du diff vérifie qu'aucun littéral, aucune
   clé de traduction et aucun attribut n'a changé de valeur.
5. **Mesure après chaque lot.** `bun run lint:size` est relancé et le tableau de l'état des lieux
   est corrigé dans ce plan au fil des livraisons ; un lot n'est fini que si le fichier visé est
   passé sous la cible retenue (≤ 400 lignes de code).
6. **Façades classées, appelants inventoriés.** Avant chaque lot, les appelants du fichier visé
   sont relevés par recherche d'imports. Toute façade créée ou conservée par le lot est classée
   dans le message du commit : frontière permanente, assemblage permanent, ou passerelle
   transitoire. Une passerelle transitoire est supprimée dans le lot même quand les appelants
   internes sont peu nombreux et migrent sans autre changement qu'un chemin. Une façade ne gagne
   aucune logique métier pendant un lot d'extraction : délégations, types publics et composition
   seulement ; la logique nouvelle va au fichier propriétaire de la tranche.
7. **Responsabilités documentées.** Toute extraction qui change la responsabilité d'un module
   met à jour [`module-responsibilities.md`](../../reference/module-responsibilities.md) dans le
   même changement (`AGENTS.md` §9). `AGENTS.md` §8 n'est pas modifié : le déclencheur à 450
   lignes a déjà été supprimé à la revue de #347, et ce plan n'en réintroduit pas.

## Lot 1 — Mesure officielle et référence verte

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Rien dans le code. La sortie de `bun run lint:size` et de
`bun run lint` sur l'arbre intact confirme (ou corrige) le relevé ci-dessus, et la porte complète
de référence (colonne Bun, `AGENTS.md` §3.1) est enregistrée : c'est elle que chaque lot devra
rendre à nouveau verte, à résultat identique. Les appelants de chaque fichier visé sont relevés
formellement par recherche d'imports (les inventaires par lot ci-dessous sont ceux relevés à la
rédaction du plan, à confirmer). Proposition : inscrire la surveillance au registre
[`dette-technique.md`](../../reference/dette-technique.md) sous un nouvel identifiant (ex. `TD-004`),
comme #347 l'avait fait pour `TD-003` — à arbitrer avec D1.

**Fichiers.** Ce plan uniquement (tableau de l'état des lieux confirmé avec les nombres officiels),
plus `dette-technique.md` (inscription `TD-004`).

**Tests à passer.** La porte complète, avant tout découpage.

**Lot préalable.** Aucun. **Décisions.** D1 à D4 arbitrées le 2027-01-01.

**Livré le 2027-01-01** : nombres officiels confirmés par `bun run lint:size` (26 avertissements
sur 363 fichiers, identiques au tableau ci-dessus) et `bun run lint` (0 problème, 554 fichiers) ;
porte complète de référence verte (2134 passés, 1 ignoré, 0 échec). Inventaire des appelants
relevé par recherche d'imports : `ThemeSelector.tsx` ← `AppSharedModals.tsx` ;
`EngineAdvancedSettings.tsx` ← `EngineSettingsModal.tsx` ; `useBotMoveScheduler.ts` ←
`useGameModeController.ts`, `game-mode-controller-result.ts` (type) ; `SetupScreen.tsx` ←
`SetupRoute.tsx` ; `SoloGameLobby.tsx` ← `SoloGamePanel.tsx` ; `BoardWorkspace.tsx` ← `App.tsx`
(import paresseux), `app-shell/index.ts` ; `opponent-engine.ts` ← `useEngineIdleRelease.ts`,
`useGameModeController.ts`, `useMatchActions.ts`, `game-mode-controller-types.ts` (type) ;
`HomeScreen.tsx` ← `App.tsx`.

## Lot 2 — `ThemeSelector.tsx` (448 lignes) : factoriser les trois grilles de presets

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/board-ui/ThemeSelector.tsx` (fenêtre
d'apparence : déclencheur, fenêtre contextuelle, quatre onglets) contient trois grilles de
presets quasi identiques — chinois (lignes 270–344), occidental (345–419), fantasy (420–494) —
qui ne diffèrent que par la liste de presets (`CHINESE_PRESETS`, `WESTERN_PRESETS`,
`FANTASY_PRESETS`), la catégorie sélectionnée et la couleur de la coche de sélection
(`red-600` pour chinois et occidental, `rose-600` pour fantasy). Les trois grilles deviennent
un seul composant `ThemePresetGrid` (`ThemePresetGrid.tsx`, même module), recevant la liste, la
catégorie, l'état du thème et la sélection. `ThemeSelector.tsx` conserve le déclencheur, la
fenêtre, l'en-tête, les quatre onglets, le panneau personnalisé (déjà extrait :
`ThemePersonalizedPanel.tsx`) et le pied (déjà extrait : `ThemeSelectorFooter.tsx`). Volume
déplacé ≈ 150 lignes de code ; le fichier retombe autour de 300 lignes de code. C'est la
tranche déjà identifiée dans l'issue #356 comme point de départ.

**Garde-fou.** La différence d'accent (rouge contre rose) est portée par la catégorie, pas
recopiée dans le composant extrait ; les `data-testid` (`theme-preset-${id}`) et l'ordre des
cartes sont inchangés.

**Tests à passer, inchangés.** `theme.test.ts`, `board-piece-theme.test.ts`,
`theme-color.test.tsx`, `design-theme-fab.test.tsx` — aucune assertion ne bouge.

**Tests à écrire.** Aucun obligatoire : aucun comportement ne change, les suites inchangées en
sont la preuve, comme aux lots de #347.

**Lot préalable.** Lot 1 uniquement.

## Lot 3 — `EngineAdvancedSettings.tsx` (402 lignes) : sortir les sections numérotées

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/board-ui/EngineAdvancedSettings.tsx` (réglages
avancés repliables de la boîte de dialogue moteur) contient cinq sections numérotées et
autonomes : MultiPV (lignes 80–132), profondeur (133–206), temps de réflexion (207–286), cœurs
CPU (287–376), mémoire de hachage (377–431). Les deux plus longues — cœurs CPU et mémoire de
hachage — deviennent `EngineThreadsSetting.tsx` et `EngineHashSetting.tsx` (même module),
recevant le brouillon, sa mise à jour et leurs drapeaux d'inactivation (modes nuage). Le
composant conserve la carte d'estimation Elo (déjà extraite : `EngineEloEstimationCard.tsx`)
et les trois autres sections. Volume déplacé ≈ 145 lignes de code ; le fichier retombe autour
de 260 lignes de code.

**Garde-fou.** La logique d'inactivation par mode nuage (ChessDB, API personnalisée) déménage
avec chaque section ; les `data-testid` (`engine-setting-threads`, `engine-setting-hash`) et
les bornes des curseurs sont inchangés.

**Tests à passer, inchangés.** `engine-settings-modal.test.tsx`, `engine-settings.test.ts`,
`elo-estimator.test.ts`.

**Tests à écrire.** Aucun obligatoire.

**Lot préalable.** Lot 1 uniquement.

## Lot 4 — `useBotMoveScheduler.ts` (424 lignes) : sortir les fonctions pures

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/game-mode/useBotMoveScheduler.ts`
(planification des coups du bot) contient la porte anti-concurrence `useBotRequestGate`
(lignes 53–134), douze fonctions pures (169–418 : résolution du camp du bot, des ressources,
de la configuration de recherche, de l'abandon, de la nulle en 60 coups, validation du coup UCI,
calcul du ply affiché, budget de pendule, enregistrement du coup, seuils) et le crochet
principal `useBotMoveScheduler` (419–602). Les douze fonctions pures deviennent
`bot-move-helpers.ts` (même module) ; les deux crochets restent dans le fichier d'origine.
Volume déplacé ≈ 250 lignes de code ; le fichier retombe autour de 180 lignes de code.

**Garde-fou.** Déplacement pur : l'ordre d'appel des crochets et des effets est inchangé
([`game-course.md`](../../reference/game-course.md) en fait foi). L'import de type
`useBotRequestGate` dans `game-mode-controller-result.ts` ne change pas de chemin (le crochet
reste dans le fichier d'origine).

**Tests à passer, inchangés.** `game-mode-controller.test.tsx`,
`game-mode-controller-contract.test.ts`, `game-clock-integration.test.tsx`,
`lab-mode.test.tsx`, `solo-game.test.ts`.

**Tests à écrire.** Aucun obligatoire.

**Lot préalable.** Lot 1 uniquement.

## Lot 5 — `SetupScreen.tsx` (415 lignes) : sortir la branche `humanVsBot`

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/app-shell/SetupScreen.tsx` (écran de
configuration sans plateau, deux étapes pour `humanVsBot`) orchestre déjà `SetupSidePicker.tsx`,
`SetupCadencePicker.tsx`, `SetupBotPersonaPicker.tsx` et `SetupLabCards.tsx` (extraits D11/W-16).
Sa fonction `renderSetupBody` (lignes 233–422) porte quatre branches : `botVsBot` (234–243),
`humanVsHumanLocal` (245–275), `humanVsBot` (277–369, la plus grosse : choix du bot puis
réglages, ~95 lignes) et `lab` (371–421). La branche `humanVsBot` devient
`SetupHumanVsBotBody.tsx` (même module), recevant l'étape, ses changements, la confirmation du
choix du bot et les réglages personnalisés. L'état de l'étape (contrôlé ou interne) reste dans
`SetupScreen.tsx` : il pilote aussi les boutons de pied de page. Volume déplacé ≈ 90 lignes de
code ; le fichier retombe autour de 325 lignes de code.

**Garde-fou.** Le flux en deux étapes et la gestion du focus sur le titre d'étape
(`stepHeadingRef`) sont conservés tels quels ; les `data-testid` (`setup-step-heading`,
`solo-continue-btn`, `solo-settings-back-btn`) sont inchangés.

**Tests à passer, inchangés.** `setup-screen.test.tsx`, `simulation-setup.test.ts`.

**Tests à écrire.** Aucun obligatoire.

**Lot préalable.** Lot 1 uniquement.

## Lot 6 — `SoloGameLobby.tsx` (429 lignes) : sortir la section cadence

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/solo-game/SoloGameLobby.tsx` (salon avant la
partie solo : adversaire, camp, cadence) contient trois sections numérotées — adversaire
(lignes 193–302), choix du camp (303–352), cadence (353–438) — plus l'état local du formulaire
de cadence personnalisée (67–69) et ses gestionnaires (126–160). La section cadence (sélecteur,
formulaire personnalisé, état local, validation par `TimeControlSchema`) devient
`SoloLobbyCadenceSection.tsx` (même module), recevant la cadence et sa mise à jour. Le salon
conserve l'en-tête, la section adversaire (avec sa carte d'aperçu du bot actif) et le choix du
camp. Volume déplacé ≈ 100 lignes de code ; le fichier retombe autour de 330 lignes de code.

**Garde-fou.** La validation du formulaire personnalisé et la propriété de l'état local
(minutes, incrément, erreur) déménagent ensemble ; les `data-testid` (`active-time-control`,
`solo-start-btn`) sont inchangés.

**Tests à passer, inchangés.** `solo-game.test.ts`, `lab-mode.test.tsx`,
`custom-difficulty-modal.test.tsx`.

**Tests à écrire.** Aucun obligatoire.

**Lot préalable.** Lot 1 uniquement.

## Lot 7 — `BoardWorkspace.tsx` (425 lignes) : sortir la coque mobile

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/app-shell/BoardWorkspace.tsx` (espace de
travail du plateau : scène, colonne latérale bureau, barre d'actions mobile, bande et feuille)
assemble la coque mobile en quatre blocs — barre d'actions mobile (lignes 131–162), bande
d'évaluation compacte (173–190), alerte d'échec de sauvegarde (192–214), contenu du rail paysage
(223–229) — plus la branche mobile du JSX (372–431). Ces blocs deviennent le crochet
`useBoardWorkspaceMobileShell` dans `BoardWorkspaceMobileShell.tsx` (même module), recevant les
sessions, les fenêtres, les aides et les drapeaux en options et rendant les pièces assemblées
(barre, bande, alerte, rail, drapeaux de pause et de rail fusionné). Un crochet plutôt qu'un
composant : `landscapeRailContent` part dans la colonne latérale de `XiangqiBoard` et
`isHumanVsBotPaused` pilote `inert` et le dialogue de pause — des valeurs partagées avec la
scène bureau qu'un composant ne peut pas remonter, et que le crochet rend naturellement.
`BoardWorkspace.tsx` conserve la scène du plateau, la colonne bureau et les branches mobile
(barre + feuille). Volume déplacé ≈ 95 lignes de code ; le fichier retombe autour de 330
lignes de code.

**Garde-fou.** `App.tsx` reste le seul à déclarer les sessions (`AGENTS.md` §5.10) ; les surfaces
du plateau continuent d'utiliser `boardCommandsFor` sans re-dérivation (§5.12). L'effet qui
efface l'alerte de sauvegarde à la reprise (référence `wasHumanVsBotPausedRef`) déménage avec
l'alerte qu'il sert.

**Tests à passer, inchangés.** `app-wiring.test.tsx`, `mobile-board-action-bar.test.tsx`,
`mobile-board-sheet.test.tsx`, `mobile-eval-strip.test.tsx`, `mobile-move-strip.test.tsx`.

**Tests à écrire.** Aucun obligatoire.

**Lot préalable.** Lot 1 uniquement. Position après les lots mécaniques : ce lot est le plus
câblé (nombreuses propriétés), donc le plus risqué des lots d'interface.

## Lot 8 — `opponent-engine.ts` (418 lignes) : verrou de kind moteur et cycle de vie du slot

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/engine/opponent-engine.ts` (moteur adverse
dédié aux coups du bot, dans son propre worker) contient la classe `OpponentEngine`
(lignes 53–620) ; ses types et fonctions pures vivent déjà dans `opponent-engine.shared.ts`.
Deux tranches dans le même commit du lot :

1. **Verrou de kind moteur** — deux champs (`engineKindLatch`, `engineKindListeners`, lignes 74–75)
   et quatre méthodes (`lastMoveEngineKind`, `onMoveEngineKindChange`, `setMoveEngineKind`,
   `resetMoveEngineKinds`) deviennent la classe `MoveEngineKindLatch` dans
   `opponent-engine-kind.ts` (même module). `OpponentEngine` conserve une instance et délègue.
   Le mécanisme extensible (`ok` | `fallback` | `rust`) est conservé tel quel pour le futur
   moteur Rust (arbitrage D4).
2. **Cycle de vie du slot worker** — `acquireSlot`, `failSlot`, `discardSlot`, `whenReady`,
   `whenIdle` deviennent la classe `OpponentEngineSlots` dans `opponent-engine-slots.ts`
   (même module), qui possède le slot courant. `OpponentEngine` délègue par quatre rappels
   (`send`, `handleLine`, `playFallback`, `getCurrent`) sans import circulaire.

La seconde tranche a été nécessaire : à l'étape intermédiaire de l'exécution (verrou seul, sans
commit dédié), le fichier ne perdait qu'environ 8 lignes de code (son JSDoc, l'essentiel du
volume estimé, ne compte pas dans `max-lines`) et restait à 410 lignes — au-dessus de la cible. Avec les deux tranches, le fichier retombe à 313 lignes
de code (mesuré par `bun run lint:size`), et plus aucun fichier de production ne reste entre
400 et 500 lignes.

**Garde-fou.** L'ordre de notification des écouteurs et la sémantique du verrou sont inchangés ;
l'ordre des messages worker, les temporisations et les files d'attente sont déplacés au verbatim
(les accès `this.slot` extérieurs deviennent `this.slots.slot`, sans changement d'ordre ni de
moment). Le traitement des lignes UCI reste dans `OpponentEngine` (alternative écartée en D4).

**Tests à passer, inchangés.** `opponent-engine.test.ts`, `engine-idle-release.test.ts`,
`engine-idle-release.integration.test.tsx`, `engine.test.ts`.

**Tests à écrire.** Aucun obligatoire.

**Lot préalable.** Lot 1 uniquement. Position en dernier parmi les sept fichiers : classe à
état, cycle de vie worker — le lot le plus risqué du chantier.

## Lot 9 — `HomeScreen.tsx` (399 lignes, préventif) : sortir la feuille « More »

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** `src/modules/app-shell/HomeScreen.tsx` (écran d'accueil
sans défilement) contient les trois actions principales, les éléments secondaires
(`moreItems`, lignes 167–226) et leur feuille/dialogue (360–432, ~70 lignes). La feuille
« More » devient `HomeMoreSheet.tsx` (même module). Le fond d'écran est déjà extrait
(`HomeBackdrop`). Volume déplacé ≈ 70 lignes de code ; le fichier retombe autour de 330 lignes
de code, avec une marge confortable avant la bande 400–500.

**Garde-fou.** Les `data-testid` (`home-btn-more`, `home-more-close`, `home-action-${mode}`)
et la fermeture à l'activation d'une action sont inchangés.

**Tests à passer, inchangés.** `home-screen.test.tsx`, `home-screen-tokens.test.ts`. Seule
adaptation : le test de tokens lit le source de l'écran — il lit désormais aussi
`HomeMoreSheet.tsx` (même écran), intention inchangée. Livré : `HomeScreen.tsx` retombe
sous le seuil d'avertissement de 300 lignes de code, plus aucun fichier dans la bande 400–500.

**Tests à écrire.** Aucun obligatoire.

**Lot préalable.** Lot 1 uniquement. **Abandonnable** si la décision D3 arbitre l'exclusion :
le critère de clôture reste alors exactement celui de l'issue.

## Lot 10 — Clôture du chantier

**Ce qui change pour l'utilisateur.** Rien.

**Ce qui change dans l'application.** Rien dans le code. `bun run lint:size` ne remonte plus
aucun fichier de production entre 400 et 500 lignes de code, et la porte complète est verte.
Le plan est archivé dans le même changement (`AGENTS.md` §3, point 6) : déplacement vers
`docs/roadmap/archive/`, ligne dans `docs/roadmap/archive/README.md`, arborescence et trois
tableaux de `docs/README.md` mis à jour, en-tête du plan indiquant la clôture avec les commits
de livraison. L'issue #356 est fermée.

**Fichiers.** Ce plan (déplacé), `docs/README.md`, `docs/roadmap/archive/README.md`.

**Tests à passer.** La porte complète, une dernière fois, sur l'arbre clos.

**Lot préalable.** Lots 2 à 9 (ou 2 à 8 si D3 exclut le lot 9).

**Livré le 2027-01-01** : `bun run lint:size` rapporte 21 avertissements sur 373 fichiers,
aucun entre 400 et 500 lignes ; le plus gros fichier est `engine-service.ts` (393 lignes).
La porte complète est verte sur l'arbre clos.

## Critère de clôture

`bun run lint:size` ne remonte plus aucun fichier de production entre 400 et 500 lignes de
code, et la porte complète est verte. C'est le critère écrit de l'issue #356 ; le lot 10
l'exécute et archive ce plan.

## Références

- Issue #356 (suivi de la surveillance déportée de #347) et #347 / PR #355 (chantier
  « fichiers proches du plafond de 500 lignes »).
- [`plan-extraction-fichiers-500-lignes.md`](../archive/plan-extraction-fichiers-500-lignes.md)
  (plan archivé de #347 : méthode, exigences transverses, audit des façades).
- [`dette-technique.md`](../../reference/dette-technique.md) (`TD-003`, résolue par #347 ;
  inscription proposée au lot 1).
- [`module-responsibilities.md`](../../reference/module-responsibilities.md) (à mettre à jour
  par lot, exigence transverse 7).
- `AGENTS.md` §0.13 (lots exécutables), §3 (définition de « terminé » et clôture des plans),
  §8 (garde-fou de taille de fichier).
