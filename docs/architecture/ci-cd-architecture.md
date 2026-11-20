# Architecture CI/CD — Xiangqi Forge

Ce document décrit l'architecture, l'orchestration et les standards de sécurité de la chaîne d'intégration et de déploiement continus (CI/CD) de Xiangqi Forge.

---

## 1. Principes Directeurs

1. **Client-Only (v1) & Zero-Secret** : la v1 de Xiangqi Forge est une SPA statique hébergée sur Cloudflare Pages ; d'éventuels services serveur ultérieurs sont cadrés dans [`docs/roadmap/deferred/server-features-and-accounts.md`](../roadmap/deferred/server-features-and-accounts.md). Aucun secret ne doit fuiter dans le bundle client Vite ni dans les logs de la CI — invariant qui reste vrai avec un backend.
2. **Reproductibilité Déterministe** : Exécution sous Bun 1.4.4 avec verrouillage strict (`bun install --frozen-lockfile --ignore-scripts`).
3. **Orchestration par paliers** : `checks` et `unit-tests` démarrent en parallèle. Les jobs navigateur (`e2e`, `e2e-mobile`) attendent le succès de `checks`. Un échec des contrôles statiques évite d’allouer les runners navigateur. La qualité de code SonarCloud ne consomme plus de runner : elle est produite par *Automatic Analysis* (§3.C).
4. **Optimisation des Ressources** : Mise en cache des binaires Playwright Chromium/WebKit. Les tests navigateur ne sont pas lancés si un contrôle statique échoue, si une PR éligible ne modifie que des commentaires, ou si aucun fichier modifié ne peut influencer l’interface (voir §2).

---

## 2. Vue d'Ensemble du Pipeline

Le workflow est défini dans [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) et orchestré sur tout push et pull request ciblant la branche `main`.

**Il n'y a plus de filtre `paths-ignore` sur les déclencheurs.** Un workflow filtré ne démarre pas : ses checks ne sont donc jamais publiés, et un check requis resterait `Pending` à jamais. Le tri se fait désormais **à l'intérieur** du workflow, par un classifieur dont la sortie conditionne les jobs suivants. Un job sauté par son propre `if:` est publié comme `skipped`, ce que GitHub compte comme un succès — c'est toute la différence avec un workflow qui ne tourne pas.

Le job `checks` compare le commit testé à sa base (le parent côté `main` pour une PR, `github.event.before` pour un push), donc l'ensemble du changement et pas seulement le dernier commit. Trois classifieurs y publient un booléen, chacun répondant à une question différente :

* **Portée du pipeline** ([`.github/ci/code-scope.ts`](../../.github/ci/code-scope.ts), sortie `code-changed`). Remplace l'ancien `paths-ignore` : la valeur passe à `false` quand **tous** les fichiers modifiés sont de la documentation (`docs/**`, `*.md`) ou de la configuration locale d'édition (`.vscode/**`, `*.code-workspace`, `.gitignore`). Dans ce cas `unit-tests`, les deux jobs navigateur et `deploy` sont sautés. Base absente (premier push d'une branche), diff illisible ou fichier inconnu : le pipeline tourne.
* **Portée de l'interface** ([`.github/ci/ui-scope.ts`](../../.github/ci/ui-scope.ts), sortie `ui-changed`). Répond à une autre question : les fichiers modifiés peuvent-ils atteindre l'écran ? Liste volontairement étroite — `.github/**`, `scripts/**`, `docs/**`, `*.md`, `src/tests/**`, `*.d.ts`, métadonnées, `packages/core/src/**` sauf `game-mode/**` et `i18n/**`. Attention, les deux portées ne se recouvrent pas : `scripts/deploy-prod.mjs` n'atteint pas l'écran mais **est** du code testé, donc Vitest tourne et seuls les navigateurs sont sautés.

* **Commentaires seuls** ([`.github/ci/comment-only.ts`](../../.github/ci/comment-only.ts), sortie `skip-browser-tests`). Si le diff se limite à des commentaires ordinaires dans des fichiers existants sous `src/modules/**/*.ts` (hors `.d.ts`), la CI compare aussi les deux bundles de production : Tailwind peut générer du CSS à partir du texte d'un commentaire. Les étapes Playwright desktop (`ui`, `engine`) **et** la suite mobile sont ignorées **uniquement si les bundles sont identiques**. Tout autre changement (code, directive telle que `@ts-ignore`, configuration, ajout, suppression ou renommage de fichier) ou une détection non concluante conserve les tests navigateur.
* **Portée de l'interface** ([`.github/ci/ui-scope.ts`](../../.github/ci/ui-scope.ts), sortie `ui-changed`). La suite mobile est ignorée quand **aucun** fichier modifié ne peut atteindre le rendu. La liste est volontairement étroite : `.github/**`, `scripts/**`, `docs/**`, `*.md`, `src/tests/**`, les `*.d.ts`, les métadonnées d'outillage, et `packages/core/src/**` **sauf** `game-mode/**` (choisit l'écran rendu) et `i18n/**` (fournit les textes). Tout le reste — `src/**` applicatif, `index.css`, `index.html`, `public/**`, `e2e/**`, `vite.config.ts`, `package.json`, `bun.lock` — relance la suite mobile. Un diff illisible ou inattendu la relance aussi : le classifieur ne peut que *conserver* la couverture, jamais la retirer par erreur.

Les trois conditions sont évaluées **au niveau du job** (`if:` sur `needs.checks.outputs.*`), pas étape par étape : le runner ne démarre pas, la facture est nulle, et le statut est quand même publié.

Le déploiement reste soumis à tous les tests habituels : `deploy` exige `code-changed != 'false'` et attend le succès des quatre jobs de gate.

Durées mesurées sur `main` le 2026-11-17 (run `44100360336`, avant optimisation) : `checks` ~30 s, `unit-tests` ~4 min (dont SonarCloud ~2 min 40), `e2e` ~6 min 25 (dont Playwright ~5 min 38), `deploy` ~9 s. Après les optimisations de novembre 2026 (projets Playwright parallélisés, `vite preview` en CI), mesuré sur la PR `n°34` : `unit-tests` ~1 min, `e2e` ~4 min 55 (dont Playwright ~4 min 10 ; le cache navigateur était manqué au premier run car la clé a changé — régime établi ~4 min 35), total pipeline ~5 min. Depuis le sharding sur deux runners (PR `n°35`), mesuré : leg `ui` ~1 min 50, leg `engine` ~3 min 20, total pipeline **~3 min 20** sur ce périmètre historique. Le job `sonar` (~3 min, en parallèle, ~4 min 20 dans un run plus chargé) a depuis été retiré du workflow (§3.C) : il n'allongeait pas le chemin critique, mais il coûtait des minutes de runner. Pour le chemin critique avec le mobile et le temps jusqu’au hook, voir les [durées par job mesurées le 18 novembre](../analyses/ci-cd-e2e-analysis.md) — relevé antérieur au retrait, qui décrit donc encore le job `sonar`.

```mermaid
graph TD
    Trigger([Push ou PR sur main]) --> Checks[Tier 1: Fast Checks<br/>~30s]
    Trigger --> Unit[Tier 1: Unit Tests Vitest<br/>~1min]

    Checks -.->|Succès checks et Playwright requis| E2E[Tier 2: E2E Tests Playwright<br/>~3min20]
    Checks -.->|Succès checks et interface modifiée| E2EMobile[Tier 2: E2E Mobile Tests<br/>~3min50]
    Sonar[SonarCloud Automatic Analysis<br/>côté GitHub, 0 runner]

    subgraph "Checks (Tier 1 - Démarre à t=0)"
        Checks --> Gitleaks[Gitleaks Secret Scan]
        Checks --> OSV[OSV-Scanner Vulnérabilités]
        Checks --> Types[tsc --noEmit]
        Checks --> I18n[check:jsx-literals]
        Checks --> Lint[ESLint]
        Checks --> Format[Prettier]
        Checks --> Workflows[actionlint]
    end

    subgraph "Unit Tests (Tier 1 - Démarre à t=0)"
        Unit --> Vitest[Vitest v8 Coverage<br/>seuils bloquants]
        Vitest --> Summary[Run summary<br/>4 métriques]
    end

    subgraph "E2E Tests (Tier 2 - Démarre après Checks)"
        E2E --> UI[Leg ui: chromium-ui + axe<br/>2 workers]
        E2E --> Engine[Leg engine: chromium-engine<br/>14 tests, 1 worker]
        E2EMobile --> Mobile[Mobile: Pixel 7 + iPhone 14<br/>Chromium + WebKit]
    end

    Checks & Unit & E2E & E2EMobile --> Gate{Tous les jobs de gate au vert ?}
    Gate -->|Oui & push main| Deploy[Job: Deploy Cloudflare<br/>deploy:prod via Hook sécurisé]
    Gate -->|Non| Stop([Échec & Notification PR])
```

---

## 3. Détail des Jobs

### A. Job `checks` (Fast Feedback — timeout : 5 min)
Exécute les contrôles statiques avec Bun 1.4.4 et Node.js 22, sans modifier les fichiers. Le nom du check reste stable pour une règle de protection de `main` (§6).

**Ordre des étapes.** Le job commence par `checkout`, `Setup Bun` puis `code-scope.ts` : le classifieur doit parler avant le reste. Toutes les étapes coûteuses sont ensuite conditionnées à `steps.classify-code.outputs.code-changed != 'false'` — OSV-Scanner, `Setup Node`, cache, installation, ESLint, Prettier, `tsc`, i18n, actionlint, et les deux classifieurs de PR. Sur une PR de documentation, il ne reste donc que `checkout`, le classifieur et **Gitleaks**, qui n'est jamais sauté : un secret se colle aussi bien dans un README que dans du code. Le job reste facturé une minute (arrondi par job, §7), mais il dure quelques secondes au lieu d'une quarantaine, et il ne peut plus échouer sur un téléchargement réseau sans rapport avec la modification.

* **Détection de secrets (Gitleaks)** : Analyse l'historique et le diff Git pour interdire la présence de tokens, clés privées ou webhooks exposés. **Toujours exécutée**, même sur une PR de documentation.
* **Audit des dépendances (Google OSV-Scanner v2.7.1)** : Analyse directement le fichier `bun.lock` contre la base de vulnérabilités open-source OSV.dev. L’URL de téléchargement fixe la version du binaire ; contrairement à actionlint, cette étape ne vérifie pas son empreinte.
* **Vérification de type (`tsc --noEmit`)** : Compile le projet avec les options TypeScript les plus strictes sans émettre de code. C'est l'unique passage de `tsc` du pipeline : le job `e2e` ne le répète pas.
* **Audit i18n (`bun run check:jsx-literals`)** : Signale les textes JSX potentiellement codés en dur pour relecture, sans bloquer la CI.
* **ESLint (`bun run lint`)** : Applique les règles TypeScript et React Hooks, dont l'ordre des hooks et les dépendances des effets. Les règles de format restent dans Prettier.
* **Prettier (`bun run format:check`)** : Vérifie le formatage sans réécrire le dépôt. `bun run format` corrige en local ; les fichiers du moteur, les sorties de build et les chemins ignorés par la CI ne sont pas formatés.
* **actionlint (`bun run lint:workflows`)** : Vérifie la syntaxe, les expressions et les références des workflows. La CI télécharge la version 1.7.12 et vérifie son empreinte SHA-256 avant de l'exécuter. En local, installer la même version sur le `PATH` ; aucun hook Git n'est requis.
* **Classifieurs de changement** : `code-scope.ts` (tous les événements) décide si le pipeline est nécessaire, `ui-scope.ts` et `comment-only.ts` (PRs seulement) décident si les navigateurs le sont. Trois questions distinctes, voir §2. Les deux classifieurs de PR s'exécutent après l'installation : `comment-only.ts` lit les sources TypeScript et reconstruit deux bundles Vite.

### B. Job `unit-tests` (Tests Unitaires & Couverture — ~1 min, timeout: 10 min)
Démarre après `checks` (`needs: [checks]`) et ne tourne pas quand `code-changed` vaut `false`. Valide la logique métier, mesure la couverture et **la fait respecter** :
* **Tests unitaires & couverture (`bun run test:coverage`)** : Exécute l'intégralité de la suite Vitest (règles Xiangqi, protocole moteur UCI, sessions, notation PGN) et génère les formats LCOV (`coverage/lcov.info`) et JSON summary (`coverage/coverage-summary.json`).
* **Résumé de couverture CI (`$GITHUB_STEP_SUMMARY`)** : Exécute `scripts/generate-coverage-summary.mjs` pour injecter automatiquement un tableau markdown récapitulatif des taux de couverture (lignes, branches, fonctions, instructions) directement visible sur la page du run GitHub Actions.
* **Seuil bloquant** : `vite.config.ts` fixe un plancher global (`lines` 88, `statements` 87, `functions` 81, `branches` 80), calé juste sous les valeurs mesurées sur `main`. Un dépassement à la baisse fait échouer `bun run test:coverage` avec un message du type `ERROR: Coverage for lines (88.8%) does not meet global threshold (99%)`, donc le job `unit-tests` échoue aussi. Pour relever le plancher après avoir ajouté des tests, lancer en local `bun run test:coverage --coverage.thresholds.autoUpdate` et committer `vite.config.ts`. Ne pas viser 100 % : les dernières lignes sont des garde-fous défensifs et des branches de plateforme.
* **Aucun artefact de couverture** : `coverage/lcov.info` reste produit en local (éditeurs, SonarLint), mais plus aucun job ne le consomme. L'artefact `coverage-lcov` a été supprimé avec le job `sonar` : il représentait un stockage sans lecteur.

### C. Qualité SonarCloud — *Automatic Analysis* (hors workflow, 0 minute de runner)
L'analyse SonarCloud n'est plus un job. Le projet `ringotsar_xiangqi-forge` utilise **Automatic Analysis** : l'application SonarCloud sur GitHub lit les branches et les PRs directement, sans checkout, sans secret `SONAR_TOKEN`, sans artefact LCOV et **sans consommer de minute GitHub Actions**. L'analyse se relance à chaque push et chaque jour, ce qui rattrape les règles et vulnérabilités nouvellement publiées.
* **Périmètre déclaré** : les valeurs (exclusions de fichiers, de duplication, de couverture) vivent dans l'interface SonarCloud, en *Administration > General Settings > Analysis scope*, et sont recopiées dans le runbook [`sonarcloud-automatic-analysis.md`](./sonarcloud-automatic-analysis.md) pour être relues en revue. `sonar-project.properties` a été **supprimé** : Automatic Analysis l'ignore, et un fichier de configuration qui ne configure rien finit toujours par être modifié par erreur.
* **Couverture : non mesurée par Sonar.** Automatic Analysis ne sait pas importer un rapport LCOV, et sans rapport Sonar compterait toutes les lignes comme non couvertes : la porte de qualité par défaut (lecture seule sur le plan gratuit, qui impose 80 % de couverture sur le nouveau code) échouerait sur chaque PR. La parade est une exclusion de couverture large (`sonar.coverage.exclusions=**/*`) : la mesure vaut « – » et la condition n'est plus évaluée. Le contrôle vit dans Vitest (`test.coverage.thresholds`, §3.B) et les chiffres sont publiés dans le résumé du run. Procédure détaillée : [`sonarcloud-automatic-analysis.md`](./sonarcloud-automatic-analysis.md).
* **Deux modes exclusifs** : un scan `sonar-scanner` en CI échoue tant qu'Automatic Analysis est activé. Ne pas rajouter de job `sonar` sans basculer le projet sur l'analyse CI, et ne jamais le rendre obligatoire (§6).
* **Ce qui n'est plus couvert** : l'analyse des dépendances (SCA, risques CVE) relève du plan payant et disparaît avec l'essai. Le contrôle CVE repose sur **OSV-Scanner** dans `checks` (§3.A), qui lit `bun.lock` en entier, transitives comprises. Dependabot, gratuit, ne le remplace pas : GitHub ne sait pas dériver les dépendances d'un `bun.lock`, donc ses alertes ne voient que les dépendances directes de `package.json`, et les *security updates* du paquet `bun` ne sont pas supportés.

### D. Job `e2e` (Build & Tests Navigateur Desktop — matrice `ui` / `engine`, ~3 min 20, timeout: 10 min)
Démarre après le succès de `checks` (`needs: [checks]`), sauf si `code-changed` vaut `false`, si `ui-changed` vaut `false` ou si la PR ne touche que des commentaires. Valide l'intégration complète de la SPA contre le bundle de production, sur **deux runners en parallèle** (`strategy.matrix.project: [ui, engine]`, `fail-fast: false` pour que chaque suite rapporte même si l'autre échoue). Chaque leg refait la préparation (checkout, install, build, navigateur) puis ne lance que son projet :
* **Build de production (`bun run build:vite`)** : `vite build` seul, sans `tsc` (déjà couvert et garanti par le job `checks`). Vérifie la compilation Vite, l'élimination des `console.log` et l'empaquetage des moteurs WebAssembly (`fairy-stockfish`). Le dossier `dist/` est servi par `vite preview` pendant les tests.
* **Cache Playwright Chromium** : Met en cache `~/.cache/ms-playwright` avec une clé basée sur la version **déclarée** de `@playwright/test` (§4). En cas de cache touché, seules les dépendances système de l'OS (`playwright install-deps chromium`) sont installées, évitant le téléchargement de ~150 Mo.
* **Leg `ui` (`bun run test:e2e:chromium-ui`)** : tests UI existants et deux audits axe ciblés sur la page d'analyse et la modale des paramètres moteur (WCAG 2.1 A/AA, thème clair). Les détails des violations sont joints au rapport Playwright en cas d'échec. Pas de runner supplémentaire.
* **Leg `engine` (`bun run test:e2e:chromium-engine`)** : les 14 tests moteur WASM réel du projet `chromium-engine`, sur 1 worker, seul sur son runner (aucune contention CPU). `--no-deps` empêche de relancer le projet UI : sans lui, `dependencies` le ré-exécuterait d'abord.
* Captures d'écran uniquement en cas d'échec en CI.
* **Rapports d'échec** : Archive automatiquement le rapport HTML et les traces Playwright pendant 7 jours en cas d'échec, sous deux artifacts distincts (`playwright-report-ui`, `playwright-report-engine`).

### E. Job `e2e-mobile` (Tests Navigateur Mobile — ~3 min 50, timeout: 10 min)
Démarre après le succès de `checks` (`needs: [checks]`), sauf si l'une des trois conditions du §2 vaut `false`. Valide les résolutions mobiles (Pixel 7 Chromium + iPhone 14 WebKit).
* **Build de production (`bun run build:vite`)** : bundle de production servi par Vite preview.
* **Cache Playwright Mobile** : Met en cache `~/.cache/ms-playwright` pour Chromium et WebKit.
* **Tests Playwright Mobile (`bun run test:e2e:mobile`)** : neuf scénarios par projet : responsive layout, navigation drawer, PGN, tap non forcé, actions menu/PGN/moteur à 320 × 568, prises avec horloges et icônes, six groupes de prises avec noms longs et retournement, capacités COI/SAB et paysage (Pixel 7 Chromium + iPhone 14 WebKit). Les tests de régression visuelle (`mobile-visual.spec.ts`) sont isolés sous `bun run test:e2e:visual` / `test:e2e:visual:update`.
* **Rapports d'échec** : Archive automatiquement le rapport HTML sous l'artifact `playwright-report-mobile`.

### F. Job `deploy` (Déploiement Continu — Conditionnel, timeout: 3 min)
Déclenché uniquement lors d'un `push` sur la branche `main`, après succès des 4 jobs de gate (`checks`, `unit-tests`, `e2e`, `e2e-mobile`) et à condition que `code-changed` ne vaille pas `false` — une fusion de documentation ne redéploie donc pas :
* Exécute `scripts/deploy-prod.mjs` directement avec le Node.js préinstallé du runner (`node scripts/deploy-prod.mjs`, sans setup Bun : le script est sans dépendance).
* Lit la variable `CLOUDFLARE_DEPLOY_HOOK_URL`, masque systématiquement le token dans les logs et déclenche la mise à jour de Cloudflare Pages. Le succès du job confirme l’acceptation du hook, pas la révision effectivement servie.

---

### G. Workflow manuel `visual-validation.yml` (preuves G0, sans déploiement)

Le workflow [Web visual validation](../../.github/workflows/visual-validation.yml) est séparé
des quatre jobs de gate existants. Il se lance volontairement sur une référence committée,
après sa mise à disposition sur la branche par défaut. Il ne modifie aucune protection de
branche et ne lance aucun déploiement.

- **Environnement :** Ubuntu 24.04, Node 22, Bun 1.4.4, installation figée, build de production,
  Chromium et WebKit fournis par la version de Playwright du lockfile ; un worker de test.
- **`compare` (défaut) :** `test:e2e:visual`, 12 captures et deux contrôles de dimensions.
  `updateSnapshots: 'none'` fait échouer les références manquantes comme les écarts.
- **`propose` :** `test:e2e:visual:update --update-snapshots=all` (flag porté par le script npm)
  produit des candidats à relire ; un run vert dans ce mode n’est pas une comparaison validée.
- **Traçabilité :** manifeste SHA/lockfile/outils/navigateurs/image runner, liste de polices et
  rapport Playwright archivés avec les images pendant 14 jours, même en cas d’échec.
- **Sécurité :** actions épinglées par SHA, `contents: read`, credentials de checkout non
  persistés ; aucun commit/push, secret de déploiement, auto-acceptation d’image ou test natif.
- **Revue :** copier seulement les PNG approuvés dans `e2e/mobile-visual.spec.ts-snapshots/`,
  soumettre leur référence de run/SHA en revue, puis comparer la révision avec ces baselines.

Le résultat est une preuve à joindre à G0 dans la roadmap, pas un substitut aux tests sur
vrai Android/iPhone. La [procédure commune](../test-plans/mobile-test-plan.md), §8.1, décrit
l’exécution ; le [relevé local](../test-plans/g0-prevalidation-report.md) distingue les preuves
réellement obtenues de la préparation. Aucun run de ce workflow n’est déclaré à sa création.

## 4. Matrice des Caches et Performances

| Cache entre runs | Emplacement | Clé |
| :--- | :--- | :--- |
| **Bun Package Store** | `~/.bun/install/cache` | `${{ runner.os }}-bun-${{ hashFiles('bun.lock') }}` (repli sur le préfixe OS/Bun) |
| **Playwright desktop** (Chromium) | `~/.cache/ms-playwright` | `${{ runner.os }}-playwright-<plage>` |
| **Playwright mobile** (Chromium + WebKit) | `~/.cache/ms-playwright` | `${{ runner.os }}-playwright-mobile-<plage>` |

`<plage>` vient de `devDependencies['@playwright/test']` dans `package.json`, pas du paquet installé. Le job mobile lance `playwright install --with-deps chromium webkit` même après restauration du cache. Il n’y a pas de cache Vitest partagé entre runs, et plus aucun artefact de couverture n’est publié : le rapport LCOV ne sert qu’en local, puisqu’Automatic Analysis ne peut pas l’importer (§3.C).

---

## 5. Matrice des Secrets & Permissions

### Permissions minimales du workflow
```yaml
permissions:
  contents: read        # Lecture du code source
```

Seul `checks` (Gitleaks) déclare en plus `pull-requests: read` au niveau du job.

### Secrets GitHub Actions

| Nom du Secret | Obligatoire | Usage |
| :--- | :--- | :--- |
| `CLOUDFLARE_DEPLOY_HOOK_URL` | Oui (pour CD) | URL du webhook de déploiement Cloudflare Pages (masquée dans les logs). |
| `GITHUB_TOKEN` | Automatique | Fourni par GitHub Actions pour l'action Gitleaks et les statuts de checks. |

---

## 6. Protection de Branche (GitHub Settings)

### État vérifié le 20 novembre 2026 : **aucune protection active**

`GET /repos/ringotsar/xiangqi-forge/branches/main` retourne `protection.enabled = false` avec `required_status_checks.checks = []` et `enforcement_level = "off"`. Aucun statut n'est donc requis aujourd'hui : la PR #77 a été fusionnée avec deux checks rouges et un `mergeStateStatus` à `UNSTABLE` au lieu de `BLOCKED`.

L'endpoint `/branches/main/protection` répond `403 Resource not accessible by integration` avec un jeton d'installation, même quand le compte a les droits d'administration : c'est une limite de permission du jeton, pas une absence de droits. `/branches/main` est le contournement fiable.

Les *rulesets* ne sont pas une alternative ici : sur un dépôt privé sans GitHub Pro, l'API répond `Upgrade to GitHub Pro or make this repository public to enable this feature`.

Vérification en une commande :

```bash
gh api repos/ringotsar/xiangqi-forge/branches/main --jq '.protection'
```

### Les cinq statuts à rendre obligatoires

Le YAML ne protège pas à lui seul la fusion sur `main`. Les cinq statuts à rendre obligatoires (**Required status checks**) dans les règles de branche sont :
1. `checks` : `Fast Checks (Gitleaks, OSV-Scanner, Types, i18n)`
2. `unit-tests` : `Unit & Integration Tests (Vitest)`
3. `e2e` : `End-to-End Tests (ui)` et `End-to-End Tests (engine)`
4. `e2e-mobile` : `End-to-End Mobile Tests`

**Un job sauté compte comme un succès.** La documentation GitHub est explicite : « A job that is skipped will report its status as "Success". It will not prevent a pull request from merging, even if it is a required check. » Et les checks requis n'acceptent que trois états : `successful`, `skipped` ou `neutral`. Comme les cinq jobs sont sautés par leur propre `if:` et non par un filtre de déclencheur, **chacun reste publié** : activer la protection de branche ne bloquera aucune PR, y compris une PR de documentation.

L'analyse SonarCloud n'apparaît plus comme statut de ce workflow. Si le compte SonarCloud publie un statut de PR (app GitHub), il doit rester **informationnel** : ne jamais le rendre obligatoire, une panne ou un quota côté Sonar bloquerait alors le merge et le déploiement.

### Le piège historique a été supprimé

Jusqu'au 20 novembre 2026, le workflow portait `paths-ignore` : une PR de documentation seule **ne déclenchait rien du tout**. Tant qu'aucun check n'était obligatoire, cela ne se voyait pas. Le jour où l'un d'eux serait devenu obligatoire, cette PR n'aurait jamais reçu son statut et serait restée `BLOCKED` indéfiniment — sans qu'aucun réglage du YAML puisse le corriger depuis l'intérieur du workflow.

Ce filtre a été retiré et remplacé par `code-scope.ts` (§2). Le coût est réel mais borné : une PR de documentation lance désormais le seul job `checks` (~1 min), les quatre autres étant sautés gratuitement.

Avant d'activer la protection, vérifier une fois le comportement sur une PR de documentation seule. Voir aussi l'[analyse CI/CD](../analyses/ci-cd-e2e-analysis.md).

---

## 7. Coût des Minutes GitHub Actions

Le dépôt est privé : chaque job exécuté est facturé au runner Linux 2 cœurs (0,006 $/min en 2026, arrondi **par job** à la minute supérieure), dans la limite des 2 000 minutes et 500 Mo d'artefacts inclus mensuellement dans l'offre gratuite.

Relevé du **19 novembre 2026**, sur les 123 runs et 733 jobs déclenchés depuis le 1er novembre :

| Job | Runs | Minutes facturées | Moyenne / run |
| :--- | ---: | ---: | ---: |
| `e2e-mobile` | 72 | 372 | 5,2 |
| `sonar` (retiré) | 84 | 350 | 4,2 |
| `e2e` leg `engine` | 81 | 319 | 3,9 |
| `e2e` leg `ui` | 81 | 266 | 3,3 |
| `e2e` build & installation (runs antérieurs au sharding) | 36 | 203 | 5,6 |
| `unit-tests` | 88 | 181 | 2,1 |
| `unit-tests` + `sonar` (workflow antérieur) | 33 | 156 | 4,7 |
| `checks` | 120 | 122 | 1,0 |
| `deploy` | 46 | 39 | 0,8 |

Total : 1 688,8 minutes brutes → **2 017 minutes facturées** (+19 % d'arrondi par job), soit ≈ 12,10 $ brut et **0,10 $ net** après les 2 000 minutes incluses. Artefacts : 398,9 Mo sur 500 Mo inclus, donc 0 $ — mais la marge est mince.

### Leviers appliqués ou à l'étude

| Levier | Effet | Coût de maintenance |
| :--- | :--- | :--- |
| Retrait du job `sonar` (§3.C) | **−350 min/mois** | nul : analyse transférée côté SonarCloud |
| Classifieurs de portée (§2) | −0 à −250 min/mois selon la part de PRs inertes ; à mesurer sur les runs suivants | ~150 lignes testées, deux classifieurs à relire |
| Remplacement de `paths-ignore` par `code-scope.ts` | **+~1 min par PR de documentation** — plancher incompressible : GitHub arrondit chaque job à la minute supérieure, donc sauter des étapes ne réduit pas la facture, seulement la durée. En échange, tous les statuts sont publiés | nul côté maintenance, un classifieur de plus |
| Seuils de couverture Vitest | 0 min : ils s'exécutent dans `unit-tests` | nul |
| OSV-Scanner au lieu du SCA Sonar | 0 min : ~5 s dans `checks` | nul |
| Dependabot | 0 min pour les alertes (calcul côté GitHub), mais chaque PR de mise à jour consomme ~2 min de CI | configuration `dependabot.yml` à écrire |

Le retrait de `sonar` suffit à repasser sous le quota gratuit. Au-delà, les deux leviers restants sont le sharding du mobile (déjà en place pour le desktop) et le regroupement des mises à jour Dependabot en une PR mensuelle.
