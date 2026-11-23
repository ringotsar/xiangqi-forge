# Plan d'implémentation — cycle de vie des workers, bascule de moteur, règles pures

**Date** : 2026-11-23 · **Base** : `914de72` · **État** : lot 1 livré sur la branche, lots 2 à 5 à
implémenter

Cinq lots, exécutables dans l'ordre **1 → 2 → 3 → 4 → 5**. Chaque lot est une livraison : un
comportement visible ou un risque supprimé, jamais une couche de code. Le lot qui précède est indiqué
quand il existe une dépendance réelle ; une dépendance qui n'est pas écrite ici n'existe pas.

**Règle de lotissement** : elle est écrite dans `AGENTS.md` §0.13 et s'applique à tout chantier. Elle
impose cet ordre 1 → 5 sans réordonnancement, et l'écriture de la seule dépendance qui déplace un lot
(ici : le lot 3 dépend du lot 2).

**Deux exigences transverses, valables dans chaque lot** :

1. **Tests de non-régression des défauts moteur déjà corrigés.** Les défauts de concurrence qui ont
   façonné l'architecture actuelle (voir
   [`analyses/pool-workers-concurrence.md`](../../explanation/pool-workers-concurrence.md)) doivent
   rester couverts par un test qui échoue si le défaut revient. Un lot qui touche au pool, à la file
   ou à la destruction d'un worker **ajoute** sa couverture ; il n'en retire aucune.
2. **Réécriture des tests fondés sur des hypothèses devenues fausses.** Certains tests figent un
   comportement que ce plan change. Ils ne doivent pas être supprimés en silence : chacun est réécrit
   pour exprimer la nouvelle attente, et le commit nomme l'hypothèse abandonnée.

## Ce que ce plan ne touche pas

* **L'analyse en direct reste allumée pendant la partie, dans tous les modes** (`ADR-022`). Aucun lot ne
  la coupe, ne réduit ses réglages ni son moment de démarrage. La comparaison « petit moteur en
  direct » contre « gros moteur en une passe » est une décision ultérieure : forme et échéance non
  arrêtées.
* **L'invariant `AGENTS.md` §5.2** (les deux instances ne partagent rien) reste absolu : aucun lot ne
  fait servir un worker à deux rôles.
* **Bot contre bot** continue de détruire et recréer le worker de l'adversaire à chaque changement de
  binaire entre les deux bots : comportement conservé, aucune surface de test à changer.

---

## Lot 1 — Libérer le moteur de l'adversaire en fin de partie — ✅ livré le 2026-11-23

**Ce qui change pour l'utilisateur.** Rien de visible pendant la partie. À la partie suivante, le
premier coup du bot attend la recréation de son worker — c'est le prix, assumé, de la mémoire rendue.

**Ce qui change dans l'application.** Le worker de l'adversaire (128 Mio réservés, plus sa table de
hachage) est détruit à la fin de la partie au lieu de vivre jusqu'au rechargement de la page.

**Fichiers.** `src/modules/game-mode/useGameOverController.ts` (fin de partie),
`src/modules/game-mode/useMatchActions.ts` (abandon, sortie de session),
`src/modules/game-mode/useBotMoveScheduler.ts` (démontage). Le code appelé existe déjà :
`OpponentEngine.terminate()` (`src/modules/engine/opponent-engine.ts:306`), qui commence par
`cancel()` puis détruit le worker — **et qui n'a aujourd'hui aucun appelant applicatif**.

**Garde-fou.** Ne jamais détruire un worker qui détient une recherche : `terminate()` annule d'abord,
ce qui résout la promesse en cours avec un coup vide, donc aucune réponse tardive ne peut arriver
après la destruction.

**Tests à écrire.** Un appel par fin de partie ; aucun appel en cours de partie ; la partie suivante
recrée un worker ; aucun double appel (fin de partie puis démontage).

**Tests à réécrire.** Rechercher les tests de `opponent-engine.test.ts` qui supposent que l'instance
survit à la partie. Chacun est réécrit, pas supprimé.

**Dépendance.** Aucune.

---

## Lot 2 — Ne plus garder l'ancien worker d'analyse après une bascule de binaire — ✅ livré le 2026-11-23

**État.** Livré avec le lot 3, dans la même livraison : la fenêtre d'annulation du lot 3 n'a de sens
que sur la séquence de bascule écrite ici. Le test `engine-switch.test.ts` « analyses again with the
first engine after switching back mid-search » a été réécrit : l'ancien binaire n'est plus réutilisé
au retour, il est rechargé.

**Ce qui change pour l'utilisateur.** Après un changement de moteur dans les réglages, l'ancien
moteur ne reste plus en mémoire. Un retour au moteur précédent repaie son chargement, ce qui est le
comportement voulu.

**Ce qui change dans l'application.** La réserve d'analyse garde une seule instance : celle du binaire
actif. Le chemin de bascule devient : *demander l'arrêt de la recherche, attendre son `bestmove`,
charger le nouveau binaire, puis détruire l'ancien worker.*

**Fichiers.** `src/modules/engine/providers/local-worker-provider.ts` (nouvelles primitives
`hasSearchInFlight`, `waitForSearchEnd`, `evict` ; `select()` cesse de conserver l'ancien binaire) et
`src/modules/engine/engine-service.ts` (séquence de `updateSettings` et `resetToDefaults`, aux deux
endroits qui appellent aujourd'hui `select()`).

**Garde-fou central.** `evict()` ne détruit jamais un worker détenant une recherche. C'est la
garantie qui protège de toute la famille de défauts décrite dans
[`pool-workers-concurrence.md`](../../explanation/pool-workers-concurrence.md).

**Tests de non-régression à conserver (les défauts ne doivent pas revenir).**

| Défaut historique | Test qui le couvre |
|---|---|
| `stop` envoyé au mauvais worker pendant une bascule | `local-worker-contract.test.ts` — « stops the worker that owns go, not the newly active one » |
| `bestmove` inattendu du nouveau worker acquittant l'ancienne recherche | même fichier — « ignores bestmove from the selected worker until the worker that received go has answered » |
| sortie d'une recherche remplacée attribuée à la nouvelle position | `src/tests/engine-evaluation-attribution.test.tsx` |
| panne avant `bestmove` bloquant la file pour toujours | `local-worker-provider.test.ts` — « releases a stopped search on failure without disabling the selected worker » |
| poignée de main avant `uciok`/`readyok` | `local-worker-provider.test.ts` et `local-worker-contract.test.ts` — ordre `ready` → `uciok` → `readyok` |

**Tests à réécrire (hypothèses devenues fausses).**

* `src/tests/local-worker-provider.test.ts:150` — « keeps one worker per build and delays the
  handshake of an inactive worker » attend `poolSize === 2`. Devient : deux workers pendant la
  bascule, **un seul après** la destruction de l'ancien.
* `src/tests/local-worker-contract.test.ts:153` — « keeps one worker per build, reuses HCE and
  terminates each instance once », avec `getWorkerPoolSize() === 2` (`:170`). Même réécriture.
* `src/tests/engine-settings.test.ts:276` — après dix bascules, attend
  `getWorkerPoolSize() <= 2`. L'hypothèse « au plus deux » devient « une seule instance d'analyse
  vivante au repos ».

**Tests à écrire.** Aucune recherche en cours au moment de la destruction ; l'ancien worker est bien
terminé une seule fois ; un échec de chargement du nouveau binaire ne laisse pas l'ancien détruit.

**Dépendance.** Aucune.

---

## Lot 3 — Fenêtre de chargement annulable pour la bascule de moteur — ✅ livré le 2026-11-23

**État.** Livré avec le lot 2. Trois étapes publiées (`preparing`, `negotiating`, `applying`), bouton
de fermeture débloqué après 3 s (`ENGINE_SWITCH_CANCEL_DELAY_MS`), fermeture = abandon de la bascule,
échec annoncé dans la fenêtre. Les huit dictionnaires portent les libellés (`engineModal.switch`).

**Ce qui change pour l'utilisateur.** Au moment de valider un changement de moteur, une fenêtre
indique l'avancement. Elle ne peut être fermée qu'au bout de **3 secondes**, et fermer signifie
**abandonner la bascule** : l'ancien moteur continue de servir. En cas d'échec, la fenêtre l'annonce
et l'ancien moteur reste actif.

**Ce qui change dans l'application.** Trois états d'avancement sont publiés, pas plus : *préparation
du moteur* (jusqu'au message `ready` du worker), *négociation du protocole* (jusqu'à `uciok`),
*application des réglages* (jusqu'à `readyok`). La récupération des fichiers et la compilation du
binaire ne sont pas observables : `engine-worker.js` n'envoie qu'un `ready`, à la fin. Une barre qui
prétendrait distinguer le téléchargement de la compilation serait inventée.

**Fichiers.** `src/modules/board-ui/EngineSettingsModal.tsx` (brouillon, validation, fenêtre
d'attente), `src/modules/engine/engine-service.ts` (publication d'un état d'initialisation détaillé en
plus de `EngineStatus`), `src/modules/engine/useEngineAnalysis.ts` (exposition de cet état).

**Garde-fou.** L'annulation ne détruit rien : elle abandonne la sélection du nouveau binaire et
re-sélectionne l'ancien, encore vivant.

**Tests à écrire.** Le bouton d'annulation apparaît après 3 s et pas avant ; annuler pendant le
chargement laisse l'ancien moteur actif et l'analyse reprend ; un échec laisse l'ancien moteur actif ;
un succès détruit l'ancien worker (vérifié une seule fois).

**Tests à réécrire.** Ceux de `engine-settings.test.ts` qui supposent que `updateSettings` change le
worker de façon synchrone : la bascule devient séquencée.

**Dépendance — la seule du plan.** Le lot 3 ne peut pas passer avant le lot 2, parce que l'annulation
n'est gratuite que si l'ancien worker est encore vivant au moment de l'annulation, ce qui suppose
l'ordre « charger le nouveau, puis détruire l'ancien ».

---

## Lot 4 — Repos de l'onglet : arrêter, puis libérer

**Ce qui change pour l'utilisateur.** Rien quand l'onglet reste au premier plan. Onglet laissé de
côté : les calculs s'arrêtent après un premier délai, et la mémoire est rendue après un délai plus
long. Au retour avant le second délai, l'analyse reprend sans rechargement ; après, elle repaie un
chargement.

**Ce qui change dans l'application.** Deux écouteurs `visibilitychange` (il n'en existe aujourd'hui
que dans l'audio et l'horloge) arment puis annulent deux délais.

**Valeurs arbitrées.** Premier délai : **60 secondes** avant d'arrêter. Second délai : **15 minutes**
avant de libérer. Les deux sont posées dans des constantes exportées, documentées et lisibles par les
tests — `ENGINE_IDLE_STOP_MS = 60_000` et `ENGINE_IDLE_RELEASE_MS = 900_000` —, jamais écrites en
dur dans le crochet.

**Fichiers.** Nouveau crochet `src/modules/engine/useEngineIdleRelease.ts`, monté dans `src/App.tsx` ;
`src/modules/engine/engine-service.ts` pour un point d'entrée de libération des workers inactifs.

**Garde-fou.** Comme au lot 1 : jamais de destruction d'un worker détenant une recherche ; arrêter
d'abord, libérer ensuite.

**Note de périmètre.** Ce lot touche indirectement l'analyse en direct, puisqu'il l'arrête dans un
onglet caché. Il ne change ni son existence, ni ses réglages, ni son déclenchement au premier plan :
il est donc compatible avec `ADR-022`.

**Tests à écrire — les deux comportements sont validés séparément.** Un fichier de test unitaire du
crochet, avec les horloges simulées de Vitest (`vi.useFakeTimers`) et un faux `document`, sans aucune
attente réelle. Le balayage se fait sur les deux côtés de chaque seuil, parce qu'un test qui ne vérifie
qu'un côté ne prouve pas que le seuil est respecté.

*Arrêt (seuil 60 s)*

| Cas | Attendu |
|---|---|
| onglet caché 59 s, puis retour | aucun arrêt : la recherche en cours n'a pas été interrompue |
| onglet caché 60 s, sans retour | `engineService.stop()` appelé une fois, aucun worker détruit |
| onglet caché 60 s puis retour | l'analyse reprend sans créer de worker (`getWorkerPoolSize()` inchangé) |
| deux bascules d'onglet pendant la première minute | un seul arrêt au plus, jamais deux |

*Libération (seuil 15 min)*

| Cas | Attendu |
|---|---|
| onglet caché 14 min 59 s | toujours aucun worker détruit |
| onglet caché 15 min | workers d'analyse et d'adversaire détruits, `getWorkerPoolSize() === 0` |
| retour entre 60 s et 15 min | les délais restants sont annulés, aucune libération ultérieure ne se déclenche |
| retour après 15 min | une nouvelle recherche crée un nouveau worker, et l'analyse affiche son état de chargement |
| libération demandée alors qu'une recherche est en cours | la recherche est arrêtée avant la destruction, jamais de destruction sèche |

*Interaction avec les seuils*

| Cas | Attendu |
|---|---|
| masquage puis retour immédiat (< 60 s) | aucun minuteur ne survit : aucun arrêt ni libération ne se déclenche ensuite |
| masquage, arrêt à 60 s, retour à 5 min, nouveau masquage | le compte des 15 min repart de zéro ; l'arrêt n'est pas rejoué inutilement |
| démontage du crochet pendant un délai armé | minuteurs nettoyés, aucun appel après démontage |

**Tests à réécrire.** Aucun identifié.

**Test d'intégration (exigé).** Le test unitaire valide le crochet ; il ne prouve pas qu'un vrai
minuteur atteint les deux moteurs. Un test d'intégration l'établit, dans un fichier distinct —
`src/tests/engine-idle-release.integration.test.ts`, à côté de l'existant `audio-visibility.test.ts`
qui emploie déjà ce style — avec de vrais workers simulés et les horloges simulées :

| Étape | Attendu |
|---|---|
| une analyse est en cours et le worker de l'adversaire existe | `getWorkerPoolSize()` reflète les deux instances |
| l'onglet est masqué, puis 60 s s'écoulent | la recherche d'analyse est arrêtée, les deux workers sont encore vivants |
| 15 min s'écoulent sans retour | workers d'analyse et d'adversaire détruits, aucune recherche pendante |
| retour au premier plan, puis nouvelle position affichée | une analyse repart et crée un nouveau worker |
| nouvelle partie contre le bot après ce retour | un worker d'adversaire est recréé pour le premier coup |

**Tests à réécrire.** Aucun identifié.

**Dépendance.** Aucune sur les lots 1 à 3. Il partage avec le lot 2 l'idée « libérer sans détruire une
recherche en cours » ; cette primitive est écrite au lot 2 et réutilisée ici, sans que cela impose un
ordre.

---

## Lot 5 — Détection de répétition en TypeScript pur

**Ce qui change pour l'utilisateur.** Une partie où les deux camps répètent indéfiniment les mêmes
positions se termine selon les règles (`长将`, `长捉`) au lieu de continuer sans fin.

**Ce qui change dans l'application.** Le jeu conserve un historique de positions et détecte la
répétition. Le type de fin de partie existe déjà et est testé
(`GameTermination.repetition(loserColor)`, `packages/core/src/xiangqi-core/termination.ts:161`) mais
**aucun appelant ne le déclenche** aujourd'hui.

**Fichiers.** `packages/core/src/xiangqi-core/game.ts` (historique de positions, FEN normalisée par
demi-coup), un nouveau module de détection à côté de `termination.ts`, et les tests associés.
Ne dépend d'aucun fichier des lots 1 à 4.

**Périmètre honnête, en deux temps.** `长将` (échec perpétuel) se déduit de `isKingInCheck`, déjà
présent : c'est le premier livrable. `长捉` (poursuite perpétuelle) demande de décider, à chaque
répétition, si le coup répété est une poursuite et laquelle des deux parties en est responsable :
c'est un second livrable, avec ses propres tests.

**Note sur le moteur.** Le moteur ne peut pas aider en l'état : les deux transports envoient
`position fen <courante>` sans les coups (`opponent-engine.ts:355`,
`local-worker-provider.ts:157`). C'est `C-06` dans la feuille de route, hors de ce plan.

**Tests à écrire.** Répétition triple de la même position ; échec perpétuel → perdu pour celui qui
répète ; répétition sans échec ni poursuite → nulle ; historique restauré depuis un PGN rejoué.

**Tests à réécrire.** Aucun identifié. Les tests de `game-termination.test.ts` sur
`GameTermination.repetition` restent valables : ils testent la fabrique, pas son déclenchement.

**Dépendance.** Aucune.

---

## Lot 6 — Le bot ne juge plus la nulle avec le moteur d'analyse — ✅ livré le 2026-11-22

**État.** Livré. Les décisions de nulle du bot viennent uniquement de son propre moteur ;
`useGameModeController` ne transmet plus aucune évaluation de l'analyse au planificateur ni aux
actions de partie. Les tests pilotés par `currentEvaluation` / `getEvaluationUpTo` ont été réécrits
autour de la note du moteur de l'adversaire.

**Ce qui change pour l'utilisateur.** Le bot décide de prendre ou de refuser une nulle avec sa propre
appréciation de la position, et non avec celle de la barre d'évaluation. Deux conséquences visibles :

* la réponse à une proposition de nulle attend désormais une courte recherche du bot au lieu d'être
  immédiate ;
* lorsqu'un bot revendique la nulle des 60 coups, son propre moteur a d'abord cherché la position.

**Le couplage supprimé.** `useBotMoveScheduler` et `useMatchActions` lisent aujourd'hui
`getEvaluationUpTo(ply)` — c'est-à-dire les évaluations produites par `EngineService`, le moteur
d'analyse — pour décider de la nulle (`botDrawStance`). Le bot dépend donc d'un moteur qui ne lui
appartient pas, alors que `AGENTS.md` §5.2 pose que les deux instances ne partagent rien. Le couplage
est d'autant plus fragile que la position jugée est celle du dernier demi-coup : si l'analyse n'a pas
encore conclu, la valeur est `null` et `botDrawStance` la traite comme une position égale — donc le
bot accepte la nulle.

**Ce qui change dans l'application.** `OpponentMove` porte la note de la position telle que le moteur
de l'adversaire l'a calculée (`scoreRed`, en pions, du point de vue des Rouges), pour la ligne
principale. Le repli sur matériel fournit la même information quand le worker est indisponible. Une
primitive `OpponentEngine.evaluate()` sert la proposition de nulle, qui a besoin d'une note sans coup
à jouer. `botDrawStance` reste dans `packages/core` et devient une enveloppe de
`drawStanceFromScore`, qui ne connaît plus le type `EngineEvaluation`.

**Fichiers.** `src/modules/engine/opponent-engine.ts` (`OpponentMove.scoreRed`,
`OpponentEngine.evaluate`, note relevée sur la ligne principale et sur le repli),
`packages/core/src/game-mode/game-flow.ts` (`drawStanceFromScore`), `useBotMoveScheduler.ts` et
`useMatchActions.ts` (décision prise sur la réponse du bot), `useGameModeController.ts` (les
paramètres d'évaluation de l'analyse ne sont plus transmis au planificateur).

**Garde-fou.** Une réponse annulée ne porte pas de note : le bot ne prend alors aucune décision de
nulle, il joue. Une recherche déjà en cours n'est pas interrompue par la proposition de nulle
au-delà de la règle existante (`requestMove` annule la précédente).

**Tests écrits.** `opponent-engine.test.ts` : note de la ligne jouée, signe inversé quand les Noirs
sont au trait, score de mat hors de toute échelle de centipions, note du repli matériel, absence de
note sur une annulation, `evaluate()` sans coup à jouer, worker réutilisé d'une question à la
suivante. `game-flow.test.tsx` : `drawStanceFromScore` (lecture selon le camp du bot, seuil exact
sans marge d'arrondi, accord avec `botDrawStance`). `game-mode-controller.test.tsx` : nulle acceptée
et refusée selon la note du propre moteur du bot, message de refus portant cette note, partie qui
continue quand la note manque. `game-flow.test.tsx` : revendication des 60 coups jugée par le moteur
du bot, après sa recherche.

**Dépendance.** Aucune sur les lots 1 à 5.

---

## Récapitulatif

| Lot | Livre | Complexité | Dépendance écrite |
|---|---|---|---|
| 1 | libération de l'adversaire | faible | — |
| 2 | une seule instance d'analyse après bascule — **✅ livré le 2026-11-23** | moyenne à élevée | — |
| 3 | fenêtre annulable après 3 s — **✅ livré le 2026-11-23** | moyenne | **dépend du lot 2** |
| 4 | repos de l'onglet : arrêt à 60 s, libération à 15 min | moyenne | — |
| 5 | répétition `长将` puis `长捉` | moyenne à élevée | — |
| 6 | le bot juge la nulle avec son propre moteur | moyenne | — |
