# Frontière du moteur d'analyse

Ce document décrit **comment le moteur fonctionne aujourd'hui** : les deux instances, la
répartition des responsabilités, ce qui arrive à une évaluation qui arrive en retard, et les règles
qui décident de ce que l'écran montre. Il ne dit pas quoi faire : les consignes qui en découlent —
« ne jamais router le coup d'un bot par `EngineService` », « un échec dégrade, il ne plante pas » —
restent dans [`AGENTS.md` §5.2](../../AGENTS.md), qui renvoie ici pour le détail.

**Origine.** Ce texte a été écrit dans `AGENTS.md` §5.2, où il occupait 164 lignes, la plus grosse
section du guide. Il est déplacé ici parce qu'une règle d'agent n'a pas à contenir la description
complète d'un sous-système, et que la description d'un sous-système n'a pas à être relue à chaque
tour pour y trouver une consigne. Aucune règle n'a été perdue dans le transfert ; les noms de
modules, de constantes et de tests sont ceux du code.

Deux documents voisins possèdent leur sujet et ne sont pas répétés ici :
[`settings-taxonomy.md`](./settings-taxonomy.md) (ce qu'est un réglage, et qui possède chaque clé) et
[`provenance.md`](./provenance.md) (l'origine du code et des données).

---

## 1. Les deux instances, un seul métier chacune

`engineService` analyse les positions pour l'affichage, la revue de partie et les décisions de nulle
du bot. `opponentEngine` choisit les coups du bot en `humanVsBot`, `lab` et `botVsBot`.

Chacun possède ses workers — ceux de l'analyse créés avec `&role=analysis`, ceux de l'adversaire
avec `&role=opponent`, paramètre que le script du worker ignore et que l'enregistreur E2E lit —,
ses options et sa file de recherche. Ni l'un ni l'autre n'arrête, ne retarde ou ne reconfigure
l'autre :

- un coup de bot ne passe jamais par `EngineService` ; une analyse ne passe jamais par
  `OpponentEngine` ; rien de ce que rapporte l'instance de l'adversaire ne peut atteindre
  l'affichage ;
- l'instance de l'adversaire prend son build, ses threads et sa taille de table de hachage dans les
  réglages d'analyse à chaque requête (`opponentResourcesFrom`). Elle utilise le build HCE tant que
  l'analyse tourne sur un fournisseur distant, et termine un coup sur le build qui l'a commencé ;
- `requestMove` ne rejette jamais : il se résout sur un coup vide quand la recherche est annulée,
  et sur le coup de l'évaluateur de repli quand le worker échoue, expire ou ne charge pas ;
- `?debugUci=1` (builds de développement) enregistre le trafic des deux via `uci-debug-log.ts`.

Couvert par `opponent-engine.test.ts`.

## 2. La façade TypeScript

`src/modules/engine/engine-service.ts` est la façade d'analyse : réglages, identité de requête et
attribution par FEN, assemblage des évaluations UCI, anti-rebond, cache des résultats terminés,
statut, écouteurs, repli local. Elle délègue les sous-responsabilités extraites à des modules
dédiés, sans changer le contrat public.

À côté d'elle :

| Fichier | Rôle |
|---|---|
| `engine-service.ts` | façade d'analyse : coordination, API publique, publication et arbitrage des requêtes ; transitions de réglages dans `settings-transition.ts`, échec de moteur dans `worker-failure.ts`, choix du lanceur d'analyse dans `evaluation-runners.ts` (issue #347, lot 8) |
| `completed-analysis-cache.ts` | mémoire des analyses terminées de la façade : admission à capacité fixe, oubli au changement de réglages |
| `engine-listeners.ts` | registres d'écouteurs de la façade : abonnement avec rejeu de la valeur courante, notification synchrone |
| `uci-commands.ts` | construction pure des commandes `setoption` et `go` à partir des réglages |
| `apply-uci-line.ts` | dispatch d'une ligne UCI `info`/`bestmove` vers l'état qu'elle décrit |
| `evaluation-runners.ts` | exécution d'une requête d'analyse : worker local, fournisseur distant, repli local, choix du lanceur selon les réglages |
| `settings-transition.ts` | mise à jour des réglages et transition vers le moteur nommé, notification et réanalyse |
| `worker-failure.ts` | récupération après échec d'un moteur local : repli et rejeu de la position possédée |
| `engine-switch.ts` | machine d'état du basculement de moteur local : état observable, annulation, conservation du moteur précédent en cas d'échec |
| `uci-search-tracker.ts` | corrélation des recherches UCI pour le journal de debug : contexte actif, file locale par moteur, attribution des réponses `bestmove` |
| `opponent-engine.ts` | runtime du moteur adverse : cycle de vie du worker, recherche, choix de coup, repli |
| `opponent-engine.shared.ts` | types, constantes, helpers purs et `opponentResourcesFrom` partagés par le moteur adverse |
| `parser.ts` | décodage UCI, plus le réexport de compatibilité pour ChessDB |
| `uci-evaluation.ts` | assemblage MultiPV partagé |
| `settings.ts` | schéma Zod des réglages |
| `providers/` | contrat `AnalysisProvider`, GET ChessDB, POST Custom API, analyse des réponses, contrôles d'URL à chaque sortie réseau, `AbortController` par fournisseur |
| `local-worker-provider.ts` | réserve de workers HCE/NNUE, poignée de main et disponibilité, file à une seule recherche, propriété de `stop`/`bestmove`, erreurs et terminaison ; il transmet à la façade les lignes UCI autorisées et les événements de cycle de vie |

Les listes d'URL autorisées ne sortent jamais de `safe-url.ts`.

Les fournisseurs distants renvoient `Promise<EngineEvaluation>` et émettent des rapports notés via
`onProgress` avant la fin ; la façade seule publie vers les écouteurs et admet un résultat final dans
son cache. `stop()` appelle le `cancel()` du fournisseur actif. Une réponse tardive doit passer à la
fois le contrôle d'identifiant de requête et celui de FEN (y compris les reprises sur la même FEN et
les bascules) ; un `fetch` ou un corps de promesse annulé ne doit ni publier, ni basculer en local,
ni remplir le cache. Une position inconnue de ChessDB et une panne réseau ou d'URL utilisent un
substitut local non mis en cache ; une réponse Custom API invalide au schéma ou vide reste un
non-résultat. Les écouteurs de meilleur coup et le MultiPV progressif sont conservés. Couvert par
`engine-providers.test.ts`. La planification des workers locaux et le routage des sorties
appartiennent à `LocalWorkerProvider` ; la façade interprète les lignes notées et, seule, publie ou
met en cache.

## 3. Le processus UCI réel

`public/engine/engine-worker.js`, en JavaScript simple, chargé par
`new Worker('/engine/engine-worker.js?engine=hce|nnue')`. Il n'est ni porté en TypeScript ni
« corrigé » : l'adaptation se fait du côté typé.

## 4. Dégradation : jamais de plantage

L'échec d'un worker d'analyse actif bascule sur `fallback-evaluator.ts`, signale `ready` et relance
une analyse courante non arrêtée. Un worker en échec ne peut plus acquitter `stop` : il est mis au
repli, sa file est libérée et ses messages tardifs ignorés. S'il s'agissait d'une recherche plus
ancienne après une bascule de moteur, le worker sain sélectionné n'est **pas** désactivé.
`opponentEngine` a son propre repli. Couvert par `local-worker-contract.test.ts` et
`opponent-engine.test.ts`.

## 5. Les quatre modes d'analyse

`fairy-hce` (1,6 Mo), `fairy-nnue` (\~13 Mo, chargé à la demande), `chessdb` (API publique) et
`custom-api` (`POST /evaluate`). Tous les réglages passent par `EngineSettingsSchema` avant usage ;
aucune borne n'est élargie sans test.

## 6. Limites mobiles

Elles sont résolues dans `settings.ts`, pas dans un rendu : au plus quatre threads (en réservant un
cœur déclaré quand c'est possible) et 256 Mio de table de hachage **par instance**, et non un budget
mémoire total. Un iPad peut s'annoncer comme `Macintosh` ; cette identité avec plus d'un point de
contact reçoit aussi les limites mobiles. Les Macs ordinaires et les bureaux Windows tactiles ne sont
pas bridés. `engine-resources.test.ts` couvre la détection et les bornes effectives ; la validation
mémoire sur appareil réel reste nécessaire. Le serveur de développement et l'aperçu Vite conservent
les hôtes locaux acceptés par défaut de Vite et les en-têtes COOP/COEP. Un nom supplémentaire
appartenant à un bac à sable ou à un réseau local doit être déclaré explicitement par
`DEV_ALLOWED_HOSTS` ou `PREVIEW_ALLOWED_HOSTS` ; l'isolation d'origine ne se désactive pas pour
faire passer un test de navigateur.

## 7. Une évaluation appartient à la position nommée par son champ `fen`

Et non à ce qui est affiché quand elle arrive. La sortie UCI ne porte aucun identifiant de position
et un worker continue de parler jusqu'à avoir traité `stop` : `LocalWorkerProvider` marque donc
l'ancienne recherche comme remplacée et `EngineService` écarte le reste de sa sortie ;
`useEngineAnalysis` stocke les évaluations indexées par FEN (ses `evalCache` / `evalHistory` par ply
sont des vues dérivées). Un résultat de moteur ne s'indexe jamais par le ply affiché. Couvert par
`engine-evaluation-attribution.test.tsx`.

## 8. Une recherche ne part qu'après le silence

Une recherche n'est confiée au moteur qu'après `EVALUATION_DEBOUNCE_MS` sans nouvel appel à
`evaluate()` (documenté à côté de la constante dans `engine-service.ts`) ; une position quittée plus
tôt n'est jamais cherchée et n'a pas d'évaluation.

## 9. Une seule recherche de worker à la fois

Chaque instance attend le `bestmove` de la précédente avant d'envoyer le `go` suivant (ou met au
repli un worker en échec et libère sa file). Le worker qui a reçu un `go` reste donc écouté, et c'est
à lui qu'on envoie `stop`, jusqu'à ce `bestmove` — même après que l'utilisateur a choisi un autre
moteur ou activé le repli (`search.engine` contre `selectedEngine` dans `LocalWorkerProvider`). Un
`bestmove` venu du worker nouvellement sélectionné mais non propriétaire ne doit pas libérer
l'ancienne place de recherche : router la sortie ou `stop` d'après le moteur actif bloque toutes les
recherches suivantes. Couvert par `engine-switch.test.ts`, `local-worker-contract.test.ts` et
`local-worker-provider.test.ts`.

## 10. L'affichage ne suit pas la profondeur pas à pas

Les règles vivent dans `analysis-display.ts` (pur, seuils documentés à côté de leurs constantes) et
sont appliquées par `useEngineAnalysis` avant qu'une évaluation ne soit stockée pour l'affichage :
la barre, le score, la flèche et le graphe obéissent donc tous aux mêmes règles, et bougent deux fois
par position — vers une première valeur fiable, puis vers la conclusion de la recherche.

- sur une position nouvellement affichée, les rapports sous `ANALYSIS_DISPLAY_MIN_DEPTH` sont retenus
  au plus `ANALYSIS_DISPLAY_MAX_WAIT_MS`, comptés depuis le premier rapport du moteur sur cette
  position (et non depuis son affichage : un moteur encore en chargement consommerait le délai avant
  de dire quoi que ce soit) ; une position quittée avant cela ne garde aucune évaluation ;
- une fois une évaluation affichée, les rapports des profondeurs suivantes sont écartés
  (`mayRefresh`) : le suivant montré est le dernier de la recherche. Deux exceptions : une valeur
  montrée sous la profondeur minimale est remplacée par le premier rapport qui l'atteint, et une
  recherche plus longue que `ANALYSIS_DISPLAY_REFRESH_MS` rafraîchit l'affichage à cet intervalle ;
- un rapport intermédiaire ne remplace jamais une évaluation plus profonde obtenue avec les mêmes
  réglages (une recherche relancée repart de la profondeur 1). Le dernier rapport d'une recherche le
  fait toujours ;
- quand une position est quittée, le dernier rapport fiable la concernant devient son évaluation.

Parce que les rapports moins profonds sont écartés, le drapeau `isSearching` d'une évaluation
stockée peut être périmé : il se lit sur `positionEvaluation` / `displayedEvaluation`, où il dit si
le moteur travaille sur la position affichée maintenant.

## 11. Une analyse terminée n'est pas recherchée deux fois

`EngineService.evaluate()` répond de façon synchrone, sans toucher au moteur, pour une position dont
l'analyse est allée jusqu'à sa propre limite de profondeur ou de temps sous les réglages courants
(`COMPLETED_ANALYSIS_CAPACITY` entrées, vidées par tout changement de réglages). Les analyses
interrompues, les résultats de l'évaluateur de repli et les substituts locaux d'un fournisseur
distant ne sont jamais mémorisés. Toute nouvelle façon de terminer ou de rediriger une recherche doit
garder cette distinction.

Ces deux règles sont couvertes par `analysis-display.test.tsx`.

## 12. La force d'un bot est un jeu de réglages de recherche

Un jeu par bot, dans `solo-game/constants.ts` (`BOT_DIFFICULTY_PRESETS` ; celui du joueur pour le bot
personnalisé) : `nodes`, `depth` et `movetimeMs` limitent la recherche et sont envoyés à chaque `go`
(le moteur s'arrête à la première limite atteinte ; `0` nœud signifie aucune limite de nœuds),
`multiPv` est le nombre de lignes rapportées, et `skillLevel` dit comment le coup est choisi parmi
elles. La limite de nœuds est celle qu'on cherche à atteindre, parce qu'elle donne la même force sur
tous les appareils.

Le choix est fait par l'application dans `opponent-level.ts` (pur, source aléatoire injectée) : avec
une seule ligne, ou au niveau 20, le coup du moteur est joué ; sinon `pickMoveForLevel` choisit parmi
les lignes de la dernière profondeur complétée en échantillonnant une **distribution de Boltzmann
propriétaire** sur leurs scores en centipions (Gumbel-max, un tirage par ligne) : un niveau plus bas
élève la température et l'écart maximal admissible, si bien que le bot se trompe plus souvent et plus
loin. Aucune valeur interne de moteur, aucune option de handicap et aucune formule dérivée du moteur
n'est utilisée : aucun moteur n'est jamais laissé affaibli. Pour rendre un bot plus fort ou plus
faible, on change ses valeurs dans `BOT_DIFFICULTY_PRESETS` ; jamais une règle de force dans la
façade ou le contrôleur, jamais une difficulté qui dépende d'une option que seul un moteur possède.
Les valeurs actuelles sont un premier réglage, pas une calibration. Couvert par
`opponent-level.test.ts`, `opponent-engine.test.ts` et `solo-game.test.ts`.

**Le rythme d'un bot est un réglage aussi** : `minMoveDelayMs`, à côté des réglages de recherche. Le
planificateur retient un coup trouvé plus tôt (`botMoveHoldMs` dans `game-mode/bot-move.ts`, pur) ;
une recherche plus longue n'est pas retardée davantage. L'attente court sur l'horloge du bot, compte
comme du temps de réflexion, et est plafonnée par le temps accordé au coup : un bot ne perd donc
jamais au temps à force d'attendre. Elle ne change jamais le coup, et le moteur de l'adversaire
n'en sait rien. Couvert par `game-flow.test.tsx` et `game-clock-integration.test.tsx`.

## 13. Rien de ce qui décide ne lit l'évaluation affichée

`displayedEvaluation`, `positionEvaluation`, `evalCache` et `evalHistory` sont ce que montrent les
indicateurs : tardifs et clairsemés à dessein, et `displayedEvaluation` peut décrire une position
antérieure. Les décisions de nulle du bot (option `getEvaluationUpTo` de `useGameModeController`) et
la revue de partie (option `getEvaluations` de `useGameReviewSession`) lisent le dernier rapport
fiable du moteur par position (`isReliable` : conclu, ou depuis la profondeur minimale), tenu à
l'écart de l'affichage par `useEngineAnalysis` (`getReliableEvaluationUpTo`,
`getReliableEvaluations`). Le bot reçoit la dernière position de la partie, pas celle qu'on regarde.

## 14. L'avis du moteur ne s'affiche que sans joueur humain, ou sur demande

Il existe quatre aides (`ANALYSIS_AIDS`) : la barre d'évaluation, la flèche du meilleur coup, le
graphe d'évaluation et le bandeau du moteur (`EngineBanner` : score, profondeur, statut, lignes).
`aidsShownInMode(gameMode, labSwitches)` (`game-mode/analysis-aids.ts`, pur) est le seul endroit qui
dise lesquelles un écran montre : les quatre en `analysis` ; barre, flèche et graphe en `botVsBot` ;
aucune en `humanVsBot` et `humanVsHumanLocal` ; en `lab`, celles que le joueur a allumées dans
`LabAnalysisPanel` (toutes éteintes au démarrage ; les interrupteurs vivent dans `App.tsx` pour la
session et ne sont pas stockés). Tout nouvel élément qui dit qui gagne ou quel coup jouer doit être
filtré de la même façon, et avoir son interrupteur. Le bandeau décrit le moteur d'analyse, jamais
l'adversaire.

Masquer est une décision d'affichage seulement : `useEngineAnalysis` évalue la position affichée dans
tous les modes, y compris pendant que le bot choisit son coup, parce que la revue de partie et les
décisions de nulle du bot lisent les rapports du moteur (§13).
