# Mémoire des moteurs WASM — pourquoi un onglet atteint ~600 Mio

**Analyse du 21 novembre 2026**, sur `main` au commit `6d2e5c0`. Aucun changement de code livré par ce document. Les chiffres de la section 3 sont une **reconstruction à partir du code et des binaires**, pas un profilage : aucun navigateur n'était disponible dans l'environnement de rédaction, et aucun appareil Android/iOS physique n'a été mesuré.

## Recommandation

**Ce n'est pas une fuite mémoire, mais trois instances du moteur peuvent vivre en même temps, et chacune réserve 128 Mio de mémoire linéaire avant même d'allouer sa table de hachage.** Le coût observé est donc cohérent. Deux comportements étaient en revanche anormaux et corrigeables sans toucher aux binaires : le pool d'analyse **garde un worker par build** après un basculement HCE ↔ NNUE, et le worker de l'adversaire **n'est jamais libéré** en dehors des tests.

## 1. Relevé à l'origine de l'analyse

Capture du gestionnaire de tâches de Chromium, onglet **« Onglet : Xiangqi Forge - Analyseur de parties de Xiangqi (象棋) »** :

| Ligne du gestionnaire | Espace mémoire utilisé |
|---|---:|
| Onglet Xiangqi Forge | 598 044 Ko (≈ 584 Mio) |
| Page de cache back/forward : `https://cloudflare.com/` | 56 592 Ko |
| Onglet `xiangqi-forge/docs/roadmap/current/refonte-parametres.md` sur GitHub | 92 860 Ko |

Deux précautions de lecture :

- La ligne « cache back/forward » concerne **un autre document**, gardé vivant pour l'historique de navigation. Elle ne s'ajoute pas à l'empreinte de l'onglet applicatif et ne prouve rien sur lui.
- La colonne « Espace mémoire utilisé » est une **empreinte de processus**, pas la somme des allocations demandées par le code. Les pages Wasm réservées mais jamais touchées n'y sont pas nécessairement comptées. Les sections suivantes expliquent donc une **cause plausible**, chiffrée par le code, et non une décomposition exacte de cette ligne.

Contexte de la mesure inconnu : version du build, réglages moteur en cours (HCE ou NNUE, threads, hash) et parcours de la session (partie contre le bot ? bascule de mode ?) ne sont pas consignés dans la capture. Ces trois facteurs changent le résultat d'un facteur 3 (voir §3).

## 2. Ce que le code alloue réellement

### 2.1 Chaque instance réserve 128 Mio dès son démarrage

Les deux binaires sont compilés par Emscripten avec une mémoire **partagée** (`SharedArrayBuffer`, requis par le multithreading Wasm et permis par les en-têtes COOP/COEP de [`public/_headers`](../../public/_headers)) :

```js
// public/engine/stockfish-hce.js
var Ma = A.INITIAL_MEMORY || 134217728;                     // 128 Mio
... new WebAssembly.Memory({ initial: Ma / 65536, maximum: 32768, shared: !0 })
// public/engine/stockfish-nnue.js
var INITIAL_MEMORY = 134217728;
wasmMemory = new WebAssembly.Memory({ "initial": INITIAL_MEMORY / 65536,
                                      "maximum": 32768, "shared": true });
```

Soit **2 048 pages de 64 Kio = 128 Mio réservés à l'instanciation**, avec un plafond de 32 768 pages (2 Gio). La croissance est autorisée et utilisée pour la table de hachage : `h.grow(...)` côté HCE, `emscripten_resize_heap` côté NNUE. Une fois crue, **la mémoire linéaire Wasm ne redescend jamais** : baisser `Hash` après coup ne rend pas les pages au système.

Cette valeur de 128 Mio **n'est pas choisie par l'application** : [`scripts/fairy-stockfish/build-wasm-nnue.sh`](../../scripts/fairy-stockfish/build-wasm-nnue.sh) ne fixe ni `INITIAL_MEMORY` ni `ALLOW_MEMORY_GROWTH`, elle hérite donc des valeurs du `emscripten/Makefile` amont. Le segment `data` du binaire NNUE pèse par ailleurs **10,8 Mio** (les ~11,3 Mo du réseau `xiangqi-c07e94a5c7cb.nnue` embarqués), contre 70 Kio pour HCE.

### 2.2 Jusqu'à trois instances vivantes

| Instance | Créée par | Libérée par | Coût de base au repos |
|---|---|---|---|
| Analyse, build actif | `LocalWorkerProvider.select()` — [`local-worker-provider.ts:219`](../../src/modules/engine/providers/local-worker-provider.ts) | `terminate()` (aucun appel hors tests) | 128 Mio + `Hash` |
| Analyse, autre build | même pool, `Map` de un worker par build — [`local-worker-provider.ts:42`](../../src/modules/engine/providers/local-worker-provider.ts) | idem | 128 Mio + `Hash` |
| Adversaire (bot) | `OpponentEngine.acquireSlot()` — [`opponent-engine.ts:392`](../../src/modules/engine/opponent-engine.ts) | `terminate()`/`discardSlot()`, jamais appelés hors tests | 128 Mio + `Hash` (+ 10,8 Mio NNUE) |

Les options UCI appliquées sont, pour l'analyse, celles de [`engine-service.ts:304-310`](../../src/modules/engine/engine-service.ts) (`Threads` et `Hash` bornés sur mobile seulement) et, pour l'adversaire, celles de [`opponent-engine.ts`](../../src/modules/engine/opponent-engine.ts) reprises des réglages d'analyse ; en simulation deux bots, elles sont figées à `threads: 1, hashSizeMb: 16` ([`useBotMoveScheduler.ts:227`](../../src/modules/game-mode/useBotMoveScheduler.ts)).

S'y ajoute, pour chaque thread demandé, un **worker Emscripten supplémentaire** avec sa pile et sa vue de la mémoire partagée : `Threads 2` ne double pas la mémoire linéaire, mais ajoute un contexte JS et une pile par thread.

### 2.3 Valeurs par défaut

[`packages/core/src/engine/settings.ts:304-316`](../../packages/core/src/engine/settings.ts) : `engineMode: 'fairy-stockfish-hce'`, `threads: 2`, `hashSizeMb: 64`.

## 3. Reconstruction chiffrée

Trois scénarios, tous avec les réglages par défaut (HCE, 2 threads, 64 Mio de hash), `Hash` étant compté comme effectivement touché par la recherche :

| Scénario | Instances | Calcul | Total indicatif |
|---|---|---:|---:|
| A — une seule analyse, sans partie | 1 | 128 + 64 | ≈ 192 Mio |
| B — une partie contre le bot, sans bascule de mode | 2 | 2 × (128 + 64) | ≈ 384 Mio |
| C — partie contre le bot **après** un essai NNUE | 3 | 3 × 128 + 3 × 64 (+ 10,8 de poids NNUE) | ≈ 587 Mio |

Le scénario **C reproduit l'ordre de grandeur observé (584 Mio)**, ce qui rend le relevé cohérent avec un usage courant : essayer NNUE une fois dans les réglages, puis jouer contre le bot. Les pages de code et de données compilées, le tas React, les thèmes SVG et les polices expliquent le reste de la ligne du gestionnaire de tâches.

Une lecture « 600 Mio pour un jeu d'échecs » est donc trompeuse : l'application ne consomme pas 600 Mio de données applicatives, elle **réserve ~128 Mio par instance de moteur**, et elle en garde trois.

## 4. Points réellement anormaux

1. **Le pool d'analyse garde un worker par build.** `select()` crée le worker du build demandé sans retirer l'ancien : la `Map` conserve HCE **et** NNUE après une bascule. Le comportement est **figé par un test** — « keeps one worker per build and delays the handshake of an inactive worker », [`src/tests/local-worker-provider.test.ts:150`](../../src/tests/local-worker-provider.test.ts), qui attend `poolSize === 2`. Il a été voulu (éviter un rechargement et un nouveau handshake UCI au retour), mais son coût mémoire n'a jamais été arbitré.
2. ~~**Le worker de l'adversaire survit à la partie.**~~ **Corrigé le 2026-11-23 (lot 1 du plan).** `OpponentEngine.releaseIdle()` est appelé à chaque fin de partie (mat, abandon, nulle, revendication des 60 coups, temps écoulé), à la sortie du mode vers l'analyse, à la remise à zéro du mode et au démontage du contrôleur. `prepare()` n'est toujours pas appelé, ce qui reste une optimisation possible : le worker démarre de toute façon au premier coup.
3. **Rien n'arrête un moteur quand l'onglet passe en arrière-plan.** Seuls l'audio et l'horloge écoutent `visibilitychange` ; l'analyse s'arrête uniquement quand l'écran quitté n'est plus `board` (`shouldRunEngineOnScreen`, [`useEngineAnalysis.ts:312`](../../src/modules/engine/useEngineAnalysis.ts)). Un onglet d'arrière-plan conserve ses trois instances.
4. **La modale de réglages ignore les limites mobiles qu'elle documente.** `maxThreads = navigator.hardwareConcurrency` ([`EngineSettingsModal.tsx:153-158`](../../src/modules/board-ui/EngineSettingsModal.tsx)) n'applique pas `detectEngineResourceLimits()` : sur un téléphone, l'utilisateur peut choisir 8 threads et 1024 Mio, puis le calcul réel est silencieusement ramené à `min(4, cœurs-1)` threads et 256 Mio. L'écart est invisible ; le nombre de workers, lui, ne dépend que de `Threads`.
5. **Le plafond mobile borne le hash, pas le nombre d'instances.** `detectEngineResourceLimits()` ([`settings.ts:267-288`](../../packages/core/src/engine/settings.ts)) plafonne à 256 Mio **par instance**, ce que le [plan de test Safari](../test-plans/web-safari-test-plan.md) reprend en `M-29`. Trois instances à 256 Mio dépassent largement les cibles de la feuille de route (`< 250 Mio` en HCE sur Android, [`multi-platform-roadmap.md`](../roadmap/current/multi-platform-roadmap.md) §0.5) et exposent au Jetsam iOS.

## 5. Ce que l'utilisateur peut faire aujourd'hui

- **Hash 16 à 32 Mio** au lieu de 64, **Threads 1 à 2** : diviser le hash divise la partie qui croît avec la recherche ; baisser après coup n'annule pas la croissance déjà acquise.
- **Rester en Fairy HCE** (1,6 Mio) pour l'usage courant ; ne charger NNUE que pour une analyse qui le justifie.
- **Recharger l'onglet après une longue session contre le bot** : c'est aujourd'hui le seul moyen de rendre la mémoire de l'adversaire.

## 6. Correctifs proposés, par rapport coût/gain

| # | Correctif | Emplacement | Gain | Risque |
|---|---|---|---|---|
| 1 | Retirer le worker inactif du pool à chaque bascule de build | `LocalWorkerProvider.select()` + `terminateWorker()` existants | jusqu'à 128 Mio + hash | Réintroduit un chargement + handshake au retour sur l'autre build ; à arbitrer contre le test `local-worker-provider.test.ts:150` |
| 2 | ~~Libérer l'adversaire en fin de partie, à la sortie du mode et au démontage du planificateur~~ **Livré le 2026-11-23** | `useGameOverController`, `useMatchSetup`, `useGameModeController`, `OpponentEngine.releaseIdle()` | 128 Mio + hash | Un premier coup plus lent à la partie suivante (le worker est recréé) |
| 3 | Suspendre les moteurs quand l'onglet est masqué | `useEngineAnalysis` / service, via `visibilitychange` | recherche et croissance du hash | Ne rend pas la mémoire déjà crue ; démarrage de recherche au retour à gérer |
| 4 | Compiler avec `-sINITIAL_MEMORY=67108864` (la croissance reste active) | `scripts/fairy-stockfish/build-wasm-nnue.sh`, puis remplacement des binaires | ~64 Mio **par instance**, soit ~190 Mio sur trois | Recompilation WSL à refaire ; latence de démarrage à mesurer ; `public/engine/*` étant tiers, la valeur ne se corrige pas à la main |
| 5 | Aligner la modale sur `detectEngineResourceLimits()` | `EngineSettingsModal.tsx` | aucun gain direct | Aucun ; supprime un mensonge d'interface |
| 6 | Plafonner le nombre d'instances sur mobile (réutiliser le worker d'analyse pour l'adversaire, ou forcer HCE côté bot) | `opponent-engine.ts` / `engine-service.ts` | jusqu'à 192 Mio | Deux rôles partageraient un worker : contraire à l'invariant actuel (« les deux instances ne partagent rien ») |

Les points 1 et 2 ne touchent pas aux binaires, sont couverts par des tests de contrat existants et peuvent être livrés ensemble. Le point 4 est le seul qui réduit le plancher, mais il dépend d'une recompilation hors CI.

## 7. Protocole de vérification

Pour transformer cette reconstitution en mesure, sur un build donné et en notant version, réglages et parcours :

1. **Gestionnaire de tâches Chromium** (`⋮` → Outils supplémentaires → Gestionnaire de tâches), colonnes « Espace mémoire utilisé » et « Processus », en relevant la hiérarchie de l'onglet : un processus par worker Emscripten, plus un par thread demandé.
2. **Mesure agrégée** dans la console de l'onglet : `crossOriginIsolated` doit être `true` (COOP/COEP de `public/_headers`) puis `await performance.measureUserAgentSpecificMemory()` donne l'empreinte par isolate, ce que la colonne du gestionnaire ne sépare pas.
3. **Reproduire les trois scénarios du §3** : analyse seule ; partie contre le bot en HCE ; même partie après une bascule NNUE. L'écart entre B et C quantifie le pool ; l'écart avec A quantifie l'adversaire.
4. **Consigner aussi** les options UCI réellement envoyées (`setoption name Threads` / `Hash`), comme le demande déjà `M-29` du [plan Safari](../test-plans/web-safari-test-plan.md), et la mémoire après 30 s en arrière-plan (`M-31`).

Rien de tout cela n'est instrumenté dans l'application : il n'existe aujourd'hui ni sonde mémoire, ni journal de cycle de vie des workers côté application. Toute mesure devra passer par les outils du navigateur ou par un test E2E temporaire.

## 8. Limites de cette analyse

- Aucun profilage exécuté : pas de navigateur dans l'environnement de rédaction, donc pas de vérification de la part exacte des pages réservées dans la ligne du gestionnaire de tâches.
- Aucune mesure sur appareil réel (Chrome Android, Safari iPhone/iPad) : les seuils Jetsam et la politique de compression mémoire d'iOS ne peuvent pas être déduits de Chromium desktop.
- Les deux comportements « anormaux » du §4 sont établis par lecture du code et des tests, pas par observation du cycle de vie en session.
- Les binaires sont tiers et figés ([`AGENTS.md`](../../AGENTS.md) §4) : ce rapport ne propose aucune modification de `public/engine/*`, seulement une recompilation via `scripts/fairy-stockfish/`.
