# Revue post-partie par le moteur — approches concurrentes et dimensionnement client WASM

**Analyse du 23 novembre 2026**, sur la branche de travail `arena/edab3e0e-xiangqi-forge`
(détachée de `main` au commit `c2bc66a81`). Aucun changement de code livré par ce document ;
les durées de la section 5 sont des **ordres de grandeur dérivés de benchmarks publics d'engines WASM
(Stockfish / Pikafish / Fairy-Stockfish)** et non une mesure sur l'appareil de l'utilisateur.
Le contexte Xiangqi Forge (section 4) s'appuie sur
[`docs/explanation/memoire-moteurs-wasm.md`](./memoire-moteurs-wasm.md).

## Recommandation (résumé)

Pour une revue de partie contre un bot, privilégier **l'Option B (one-shot client après la partie)**
comme moteur de gradation complet, éventuellement doublée d'une **éval live légère pendant le jeu
(Option A)**. Les deux réutilisent l'infrastructure WASM déjà présente dans le dépôt
(instance d'analyse + instance adverse du bot). L'Option A « serveur qui analyse chaque coup en temps
réel pendant la partie » n'est adoptée par aucun concurrent : elle paie la mémoire/CPU sans utilisateur
à la fin. Pour que la revue soit rapide *et* honnête visuellement, activer/documenter le multithreading
WASM (en-têtes COOP/COEP déjà présents), exposer des **presets de budget** (rapide / normal / profond),
**mettre en cache par position**, et afficher une **barre = positions analysées / nombre total de
demi-coups**, alimentée depuis un Web Worker avec un budget de calcul *fixe par position*.

## 1. Cadrage du dilemme (100 % client)

L'analyse d'une partie contre un bot peut être déclenchée côté client de deux façons :

- **Option A — analyse pendant la partie.** Le moteur (WASM / natif) tourne sur l'appareil pendant
  que l'utilisateur joue. À la fin, le graphe d'évaluation est déjà prêt (et on obtient en bonus une
  barre d'éval live pendant le jeu). Coût : CPU / RAM / batterie client pendant la partie.
- **Option B — one-shot après la partie.** À la fin, on lance le moteur une fois sur l'appareil, qui
  passe la partie en revue. Coût : un temps d'attente à la fin (quelques secondes à ~1 min), zéro
  overhead pendant le jeu ; souvent mis en cache pour les vues suivantes.

L'alternative « serveur qui analyse chaque coup en temps réel pendant la partie » n'est pas retenue
ici : c'est la plus coûteuse et la moins utile (on n'affiche jamais l'analyse avant la fin).

## 2. État des lieux des concurrents

| Concurrent | Pendant la partie (A) | Après, one-shot (B) | Où ça calcule | Preuve |
|---|---|---|---|---|
| **PyChess** | — | ✅ (async) + analyse locale WASM en option | Serveur (+ local WASM) | worker serveur évalue chaque ply, stocke en JSON [1](https://github.com/fulstaph/pychess/issues/19) ; « *Postgame analysis done on server* » [2](https://www.reddit.com/r/xiangqi/comments/pkl9ya/pychess_play_xiangqi_and_variants_online/) |
| **xiangqi.com** | — | ✅ (bouton « Review ») | Serveur | « *Our server generates in-depth statistics* » [3](https://www.xiangqi.com/help/analysis) ; courbe de tendance, précision, blunders [4](https://www.xiangqi.com/releases) |
| **Xiangqi One** | ✅ live Pikafish navigateur | ✅ Review (serveur, compte) | Client (live) + Serveur (grading) | « *Pikafish runs on every game you play — in your browser* » [5](https://xiangqi.one/) ; analysis board « *engine starts with your first move* » [6](https://xiangqi.one/analysis) ; Review « *runs on our servers and needs a free account* » [6](https://xiangqi.one/analysis) |
| **elephantchess.io** | — | ✅ (analysis board) | vraisemblablement serveur + local WASM | clone lichess-like (elo, bots, puzzles, analysis board) [7](https://www.reddit.com/r/xiangqi/comments/19bw2tn/is_there_an_online_xiangqi_site_like_chesscom_or/) [8](https://ko-fi.com/elephantchess) |
| **天天象棋 (Tencent)** | — | ✅ sur l'appareil, calcul synchrone + cache | Client (device) | la courbe « court » gauche→droite au clic, instantané ensuite ; moteur côté client [9](https://juejin.cn/post/7695473352828665896) |
| **Xiangqiful** | — | ✅ Pikafish *on-device* note chaque coup | Client (app) | « *After every game Pikafish reviews every move on your device* » [10](https://lagerland-apps.github.io/apps/xiangqiful/) |
| **Sachess** | — | ✅ blunder check rejoue la partie pas à pas | Client (WASM) | « *full-game blunder check… replays the move sequence step by step* » [11](https://sachess.com/xiangqi-ai-analysis/) |
| **Chinese Chess Party** | ✅ « *Real-time analysis … when you play offline games* » | — | Client | fiche produit [12](https://m.taptap.io/app/chinese-chess-party-xiangqi-306068) |

*Réserve de lecture : pour Xiangqi One et 天天象棋, le mécanisme interne est déduit de leur aide /
marketing / analyses tierces (ces produits ne sont pas open source). PyChess et les projets
Stockfish/Pikafish cités en section 5 le sont.*

## 3. Synthèse : qui fait quoi, côté client

- **Option A (pendant la partie, client)** : surtout **Xiangqi One** (board live Pikafish navigateur)
  et **Chinese Chess Party** (analyse temps réel hors-ligne). Le bénéfice réel n'est pas tant
  « affichage instantané à la fin » que la **barre d'éval live pendant le jeu**.
- **Option B (one-shot après, client)** : pattern dominant pour le *grading complet* (précision,
  blunders par coup) — **天天象棋** (sur l'appareil + cache), **Xiangqiful**, **Sachess**, PyChess
  local. On accepte un court délai à la fin, compensé par le cache.
- **Pattern hybride le plus répandu** : éval live légère pendant le jeu (A, client) + revue complète
  one-shot après (B, client ou serveur).
- **Personne** ne fait « serveur analyse chaque coup en temps réel pendant la partie ».

## 4. Cas Xiangqi Forge (ancrage dépôt)

Le dépôt dispose **déjà** d'une chaîne d'analyse moteur côté client, documentée dans
[`memoire-moteurs-wasm.md`](./memoire-moteurs-wasm.md) :

- Moteurs **Fairy-Stockfish WASM** (builds HCE et NNUE), compilés Emscripten avec mémoire partagée
  (`SharedArrayBuffer`, activé par les en-têtes COOP/COEP de [`public/_headers`](../../public/_headers)).
- Une **instance d'analyse** (`LocalWorkerProvider`, `engine-service.ts`) et une **instance adverse**
  pour les parties contre le bot (`OpponentEngine`), chacune réservant **128 Mio** à l'instanciation
  + `Hash` (64 Mio par défaut) [13](./memoire-moteurs-wasm.md).
- Réglages par défaut : `engineMode: 'fairy-stockfish-hce'`, `threads: 2`, `hashSizeMb: 64`
  [13](./memoire-moteurs-wasm.md).

Conséquence pour le dilemme : le choix A/B ne porte **pas** sur l'installation d'un moteur, mais sur
le **moment d'activation** de l'instance d'analyse déjà présente :

- **Option A** = activer l'instance d'analyse *pendant* la partie (en plus du moteur adverse déjà
  vivant pour le bot). Coût mémoire additionnel réel : une 2ᵉ instance ~192 Mio (128 + 64) au repos,
  à superposer aux ~384 Mio d'une partie contre le bot [13](./memoire-moteurs-wasm.md).
- **Option B** = lancer l'instance d'analyse en **one-shot à la fin** (l'instance adverse du bot est
  alors en fin de vie ou déjà libérée). Coût concentré dans la fenêtre de revue.

*Note de transferabilité* : Fairy-Stockfish (utilisé ici) et Pikafish (cité par les concurrents) sont
tous deux des forks de Stockfish adaptés au xiangqi, avec la même architecture NNUE. Les ordres de
grandeur de durée de la section 5 s'appliquent donc au moteur déjà embarqué par Xiangqi Forge.

## 5. Durée typique d'une analyse complète côté client (WASM)

Pour une partie xiangqi typique de **~60–100 demi-coups**, le temps total est grossièrement :

| Configuration | Par position | Partie ~60 plies | Partie ~100 plies |
|---|---:|---:|---:|
| **Multithread** (COOP/COEP, desktop), profondeur 16–18, 1 PV, ~0,3–0,5 s | 0,3–0,5 s | **20–40 s** | **30–70 s** |
| **Multithread**, MultiPV 3, profondeur ~20, « normal » | ~1 s | **1–2 min** | **2–3 min** |
| **Single-thread** (fallback sans isolation), profondeur 16–18 | 1–3 s | **1–3 min** | **3–5 min+** |
| **Deep** (profondeur 25–30, MultiPV 3) | 2–5 s | **3–8 min** | **5–15 min** |

**Points de référence concrets** (engines WASM comparables) :

- Stockfish 19, profondeur 16, **MultiPV 3**, 58 demi-coups → **16,67 s au total (0,29 s/coup)** sur
  machine multithreadée [14](https://github.com/rogeralukka/ALL-CHESS/pull/6).
- Build single-thread « lite » : profondeur 16–18 en **~1 s** depuis la position de départ [15](https://github.com/dnafication/webmcp-chess/pull/4),
  mais « *Long PGNs can take several minutes or longer* » en single-thread [16](https://github.com/marklouielibre/chess-reviewer).
- Build multithread (8 threads, isolation activée) : profondeur 18 en **~1 s** [17](https://github.com/OxideOps/chess/pull/34).
- Passage de 16 Mio à 64 Mio de hash a **divisé le temps par deux** (1 s → 0,5 s) [18](https://github.com/aGautrain/chess-trainer/pull/26).
- Reviews xiangqi courantes : Pikafish à **1 M de nœuds/position** [19](https://github.com/brianhliou/mistboard/issues/511).

**Facteurs, par ordre d'impact :**

1. **Budget par position (levier dominant).** Temps par coup (0,3 s / 1 s / 3 s), profondeur (16 / 20 /
   30) ou nombre de nœuds (ex. 1 M/position). Avec un budget en nœuds, le total = `plies ×
   temps-pour-N-nœuds-sur-cet-appareil`, donc prévisible.
2. **Single- vs multi-thread WASM (plus gros écart).** Le multithread exige `SharedArrayBuffer` +
   isolation cross-origin (`COOP: same-origin` / `COEP: require-corp`). Sans ces en-têtes →
   single-thread → ×3 à ×5 de temps [16](https://github.com/marklouielibre/chess-reviewer). Xiangqi Forge
   les possède déjà (`public/_headers`).
3. **MultiPV.** Calculer les 3 meilleures lignes plutôt qu'une seule ajoute ~1,5–2× à temps égal [20](https://hiarcs.net/forums/viewtopic.php?t=14244).
4. **Hash.** 16 → 64 Mio peut diviser le temps par deux [18](https://github.com/aGautrain/chess-trainer/pull/26).
5. **Longueur de la partie** — multiplicateur linéaire.
6. **CPU de l'appareil** — mobile ≈ ×2–5 vs desktop.
7. **Taille du réseau NNUE** — Pikafish embarque un réseau de ~53 Mio [10](https://lagerland-apps.github.io/apps/xiangqiful/)
   (Stockfish 19 full ≈ 94 Mio WASM [16](https://github.com/marklouielibre/chess-reviewer)) : gros
   téléchargement + coût mémoire par nœud.
8. **Complexité de la position** — rendements décroissants au-delà de la profondeur ~20 ; les positions
   critiques mettent plus longtemps à stabiliser que les positions calmes.

À noter : le WASM tourne en moyenne **~1,45–1,55× plus lent que le natif** (et davantage si
SIMD/threads désactivés) [21](https://www.usenix.org/system/files/atc19-jangda.pdf) [22](https://arxiv.org/pdf/1901.09056).
Une analyse client sera donc toujours plus lente que la même sur serveur.

## 6. Réconciliation : pourquoi Xiangqi One finit en < 10 s

Ce que l'utilisateur a mesuré n'est **pas** de l'analyse WASM côté client — c'est la **Review côté
serveur** de Xiangqi One. Leur doc le dit : « *The review runs on our servers and needs a free account ;
the analysis board does not* » [6](https://xiangqi.one/analysis). Cette Review est calculée sur leurs
serveurs (hardware fort, nombreux threads) → < 10 s, **indépendant de l'appareil**. C'est une
architecture serveur, pas le Option B client.

Sur Xiangqi One il y a donc **deux mécanismes** :
- **Review fin de partie** = serveur → c'est ce qui a été chronométré (< 10 s).
- **Analysis board** = WASM navigateur, qui calcule **en direct pendant le jeu** (Option A) ; à la fin
  il n'y a plus rien à calculer.

Pour obtenir **< 10 s en client WASM** (Option B), c'est possible mais avec un **budget léger** —
environ 0,1–0,15 s/coup (ou profondeur ~12–14, 1 PV) sur machine correcte → 60 plies ≈ 6–9 s. Le coût :
analyse plus superficielle. Référence : 0,29 s/coup à profondeur 16 MultiPV 3 = 16,7 s pour 58 plies
[14](https://github.com/rogeralukka/ALL-CHESS/pull/6). Conclusion : < 10 s en client = preset « rapide ».

## 7. Barre de progression cohérente (Option B)

**Oui, c'est faisable et recommandé.** Le travail est une liste connue à l'avance de positions à
analyser (une par demi-coup). L'avancement réel = `positions terminées / nombre total` — exact par
construction. Écueils et bonnes pratiques :

1. **Budget de calcul fixe par position = clé de la cohérence.** Préférer un budget en **nœuds**
   (ex. 1 M nœuds/position, comme les reviews xiangqi [19](https://github.com/brianhliou/mistboard/issues/511))
   ou en **movetime** court, plutôt qu'en *profondeur*. À profondeur fixe, le temps par position varie
   énormément (tactique vs calme) → la barre « stalle » puis saute. À nœuds/movetime fixe, chaque
   position coûte ~le même temps → progression linéaire et honnête.
2. **Unité de la barre = positions complétées / total**, pas la profondeur interne. La barre solide
   avance d'un cran par position finie.
3. **Statut transitoire par-dessus** : utiliser les messages UCI `info` (`depth`, `nodes`, `score`,
   `pv`) pour afficher « Coup X/Y · profondeur Z » pendant qu'une position tourne — mais garder la
   barre principale sur le comptage de positions (l'info `depth` peut être non monotone).
4. **ETA** : mesurer le temps réel des ~3 premières positions, moyenne glissante, projection sur le
   reste.
5. **Web Worker** : lancer le moteur dans un Worker, pas sur le thread UI — sinon le calcul gèle
   l'affichage et la barre ne s'anime plus.
6. **Single-thread WASM** : il peut ignorer `stop` après un délai [15](https://github.com/dnafication/webmcp-chess/pull/4)
   → préférer une limite en profondeur ou nœuds plutôt qu'un `maxTime` mou.

**Bilan** : l'Option B est le cas **idéal pour la progression**, car à la fin de la partie on connaît le
dénominateur (nombre de plies) → barre réellement significative, contrairement à une analyse en flux
pendant la partie.

## 8. Recommandation opérationnelle pour Xiangqi Forge

- **Architecture** : revue one-shot client après la partie (Option B) comme gradation complète ;
  éval live légère pendant le jeu (Option A) en complément si désiré. Réutilise `LocalWorkerProvider`
  et l'instance adverse déjà présentes.
- **Multithreading** : conserver/activer le WASM multithread via COOP/COEP (`public/_headers` existe
  déjà). C'est ce qui fait passer une review de « plusieurs minutes » à « sous une minute ».
- **Presets de budget** : exposer « rapide » (0,1–0,15 s/coup, 1 PV), « normal » (~1 s/coup, MultiPV 3),
  « profond » (profondeur 25–30) pour laisser l'utilisateur choisir vitesse vs précision.
- **Cache par position/FEN** : comme 天天象棋, la 2ᵉ revue d'une même partie est instantanée et compense
  l'attente du one-shot initial.
- **Barre de progression** : compteur de positions + Worker + ETA + budget fixe par position (nœuds ou
  movetime), conformément à la section 7.

## Sources et références

**Concurrents (sites et docs publiques)**
- [1] PyChess — architecture d'analyse serveur : <https://github.com/fulstaph/pychess/issues/19>
- [2] PyChess — annonce (analyse post-partie serveur + analyse locale) : <https://www.reddit.com/r/xiangqi/comments/pkl9ya/pychess_play_xiangqi_and_variants_online/>
- [3] xiangqi.com — Analysis Board : <https://www.xiangqi.com/help/analysis>
- [4] xiangqi.com — Release notes (Game Review, précision) : <https://www.xiangqi.com/releases>
- [5] Xiangqi One — accueil (Pikafish dans le navigateur) : <https://xiangqi.one/>
- [6] Xiangqi One — Analysis board (live + Review serveur) : <https://xiangqi.one/analysis>
- [7] elephantchess.io — discussion (clone lichess-like) : <https://www.reddit.com/r/xiangqi/comments/19bw2tn/is_there_an_online_xiangqi_site_like_chesscom_or/>
- [8] elephantchess.io — présentation développeur : <https://ko-fi.com/elephantchess>
- [9] 天天象棋 — analyse de l'architecture (moteur client + cache) : <https://juejin.cn/post/7695473352828665896>
- [10] Xiangqiful — Pikafish on-device, réseau NNUE 53 Mio : <https://lagerland-apps.github.io/apps/xiangqiful/>
- [11] Sachess — analyse WASM navigateur, blunder check : <https://sachess.com/xiangqi-ai-analysis/>
- [12] Chinese Chess Party — analyse temps réel hors-ligne : <https://m.taptap.io/app/chinese-chess-party-xiangqi-306068>

**Benchmarks engines WASM (durées, §5)**
- [14] ALL-CHESS — 0,29 s/coup, profondeur 16, MultiPV 3, 58 plies, 16,67 s : <https://github.com/rogeralukka/ALL-CHESS/pull/6>
- [15] webmcp-chess — lite-single profondeur 16–18 ~1 s ; `stop` ignoré en single-thread : <https://github.com/dnafication/webmcp-chess/pull/4>
- [16] chess-reviewer — single-thread « plusieurs minutes » ; full NNUE ~94 Mio ; COOP/COEP requis : <https://github.com/marklouielibre/chess-reviewer>
- [17] OxideOps — multithread 8 threads profondeur 18 ~1 s : <https://github.com/OxideOps/chess/pull/34>
- [18] chess-trainer — hash 16→64 Mio divise le temps par deux : <https://github.com/aGautrain/chess-trainer/pull/26>
- [19] mistboard — Pikafish à 1 M nœuds/position (reviews xiangqi) : <https://github.com/brianhliou/mistboard/issues/511>
- [20] HIARCS — MultiPV et threads à temps de recherche fixe : <https://hiarcs.net/forums/viewtopic.php?t=14244>
- [21] Browsix/WASM vs natif — ~1,45–1,55× plus lent : <https://www.usenix.org/system/files/atc19-jangda.pdf>
- [22] « Not So Fast » — WASM 2×–3,4× plus lent selon charge : <https://arxiv.org/pdf/1901.09056>

**Références dépôt**
- [13] [`docs/explanation/memoire-moteurs-wasm.md`](./memoire-moteurs-wasm.md) — instances WASM (128 Mio chacune), COOP/COEP, `LocalWorkerProvider`, `OpponentEngine`, réglages par défaut.
