# Plan d'implémentation — cycle de vie des workers, bascule de moteur, règles pures

**État vérifié sur** : `9d254e7` · **Lots 1 à 4** : livrés · **Lot 5** : partiellement livré
(répétition triple et échec perpétuel, sans détection de la poursuite perpétuelle) · **Lot 6** : livré.

**À reprendre** : profils WXF/CXA proposés pour le lot 5 ; définitions de travail ajoutées, mais
sources et valeurs par profil non validées. Voir le point de reprise de ce lot.

Le plan principal couvre cinq lots, exécutables dans l'ordre **1 → 2 → 3 → 4 → 5**. Le lot 6 est
complémentaire et indépendant de cette séquence. Chaque lot est une livraison : un comportement
visible ou un risque supprimé, jamais une couche de code. Le lot qui précède est indiqué quand il
existe une dépendance réelle ; une dépendance qui n'est pas écrite ici n'existe pas.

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

## Lot 4 — Repos de l'onglet : arrêter, puis libérer — ✅ livré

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

## Lot 5 — Détection de répétition en TypeScript pur — ⚠️ partiellement livré

**Ce qui change pour l'utilisateur.** Après la troisième occurrence d'une même position (plateau et
camp au trait), la partie se termine. Si un seul camp a donné échec à chacun de ses coups pendant les
deux séquences répétées, ce camp perd pour échec perpétuel. Si aucun camp ou si les deux camps
satisfont ce critère, la partie est nulle.

**Ce qui est livré.** `XiangqiGame` conserve la position initiale puis la position après chaque coup,
normalisée pour ignorer les compteurs FEN. `getRepetitionTermination()` repère la troisième occurrence
dans `packages/core/src/xiangqi-core/repetition.ts` et fournit le résultat à l'agrégat de partie
TypeScript pur. La détection ne dépend pas du moteur.

**Fichiers.** `packages/core/src/xiangqi-core/game.ts` (historique et arbitrage),
`packages/core/src/xiangqi-core/repetition.ts` (normalisation et détection),
`packages/core/src/xiangqi-core/termination.ts` (résultat de fin de partie), et les tests
`src/tests/xiangqi-repetition.test.ts`, `src/tests/xiangqi-game-session.test.tsx` et
`src/tests/game-flow.test.tsx`.

**Limite explicite.** La détection reconnaît l'échec perpétuel. Elle ne détecte pas la poursuite
perpétuelle : aucune règle de décision ne doit être supposée à partir de ce plan. Cette partie du lot
reste non livrée jusqu'à ce que son critère soit défini et testé.

**Lien avec `C-06` — complémentaire, pas une dépendance.** `C-06` de la feuille de route traite du
transport UCI : envoyer au moteur le FEN initial et les coups joués (`position fen <initiale> moves …`),
gérer les capacités par plateforme et exposer la provenance de l'évaluation (famille, mode ou repli).
Les appels actuels de `local-worker-provider.ts` et `opponent-engine.ts` envoient seulement le FEN
courant. Transmettre l'historique permettrait à la recherche du moteur de tenir compte des coups
précédents ; cela ne remplace pas l'arbitrage de la partie, qui reste dans `packages/core`. `C-06`
reste donc distinct et non livré, et n'est pas nécessaire au fonctionnement actuel de ce lot.

**Point de reprise (2026-11-22) — profils WXF/CXA, discussion ouverte.** L'utilisateur souhaite
pouvoir choisir au moins deux profils de règles, WXF et CXA. La proposition envisagée couvrirait trois
familles : répétition et poursuite ; limite sans prise ; issue du pat. Les règles resteraient dans le
cœur TypeScript, sans déléguer l'arbitrage au moteur.

**Définitions de travail des variables proposées.** Chaque définition indique le rôle du paramètre,
mais ne fixe ni sa valeur dans WXF/CXA ni une règle officielle. Les ambiguïtés de la dernière colonne
restent à trancher avant tout codage.

| Variable | Définition de travail | À préciser avant codage |
|---|---|---|
| `repetition_threshold` | Nombre de répétitions requis avant que le cœur applique l'issue de répétition du profil. | Le seuil compte-t-il les occurrences d'une position ou les cycles complets ? Quelle position normalisée est comparée ? |
| `allow_protected_target_chase` | Autorise ou exclut une pièce défendue par son camp comme cible d'une poursuite. | Ce qui constitue une protection et à quel moment de la séquence elle est évaluée. |
| `chase_requires_direct_threat` | Si vrai, seules les menaces immédiates de capture qualifient ; si faux, le profil peut aussi retenir des menaces indirectes. | Le test formel d'une menace directe ou indirecte. |
| `multi_victim_chase_is_idle` | Si une séquence répétée vise plusieurs pièces distinctes, la classe comme répétition inactive plutôt que comme poursuite sanctionnable. | Ce qui compte comme « plusieurs cibles » et si elles doivent être menacées simultanément ou successivement. |
| `kill_threat_exempt_from_chase_penalty` | Indique si une séquence répondant au critère distinct de « menace décisive » est exemptée de la pénalité de poursuite. | La définition de cette menace et si l'exemption porte sur un coup, une séquence ou tout le cycle. |
| `piece_chase_matrix[attaquant][cible]` | Table d'admissibilité par type de pièce poursuivante et type de pièce ciblée ; chaque case indique si ce couple peut compter comme poursuite. | Les types de pièces couverts et la représentation des cases. |
| `unpromoted_pawn_chase_exempt` | Indique si un pion sans promotion est exempté du classement comme pièce poursuivante. | Confirmer si l'exemption ne concerne que le pion attaquant, ou aussi son statut éventuel de cible. |
| `crossed_river_pawn_as_target` | Indique si un pion ayant franchi la rivière peut être compté comme cible d'une poursuite. | Le moment où le franchissement est évalué dans une séquence répétée. |
| `general_can_chase` | Indique si le général peut être classé comme pièce poursuivante. | Les conditions de menace qui rendraient cette poursuite admissible. |
| `penalty_on_unilateral_violation` | Choisit la conséquence lorsqu'un seul camp commet une violation de répétition ou de poursuite dans le cycle examiné. | Les conséquences possibles, le camp qui doit agir et le moment où la sanction s'applique. |
| `mutual_violation_outcome` | Choisit le résultat lorsque les deux camps commettent une violation dans le même cycle examiné. | Les résultats permis et leur priorité face aux autres issues. |
| `idle_repetition_outcome` | Choisit le résultat d'un cycle répété que les autres paramètres classent comme inactif, sans violation sanctionnable. | Les résultats permis et l'interaction avec `multi_victim_chase_is_idle`. |
| `no_progress_move_limit` | Seuil de demi-coups sans événement de progression avant l'application de la règle de non-progression du profil. | L'unité retenue, ce qui compte comme progression, les événements de remise à zéro et le caractère réclamable ou automatique de l'issue. |
| `stalemate_outcome` | Choisit le résultat lorsque le camp au trait n'a aucun coup légal et n'est pas en échec. | Les résultats permis et leur priorité dans chaque profil. |

Les deux valeurs de sanction citées pendant le cadrage ont ce sens de travail, à confirmer :

| Valeur | Sens de travail | À préciser |
|---|---|---|
| `FORCED_CHANGE` | Obliger le camp fautif à rompre le cycle en choisissant un autre coup légal. | Qui choisit le coup, ce qui arrive s'il n'existe aucun coup non fautif, et si la contrainte intervient avant la terminaison. |
| `CONTINUE_UNTIL_CLAIM` | Ne pas terminer automatiquement à la répétition ; laisser la partie continuer jusqu'à une réclamation recevable. | Qui peut réclamer, à quel moment, selon quel seuil et avec quelle issue. |

Ces définitions sont un vocabulaire de travail pour discuter des paramètres ; elles ne déterminent pas
les critères réglementaires de poursuite, de menace décisive ou de progression.

**Base actuelle du code — ne pas la présenter comme les profils officiels.** Le cœur TypeScript
termine la partie à la troisième occurrence d'une position normalisée ; le camp seul à donner échec
à chacun de ses coups dans les deux séquences perd, et les autres répétitions aboutissent à une nulle.
La poursuite n'est pas détectée. La limite sans prise permet une réclamation après 120 demi-coups et
impose la nulle après 160 ; seules les prises remettent le compteur à zéro. Le pat fait perdre le
camp bloqué.

**Décisions en attente.** Le cadrage commun de la poursuite a été demandé, mais aucune définition
opérationnelle ci-dessus n'a encore été validée ; les questions complémentaires sont restées sans
réponse. Il reste à choisir les textes et éditions de référence, ou à fournir une table de valeurs
pour chacun des profils ; à confirmer si le lot 5 prend en charge les trois familles d'emblée ou par
étapes ; à préciser la sélection, le profil par défaut et son enregistrement avec la partie ; et à
trancher les ambiguïtés de chaque paramètre, notamment les issues de `FORCED_CHANGE`,
`CONTINUE_UNTIL_CLAIM` et des violations simultanées. Aucune valeur WXF/CXA n'est validée et aucun
profil n'est implémenté. Reprendre par la validation de ces définitions, des sources, des valeurs et
des cas d'essai attendus avant de coder.

**Tests déjà écrits.** Normalisation du plateau et du camp au trait ; nulle après répétition triple
ordinaire ; défaite du camp seul en échec perpétuel ; restauration de l'historique en rejouant le
PGN ; conservation de la terminaison dans les instantanés de session.

**Tests à ajouter.** Aucun pour la poursuite perpétuelle avant définition explicite de sa règle.
Les tests de `game-termination.test.ts` sur `GameTermination.repetition` restent utiles pour la
fabrique ; les tests dédiés ci-dessus couvrent maintenant son déclenchement.

**Dépendance.** Aucune sur les lots 1 à 4. `C-06` n'est pas une dépendance.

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
| 1 | libération de l'adversaire — **✅ livré** | faible | — |
| 2 | une seule instance d'analyse après bascule — **✅ livré le 2026-11-23** | moyenne à élevée | — |
| 3 | fenêtre annulable après 3 s — **✅ livré le 2026-11-23** | moyenne | **dépend du lot 2** |
| 4 | repos de l'onglet : arrêt à 60 s, libération à 15 min — **✅ livré** | moyenne | — |
| 5 | répétition triple et échec perpétuel — **⚠️ partiellement livré ; poursuite non détectée ; variables WXF/CXA définies à titre de travail, valeurs à valider** | moyenne à élevée | — |
| 6 | le bot juge la nulle avec son propre moteur — **✅ livré ; indépendant des lots 1 à 5** | moyenne | — |
