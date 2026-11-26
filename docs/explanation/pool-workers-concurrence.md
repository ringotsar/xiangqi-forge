# Pourquoi la réserve de workers existe, et quels défauts de concurrence l'ont façonnée

**Date** : 2026-11-23 · **Portée** : lecture de l'historique Git et du code livré ; aucun essai
exécuté · **État** : constat, sans recommandation

Ce document répond à une question précise : *pourquoi la réserve de workers du moteur d'analyse
garde-t-il un worker par binaire, et quels défauts de concurrence ont conduit à l'architecture
actuelle ?* Il consigne les faits, leurs sources et ce qu'aucun document n'explique. Les chiffres de
mémoire sont ceux de [`memoire-moteurs-wasm.md`](./memoire-moteurs-wasm.md) ; ils ne sont pas
recalculés ici.

## 1. Ce qui était vrai avant la réserve, et pourquoi c'était cassé

### 1.1 Un worker unique, que l'on détruisait à chaque changement de binaire

Le commit [`6643cfc4`](https://github.com/ringotsar/xiangqi-forge/commit/6643cfc4) (2026-11-08,
« major refactoring to add NNUE engine + cloud engines ») ajoute le second binaire et, avec lui,
une méthode `spawnWorker()`. Le patch montre la séquence appliquée à chaque bascule :

```ts
// 6643cfc4, engine-service.ts
if (this.worker) {
  try { this.worker.terminate(); } catch { /* ignore */ }
  this.worker = null;
}
this.worker = new Worker(`/engine/engine-worker.js?engine=${engineType}`);
```

**Détruire puis recréer le worker était la seule stratégie possible avec un seul emplacement de
worker.** Un worker ne change pas de binaire : `engine-worker.js` lit son `?engine=` à la naissance
et ne sait rien faire d'autre. Basculer HCE ↔ NNUE imposait donc de tuer la session courante —
et donc tout ce qu'elle transportait : la recherche en cours, les attentes de disponibilité, les
messages encore en vol.

### 1.2 Les défauts, tels qu'ils ont été trouvés

Les défauts ne sont pas venus d'une revue théorique : ils ont été **reproduits par des tests**, puis
corrigés dans des commits dédiés. C'est la partie vérifiable de l'histoire.

| Commit | Date | Défaut reproduit | Correction |
|---|---|---|---|
| [`a7aba562`](https://github.com/ringotsar/xiangqi-forge/commit/a7aba562) | 2026-11-11 | Les réponses UCI n'étaient rattachées à aucune recherche : rien ne distinguait une ligne `info` de la recherche courante d'une ligne tardive de la recherche précédente. Ajoute `UciSearchContext`, `activeUciSearch`, `pendingLocalSearches` par binaire, un indicateur `stopped` et un marqueur `possiblyStale` dans le journal. | Le contexte de recherche devient explicite ; le journal UCI affiche `searchId`, `responseSearch`, `stoppedSearch`. |
| [`05a75b7d`](https://github.com/ringotsar/xiangqi-forge/commit/05a75b7d) | 2026-11-12 | Les recherches partaient avant la fin de la poignée de main UCI (`uciok`, `readyok`), et un `bestmove` tardif pouvait être consommé par la requête suivante. | Attente de `uciok` avant `setoption`, de `readyok` avant `go`, sérialisation des recherches arrêtées. |
| [`a9e8bb53`](https://github.com/ringotsar/xiangqi-forge/commit/a9e8bb53) (PR #3) | 2026-11-14 | **La sortie d'une recherche remplacée était attribuée à la position affichée** : l'évaluation était recopiée sur la nouvelle position, le `bestmove` de la recherche arrêtée rangé sous la nouvelle FEN, et une ligne `info` tardive analysée contre la nouvelle FEN, ce qui **inversait le signe** du score (les scores UCI sont relatifs au camp au trait). | Les recherches remplacées sont marquées `superseded`, leur sortie est ignorée, les évaluations sont indexées par FEN. |
| [`aba6b184`](https://github.com/ringotsar/xiangqi-forge/commit/aba6b184) (PR #3) | 2026-11-14 | **Changer de moteur pendant une recherche bloquait l'analyse** : le service envoie `stop` au worker **nouvellement sélectionné** et ignorait la sortie du worker quitté, donc le `bestmove` n'arrivait jamais; le nouveau moteur n'analysait plus rien et, en Humain contre bot, l'adversaire cessait de répondre au coup suivant. | `stop` part vers le worker **propriétaire** du `go`, qui reste écouté jusqu'à son `bestmove`. |
| [`f9fd11e9`](https://github.com/ringotsar/xiangqi-forge/commit/f9fd11e9) + [`d4d68b22`](https://github.com/ringotsar/xiangqi-forge/commit/d4d68b22) (PR #32) | 2026-11-17 | **Un worker qui échouait avant le `bestmove` devant acquitter son `stop` laissait la file bloquée pour toujours** : plus aucune recherche ne partait. | Le worker en panne est retiré, la file est libérée, et la position n'est reprise en repli que si elle est encore celle qui est demandée. |
| `1d4f3693` (PR #36) | 2026-11-17 | Un `bestmove` inattendu du worker **nouvellement sélectionné** pouvait acquitter la recherche encore détenue par l'ancien et déclencher un `go` trop tôt. | **Seul le worker qui a reçu `go` libère sa recherche.** |

Deux enseignements se répètent d'un défaut à l'autre :

1. **Un `stop` n'est jamais acquitté de façon fiable.** Le worker répond par un `bestmove` qui se
   confond avec un résultat normal, et il continue de parler en attendant. Toute la conception
   tourne autour de cette ambiguïté.
2. **Rien dans le protocole UCI ne dit à quelle position appartient une ligne.** Il faut donc tenir
   côté application le propriétaire de chaque recherche, la FEN demandée et le moment où une
   recherche remplacée a fini de parler.

## 2. Ce que la réserve a réglé, et ce qu'elle n'a pas réglé

### 2.1 La réserve naît dans `6643cfc4`, pas dans une décision documentée

Le même commit `6643cfc4` remplace le worker unique par une `Map<LocalEngineType, Worker>` avec
`switchOrSpawnWorker()` :

```ts
/** Select a worker from the pool or spawn it once if not already instantiated.
 *  Ensures at most 1 worker instance exists per engine type ('hce' and 'nnue'). */
```

Le message de commit ne dit rien de la mémoire. Le seul motif écrit figure dans l'analyse
[`memoire-moteurs-wasm.md`](./memoire-moteurs-wasm.md) §4.1, rédigée treize jours plus tard :
la réserve évite « un rechargement et un nouveau handshake UCI au retour », mais « son coût mémoire
n'a jamais été arbitré ».

**Réponse à la question posée** : la réserve n'est pas une réponse à un défaut de concurrence. Elle
naît dans le même commit que l'arrivée du second binaire, comme la façon la plus simple de ne plus
détruire une session à chaque bascule. Les défauts de concurrence, eux, ont été traités **à
l'intérieur** de cette structure, recherche par recherche, entre le 11 et le 17 novembre, puis figés
par les tests de la PR #32.

### 2.2 Ce que la réserve garantit aujourd'hui, test par test

- [`local-worker-provider.test.ts:150`](../../src/tests/local-worker-provider.test.ts) —
  « keeps one worker per build and delays the handshake of an inactive worker » : deux workers
  coexistent (`poolSize === 2`) et la poignée de main du worker inactif est différée jusqu'à sa
  sélection.
- [`local-worker-provider.test.ts:211`](../../src/tests/local-worker-provider.test.ts) — file de
  recherche unique : attendre le `bestmove` du propriétaire pendant que l'autre worker se présente,
  libérer une recherche arrêtée sans désactiver le worker sélectionné, résoudre la recherche avant
  de terminer son worker.
- [`local-worker-contract.test.ts`](../../src/tests/local-worker-contract.test.ts) — 18 scénarios :
  ordre `ready` → `uciok` → `readyok` → `position`/`go`, `stop` au propriétaire, `bestmove`
  inattendu ignoré, reprise de la même FEN seulement après acquittement, panne sans blocage,
  messages d'un worker retiré ignorés, délai d'initialisation de dix secondes.

Le contrat tenu est donc : **une recherche à la fois**, un propriétaire explicite, la sortie d'une
recherche remplacée jetée, et un worker en panne retiré sans bloquer la file. C'est ce contrat — et
non la réserve elle-même — que les évolutions envisagées doivent préserver.

### 2.3 Ce que la réserve n'a jamais garanti

- **Aucune libération.** `LocalWorkerProvider.terminate()` et `OpponentEngine.terminate()` existent
  mais n'ont **aucun appel applicatif** : seuls les tests les utilisent
  ([`engine-service.ts:978`](../../src/modules/engine/engine-service.ts) définit `terminate()`, aucun
  appelant hors `src/tests/`).
- **Aucune borne de durée de vie.** Rien n'évince un worker inactif, aucune échéance, aucun
  plafond d'instances.
- **Aucun arbitrage mémoire.** Les 128 Mio réservés par instance et jamais rendus
  ([`memoire-moteurs-wasm.md`](./memoire-moteurs-wasm.md) §2.1) n'ont jamais été mis en balance du
  gain de latence.

## 3. La conséquence de conception qui pèse sur la suite

Tous les défauts listés au §1.2 supposent un worker **vivant mais remplacé** : on lui a demandé une
recherche, on l'a quitté, et il parle encore. **Détruire le worker au bon moment supprime la classe
entière de ces défauts**, parce qu'un worker terminé n'émet plus rien.

C'est ce que fait déjà l'adversaire, et c'est un argument en faveur des options d'éviction :
`OpponentEngine.acquireSlot()` détruit le worker de l'autre binaire avant d'en créer un, et un
`bestmove` escompté d'un worker détruit n'a pas à être attendu — la recherche est résolue avant.

À l'inverse, la réserve garde vivants des workers qu'on a quittés : elle déplace le problème vers la
journalisation et le filtrage (`superseded`, `searchId`, filtrage par propriétaire). **Ce coût de
complexité est le prix actuel de la latence de bascule.**

## 4. Ce que ce document ne dit pas

- Aucune durée de chargement n'est mesurée ici. Les dix secondes du délai d'attente sont un
  plafond, pas une durée observée : elles apparaissent en `19e2aef7` à cinq secondes, passent à
  dix dans `6643cfc4`, et sont recopiées telles quelles depuis.
- Aucun essai n'a été exécuté pour cette note : elle repose sur les messages de commit, les patches
  et le code présent au commit `78f09c9`.
