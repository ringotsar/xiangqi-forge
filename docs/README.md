# Documentation — Xiangqi Forge

`docs/` est un dossier de travail, pas une archive. Ce document dit **quel genre de document va où**,
**qui possède chaque fait**, et **comment un document meurt**. Il tient l'index complet en fin de page.

```text
docs/
├── README.md           # Ce document : charte et index
├── glossary.md         # Glossaire trilingue chinois / anglais / français
├── architecture/       # Comment le système fonctionne aujourd'hui
├── analyses/           # Ce qu'on a mesuré, à une date donnée
├── decisions/          # Pourquoi un choix a été fait, et ce qui le rouvrirait
├── design/             # Charte graphique et design system
├── mockups/            # Références visuelles
├── roadmap/
│   ├── current/        # Plan actif
│   ├── deferred/       # Chantiers ajournés
│   └── archive/        # Plans remplacés, conservés pour l'historique
└── test-plans/         # Procédures exécutables et leurs relevés par build
```

---

## 1. Les cinq genres de document

Chaque dossier répond à **une** question. Un document qui n'entre dans aucune ligne n'est pas encore
un document : c'est une note en attente de propriétaire.

| Genre | Question à laquelle il répond | Dossier | Durée de vie |
|---|---|---|---|
| **Référence** | *Comment cette partie du système fonctionne-t-elle aujourd'hui ?* | `architecture/`, `design/`, `glossary.md` | Durable ; mise à jour dans le même changement que le code qu'elle décrit |
| **Décision** | *Pourquoi ce choix, et qu'est-ce qui le rouvrirait ?* | `decisions/` | Permanente ; une décision acceptée est remplacée, jamais réécrite |
| **Analyse** | *Qu'a-t-on mesuré, et qu'est-ce que ça montre ?* | `analyses/` | Figée à sa date ; une mesure ultérieure s'écrit dans un nouveau fichier |
| **Plan** | *Que veut-on faire, dans quel ordre ?* | `roadmap/` | Meurt : `current/` → `deferred/` ou `archive/` → hors du chemin de lecture |
| **Procédure** | *Que doit faire une personne, sur quel appareil, et qu'est-ce qui prouve que c'est fait ?* | `test-plans/` | Versionnée par build ; un relevé ne modifie jamais la procédure |

Deux conséquences, parce que les deux ont déjà été violées ici :

- **Un plan ne possède jamais un fait.** Si un savoir doit survivre au plan, il appartient à
  `architecture/` (comment ça marche aujourd'hui), `design/` (à quoi ça ressemble) ou `decisions/`
  (pourquoi ce choix). Une roadmap qui contient la seule description d'un mécanisme le condamne à
  disparaître avec elle.
- **Une analyse est datée et close.** On ne la met pas à jour : on en écrit une nouvelle, et
  l'ancienne reste comme trace de ce qu'on croyait ce jour-là. C'est pourquoi une analyse ne se
  traduit pas, ne se réécrit pas et ne se « corrige » pas après coup.

## 2. Un seul propriétaire par fait

Le même fait recopié dans deux documents diverge toujours. Chaque fait a **un** propriétaire ; les
autres documents y renvoient par un lien au lieu de le répéter.

| Fait | Propriétaire unique |
|---|---|
| Pipeline CI, jobs, caches, artefacts | [`architecture/ci-cd-architecture.md`](./architecture/ci-cd-architecture.md) |
| Environnements, domaines, secrets de déploiement | [`architecture/cloudflare-deployment.md`](./architecture/cloudflare-deployment.md) |
| Licences et provenance des composants embarqués | [`architecture/provenance.md`](./architecture/provenance.md) |
| Portée et exclusions SonarCloud | [`architecture/sonarcloud-automatic-analysis.md`](./architecture/sonarcloud-automatic-analysis.md) |
| Tokens de couleur, typographie, hiérarchie d'écran | [`design/design-system.md`](./design/design-system.md) |
| Terme chinois → équivalents anglais et français | [`glossary.md`](./glossary.md) |
| Pourquoi un choix a été fait | [`decisions/`](./decisions/README.md) |
| Identifiants de tâches (`W-`, `C-`, `P-`, `N-`, `R-`) et jalons (`G0`…) | Roadmap actuelle, et elle seule |
| Cas de test et état d'une campagne | [`test-plans/`](./test-plans/) |
| Clés et valeurs par défaut des réglages | `src/modules/preferences/registry.ts` — **jamais recopiées** dans un document |
| Nature d'un réglage : préférence portable, préférence d'appareil, paramètre de partie, état de session | [`architecture/settings-taxonomy.md`](./architecture/settings-taxonomy.md) |
| Catalogue des thèmes de plateau, de pièces et des presets | `src/modules/board-ui/themes.ts` — **jamais énuméré** dans un document |

Les deux dernières lignes sont les plus utiles : un tableau de réglages recopié dans `docs/` est faux
le jour où quelqu'un ajoute un réglage, et une liste de thèmes recopiée est fausse le thème suivant.
Un document décrit **ce que fait** un réglage et **où il vit**, pas sa valeur.

Cette règle n'est pas une intention : [`src/tests/docs-integrity.test.ts`](../src/tests/docs-integrity.test.ts)
la vérifie. Il échoue quand un badge du `README.md` contredit `package.json`, quand le README annonce
un total de thèmes ou les énumère, quand un document cite une clé `localStorage` absente du registre
ou un total de clés faux, quand un lien relatif ne résout vers aucun fichier, et quand un fichier
Markdown de `docs/` n'apparaît pas dans l'index du §5. Trois de ces règles ont été écrites après
qu'un écart réel a été trouvé : c'est le test qui a trouvé les quatre, pas la relecture.

## 3. Langue

La documentation est en **français**, langue de son lecteur. Deux exceptions : `AGENTS.md` et
`docs/decisions/`, en anglais, pour la raison donnée en §0.11 bis de ce fichier.

- **Une traduction est une décision, pas une tâche de fond.** Aucun lot de traduction n'est ouvert
  sans un second lecteur réel, et aucun ne couvre une analyse (§1).
- **Un document garde la langue dans laquelle il a été écrit.** Une roadmap promue dans
  `architecture/` garde son français.

Deux règles d'écriture s'appliquent partout :

- **Un terme chinois est glosé à sa première occurrence** dans le document : `长将` (échec
  perpétuel), puis le terme seul. Le glossaire tient la paire canonique ; une glose inventée
  localement est un défaut.
- **Une affirmation sur le code est citée, pas rappelée** (`AGENTS.md` §0.6). Quand ce dossier décrit
  du code, il nomme le module, le fichier et la règle, et il renvoie au code quand le code fait foi.

## 4. Cycle de vie d'un document

| Étape | Geste |
|---|---|
| **Naissance** | Le document entre dans le dossier de son genre (§1), et son nom apparaît dans l'index du §5 dans le même changement |
| **Vie** | Il est mis à jour avec le code qu'il décrit. Un document périmé est un défaut, pas un héritage |
| **Remplacement** | Une décision acceptée ne se réécrit pas : une nouvelle la remplace, avec `Supersedes:` |
| **Mort** | Un plan remplacé part dans `archive/` ; un document qui n'a plus de lecteur est **supprimé**, pas conservé « au cas où » |
| **Traçabilité** | Un déplacement ou une suppression laisse une ligne dans l'historique du document qui le remplace |

Un document sans lecteur identifiable est un candidat à la suppression. La question à se poser n'est
pas « peut-il encore servir ? » mais « qui l'ouvrira, et quand ? ».

## 5. Index complet

### Décisions (`decisions/`)

| Document | Contenu |
|---|---|
| [`decisions/README.md`](./decisions/README.md) | Registre unique des décisions : 26 lignes `ADR-000` à `ADR-025`, statut, date, état de la justification, gabarit de fiche, code des identifiants et table de migration depuis les anciens `D0`–`D23` |
| [`decisions/ADR-022-live-analysis-for-review.md`](./decisions/ADR-022-live-analysis-for-review.md) | Fiche complète : maintenir l'analyse en direct pour alimenter les évaluations de la revue, options écartées, condition de révision, questions laissées ouvertes |
| [`decisions/ADR-024-editorial-catalogue-localisation.md`](./decisions/ADR-024-editorial-catalogue-localisation.md) | Fiche complète : localiser les 13 parties historiques et les 6 libellés de catégorie dans les huit langues ; options écartées, condition de révision, chantier bloqué par la provenance |

### Glossaire

| Document | Contenu |
|---|---|
| [`glossary.md`](./glossary.md) | Terminologie trilingue chinois / anglais / français : règles et issues, pièces, géométrie du plateau, ouvertures et études, motifs tactiques et mats classiques, vocabulaire logiciel. Règle d'usage : un terme chinois est glosé à sa première occurrence |

### Architecture (`architecture/`)

| Document | Contenu |
|---|---|
| [`cloudflare-deployment.md`](./architecture/cloudflare-deployment.md) | Déploiement sur Cloudflare Workers : les trois environnements, ce qu'est un Worker, promotion manuelle, retour arrière soumis à approbation, configuration initiale et jeton de service Access |
| [`ci-cd-architecture.md`](./architecture/ci-cd-architecture.md) | Architecture, orchestration par paliers et contrôles de sécurité du pipeline GitHub Actions |
| [`provenance.md`](./architecture/provenance.md) | Règle de provenance du code et des données embarquées, modèle de fiche, inventaire et cas de réécriture *clean-room* (`C-00`) |
| [`settings-taxonomy.md`](./architecture/settings-taxonomy.md) | Réglages par type : préférences (portables ou propres à l'appareil), paramétrages gelés au lancement d'une partie, états de session ; tableau de décision pour classer un nouveau réglage et renvoi aux propriétaires du code |
| [`sonarcloud-automatic-analysis.md`](./architecture/sonarcloud-automatic-analysis.md) | Mode d'emploi SonarCloud en analyse automatique : activation, portée à reporter, décision sur la couverture, vérifications et alternative `.sonarcloud.properties` |

### Analyses techniques (`analyses/`)

| Document | Contenu |
|---|---|
| [`ci-cd-e2e-analysis.md`](./analyses/ci-cd-e2e-analysis.md) | Durée mesurée des contrôles, bilan des E2E et améliorations prioritaires : protection de `main`, vérification du déploiement, caches et fiabilité des tests |
| [`mobile-web-ux-remediation-strategy.md`](./analyses/mobile-web-ux-remediation-strategy.md) | Cadrage UX & ordonnancement (`ADR-011`, retours Galaxy S26) : architecture sans scroll `home` → `setup` (sans échiquier) → `board` (`100dvh` style *Xiangqi One*) et découpage `W-15`–`W-18` avant `W-13`, `G0-Android` et `C-03+` |
| [`memoire-moteurs-wasm.md`](./analyses/memoire-moteurs-wasm.md) | Relevé de mémoire d'un onglet (~600 Mio) : réserve de 128 Mio par instance WASM, pool HCE/NNUE, worker de l'adversaire, reconstruction chiffrée, points anormaux et correctifs classés |
| [`pool-workers-concurrence.md`](./analyses/pool-workers-concurrence.md) | Pourquoi la réserve de workers existe et quels défauts de concurrence l'ont façonnée : worker détruit à chaque bascule, sorties attribuées à la mauvaise position, `stop` acquitté par le mauvais worker, file bloquée par une panne, avec les commits et les tests qui les figent |
| [`revue-evaluations-en-direct.md`](./analyses/revue-evaluations-en-direct.md) | Ce que devient la revue de partie si le moteur d'analyse est éteint : repli sur un évaluateur de matériel, coups classés « meilleur », précisions proches de 100 %, sacrifices pris pour des gaffes ; appui de la décision `ADR-022` |
| [`reorganisation-parametres.md`](./analyses/reorganisation-parametres.md) | Inventaire et proposition UX : portée des réglages, accès rapides par mode et adaptation desktop/mobile |
| [`revue-post-partie-moteur.md`](./analyses/revue-post-partie-moteur.md) | Revue post-partie contre un bot : approches concurrentes (PyChess, xiangqi.com, Xiangqi One, 天天象棋, Xiangqiful, Sachess…), Option A (pendant) vs B (one-shot après) côté client, durée et facteurs d'une analyse WASM (Pikafish/Fairy-Stockfish), réconciliation du < 10 s de Xiangqi One et conception d'une barre de progression cohérente |

### Design (`design/`)

| Document | Contenu |
|---|---|
| [`design-system.md`](./design/design-system.md) | Charte graphique et design system : identité visuelle, logotype, palette de couleurs, typographie, motifs *Shan Shui*, hiérarchie des composants et gouvernance |

### Feuilles de route (`roadmap/`)

### Actuelle (`roadmap/current/`)

| Document | Contenu |
|---|---|
| [`multi-platform-roadmap.md`](./roadmap/current/multi-platform-roadmap.md) | Plan unique de référence : web responsive (Desktop, Chrome Android, Safari iOS) et applications natives (Android prioritaire, iOS optionnel) |
| [`plan-workers-moteur.md`](./roadmap/current/plan-workers-moteur.md) | Plan de cinq lots (libération de l'adversaire, une seule instance d'analyse après bascule, fenêtre de bascule annulable, repos de l'onglet, répétition `长将`/`长捉` en TypeScript), avec les tests de non-régression à conserver et ceux à réécrire |
| [`refonte-parametres.md`](./roadmap/current/refonte-parametres.md) | Plan ordonné de la refonte des paramètres et conditions de reprise du chantier responsive |
| [`pref-07-validation.md`](./roadmap/current/pref-07-validation.md) | Relevé de validation du lot `PREF-07` de la refonte des paramètres |

### Ajournée (`roadmap/deferred/`)

| Document | Contenu |
|---|---|
| [`architecture-improvement-plans.md`](./roadmap/deferred/architecture-improvement-plans.md) | Backlog des chantiers d'amélioration de l'architecture (points livrés consignés, points restants ajournés ou repris par la roadmap actuelle) |
| [`board-theme-ideas.md`](./roadmap/deferred/board-theme-ideas.md) | Idées de thèmes visuels à développer pour le plateau, dont des inspirations heroic fantasy, jeux vidéo, pixel art et cyberpunk |
| [`automatic-content-generation.md`](./roadmap/deferred/automatic-content-generation.md) | Génération automatique de problèmes validés et de parties en lots par des IA jouant l'une contre l'autre |
| [`editorial-catalogue-localisation.md`](./roadmap/deferred/editorial-catalogue-localisation.md) | Chantier ajouré : localisation des 13 parties historiques et des 6 libellés de catégorie, bloqué par la provenance des annotations (`ADR-024`) |
| [`pattern-detection-design.md`](./roadmap/deferred/pattern-detection-design.md) | Note de conception pour la recherche de motifs tactiques, d'ouverture et de finale (garde-fous anti-dette déjà intégrés à la roadmap actuelle) |
| [`pre-publication-checklist.md`](./roadmap/deferred/pre-publication-checklist.md) | Check-list de mise en ligne publique : SEO, mentions légales et RGPD, licences, en-têtes de sécurité, performance, exploitation, accessibilité |
| [`server-features-and-accounts.md`](./roadmap/deferred/server-features-and-accounts.md) | Cadrage des fonctionnalités serveur futures : comptes (éventuellement obligatoires), fonctions payantes, bases de données utilisateur et de problèmes, garde-fous de conception |

### Archivée (`roadmap/archive/`)

| Document | Contenu |
|---|---|
| [`archive/README.md`](./roadmap/archive/README.md) | Table de correspondance des documents remplacés |
| [`archive/responsive-mobile-chrome-safari-plan.md`](./roadmap/archive/responsive-mobile-chrome-safari-plan.md) | Ancien plan mobile responsive Chrome/Safari, **non réécrit** : il porte les identifiants antérieurs et sert de source à l'annexe A de la roadmap actuelle |
| [`archive/mobile-native-architecture-and-testing.md`](./roadmap/archive/mobile-native-architecture-and-testing.md) | Ancienne note d'architecture et de test des applications natives, remplacée par la roadmap actuelle |

### Plans de test (`test-plans/`)

| Document | Contenu |
|---|---|
| [`mobile-test-plan.md`](./test-plans/mobile-test-plan.md) | Point d’entrée commun : choix du plan, versions plan/build/campagne, matrice, données publiques et diagnostics, historique du plan combiné |
| [`web-android-test-plan.md`](./test-plans/web-android-test-plan.md) | Plan exécutable Web Android / Chrome : gestes et navigation Android, clavier, moteur, cas P0/P1, critères de sortie et journal par build |
| [`web-safari-test-plan.md`](./test-plans/web-safari-test-plan.md) | Plan exécutable Web Safari / iPhone et iPad : safe areas, clavier/zoom, audio interrompu, mémoire, cas P0/P1, critères de sortie et journal par build |
| [`g0-prevalidation-report.md`](./test-plans/g0-prevalidation-report.md) | Relevé de préparation G0 : installation figée, contrôles statiques/unitaires, E2E locaux et limites ; ni backlog parallèle ni acceptation physique |

