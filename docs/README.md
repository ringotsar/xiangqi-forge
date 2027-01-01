# Documentation — Xiangqi Forge

`docs/` est un dossier de travail, pas une archive. Ce document dit **quel genre de document va où**,
**qui possède chaque fait**, et **comment un document meurt**. Il tient l'index complet en fin de page.

L'arborescence suit **Diátaxis**, adapté : quatre cases pour la documentation elle-même, deux dossiers
assumés hors grille. Un dossier non décrit ici n'existe pas ; le §1 dit pourquoi chaque ligne est là.

```text
docs/
├── README.md            # Ce document : charte et index
├── .vitepress/          # Configuration du site développeur généré
├── reference/           # Diátaxis — Référence : qu'est-ce que c'est ?
│   ├── ci-cd-architecture.md          # pipeline GitHub Actions
│   ├── cloudflare-deployment.md       # trois environnements, promotion, retour arrière
│   ├── dette-technique.md             # registre des contournements temporaires et conditions de retrait
│   ├── documentation-code.md          # règles TSDoc et commentaires dans le code
│   ├── engine-boundary.md             # les deux instances de moteur et leurs règles
│   ├── guide-style-et-conduite-agent.md # échanges, décisions et modifications par les agents
│   ├── game-course.md                 # hooks du contrôleur, ordre, abandon
│   ├── game-modes.md                  # les cinq modes et qui joue quoi
│   ├── glossary.md                    # glossaire trilingue chinois / anglais / français
│   ├── internationalisation.md        # langues, dictionnaires et chargement
│   ├── module-responsibilities.md     # carte des modules/fichiers/classes TS et de leurs responsabilités
│   ├── board-commands.md              # liste de commandes du plateau, raccourcis
│   ├── board-contrast-algorithm.md    # algorithme de calcul du contraste des calques de l'échiquier
│   ├── boutons-et-menus.md            # inventaire actionnable des boutons et menus par écran, mode, état et portée
│   ├── provenance.md                  # origine du code et des données embarquées
│   ├── securite-url-reseau.md          # validation des URL et requêtes réseau du moteur
│   ├── session-wiring.md              # ordre des sessions dans `App.tsx`
│   ├── settings-taxonomy.md           # nature de chaque réglage
│   ├── sonarcloud-automatic-analysis.md
│   └── vocabulaire-code.md            # noms obligatoires des concepts dans le code
├── how-to/              # Diátaxis — Guide pratique : comment faire X ?
│   ├── g0-prevalidation-report.md     # relevé de préparation G0
│   ├── mobile-test-plan.md            # protocole partagé des campagnes mobiles
│   ├── pre-publication-checklist.md   # SEO, légal, RGPD, licences, en-têtes
│   ├── tests-automatises.md           # conventions et précautions des tests automatisés
│   ├── web-android-test-plan.md       # procédure Chrome Android
│   └── web-safari-test-plan.md        # procédure Safari iPhone / iPad
├── explanation/         # Diátaxis — Explication : pourquoi est-ce ainsi ?
│   ├── ci-cd-e2e-analysis.md          # durées mesurées des contrôles
│   ├── concurrents-son-raccourcis-clavier.md # silence et raccourci clavier chez les concurrents
│   ├── concurrents-support-linguistique.md   # langues d'interface, pièces et notation des concurrents
│   ├── correctifs-moteur-rust.md     # explication des correctifs du moteur Rust
│   ├── manques-doc-produit.md         # manques de doc produit, tous à arbitrer
│   ├── memoire-moteurs-wasm.md        # relevé mémoire d'un onglet
│   ├── mobile-web-ux-remediation-strategy.md
│   ├── pool-workers-concurrence.md    # défauts de concurrence et ce qu'ils ont façonné
│   ├── releve-w17-2026-11-18.md      # vérification W-17 rapportée dans l'ancien en-tête d'AGENTS.md
│   ├── reorganisation-parametres.md   # proposition UX à l'origine de la refonte
│   ├── revue-evaluations-en-direct.md # ce que devient la revue sans moteur
│   └── revue-post-partie-moteur.md    # approches concurrentes et conception
├── tutorials/           # Diátaxis — Tutoriel : apprendre en faisant
│   └── premiere-analyse.md             # analyser sa première partie, de bout en bout
├── decisions/           # Hors grille — pourquoi ce choix, et ce qui le rouvrirait
│   ├── README.md                      # registre des 32 décisions, gabarit, code des identifiants
│   ├── ADR-022-live-analysis-for-review.md
│   ├── ADR-024-editorial-catalogue-localisation.md
│   ├── ADR-026-visual-design-reference.md
│   ├── ADR-027-component-library-home.md
│   ├── ADR-028-design-system-online-publication.md
│   ├── ADR-029-bun-test-runner-and-single-suite.md
│   ├── ADR-030-design-system-compiled-app.md
│   └── ADR-031-no-e2e-engine-ci-sharding.md
├── roadmap/             # Hors grille — planification interne, elle ne documente rien
│   ├── current/         # Plans actifs
│   │   ├── multi-platform-roadmap.md  # feuille de route web responsive + natif
│   │   ├── plan-workers-moteur.md     # cinq lots sur les workers du moteur
│   │   ├── pref-07-validation.md      # relevé de la campagne PREF-07
│   │   └── refonte-parametres.md      # plan ordonné de la refonte des réglages
│   ├── deferred/        # Chantiers ajournés
│   │   ├── architecture-improvement-plans.md
│   │   ├── automatic-content-generation.md
│   │   ├── board-theme-ideas.md
│   │   ├── editorial-catalogue-localisation.md
│   │   ├── pattern-detection-design.md
│   │   ├── server-features-and-accounts.md
│   │   └── visual-analysis-aids.md
│   └── archive/
│       ├── plan-bibliotheque-composants.md # plan de la bibliothèque de composants (clos)         # Plans clos ou remplacés, conservés pour l'historique
│       ├── README.md                  # table de correspondance
│       ├── mobile-native-architecture-and-testing.md
│       ├── plan-acceleration-tests-e2e.md # six lots d'accélération E2E sans perte de couverture, clos le 2026-12-22
│       ├── plan-redesign-plateau-mobile-humanvsbot.md # redesign plateau mobile humanVsBot (PMB-01→08), clos le 2026-12-29
│       ├── plan-extraction-fichiers-500-lignes.md # découpage préventif > 450 lignes (issue #347), clos le 2027-01-01
│       ├── plan-extraction-fichiers-400-lignes.md # découpage préventif 400–500 lignes (issue #356), clos le 2027-01-01
│       ├── plan-design-system-spa.md  # migration charte vers SPA compilée + @xiangqi-forge/ui, clos le 2026-12-21
│       ├── plan-migration-bun-1-5.md  # migration Bun 1.5.0 et outils natifs, clos le 2026-12-19
│       ├── plan-tokens-design.md      # cinq lots sur C-09 et #207, clos le 2026-11-30
│       ├── plan-cliquet-max-lines.md  # chantier max-lines, livré le 2026-11-26
│       ├── plan-fiches-composants.md  # fiches et états de la charte (DS-01 à DS-10), clos le 2026-11-28
│       ├── plan-optimisation-minutes-ci.md # sept lots CI/E2E, livrés le 2026-11-29
│       ├── refonte-architecture.md    # chantier d'architecture, six lots livrés le 2026-11-26
│       └── responsive-mobile-chrome-safari-plan.md
└── screenshots/         # Hors documentation — captures de l'interface réelle, non versionnées
    ├── README.md                      # ce qu'elles sont, et comment les régénérer
    ├── .gitignore                     # tient les PNG hors de Git
    ├── desktop/                       # Chromium 1440×810, clair et sombre
    ├── mobile-chrome/                 # Pixel 7 : 390×844, 320×568, 844×390
    └── mobile-safari/                 # iPhone 14 (WebKit), mêmes formats
```

**Cette arborescence est exhaustive, et un test le vérifie.** Chaque fichier `.md` ou `.html` de `docs/` y figure,
chaque dossier aussi : `docs-integrity.test.ts` échoue sur un dossier non décrit, et sur un fichier
absent de l'arbre. Un document ajouté se déclare ici **et** dans l'index du §5, dans le même
changement.


---

## 1. La grille : Diátaxis, et ses deux exceptions

Diátaxis croise deux questions : le document sert-il à **étudier** ou à **travailler** ? Dit-il
**quoi** ou **comment** ? Quatre cases en sortent, et chacune a son dossier.

| Case | Question | Dossier | Durée de vie |
|---|---|---|---|
| **Tutoriel** | *Apprends-moi en faisant, du début à la fin* | `tutorials/` | Durable ; une leçon qui ne marche plus est un défaut |
| **Guide pratique** | *Comment faire X, moi qui sais déjà de quoi il s'agit ?* | `how-to/` | Versionné ; un relevé d'exécution ne modifie jamais la procédure |
| **Référence** | *Qu'est-ce que c'est, et de quoi est-ce fait ?* | `reference/` | Durable ; mise à jour dans le même changement que le code qu'elle décrit |
| **Explication** | *Pourquoi est-ce ainsi ?* | `explanation/` | Datée quand elle repose sur une mesure ; sinon révisable |

Une différence qui compte et qu'on confond tout le temps : **un guide pratique donne une suite
d'actions, une explication donne un raisonnement.** « Exécuter le plan Safari » est un guide ;
« pourquoi Safari perd l'audio quand l'écran se verrouille » est une explication. Ranger les deux
ensemble, c'est ce que faisait l'ancien `test-plans/`, mélange de procédures et de relevés.

### Les deux exceptions, assumées

- **`decisions/`** — une décision est de l'explication, mais son cycle de vie n'est celui d'aucune
  case : elle est **immuable**, datée, et remplacée par une autre plutôt que révisée. La ranger dans
  `explanation/` l'exposerait à la réécriture, qui est précisément ce qu'on veut lui interdire.
  Registre et gabarit : [`decisions/README.md`](./decisions/README.md).
- **`roadmap/`** — un plan de travail ne documente rien : il dit ce qu'on veut faire, pas ce qui est
  vrai. Il reste sous `docs/` parce que la documentation du projet vit dans `docs/`, mais il est
  **hors grille** et ne peut jamais être le seul endroit où un fait est décrit (voir §2).

`screenshots/` n'est pas de la documentation mais une **sortie** : des captures de l'interface
réelle, prises par Playwright sur le paquet de production (`bun run screenshots:generate`). Les PNG
ne sont **pas versionnés** — `screenshots/.gitignore` les tient hors de Git : ce sont 74 Mo de
sorties régénérables, qu'aucune revue ne lit en diff. Seuls le `README.md` du dossier (ce qu'elles
sont, comment les refaire) et son `.gitignore` vivent dans Git. Le mot compte : ce sont des
**captures**, pas des maquettes — rien n'y est dessiné à la main.

### Deux conséquences, déjà violées ici

- **Un plan ne possède jamais un fait.** Si un savoir doit survivre au plan, il appartient à
  `reference/` (ce que le système est), `how-to/` (comment le faire marcher) ou `decisions/`
  (pourquoi ce choix). Une roadmap qui contient la seule description d'un mécanisme le condamne à
  disparaître avec elle.
- **Une explication mesurée est datée et close.** On ne la met pas à jour : on en écrit une
  nouvelle, et l'ancienne reste comme trace de ce qu'on croyait ce jour-là.

### La case longtemps vide

`tutorials/` est resté vide plusieurs semaines, et c'était un constat, pas un oubli : **aucun document
n'apprenait à quelqu'un comment faire sa première analyse**. Le dossier existait pour que le premier
tutoriel ait une place, pas pour faire joli dans l'arbre — un dossier vide qui correspond à un manque
réel se voit, alors qu'un manque sans dossier ne se voit pas.

[`tutorials/premiere-analyse.md`](./tutorials/premiere-analyse.md) a comblé ce manque. Ce qu'il
faut en retenir pour la suite : un tutoriel **se teste sur quelqu'un qui n'a jamais vu
l'application**, sinon il est écrit de mémoire. Celui-ci n'a pas encore été essayé sur un lecteur
neuf ; c'est sa faiblesse connue, et la raison pour laquelle il décrit des gestes vérifiés dans le
code plutôt que des impressions d'usage.

## 2. Un seul propriétaire par fait

Le même fait recopié dans deux documents diverge toujours. Chaque fait a **un** propriétaire ; les
autres documents y renvoient par un lien au lieu de le répéter.

| Fait | Propriétaire unique |
|---|---|
| Pipeline CI, jobs, caches, artefacts | [`reference/ci-cd-architecture.md`](./reference/ci-cd-architecture.md) |
| Environnements, domaines, secrets de déploiement | [`reference/cloudflare-deployment.md`](./reference/cloudflare-deployment.md) |
| Licences et provenance des composants embarqués | [`reference/provenance.md`](./reference/provenance.md) |
| Règles de sécurité des URL et des requêtes réseau | [`reference/securite-url-reseau.md`](./reference/securite-url-reseau.md) ; validation et tests font foi |
| Règles détaillées d'échange et de conduite des agents | [`reference/guide-style-et-conduite-agent.md`](./reference/guide-style-et-conduite-agent.md) |
| Chargement et gestion des langues | [`reference/internationalisation.md`](./reference/internationalisation.md) |
| Portée et exclusions SonarCloud | [`reference/sonarcloud-automatic-analysis.md`](./reference/sonarcloud-automatic-analysis.md) |
| Tokens de couleur, typographie, hiérarchie d'écran | `apps/design-system/` (`design.xiangqiforge.com`) et `packages/design/` |
| Terme chinois → équivalents anglais et français | [`reference/glossary.md`](./reference/glossary.md) |
| Pourquoi un choix a été fait | [`decisions/`](./decisions/README.md) |
| Identifiants de tâches (`W-`, `C-`, `P-`, `N-`, `R-`) et jalons (`G0`…) | Roadmap actuelle, et elle seule |
| Cas de test et état d'une campagne | [`how-to/`](./how-to/) |
| Clés et valeurs par défaut des réglages | `src/modules/preferences/registry.ts` — **jamais recopiées** dans un document |
| Nature d'un réglage : préférence portable, préférence d'appareil, paramètre de partie, état de session | [`reference/settings-taxonomy.md`](./reference/settings-taxonomy.md) |
| Catalogue des thèmes de plateau, de pièces et des presets | `src/modules/board-ui/themes.ts` — **jamais énuméré** dans un document |

Une conséquence de cette règle, apprise en dégraissant `AGENTS.md` : **un guide d'agent contient des
consignes, pas des descriptions.** Quand une section de `AGENTS.md` décrivait un sous-système en
160 lignes, la description est partie dans `reference/` et la section a gardé la consigne et le
renvoi. Le test de la règle est simple : une phrase qui commence par « ne jamais », « toujours » ou
« avant de fusionner » est une consigne ; une phrase qui décrit l'ordre des hooks, un seuil ou une
constante est de la référence, même si elle vit aujourd'hui dans un fichier de consignes.

Les deux dernières lignes sont les plus utiles : un tableau de réglages recopié dans `docs/` est faux
le jour où quelqu'un ajoute un réglage, et une liste de thèmes recopiée est fausse le thème suivant.
Un document décrit **ce que fait** un réglage et **où il vit**, pas sa valeur.

Cette règle n'est pas une intention : [`src/tests/docs-integrity.test.ts`](../src/tests/docs-integrity.test.ts)
la vérifie. Il échoue quand un badge du `README.md` contredit `package.json`, quand le README annonce
un total de thèmes ou les énumère, quand un document cite une clé `localStorage` absente du registre
ou un total de clés faux, quand un lien relatif ne résout vers aucun fichier, et quand un document
Markdown ou HTML de `docs/` n'apparaît pas dans l'index du §5. Trois de ces règles ont été écrites après
qu'un écart réel a été trouvé : c'est le test qui a trouvé les quatre, pas la relecture.

### Le plan reste ici, les symptômes vont dans les issues

Le backlog vit dans `docs/roadmap/`, et **pas** dans les issues GitHub. La raison n'est pas le
goût : une ligne de roadmap porte quatre choses — un identifiant, les fichiers qu'elle touche, un
critère d'acceptation et un statut mesuré — dont une issue ne sait porter que le titre et un état
ouvert/fermé. Le statut `🟨`, qui distingue « code livré, validation tactile attendue » de « non
commencé », n'a pas d'équivalent dans une issue.

Les issues servent à ce qui n'est **pas encore décidé** : un bug avec sa reproduction, une friction
d'usage, une idée à instruire. Elles portent un **symptôme**, jamais un plan.

La frontière est explicite, et elle est testée par
[`src/tests/issue-templates.test.ts`](../src/tests/issue-templates.test.ts) :

| Ce qui appartient au plan | Ce qui appartient à une issue |
|---|---|
| Un identifiant `W-`, `C-`, `P-`, `N-`, `R-`, un jalon `G0` | Rien : les gabarits de `.github/ISSUE_TEMPLATE/` interdisent ces formes dans leur titre |
| Un critère d'acceptation | Une reproduction, une observation, des options écartées |
| Un statut mesuré (`✅` / `🟨` / `⬜`) | Ouverte, puis close par un lien vers le commit |

Quand une issue survit à la discussion, elle devient une ligne de roadmap et se ferme avec un
renvoi. L'inverse — une roadmap qui renvoie à une issue pour son critère d'acceptation — est le
défaut que cette règle existe pour empêcher : le plan se lirait alors en deux endroits, dont un
qui ne se versionne pas avec le code.

## 3. Langue

La documentation est en **français**, langue de son lecteur. Trois exceptions, toutes assumées et
motivées au §0.11 bis d'[`AGENTS.md`](../AGENTS.md) : `AGENTS.md` lui-même, `docs/decisions/**` (un
registre immuable, cité depuis le code) et le `README.md` de la racine — la vitrine du projet, lue en
premier par quelqu'un qui ne travaille pas dans ce dépôt. Le propriétaire lit l'anglais et a demandé
que ce README n'y soit pas traduit.

**Une exception écrite n'est pas une contradiction.** C'était le défaut, et il est corrigé : la
charte et le guide se renvoyaient dos à dos, l'un disant « français partout sauf `AGENTS.md` »,
l'autre disant « l'anglais est la langue du code et de la documentation ». La règle est maintenant la
même des deux côtés, et ce tableau la porte : `docs/**` en français, les trois exceptions ci-dessus.

- **Une traduction est une décision, pas une tâche de fond.** Aucun lot de traduction n'est ouvert
  sans un second lecteur réel, et aucun ne couvre une analyse (§1).
- **Un document garde la langue dans laquelle il a été écrit.** Un plan promu dans
  `reference/` garde son français.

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
| [`decisions/README.md`](./decisions/README.md) | Registre unique des décisions : 32 lignes `ADR-000` à `ADR-031`, statut, date, état de la justification, gabarit de fiche, code des identifiants et table de migration depuis les anciens `D0`–`D23` |
| [`decisions/ADR-022-live-analysis-for-review.md`](./decisions/ADR-022-live-analysis-for-review.md) | Fiche complète : maintenir l'analyse en direct pour alimenter les évaluations de la revue, options écartées, condition de révision, questions laissées ouvertes |
| [`decisions/ADR-024-editorial-catalogue-localisation.md`](./decisions/ADR-024-editorial-catalogue-localisation.md) | Fiche complète : localiser les 13 parties historiques et les 6 libellés de catégorie dans les huit langues ; options écartées, condition de révision, chantier bloqué par la provenance |
| [`decisions/ADR-026-visual-design-reference.md`](./decisions/ADR-026-visual-design-reference.md) | Fiche complète : direction visuelle validée (accès local remplacé par `ADR-028`) |
| [`decisions/ADR-027-component-library-home.md`](./decisions/ADR-027-component-library-home.md) | Fiche complète : hébergement de la bibliothèque de composants dans `ui-primitives` (option A) et conventions |
| [`decisions/ADR-028-design-system-online-publication.md`](./decisions/ADR-028-design-system-online-publication.md) | Fiche complète : publication en ligne de la charte graphique sur `design.xiangqiforge.com` derrière Cloudflare Access (remplace `ADR-026` §2) |
| [`decisions/ADR-029-bun-test-runner-and-single-suite.md`](./decisions/ADR-029-bun-test-runner-and-single-suite.md) | Fiche complète : migration de Vitest vers `bun test` (Bun `1.5.0`), suppression de la liste `pure`/`dom` (`vitest-projects.ts`), et benchmarks mesurés |
| [`decisions/ADR-030-design-system-compiled-app.md`](./decisions/ADR-030-design-system-compiled-app.md) | Fiche complète : migration de la charte vers l'app compilée `apps/design-system/`, réouverture de `@xiangqi-forge/ui` (`packages/ui/`), non-écrasement des rendus cibles, CI sélective, `design.alpha` et promotion unifiée dans `promote.yml` |
| [`decisions/ADR-031-no-e2e-engine-ci-sharding.md`](./decisions/ADR-031-no-e2e-engine-ci-sharding.md) | Fiche complète : conserver `e2e-engine` sur un seul runner CI (écarter la répartition sur 2 runners pour raisons de coût en minutes facturées et de complexité CI / ruleset `27398878`) |

### Référence (`reference/`)

| Document | Contenu |
|---|---|
| [`glossary.md`](./reference/glossary.md) | Terminologie trilingue chinois / anglais / français : règles et issues, pièces, géométrie du plateau, ouvertures et études, motifs tactiques et mats classiques, vocabulaire logiciel. Règle d'usage : un terme chinois est glosé à sa première occurrence |
| [`guide-style-et-conduite-agent.md`](./reference/guide-style-et-conduite-agent.md) | Règles d'échange et de conduite des agents, décisions, langue et exemples de rédaction |
| [`internationalisation.md`](./reference/internationalisation.md) | Langues, dictionnaires, détection, chargement à la demande et traitement des erreurs |
| [`dette-technique.md`](./reference/dette-technique.md) | Registre de la dette technique et des contournements temporaires (cause, risque, condition de retrait) |
| [`cloudflare-deployment.md`](./reference/cloudflare-deployment.md) | Déploiement sur Cloudflare Workers : les trois environnements applicatifs, Workers séparés de la documentation et de la charte graphique, ce qu'est un Worker, promotion manuelle, retour arrière soumis à approbation, configuration initiale et jeton de service Access |
| [`ci-cd-architecture.md`](./reference/ci-cd-architecture.md) | Architecture, orchestration par paliers et contrôles de sécurité du pipeline GitHub Actions |
| [`provenance.md`](./reference/provenance.md) | Règle de provenance du code et des données embarquées, modèle de fiche, inventaire et cas de réécriture *clean-room* (`C-00`) |
| [`securite-url-reseau.md`](./reference/securite-url-reseau.md) | Règles de validation des URL, entrées et requêtes réseau du moteur ; référence au code et aux tests qui font foi |
| [`settings-taxonomy.md`](./reference/settings-taxonomy.md) | Réglages par type : préférences (portables ou propres à l'appareil), paramétrages gelés au lancement d'une partie, états de session ; tableau de décision pour classer un nouveau réglage et renvoi aux propriétaires du code |
| [`documentation-code.md`](./reference/documentation-code.md) | Conventions TSDoc : langue, balises, documentation des fichiers et des API, erreurs et mémoire |
| [`engine-boundary.md`](./reference/engine-boundary.md) | Frontière du moteur d'analyse : les deux instances et ce qui ne doit jamais passer de l'une à l'autre, la façade et ses fournisseurs, la dégradation sans plantage, l'attribution d'une évaluation à sa FEN, les quatre modes, les limites mobiles, les règles d'affichage (anti-rebond, une recherche à la fois, seuils de profondeur), le cache des analyses terminées, la force et le rythme d'un bot, et la visibilité des aides |
| [`module-responsibilities.md`](./reference/module-responsibilities.md) | Carte transversale des modules, fichiers et classes TypeScript : responsabilités principales, points d'assemblage et God objects sous cliquet `max-lines` |
| [`vocabulaire-code.md`](./reference/vocabulaire-code.md) | Exemples et distinctions de vocabulaire obligatoires dans les noms de code, tests et traductions |
| [`game-course.md`](./reference/game-course.md) | Cours d'une partie : les hooks du contrôleur et leur ordre de montage, ce qui survit à un même tick, l'attente d'un coup trouvé tôt, les sessions sans pendule, les fonctions pures qui décident du sens d'un coup, le code de terminaison et la règle de l'abandon |
| [`game-modes.md`](./reference/game-modes.md) | Les cinq modes, les deux modes solo et ce qui les distingue (l'adversaire), le bot personnalisé réservé au laboratoire, le gel des ressources du bot au lancement, et la fenêtre de réglages du moteur |
| [`board-commands.md`](./reference/board-commands.md) | Surfaces du plateau et raccourcis : la liste de commandes unique et les trois dispositions qui la lisent, les deux conséquences assumées, les gardes partagés des raccourcis et les liaisons actuelles (flèches, `Espace`) |
| [`boutons-et-menus.md`](./reference/boutons-et-menus.md) | Inventaire des boutons et des menus montés par le shell : accueil, configuration et plateau par mode, par état de partie (en cours / terminé) et par portée ; `data-testid`, fichiers propriétaires, règles d'activation (photo de `boardCommandsFor`) et fenêtres ; renvois à [`board-commands.md`](./reference/board-commands.md), [`settings-taxonomy.md`](./reference/settings-taxonomy.md) et [`game-modes.md`](./reference/game-modes.md) |
| [`board-contrast-algorithm.md`](./reference/board-contrast-algorithm.md) | Algorithme de calcul du contraste des calques de l'échiquier : composition alpha, luminance sRGB WCAG 2.1, prise en compte du contour de lisibilité, cas Multi-PV, seuils et limites |
| [`session-wiring.md`](./reference/session-wiring.md) | Câblage des sessions dans `App.tsx` : l'ordre de déclaration comme dépendance et la paire mutuellement dépendante câblée par des références remplies dans un effet |
| [`sonarcloud-automatic-analysis.md`](./reference/sonarcloud-automatic-analysis.md) | Mode d'emploi SonarCloud en analyse automatique : activation, couverture dans l'interface, vérifications et renvoi vers `.sonarcloud.properties` (source du périmètre) |

### Explication (`explanation/`)

| Document | Contenu |
|---|---|
| [`ci-cd-e2e-analysis.md`](./explanation/ci-cd-e2e-analysis.md) | Durée mesurée des contrôles, bilan des E2E et améliorations prioritaires : protection de `main`, vérification du déploiement, caches et fiabilité des tests |
| [`concurrents-son-raccourcis-clavier.md`](./explanation/concurrents-son-raccourcis-clavier.md) | Couper les effets sonores chez les concurrents (Xiangqi One, xiangqi.com, Elephant Chess, PyChess, 天天象棋, Sachess, Xiangqiful) : qui propose un silence ou un volume, qui propose un raccourci clavier — niveaux de preuve (code ouvert audité, documentation publique, notes de stores) et ancrage Forge (`M`, préférence persistée, volume non exposé en UI) |
| [`concurrents-support-linguistique.md`](./explanation/concurrents-support-linguistique.md) | Support linguistique des concurrents (Xiangqi One 9 langues, xiangqi.com et Sachess 4, Elephant Chess et 天天象棋 monolingues, PyChess 18 étiquettes à ~1/4 traduites, Xiangqiful 40 revendiquées) : axes interface/pièces/notation, complétude mesurée plutôt que compte nominal, détection et repli — ancrage Forge (8 dictionnaires typés complets, résolution en trois temps avec règle chinois script/région) |
| [`correctifs-moteur-rust.md`](./explanation/correctifs-moteur-rust.md) | Explication accessible des huit correctifs prévus pour intégrer le moteur Rust : coordonnées, coups forcés, scores de mat, pistes d'analyse, règles Xiangqi, vitesse et robustesse |
| [`manques-doc-produit.md`](./explanation/manques-doc-produit.md) | Relevé daté des manques de la documentation produit (tutoriel unique, how-to utilisateur absent, référence utilisateur, dépannage, pages produit, changelog, découverte depuis le README, langue, runbook) : chaque point est posé comme question ouverte, **tous à revue humaine et arbitrage** — le document ne décide, n'ordonne ni n'ouvre de tâche |
| [`mobile-web-ux-remediation-strategy.md`](./explanation/mobile-web-ux-remediation-strategy.md) | Cadrage UX & ordonnancement (`ADR-011`, retours Galaxy S26) : architecture sans scroll `home` → `setup` (sans échiquier) → `board` (`100dvh` style *Xiangqi One*) et découpage `W-15`–`W-18` avant `W-13`, `G0-Android` et `C-03+` |
| [`memoire-moteurs-wasm.md`](./explanation/memoire-moteurs-wasm.md) | Relevé de mémoire d'un onglet (~600 Mio) : réserve de 128 Mio par instance WASM, pool HCE/NNUE, worker de l'adversaire, reconstruction chiffrée, points anormaux et correctifs classés |
| [`pool-workers-concurrence.md`](./explanation/pool-workers-concurrence.md) | Pourquoi la réserve de workers existe et quels défauts de concurrence l'ont façonnée : worker détruit à chaque bascule, sorties attribuées à la mauvaise position, `stop` acquitté par le mauvais worker, file bloquée par une panne, avec les commits et les tests qui les figent |
| [`releve-w17-2026-11-18.md`](./explanation/releve-w17-2026-11-18.md) | Vérification de W-17 rapportée dans l'ancien en-tête d'`AGENTS.md` : contrôles, nombre de tests et état mobile à la date du relevé |
| [`revue-evaluations-en-direct.md`](./explanation/revue-evaluations-en-direct.md) | Ce que devient la revue de partie si le moteur d'analyse est éteint : repli sur un évaluateur de matériel, coups classés « meilleur », précisions proches de 100 %, sacrifices pris pour des gaffes ; appui de la décision `ADR-022` |
| [`reorganisation-parametres.md`](./explanation/reorganisation-parametres.md) | Inventaire et proposition UX : portée des réglages, accès rapides par mode et adaptation desktop/mobile |
| [`revue-post-partie-moteur.md`](./explanation/revue-post-partie-moteur.md) | Revue post-partie contre un bot : approches concurrentes (PyChess, xiangqi.com, Xiangqi One, Xiangqiful, Sachess…), Option A (pendant) vs B (one-shot après) côté client, durée et facteurs d'une analyse WASM (Pikafish/Fairy-Stockfish), réconciliation du < 10 s de Xiangqi One et conception d'une barre de progression cohérente |

### Feuilles de route (`roadmap/`)

### Actuelle (`roadmap/current/`)

| Document | Contenu |
|---|---|
| [`multi-platform-roadmap.md`](./roadmap/current/multi-platform-roadmap.md) | Feuille de route multi-plateforme : web responsive (Desktop, Chrome Android, Safari iOS) et applications natives (Android prioritaire, iOS optionnel) |
| [`plan-workers-moteur.md`](./roadmap/current/plan-workers-moteur.md) | Plan du cycle de vie des moteurs : lots 1 à 4 livrés, lot 5 partiel (répétition triple et défaite du camp donnant échec à chacun de ses coups répétés ; poursuite non détectée) ; profils WXF/CXA proposés (définitions de travail consignées, valeurs non décidées) ; lot 6 complémentaire livré ; distingue l'arbitrage TypeScript de l'historique UCI prévu par `C-06` |
| [`refonte-parametres.md`](./roadmap/current/refonte-parametres.md) | Plan ordonné de la refonte des paramètres et conditions de reprise du chantier responsive |
| [`pref-07-validation.md`](./roadmap/current/pref-07-validation.md) | Relevé de validation du lot `PREF-07` de la refonte des paramètres |
| [`plan-bibliotheque-composants.md`](./roadmap/archive/plan-bibliotheque-composants.md) | Plan « bibliothèque de composants de l’application » (option A : `ui-primitives` étendu), clos le 2026-12-02 : inventaire mesuré des 25 fiches de la charte face au code (annexes A–C) et onze lots `BC-01` à `BC-11` (ADR-027, jeton de focus, primitives `Button`/`IconButton`/`Tooltip`/`Switch`/`Field`/`Alert`/`Badge`, consolidation des dialogues sur `ModalShell`, anti-régression) |

### Ajournée (`roadmap/deferred/`)

| Document | Contenu |
|---|---|
| [`architecture-improvement-plans.md`](./roadmap/deferred/architecture-improvement-plans.md) | Backlog des chantiers d'amélioration de l'architecture (points livrés consignés, points restants ajournés ou repris par la feuille de route multi-plateforme) |
| [`board-theme-ideas.md`](./roadmap/deferred/board-theme-ideas.md) | Idées de thèmes visuels à développer pour le plateau, dont des inspirations heroic fantasy, jeux vidéo, pixel art et cyberpunk |
| [`automatic-content-generation.md`](./roadmap/deferred/automatic-content-generation.md) | Génération automatique de problèmes validés et de parties en lots par des IA jouant l'une contre l'autre |
| [`editorial-catalogue-localisation.md`](./roadmap/deferred/editorial-catalogue-localisation.md) | Chantier ajouré : localisation des 13 parties historiques et des 6 libellés de catégorie, bloqué par la provenance des annotations (`ADR-024`) |
| [`pattern-detection-design.md`](./roadmap/deferred/pattern-detection-design.md) | Note de conception pour la recherche de motifs tactiques, d'ouverture et de finale (garde-fous anti-dette déjà intégrés à la feuille de route multi-plateforme) |
| [`server-features-and-accounts.md`](./roadmap/deferred/server-features-and-accounts.md) | Cadrage des fonctionnalités serveur futures : comptes (éventuellement obligatoires), fonctions payantes, bases de données utilisateur et de problèmes, garde-fous de conception |
| [`visual-analysis-aids.md`](./roadmap/deferred/visual-analysis-aids.md) | Aides visuelles d'analyse sur l'échiquier : flèches de meilleur coup, variantes secondaires (Multi-PV), menace, réponse attendue, suite d'ouverture et pièces menacées |

### Archivée (`roadmap/archive/`)

| Document | Contenu |
|---|---|
| [`archive/README.md`](./roadmap/archive/README.md) | Table de correspondance des documents remplacés |
| [`archive/plan-extraction-fichiers-500-lignes.md`](./roadmap/archive/plan-extraction-fichiers-500-lignes.md) | Découpage préventif des fichiers proches du plafond de 500 lignes de code (issue #347), clos le 2027-01-01 : douze lots livrés dans une même demande de fusion (décisions D1–D4) ; les 11 fichiers au-delà de 450 lignes ramenés sous les cibles D2 (≤ 400 lignes pour l'application et les paquets, ≤ 300 par fichier de la charte graphique), surveillance des fichiers de 400 à 500 lignes déportée en issue #356, audit des façades sans passerelle transitoire, TD-003 résolu ; porte complète finale après correctifs de revue (2134 passés, 1 ignoré, 0 échec, 554 fichiers lintés) |
| [`archive/plan-extraction-fichiers-400-lignes.md`](./roadmap/archive/plan-extraction-fichiers-400-lignes.md) | Découpage préventif des fichiers entre 400 et 500 lignes de code (issue #356), clos le 2027-01-01 : neuf lots de code livrés (décisions D1–D4 : chantier dédié, cible ≤ 400 lignes de code, `HomeScreen.tsx` préventif, verrou de kind moteur `MoveEngineKindLatch` au mécanisme extensible conservé pour Rust) plus le lot 10 d'archivage, dans une demande de fusion unique ; les sept fichiers de la bande 400–500 et `HomeScreen.tsx` ramenés sous 400 lignes, `bun run lint:size` sans fichier dans la bande 400–500, TD-004 résolu |
| [`archive/plan-redesign-plateau-mobile-humanvsbot.md`](./roadmap/archive/plan-redesign-plateau-mobile-humanvsbot.md) | Redesign du plateau mobile en partie contre l'ordinateur (`humanVsBot`), consigné le 2026-12-27 et clos le 2026-12-29 (issue #335) : mesures Forge/Xiangqi One (cellule 87 vs 108 px physiques), budget de hauteur, bande de coups permanente, barre à six boutons (Annuler · Pause · Quitter · Nulle · Abandon · Paramètres), huit lots `PMB-01` à `PMB-08` livrés (chantier 1 par PR #336, chantier 2 par `2287c1a`/`4606ca4`/`db5e589`) ; baselines `W-13` et campagne `G0-Android` restent à exécuter en CI / sur appareil |
| [`archive/plan-acceleration-tests-e2e.md`](./roadmap/archive/plan-acceleration-tests-e2e.md) | Accélération des tests E2E en six lots (`ADR-031`, WASM neutralisé hors `e2e-engine`, polices locales 17 fichiers / 391,0 Kio, `page.clock`/cadence bot `0`/scrutation `50 ms`, boucles `langue × largeur` inversées + `reducedMotion` + grilles regroupées, optimisation `engine-analysis.spec.ts` sans sharding, correctif `90fb3fe` sur `apply-uci-line.ts`) : 320,7 s → 208,6 s (−35,0 %) en local `CI=1` sur `c0e1fec`, médiane CI **2 min 56 s** (−29,0 %, 3 runs verts sans reprise) et run final `51977010346` vert sur `90fb3fe` (9/9 tâches actives, 0 test instable), clos le 2026-12-22 |
| [`archive/plan-design-system-spa.md`](./roadmap/archive/plan-design-system-spa.md) | Migration de la charte graphique vers l'app compilée `apps/design-system/` avec `@xiangqi-forge/ui`, tests Playwright `chromium-design` (21/21), CI sélective, `design.alpha.xiangqiforge.com` et promotion unifiée dans `promote.yml`, clos le 2026-12-21 |
| [`archive/plan-migration-bun-1-5.md`](./roadmap/archive/plan-migration-bun-1-5.md) | Migration Bun `1.4.5` → `1.5.0` et outils natifs (`bun fmt`, `bun check`, `bun lint` + test `agents-line-limit` ; Lot 5 supplanté par la PR #299 — `bun test` adopté avec `TD-002`), clos le 2026-12-19 |
| [`archive/plan-tokens-design.md`](./roadmap/archive/plan-tokens-design.md) | Chantier « jetons de design et palette d'interface » (`C-09` + issue `#207`), clos le 2026-11-30 : extraction de `packages/design` et palette sémantique des surbrillances, 23 jetons d'interface clair/sombre (`@theme` + `.dark` dans `src/index.css`), migration de `HomeScreen.tsx`, synchro mécanique charte ↔ code par test ; `#207` en validation/test |
| [`archive/plan-optimisation-minutes-ci.md`](./roadmap/archive/plan-optimisation-minutes-ci.md) | Chantier d'optimisation des minutes GitHub Actions en sept lots, clos le 2026-11-29 : fiabilisation de `code-scope.ts` sur `pull_request.synchronize`, isolation mutuelle charte graphique / application dans `e2e-ui` (Option B), portée E2E sur `main`, accélération de `e2e-ui`, parallélisation de `checks` et cache des outils vérifiés par SHA-256, accélération de `unit-tests` et caches de `visual-validation.yml` |
| [`archive/plan-fiches-composants.md`](./roadmap/archive/plan-fiches-composants.md) | Chantier « composants et états manquants de la charte graphique » (`DS-01` à `DS-10`), clos le 2026-11-28 : tableau d'états porté de 8 à 13, fiches composants portées de 18 à 25 (tableau, barre d'outils, bandeau, dépôt, navigation, feuille mobile, évaluation, variantes champ/progression/thème), décisions sur les écarts doc/code consignées |
| [`archive/refonte-architecture.md`](./roadmap/archive/refonte-architecture.md) | Chantier d'architecture en six lots, clos le 2026-11-26 : mesure du paquet de démarrage (324,7 → 200,76 kB compressés), découpage par écran, dictionnaires à la demande, frontières internes de `src/modules`, détection de langue, câblage d'`App.tsx` sans mutation de référence au rendu, sortie des captures du dépôt |
| [`archive/plan-cliquet-max-lines.md`](./roadmap/archive/plan-cliquet-max-lines.md) | Chantier « suppression du cliquet `max-lines` », clos le 2026-11-26 : dix fichiers de production sous 500 lignes de code, cliquet supprimé ; conserve les dix lots, les mesures et l'inventaire de la passe d'avis à 300 |
| [`archive/responsive-mobile-chrome-safari-plan.md`](./roadmap/archive/responsive-mobile-chrome-safari-plan.md) | Ancien plan mobile responsive Chrome/Safari, **non réécrit** : il porte les identifiants antérieurs et sert de source à l'annexe A de la feuille de route multi-plateforme |
| [`archive/mobile-native-architecture-and-testing.md`](./roadmap/archive/mobile-native-architecture-and-testing.md) | Ancienne note d'architecture et de test des applications natives, remplacée par la feuille de route multi-plateforme |

### Guides pratiques (`how-to/`)

| Document | Contenu |
|---|---|
| [`pre-publication-checklist.md`](./how-to/pre-publication-checklist.md) | Check-list de mise en ligne publique : SEO, mentions légales et RGPD, licences, en-têtes de sécurité, performance, exploitation, accessibilité |
| [`mobile-test-plan.md`](./how-to/mobile-test-plan.md) | Point d’entrée commun : choix du plan, versions plan/build/campagne, matrice, données publiques et diagnostics, historique du plan combiné |
| [`tests-automatises.md`](./how-to/tests-automatises.md) | Conventions et précautions pour les tests unitaires, navigateur et visuels |
| [`web-android-test-plan.md`](./how-to/web-android-test-plan.md) | Plan exécutable Web Android / Chrome : gestes et navigation Android, clavier, moteur, cas P0/P1, critères de sortie et journal par build |
| [`web-safari-test-plan.md`](./how-to/web-safari-test-plan.md) | Plan exécutable Web Safari / iPhone et iPad : safe areas, clavier/zoom, audio interrompu, mémoire, cas P0/P1, critères de sortie et journal par build |
| [`g0-prevalidation-report.md`](./how-to/g0-prevalidation-report.md) | Relevé de préparation G0 : installation figée, contrôles statiques/unitaires, E2E locaux et limites ; ni backlog parallèle ni acceptation physique |

### Tutoriels (`tutorials/`)

| Document | Contenu |
|---|---|
| [`premiere-analyse.md`](./tutorials/premiere-analyse.md) | Leçon unique, de bout en bout : charger une partie de la bibliothèque, la parcourir pour que le moteur l'ait vue, demander sa revue, lire la précision et les six qualités de coup, retrouver les aides du mode Analyse, et reconnaître le cas où la revue est flatteuse |

### Captures (`screenshots/`)

`screenshots/desktop/`, `mobile-chrome/` et `mobile-safari/` contiennent les captures produites par
`bun run screenshots:generate`. Elles ne sont pas versionnées et ne sont pas indexées une à une :
[`screenshots/README.md`](./screenshots/README.md) dit ce qu'elles montrent et comment les refaire.
