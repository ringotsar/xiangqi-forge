# Documentation — Xiangqi Forge

Organisation du dossier `docs/` :

```text
docs/
├── README.md
├── architecture/       # Documentation de l'architecture en place
├── analyses/           # Analyses techniques et audits ponctuels
├── design/             # Charte graphique et design system
├── roadmap/
│   ├── current/        # Feuille de route active (prioritaire)
│   ├── deferred/       # Chantiers ajournés (après la feuille de route active)
│   └── archive/        # Anciens plans remplacés (conservés pour l'historique)
└── test-plans/         # Plans et protocoles de test
```

*(Les règles de travail pour modifier le code vivent à la racine dans [`AGENTS.md`](../AGENTS.md),
et la présentation utilisateur dans [`README.md`](../README.md).)*

---

## Architecture (`architecture/`)

| Document | Contenu |
|---|---|
| [`ci-cd-architecture.md`](./architecture/ci-cd-architecture.md) | Architecture, orchestration par paliers et contrôles de sécurité du pipeline GitHub Actions |
| [`provenance.md`](./architecture/provenance.md) | Règle de provenance du code et des données embarquées, modèle de fiche, inventaire et cas de réécriture *clean-room* (`C-00`) |
| [`sonarcloud-automatic-analysis.md`](./architecture/sonarcloud-automatic-analysis.md) | Mode d'emploi SonarCloud en analyse automatique : activation, portée à reporter, décision sur la couverture, vérifications et alternative `.sonarcloud.properties` |

## Analyses techniques (`analyses/`)

| Document | Contenu |
|---|---|
| [`ci-cd-e2e-analysis.md`](./analyses/ci-cd-e2e-analysis.md) | Durée mesurée des contrôles, bilan des E2E et améliorations prioritaires : protection de `main`, vérification du déploiement, caches et fiabilité des tests |
| [`mobile-web-ux-remediation-strategy.md`](./analyses/mobile-web-ux-remediation-strategy.md) | Cadrage UX & ordonnancement (`D11`, retours Galaxy S26) : architecture sans scroll `home` → `setup` (sans échiquier) → `board` (`100dvh` style *Xiangqi One*) et découpage `W-15`–`W-18` avant `W-13`, `G0-Android` et `C-03+` |
| [`memoire-moteurs-wasm.md`](./analyses/memoire-moteurs-wasm.md) | Relevé de mémoire d'un onglet (~600 Mio) : réserve de 128 Mio par instance WASM, pool HCE/NNUE, worker de l'adversaire, reconstruction chiffrée, points anormaux et correctifs classés |
| [`pool-workers-concurrence.md`](./analyses/pool-workers-concurrence.md) | Pourquoi la réserve de workers existe et quels défauts de concurrence l'ont façonnée : worker détruit à chaque bascule, sorties attribuées à la mauvaise position, `stop` acquitté par le mauvais worker, file bloquée par une panne, avec les commits et les tests qui les figent |
| [`revue-evaluations-en-direct.md`](./analyses/revue-evaluations-en-direct.md) | Ce que devient la revue de partie si le moteur d'analyse est éteint : repli sur un évaluateur de matériel, coups classés « meilleur », précisions proches de 100 %, sacrifices pris pour des gaffes ; appui de la décision `D22` |
| [`reorganisation-parametres.md`](./analyses/reorganisation-parametres.md) | Inventaire et proposition UX : portée des réglages, accès rapides par mode et adaptation desktop/mobile |
| [`revue-post-partie-moteur.md`](./analyses/revue-post-partie-moteur.md) | Revue post-partie contre un bot : approches concurrentes (PyChess, xiangqi.com, Xiangqi One, Xiangqiful, Sachess…), Option A (pendant) vs B (one-shot après) côté client, durée et facteurs d'une analyse WASM (Pikafish/Fairy-Stockfish), réconciliation du < 10 s de Xiangqi One et conception d'une barre de progression cohérente |

## Design (`design/`)

| Document | Contenu |
|---|---|
| [`design-system.md`](./design/design-system.md) | Charte graphique et design system : identité visuelle, logotype, palette de couleurs, typographie, motifs *Shan Shui*, hiérarchie des composants et gouvernance |

## Feuilles de route (`roadmap/`)

### Actuelle (`roadmap/current/`)

| Document | Contenu |
|---|---|
| [`multi-platform-roadmap.md`](./roadmap/current/multi-platform-roadmap.md) | Plan unique de référence : web responsive (Desktop, Chrome Android, Safari iOS) et applications natives (Android prioritaire, iOS optionnel) |
| [`plan-workers-moteur.md`](./roadmap/current/plan-workers-moteur.md) | Plan du cycle de vie des moteurs : lots 1 à 4 livrés, lot 5 partiel (répétition triple et perte pour échec perpétuel, sans détection de la poursuite perpétuelle) ; profils WXF/CXA proposés, valeurs non décidées ; lot 6 complémentaire livré ; distingue l'arbitrage TypeScript de l'historique UCI prévu par `C-06` |
| [`refonte-parametres.md`](./roadmap/current/refonte-parametres.md) | Plan ordonné de la refonte des paramètres et conditions de reprise du chantier responsive |

### Ajournée (`roadmap/deferred/`)

| Document | Contenu |
|---|---|
| [`architecture-improvement-plans.md`](./roadmap/deferred/architecture-improvement-plans.md) | Backlog des chantiers d'amélioration de l'architecture (points livrés consignés, points restants ajournés ou repris par la roadmap actuelle) |
| [`board-theme-ideas.md`](./roadmap/deferred/board-theme-ideas.md) | Idées de thèmes visuels à développer pour le plateau, dont des inspirations heroic fantasy, jeux vidéo, pixel art et cyberpunk |
| [`automatic-content-generation.md`](./roadmap/deferred/automatic-content-generation.md) | Génération automatique de problèmes validés et de parties en lots par des IA jouant l'une contre l'autre |
| [`pattern-detection-design.md`](./roadmap/deferred/pattern-detection-design.md) | Note de conception pour la recherche de motifs tactiques, d'ouverture et de finale (garde-fous anti-dette déjà intégrés à la roadmap actuelle) |
| [`pre-publication-checklist.md`](./roadmap/deferred/pre-publication-checklist.md) | Check-list de mise en ligne publique : SEO, mentions légales et RGPD, licences, en-têtes de sécurité, performance, exploitation, accessibilité |
| [`server-features-and-accounts.md`](./roadmap/deferred/server-features-and-accounts.md) | Cadrage des fonctionnalités serveur futures : comptes (éventuellement obligatoires), fonctions payantes, bases de données utilisateur et de problèmes, garde-fous de conception |

### Archivée (`roadmap/archive/`)

Voir [`roadmap/archive/README.md`](./roadmap/archive/README.md) pour les documents de travail remplacés par
[`multi-platform-roadmap.md`](./roadmap/current/multi-platform-roadmap.md).

## Plans de test (`test-plans/`)

| Document | Contenu |
|---|---|
| [`mobile-test-plan.md`](./test-plans/mobile-test-plan.md) | Point d’entrée commun : choix du plan, versions plan/build/campagne, matrice, données publiques et diagnostics, historique du plan combiné |
| [`web-android-test-plan.md`](./test-plans/web-android-test-plan.md) | Plan exécutable Web Android / Chrome : gestes et navigation Android, clavier, moteur, cas P0/P1, critères de sortie et journal par build |
| [`web-safari-test-plan.md`](./test-plans/web-safari-test-plan.md) | Plan exécutable Web Safari / iPhone et iPad : safe areas, clavier/zoom, audio interrompu, mémoire, cas P0/P1, critères de sortie et journal par build |
| [`g0-prevalidation-report.md`](./test-plans/g0-prevalidation-report.md) | Relevé de préparation G0 : installation figée, contrôles statiques/unitaires, E2E locaux et limites ; ni backlog parallèle ni acceptation physique |
