# SonarCloud — analyse automatique et portée analysée

Ce document est le mode d'emploi de la qualité de code SonarCloud depuis le retrait du job `sonar` du workflow CI (voir [`ci-cd-architecture.md`](./ci-cd-architecture.md), §3.C). Il répond à trois questions : quoi activer, quoi reporter, et pourquoi la couverture n'y figure plus.

**Public concerné** : propriétaire du dépôt (les actions de ce document se font dans l'interface SonarCloud, seul endroit où elles existent).

---

## 1. Pourquoi l'interface, et plus le dépôt

Automatic Analysis est une fonction de SonarQube Cloud : l'application SonarCloud installée sur GitHub lit directement les branches et les pull requests, sans checkout, sans scanner, sans `SONAR_TOKEN` et sans consommer de minute GitHub Actions.

Conséquences à connaître avant de commencer :

| Fait | Conséquence pratique |
| :--- | :--- |
| Automatic Analysis **ignore `sonar-project.properties`** | Ce fichier a donc été **supprimé** du dépôt : il ne configurait rien, et un fichier de configuration inopérant est un piège à modifications. Les valeurs vivent dans l'interface et dans ce document. |
| Automatic Analysis et analyse CI sont **exclusives** | Un scan `sonar-scanner` en CI échoue tant que l'analyse automatique est active. Ne pas rajouter de job `sonar`. |
| Seules la branche par défaut et les PR sont analysées | Les branches de travail (`arena/*`) ne sont pas analysées isolément ; c'est la PR qui l'est. |
| La couverture **n'est pas supportée** | Aucun rapport LCOV ne peut être importé, ni maintenant ni plus tard. Voir §3. |
| Le **périmètre s'élargit** | L'ancien `sonar-project.properties` limitait l'analyse à `src` et `packages/core/src`. L'analyse automatique ne lit aucune liste : elle analyse **tout le dépôt**, y compris `.github/**` et `scripts/**`. Tout ce qui ne doit pas être analysé relève donc des exclusions du §3.1. |

---

## 2. Activer l'analyse automatique

1. Ouvrir le projet `ringotsar_xiangqi-forge` sur <https://sonarcloud.io>.
2. **Administration** > **Analysis Method**.
3. Activer **Automatic Analysis**.
4. La page affiche un contrôle de compatibilité. Un projet TypeScript comme celui-ci est éligible sans réserve : aucune action supplémentaire, l'analyse du tronc démarre d'elle-même.
5. Vérifier sur **Project information** > **Last analysis method** que la mention *« Analyzed by SonarQube Cloud »* apparaît après quelques minutes.

Si le projet propose un bouton **Force Automatic Analysis** sur sa page d'accueil, il ne faut l'utiliser que si le projet a été jugé non éligible — ce qui n'est pas le cas ici (le dépôt est majoritairement TypeScript).

---

## 3. Reporter la portée : quelles valeurs, où

L'analyse automatique détecte seule les langages, les sources et les tests d'un projet TypeScript/React (convention `*.test.ts(x)`, `*.spec.ts`). **Il n'y a donc rien à saisir pour `sonar.sources` ni pour `sonar.tests`.** Seules les exclusions sont à reporter.

⚠️ **Le CSS est un langage supporté et est compté dans les LOC.** Automatic Analysis lit tout le dépôt (voir §1) : le CSS applicatif *et* la charte statique de design-system entrent donc dans le décompte. C'est précisément ce qui a fait dépasser le plafond de 50 000 LOC (voir l'exclusion `apps/design-system/src/styles/**` ci-dessous).

Chemin : **Administration** > **General Settings** > **Analysis scope**, sur le projet.

### 3.1 Fichiers exclus de l'analyse (`sonar.exclusions`)

Section **Files** > **Source File Exclusions** :

```text
.github/**,
docs/**,
design-dist/**,
e2e/**,
**/i18n/locales/**,
src/tests/**,
**/*.test.ts,
**/*.test.tsx,
public/engine/**,
dist/**,
node_modules/**,
playwright-report/**,
test-results/**,
apps/design-system/src/styles/**
```

Pourquoi chaque entrée qui n'est pas évidente :

* **`public/engine/**`** : code Emscripten tiers minifié, déjà exclu de `tsc` et des revues (voir `AGENTS.md`, §5).
* **`.github/**`** : plomberie de workflow et classifieurs de CI, déjà contrôlés par actionlint, ESLint et leurs tests. L'analyse automatique les a fait entrer dans le périmètre, et la règle Sonar sur la variable `PATH` y signale chaque `execFileSync('git', …)` — une alerte structurellement insoluble sans figer `PATH`, ce qui casserait le script sous Windows. Exclus le 20 novembre 2026 pour cette raison.
* **`docs/**` et `design-dist/**`** : documentation et artefact compilé du design system (désormais généré depuis `apps/design-system/` après le retrait de l'ancien HTML statique ; `design-dist/**` reste exclu), afin de ne pas comptabiliser le bundle généré dans le plafond de **50 000 lignes** du plan gratuit SonarQube Cloud.
* **`e2e/**` et `**/i18n/locales/**`** : suites Playwright E2E (~6 000 lignes) et dictionnaires de traduction (~7 100 lignes), exclus des sources pour réduire le volume sous le plafond de **50 000 lignes** en concentrant l'analyse sur le code applicatif (`src/`, `packages/*/src/` et `apps/design-system/src/`). Ces exclusions seules ne suffisent **pas** : le CSS compté par Automatic Analysis les annule (voir ci-dessous), et sans l'exclusion CSS le projet atteint **~51 400 LOC et dépasse le plafond**, ce qui fait refuser l'analyse.
* **`apps/design-system/src/styles/**` (CSS/SCSS)** : la charte de design-system (`charter-*.css`, ~5 200 lignes NLOC) est du CSS statique de référence, pas de la logique applicative. Automatic Analysis lit **tout le dépôt** et comptabilise le CSS comme du code (langage supporté) — c'est ce qui a fait dépasser les 50 000 LOC. Exclure ce répertoire ramène à **~46 200 LOC** (marge ~3 800). Si la marge paraît encore trop faible face à la croissance du dépôt, basculer sur `**/*.css,**/*.scss,**/*.less` (tout le CSS, y compris `src/index.css` et `packages/ui/src/styles.css`) donne **~45 900 LOC** (marge ~4 100) au prix de renoncer à l'analyse CSS.
* **`scripts/**` reste analysé, volontairement.** `generate-coverage-summary.mjs` calcule les taux publiés et est couvert par des tests. Les alertes y sont traitées au cas par cas.
* Les tests (`src/tests/**`, `e2e/**`, `*.test.ts`, `*.test.tsx`, `*.spec.ts`) sont exclus des **sources** mais restés visibles comme **tests** (selon la détection automatique décrite au §3) : Sonar les utilise pour les règles de qualité de test, sans les compter dans le code de production.

### 3.2 Exclusions de duplication (`sonar.cpd.exclusions`)

Section **Duplication** > **Duplication Exclusions** :

```text
**/i18n/locales/**,
**/i18n/translations.ts
```

Les dictionnaires de traduction sont structurellement répétitifs : sans cette exclusion, la duplication mesurée est un artefact de la traduction, pas un défaut de conception.

Deux remarques sur ces deux motifs :

* Ils visent, dans ce dépôt, `packages/core/src/i18n/locales/**` (8 fichiers, ~7 100 lignes) et `packages/core/src/i18n/translations.ts`. Le préfixe `**/` est volontaire : il survit à un déplacement du paquet.
* Les deux motifs `src/modules/i18n/...` qui figuraient dans l'ancien fichier `sonar-project.properties` ont été retirés : **ces chemins n'ont jamais existé** (`git log -- src/modules/i18n/locales` est vide). `src/modules/i18n/` ne contient que du code — un ré-export, le contexte React (220 lignes) et les drapeaux (244 lignes) — où la duplication est un vrai signal, pas un artefact.

### 3.3 Exclusions de couverture (`sonar.coverage.exclusions`) — la décision à prendre

Section **Code coverage** > **Coverage Exclusions** :

```text
**/*
```

Ce `**/*` n'est pas une coquetterie, c'est **la condition pour que la qualité de code reste utilisable**. Voir §4.

---

## 4. Pourquoi la couverture sort de Sonar

Trois faits, dans cet ordre :

1. **L'analyse automatique ne sait pas lire un rapport de couverture.** Ce n'est pas un réglage à trouver : la fonction n'existe pas dans ce mode.
2. **Sans rapport, Sonar compte toutes les lignes comme non couvertes.** La mesure tombe à 0 %, elle n'est pas « absente ».
3. **La porte de qualité par défaut est en lecture seule sur le plan gratuit.** La porte *Sonar way* impose « couverture du nouveau code ≥ 80 % ». Les portes personnalisées sont réservées aux plans **Team et Enterprise** ; le plan gratuit subit donc cette condition sans pouvoir la retirer.

Résultat sans exclusion : chaque PR affiche « Quality Gate failed » sur une mesure de couverture que personne ne peut alimenter. Avec l'exclusion large, Sonar n'a plus aucune ligne à couvrir, la mesure vaut « – » et **la condition n'est jamais évaluée** : la porte juge alors ce qu'elle sait réellement mesurer (bugs, vulnérabilités, dette, points chauds, duplication).

### Où la couverture est réellement mesurée

| Besoin | Outil | Emplacement |
| :--- | :--- | :--- |
| **Bloquer** une érosion de couverture | `bun scripts/ci/generate-coverage-summary.mjs` (seuils globaux `lines >= 88 %`, `functions >= 81 %` ; voir `TD-002` pour `statements`/`branches`) | job `unit-tests`, échec du job |
| **Suivre** les taux à chaque run | `scripts/ci/generate-coverage-summary.mjs` (`coverage/lcov.info`) | résumé du run GitHub |
| **Voir fichier par fichier** | `coverage/lcov.info` + extension *Coverage Gutters* (VS Code) | en local, après `bun run test:coverage` |

C'est un arbitrage assumé : la couverture par fichier disparaît de Sonar, mais elle n'y a jamais été qu'un affichage. Le contrôle, lui, est désormais bloquant côté CI.

---

## 5. Ce que Sonar ne couvrira plus

L'analyse des dépendances (SCA, risques CVE, licences) est une fonction du plan Team : elle disparaît à la fin de l'essai. Le contrôle CVE repose sur **OSV-Scanner** dans le job `checks` (~5 s, lit `bun.lock` en entier, transitives comprises).

Dependabot ne le remplace pas : GitHub ne dérive pas les dépendances d'un `bun.lock`, donc ses alertes ne voient que les dépendances directes de `package.json`, et les mises à jour de sécurité du paquet `bun` ne sont pas supportées par GitHub.

---

## 6. Vérifier que tout est en place

| Contrôle | Attendu |
| :--- | :--- |
| **Project information** > *Last analysis method* | « Analyzed by SonarQube Cloud » |
| Page du projet > mesure **Coverage** | « – » (et non 0,0 %) |
| Porte de qualité sur une PR | rouge **uniquement** pour un vrai motif (bug, vulnérabilité, point chaud non revu, duplication, dette) |
| Workflow CI | aucun job `sonar` ; `unit-tests` sans étape « Upload Coverage for SonarCloud » |
| Secret `SONAR_TOKEN` | supprimé du dépôt (plus aucun job ne le lit) |
| Secret `SONAR_TOKEN` dans SonarCloud | révocable dans **My Account** > **Security** |

---

## 7. Alternative versionnée : `.sonarcloud.properties`

Automatic Analysis accepte un fichier `.sonarcloud.properties` **à la racine de la branche par défaut**, distinct de `sonar-project.properties`. Quand les deux existent, le fichier `.sonarcloud.properties` l'emporte sur les valeurs saisies dans l'interface, pour les propriétés qu'il déclare.

Clés réellement supportées par ce fichier : `sonar.sources`, `sonar.exclusions`, `sonar.inclusions`, `sonar.tests`, `sonar.test.exclusions`, `sonar.test.inclusions`, `sonar.sourceEncoding`, `sonar.cpd.exclusions`.

**`sonar.coverage.exclusions` n'en fait pas partie** : l'exclusion de couverture du §3.3 reste saisie dans l'interface (`**/*`).

**Décision (adoptée) :** ce dépôt versionne désormais **les exclusions de périmètre LOC** dans `.sonarcloud.properties` (`sonar.exclusions`, `sonar.cpd.exclusions`), car c'est précisément la partie qui a fait dépasser le plafond de 50 000 lignes sans qu'aucune revue ne la voie. La couverture reste dans l'interface : c'est le seul « hybride » accepté, et il est borné à une valeur triviale (`**/*`) peu sujette à dérive. La garde `scripts/ci/check-sonar-loc.mjs` recopie ces exclusions dans son code : **si vous modifiez `sonar.exclusions`, mettez à jour la liste `EXCLUDED_*` du script et son test** (`src/tests/check-sonar-loc.test.ts`), sans quoi son estimation dérive.

Garde non bloquante : le job `checks` de `.github/workflows/ci.yml` lance `scripts/ci/check-sonar-loc.mjs` avec `continue-on-error`. Elle n'empêche jamais une fusion ; elle affiche en « Step Summary » une alerte jaune à 47 000 LOC et rouge à 49 500 LOC. L'estimation (NLOC, hors vides et commentaires) suit la référence à environ 1 % près, mais ne remplace pas le décompte réel de SonarCloud.

---

## 8. Références

- [Automatic analysis](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/automatic-analysis) — activation, limites, `.sonarcloud.properties`.
- [Excluding from coverage or duplication](https://docs.sonarsource.com/sonarqube-cloud/managing-your-projects/project-analysis/setting-analysis-scope/exclude-from-coverage-duplication) — chemin exact des exclusions.
- [Managing custom quality gates](https://docs.sonarsource.com/sonarqube-cloud/standards/managing-quality-gates/managing-custom-quality-gates) — disponibilité limitée aux plans Team et Enterprise.

---

## 9. Si vous revenez un jour à une analyse CI

Automatic Analysis et le scanner en CI sont exclusifs, et la suppression de `sonar-project.properties` ne rend pas le retour impossible : il suffit de recréer le fichier à la racine avec les valeurs ci-dessous, puis de désactiver l'analyse automatique (**Administration > Analysis Method**).

```properties
sonar.projectKey=ringotsar_xiangqi-forge
sonar.organization=ringotsar
sonar.sources=src,packages/core/src
sonar.tests=src/tests,e2e
sonar.exclusions=src/tests/**,**/*.test.ts,**/*.test.tsx,public/engine/**,dist/**,node_modules/**,playwright-report/**,test-results/**
sonar.cpd.exclusions=**/i18n/locales/**,**/i18n/translations.ts
sonar.javascript.lcov.reportPaths=coverage/lcov.info
```

Ce retour se justifie seulement si la couverture par fichier dans Sonar devient un besoin réel : c'est la fonction que seul un scan CI sait alimenter.
