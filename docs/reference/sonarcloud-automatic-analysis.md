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
| Le **périmètre s'élargit** | L'ancien `sonar-project.properties` limitait l'analyse à `src` et `packages/core/src`. L'analyse automatique n'a pas de liste de sources : elle analyse **tout le dépôt**, y compris `.github/**` et `scripts/**`, sauf ce que `.sonarcloud.properties` exclut. Tout ce qui ne doit pas être analysé relève donc de `sonar.exclusions` dans `.sonarcloud.properties` (voir §3). |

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

L'analyse automatique détecte seule les langages, les sources et les tests. **Il n'y a donc rien à saisir pour `sonar.sources` ni pour `sonar.tests`.**

Les exclusions de périmètre et de duplication ne se saisissent **pas** dans l'interface. Elles sont dans **`.sonarcloud.properties`**, à la racine du dépôt, avec le motif de chaque entrée en commentaire. Ce fichier est la seule source de vérité, et son comportement de priorité par rapport à l'interface y est documenté.

- Périmètre (`sonar.exclusions`) : voir `.sonarcloud.properties`.
- Duplication (`sonar.cpd.exclusions`) : voir `.sonarcloud.properties`.

Seule la couverture reste à saisir dans l'interface (§3.3), car Sonar ne la lit pas dans ce fichier.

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
| Première analyse de `main` après fusion | compte LOC proche de **46 700** (écart de l'ordre de 1 % toléré) ; au-delà, enquêter (JSON non compté, détection des tests) |
| Écran *Analysis Scope* après fusion | affiche les valeurs de `.sonarcloud.properties` pour `sonar.exclusions` et `sonar.cpd.exclusions` |
| Exclusions source et duplication saisies dans l'interface | **vides** : la valeur du fichier les remplace. La couverture reste saisie dans l'interface |

---

## 7. Configuration versionnée : `.sonarcloud.properties`

Le périmètre est versionné dans `.sonarcloud.properties` (racine de `main`). Le fichier porte lui-même ses commentaires et le comportement de priorité par rapport à l'interface. La couverture (`sonar.coverage.exclusions`) n'est pas une clé de ce fichier et reste dans l'interface (§3.3).

La garde `scripts/ci/check-sonar-loc.mjs` lit ce fichier directement pour estimer les LOC en CI.

---

## 8. Références

- [Automatic analysis](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/automatic-analysis) — activation, limites, `.sonarcloud.properties`.
- [Excluding from coverage or duplication](https://docs.sonarsource.com/sonarqube-cloud/managing-your-projects/project-analysis/setting-analysis-scope/exclude-from-coverage-duplication) — chemin exact des exclusions.
- [Managing custom quality gates](https://docs.sonarsource.com/sonarqube-cloud/standards/managing-quality-gates/managing-custom-quality-gates) — disponibilité limitée aux plans Team et Enterprise.

---

## 9. Si vous revenez un jour à une analyse CI

Automatic Analysis et le scanner en CI sont exclusifs, et la suppression de `sonar-project.properties` ne rend pas le retour impossible : il suffit de recréer le fichier à la racine avec les valeurs ci-dessous, en reprenant les exclusions de `.sonarcloud.properties`, puis de désactiver l'analyse automatique (**Administration > Analysis Method**).

```properties
sonar.projectKey=ringotsar_xiangqi-forge
sonar.organization=ringotsar
sonar.sources=src,packages/core/src
sonar.tests=src/tests,e2e
# sonar.exclusions et sonar.cpd.exclusions : copier telles quelles depuis .sonarcloud.properties (source unique)
sonar.javascript.lcov.reportPaths=coverage/lcov.info
```

Ce retour se justifie seulement si la couverture par fichier dans Sonar devient un besoin réel : c'est la fonction que seul un scan CI sait alimenter.
