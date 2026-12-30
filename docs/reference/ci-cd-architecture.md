# Architecture CI/CD — Xiangqi Forge

Ce document décrit l'architecture, l'orchestration et les standards de sécurité de la chaîne d'intégration et de déploiement continus (CI/CD) de Xiangqi Forge.

---

## 1. Principes Directeurs

1. **Client-Only (v1) & Zero-Secret** : la v1 de Xiangqi Forge est une SPA statique hébergée sur Cloudflare Workers (static assets) ; d'éventuels services serveur ultérieurs sont cadrés dans [`docs/roadmap/deferred/server-features-and-accounts.md`](../roadmap/deferred/server-features-and-accounts.md). Aucun secret ne doit fuiter dans le bundle client Vite ni dans les logs de la CI — invariant qui reste vrai avec un backend.
2. **Reproductibilité Déterministe** : Exécution sous Bun 1.5.0 avec verrouillage strict (`bun install --frozen-lockfile --ignore-scripts`).
3. **Orchestration par paliers** : `checks` et `build` démarrent en parallèle dès le début ; `checks` vérifie les règles statiques et détermine la portée du changement, tandis que `build` exécute aussi `code-scope.ts` en première étape pour ne compiler qu'une seule fois lorsque le code est touché ; `unit-tests` attend `checks` et les quatre legs navigateur (`e2e-ui`, `e2e-engine`, `e2e-mobile-chrome`, `e2e-mobile-safari`) attendent `checks` et `build`, puis téléchargent ce bundle unique au lieu de recompiler. Un échec des contrôles statiques (ou une PR hors périmètre) évite d'allouer les runners suivants. La qualité de code SonarCloud ne consomme plus de runner : elle est produite par *Automatic Analysis* (§3.C).
4. **Optimisation des Ressources** : Mise en cache des binaires Playwright Chromium/WebKit selon la version exacte installée, et de `~/.bun/install/cache` sur tous les jobs Bun (y compris `deploy-alpha`). Les tests navigateur ne sont pas lancés si un contrôle statique échoue, si une PR éligible ne modifie que des commentaires, ou si aucun fichier modifié ne peut influencer l'interface (voir §2). Sur `main`, `cancel-in-progress` est désactivé pour ne jamais interrompre un déploiement Alpha en cours. Le bundle de production est compilé une fois puis partagé : les quatre legs navigateur et le déploiement manipulent les mêmes octets, ce qui ferme l'écart entre « testé » et « publié » (§3.A bis).

---

## 2. Vue d'Ensemble du Pipeline

Le workflow est défini dans [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) et orchestré sur tout push et pull request ciblant la branche `main`.

**Il n'y a plus de filtre `paths-ignore` sur les déclencheurs.** Un workflow filtré ne démarre pas : ses checks ne sont donc jamais publiés, et un check requis resterait `Pending` à jamais. Le tri se fait désormais **à l'intérieur** du workflow, par un classifieur dont la sortie conditionne les jobs suivants. Un job sauté par son propre `if:` est publié comme `skipped`, ce que GitHub compte comme un succès — c'est toute la différence avec un workflow qui ne tourne pas.

**Une PR en brouillon ne paie pas le contrôle complet.** Les six jobs lourds — `unit-tests` et les cinq legs navigateur (`e2e-ui`, `e2e-engine`, `e2e-mobile-chrome`, `e2e-mobile-safari`, `e2e-design`) — ne s'exécutent que sur une PR prête. Un brouillon n'exécute que `checks`, `build` (si l'application est impactée) et `build-design` (si la charte ou un paquet partagé est impacté), sautant les six jobs lourds. Le passage en relecture (`ready_for_review`) déclenche le reste sur le diff final, **une seule fois** ; une poussée ultérieure le relance, puisque le diff a changé. Les déclencheurs de `pull_request` listent donc `opened`, `synchronize`, `reopened` et `ready_for_review` : `types:` remplace la liste par défaut, et oublier `synchronize` couperait la CI à chaque poussée sans que rien ne le signale.

**Le déploiement ne peut pas rester en plan.** Un job sauté par sa propre condition entraîne le saut de tous ceux qui en dépendent. `deploy-alpha` continue malgré les jobs de tests sautés par le garde-fou, mais exige que `checks` et `build` confirment `code-changed != 'false'` et que `build` ait réussi (`needs.build.result == 'success'`) : une modification de documentation s'arrête dans `build` avant la compilation et ne tente jamais de déployer un artefact absent. `verify-alpha` ne s'exécute qu'après un déploiement réussi.

**Le rejeu sur `main` a un garde-fou d'arbre** ([`.github/ci/tree-guard.ts`](../../.github/ci/tree-guard.ts)). Le ruleset exige une PR à jour avant fusion (§6), donc le commit de fusion porte exactement l'arbre de la branche déjà validée : le garde-fou compare les deux arbres et saute les jobs lourds quand ils sont identiques. Il demande le rejeu complet dès qu'il ne peut pas le prouver — aucune PR associée, récupération impossible, historique trop court, ou fusion touchant `.github/workflows/ci.yml`, `.github/actions/**`, `.github/ci/**`, `bun.lock` ou `package.json`, c'est-à-dire la machinerie CI qui produit le verdict lui-même. La variable de dépôt `FORCE_FULL_SUITE=true` force le rejeu, pour le jour où le garde-fou se trompe. Sur un changement qui atteint le code, un rejeu évité coûte `checks`, `build`, `deploy-alpha` et `verify-alpha`.

**Un push documentaire ne peut pas masquer du code encore absent d'Alpha.** Le groupe `concurrency` peut remplacer une exécution en attente sur `main` par la plus récente, même si `cancel-in-progress` ne touche pas l'exécution en cours. Avant de sauter le pipeline pour un push documentaire, `code-scope.ts` lit le dernier déploiement de l'environnement Alpha et son état, puis vérifie que le dernier passage CI pour ce même commit a réussi `Deploy Alpha` et `Verify Alpha deployment`. Cette recherche est bornée à quatre requêtes, quelle que soit la longueur de l'historique. Si une vérification échoue ou n'est pas terminée — même après un déploiement réussi —, le pipeline tourne par prudence au lieu de revenir à une réussite plus ancienne. Si le commit vérifié ne contient pas tout le code courant, compilation et déploiement tournent **et** `code-scope.ts` émet `app-catchup=true` (symétriquement, `design-scope.ts` émet `design-catchup=true` pour la charte). Ces deux drapeaux de rattrapage outrepassent `run-heavy == 'false'` (de `tree-guard.ts`) et les filtres `ui-scope.ts` : aucun commit applicatif ou charte cassé ne peut donc être rattrapé et déployé sans repasser `unit-tests` et ses suites E2E. Un push documentaire sans code en attente garde son parcours court : compilation et déploiement sont sautés, mais les contrôles de documentation restent exécutés.

Le job `checks` compare le commit testé à sa base (le parent côté `main` pour une PR, `github.event.before` pour un push), donc l'ensemble du changement et pas seulement le dernier commit. Quatre classifieurs y publient un booléen, chacun répondant à une question différente :

* **Portée du pipeline** ([`.github/ci/code-scope.ts`](../../.github/ci/code-scope.ts), sorties `code-changed`, `docs-changed`, `app-changed`). Remplace l'ancien `paths-ignore` : `code-changed` passe à `false` quand **tous** les fichiers modifiés sont de la documentation (`docs/**`, `*.md`), des sources graphiques hors paquet (`assets-src/**`), la licence (`LICENSE`) ou de la configuration locale d'édition et d'agents (`.vscode/**`, `.agents/**`, `.opencode/**`, `*.code-workspace`, `.gitignore`, `.gitattributes`, `.editorconfig`). Un changement exclusif à la charte graphique (`apps/design-system/**`, `e2e/design-system.spec.ts`, `wrangler.design.json`) garde `code-changed=true` (afin d'exécuter `checks` et `unit-tests`) tout en émettant `app-changed=false` pour sauter `build`, les E2E applicatifs et `deploy-alpha`. Pour un push documentaire ou charte sur `main`, `code-scope.ts` vérifie aussi le dernier déploiement Alpha vérifié afin de ne jamais masquer un commit applicatif en attente.
* **Portée du design system** ([`.github/ci/design-scope.ts`](../../.github/ci/design-scope.ts), sortie `design-changed`, mode `--check-range <base> <head>`). Active `build-design` (en parallèle de `checks` et `build`, artefact `xiangqi-forge-design-dist`), `e2e-design` (`chromium-design`, `bun run test:e2e:design`), `deploy-design-alpha` et `verify-design-alpha` (`--profile design`) uniquement lorsqu'un fichier pouvant affecter `apps/design-system/` change (paquets `@xiangqi-forge/ui`, `@xiangqi-forge/design`, `packages/core/src/xiangqi-core/`, visuels de marque autorisés dans `apps/design-system/vite.config.ts`, configs partagées, `wrangler.design.json`, `e2e/design-system.spec.ts`). Un garde-fou d'arbre d'imports AST (`src/tests/ci-design-scope.test.ts`) garantit l'exhaustivité de ce filtre. Sur `push` vers `main`, `design-scope.ts` vérifie le dernier déploiement `design-alpha` réussi.
* **Portée par sous-ensemble E2E** ([`.github/ci/ui-scope.ts`](../../.github/ci/ui-scope.ts), sorties `ui-changed`, `run-e2e-ui`, `e2e-ui-specs`, `run-e2e-engine`, `run-e2e-mobile-chrome`, `run-e2e-mobile-safari`, `run-e2e-design`). Répond à la question : *quels runners Playwright une PR (ou un push sur `main` exigeant encore les jobs lourds, `run-heavy == 'true'`) peut-elle impacter ?*
  * Les fichiers purement inertes pour l'écran et hors machinerie navigateur de `ci.yml` (`.github/workflows/**` hors `ci.yml`, `.github/ci/**` hors `ui-scope.ts`, `design-scope.ts`, `git-paths.ts`, `comment-only.ts` et `resolve-executable.ts`, `.github/{ISSUE_TEMPLATE,agents}/**`, `.github/dependabot.yml`, `scripts/**`, `bunfig.toml`, `.prettierrc*`, `.prettierignore`, `osv-scanner.toml`, `docs/**`, `*.md`, `assets-src/**`, `LICENSE`, `src/tests/**`, `*.d.ts`, `.vscode/**`, `.agents/**`, `.opencode/**`, métadonnées, `packages/core/src/**` hors `game-mode/**`, `i18n/**` et `engine/**`) ne lancent aucun navigateur applicatif (`run-e2e-ui=false`).
  * `e2e/mobile-visual.spec.ts` et ses snapshots ne lancent aucun des 5 legs CI (gérés par `visual-validation.yml`).
  * Un changement exclusif à la charte graphique active uniquement `e2e-design` (`chromium-design`, 21 tests sur `http://127.0.0.1:5174`). Inversement, un changement purement applicatif active les legs applicatifs (`E2E_TARGET=app`) et laisse `run-e2e-design=false`. Les entrées partagées (`@xiangqi-forge/ui`, `@xiangqi-forge/design`, `packages/core/src/xiangqi-core/**`, visuels de marque autorisés, `playwright.config.ts`, `package.json`, `bun.lock`) et la machinerie navigateur de `ci.yml` activent les legs applicatifs concernés et `e2e-design`.
  * Une modification portant uniquement sur un ou plusieurs fichiers `e2e/*.spec.ts` ne relance que le(s) leg(s) correspondant(s), et publie dans `e2e-ui-specs` la liste exacte des fichiers `.spec.ts` de bureau modifiés afin que `e2e-ui` n'exécute que ceux-ci (avec repli sur la tranche entière si un fichier `.spec.ts` a été supprimé).
  * `packages/core/src/engine/**` relance `e2e-engine` seul ; inversement, `src/index.css`, `src/modules/audio/**`, les composants purement mobiles (`MobileBoard*`, `MobileMoveStrip`, `CompactEvalStrip`), les locales i18n, les thèmes/licence et les icônes `public/` (hors `public/engine/` et `public/_headers`) sautent `e2e-engine` tout en conservant `e2e-ui` et le mobile.
  * Tout autre fichier (ou diff illisible) relance par défaut les 5 legs (*fail-safe*).

* **Commentaires seuls** ([`.github/ci/comment-only.ts`](../../.github/ci/comment-only.ts), sortie `skip-browser-tests`). Si le diff se limite à des commentaires ordinaires dans des fichiers existants sous `src/modules/**/*.ts` ou `packages/core/src/**/*.ts` (hors `.d.ts`), la CI compare aussi les deux bundles de production : Tailwind peut générer du CSS à partir du texte d'un commentaire. Les cinq jobs Playwright sont ignorés **uniquement si les bundles sont identiques**. Tout autre changement (code, directive telle que `@ts-ignore`, configuration, ajout, suppression ou renommage de fichier) ou une détection non concluante conserve les tests navigateur.

**Promotion unifiée** ([`.github/workflows/promote.yml`](../../.github/workflows/promote.yml)). Trois cibles (`beta`, `production`, `design`) : `design` publie uniquement `design.xiangqiforge.com` depuis un run `design-alpha` vérifié ; `production` publie l'app et synchronise `design.xiangqiforge.com` via `.github/ci/resolve-design-release.sh` uniquement si la charte a changé depuis sa dernière mise en production **vérifiée** — le SHA en ligne est lu dans le reçu de provenance `xiangqi-forge-design-release` déposé par `verify-design-production` après vérification du site en direct (conservé 90 jours), avec repli sur le tag Git annoté non expirant `design-production-verified` mis à jour au même moment, et jamais dans le déploiement d'environnement `design` (dont le SHA est le commit de dispatch, pas le commit promu) ; sans reçu ni tag fiable, la synchronisation a lieu plutôt que d'être sautée (sans jamais recompiler d'artefact non testé).

Les conditions sont évaluées **au niveau de chaque job** (`if:` sur `needs.checks.outputs.*`), pas étape par étape : un leg sauté ne démarre pas de runner, la facture est nulle, et son statut requis reste publié comme `skipped`.

Pour un changement qui atteint le code, `deploy-alpha` récupère le bundle produit par `build`, vérifie son empreinte SHA-256 puis le publie, **sans recompiler** ; un échec du build ou des tests empêche le déploiement. Pour une modification de documentation, la compilation dans `build`, les tests unitaires et les navigateurs sont sautés (`build` exécute seulement `code-scope.ts` en parallèle de `checks`) ; seuls les contrôles de documentation restent dans `checks`, donc Alpha n'est ni redéployé ni vérifié. Après un déploiement réussi, `verify-alpha` interroge le site réel et publie son verdict (§3.F bis).

Durées mesurées sur `main` le 2026-11-17 (run `44100360336`, avant optimisation) : `checks` ~30 s, `unit-tests` ~4 min (dont SonarCloud ~2 min 40), `e2e` ~6 min 25 (dont Playwright ~5 min 38), `deploy` ~9 s. Après les optimisations de novembre 2026 (projets Playwright parallélisés, `vite preview` en CI), mesuré sur la PR `n°34` : `unit-tests` ~1 min, `e2e` ~4 min 55 (dont Playwright ~4 min 10 ; le cache navigateur était manqué au premier run car la clé a changé — régime établi ~4 min 35), total pipeline ~5 min. Depuis le sharding sur deux runners (PR `n°35`), mesuré : leg `ui` ~1 min 50, leg `engine` ~3 min 20, total pipeline **~3 min 20** sur ce périmètre historique. Le job `sonar` (~3 min, en parallèle, ~4 min 20 dans un run plus chargé) a depuis été retiré du workflow (§3.C) : il n'allongeait pas le chemin critique, mais il coûtait des minutes de runner. Pour le chemin critique avec le mobile et le temps jusqu’au hook, voir les [durées par job mesurées le 18 novembre](../explanation/ci-cd-e2e-analysis.md) — relevé antérieur au retrait, qui décrit donc encore le job `sonar`.

```mermaid
graph TD
    Trigger(["Push ou PR sur main"]) --> Checks["Tier 1: Fast Checks<br/>~1 min 10"]
    Trigger --> Build["Tier 1b: Build partagé<br/>~35 s, en parallèle"]
    Trigger --> BuildDesign["Tier 1b: Build design system<br/>en parallèle si charte impactée"]

    Checks -.->|"code-changed ou design-changed"| Unit["Tier 1c: Unit Tests bun test<br/>~30 s"]
    Checks & Build -.->|"Playwright app requis"| E2E["Tier 2: E2E Tests<br/>~4-5 min"]
    Checks & Build -.->|"Interface modifiée"| E2EMobile["Tier 2: E2E Mobile<br/>~2 min 30 - 4 min"]
    Checks & BuildDesign -.->|"Charte impactée"| E2EDesign["Leg design: chromium-design<br/>21 tests, port 5174"]
    Sonar["SonarCloud Automatic Analysis<br/>côté GitHub, 0 runner"]

    subgraph "Checks (Tier 1 - Démarre à t=0)"
        Checks --> Gitleaks["Gitleaks Secret Scan"]
        Checks --> OSV["OSV-Scanner Vulnérabilités"]
        Checks --> Types["bun check"]
        Checks --> I18n["check:jsx-literals"]
        Checks --> Lint["bun lint + bun fmt"]
        Checks --> Workflows["actionlint + shellcheck"]
    end

    subgraph "Build partagé (Tier 1b)"
        Build --> Vite["vite build<br/>bun check déjà passé en checks"]
        Vite --> Sum["Empreintes SHA-256"]
        Sum --> DryRun["wrangler --dry-run<br/>alpha / beta / production"]
        DryRun --> Artefact[("Artefact dist/<br/>7 j sur main, 1 j sur PR")]
        BuildDesign --> ArtefactDesign[("Artefact design-dist/<br/>90 j sur main, 1 j sur PR")]
    end

    subgraph "Unit Tests (Tier 1c - Après checks)"
        Unit --> Cov["bun test LCOV Coverage<br/>seuils globaux"]
        Cov --> Summary["Run summary<br/>lines & functions"]
    end

    subgraph "E2E Tests (Tier 2 - Démarre après build)"
        E2E --> UI["Leg ui: chromium-ui + axe<br/>2 workers"]
        E2E --> Engine["Leg engine: chromium-engine<br/>9 tests, 1 worker"]
        E2EMobile --> MobileChrome["Leg mobile-chrome: Pixel 7<br/>34 tests, Chromium"]
        E2EMobile --> MobileSafari["Leg mobile-safari: iPhone 14<br/>16 tests @webkit, WebKit, macos-26"]
        Artefact -.->|téléchargé| UI
        Artefact -.->|téléchargé| Engine
        Artefact -.->|téléchargé| MobileChrome
        Artefact -.->|téléchargé| MobileSafari
        ArtefactDesign -.->|téléchargé| E2EDesign
    end

    Checks & Build & Unit & E2E & E2EMobile --> Gate{"Jobs app au vert ?"}
    Gate -->|"Oui & push main"| Deploy["Job: Deploy Alpha<br/>publie l'artefact testé"]
    Deploy --> Verify["Job: Verify Alpha<br/>en-têtes, empreinte, assets"]
    Gate -->|Non| Stop(["Échec & Notification PR"])

    Checks & BuildDesign & Unit & E2EDesign --> GateDesign{"Charte au vert ?"}
    GateDesign -->|"Oui & push main"| DeployDesign["Job: Deploy Design Alpha"]
    DeployDesign --> VerifyDesign["Job: Verify Design Alpha<br/>--profile design"]
```

---

## 3. Détail des Jobs

### A. Job `checks` (Fast Feedback — timeout : 5 min)
Exécute les contrôles statiques avec Bun 1.5.0 et Node.js 26, sans modifier les fichiers. Le nom du check reste stable pour une règle de protection de `main` (§6).

**Ordre des étapes.** Le job commence par `checkout`, `Setup Bun`, `code-scope.ts` puis `design-scope.ts` : les classifieurs doivent parler avant le reste. Toutes les étapes coûteuses sont ensuite conditionnées à `steps.classify-code.outputs.code-changed != 'false' || steps.classify-design.outputs.design-changed != 'false'` — cache des outils externes (`~/.cache/ci-tools`), OSV-Scanner, `Setup Node`, cache Bun, installation, exécution parallèle en quatre voies des contrôles en lecture seule (`bun check`, `bun lint` + i18n, `bun fmt`, `actionlint` + `shellcheck` + tests de provenance et retour arrière), puis classifieurs navigateur (`comment-only.ts` sur PR, puis `ui-scope.ts` après `tree-guard.ts`). Sur une PR de documentation, il ne reste donc que `checkout`, les classifieurs et **Gitleaks**, qui n'est jamais sauté : un secret se colle aussi bien dans un README que dans du code. Le job reste facturé une minute (arrondi par job, §7), mais il dure quelques secondes sur de la documentation et reste sous la minute sur un changement de code.

* **Détection de secrets (Gitleaks)** : Analyse l'historique et le diff Git pour interdire la présence de tokens, clés privées ou webhooks exposés. **Toujours exécutée**, même sur une PR de documentation.
* **Audit des dépendances (Google OSV-Scanner v2.7.1)** : Analyse directement le fichier `bun.lock` contre la base de vulnérabilités open-source OSV.dev. Le binaire est mis en cache sous `~/.cache/ci-tools` et systématiquement vérifié par empreinte SHA-256 avant exécution (avec retéléchargement automatique vérifié en cas d'absence ou d'altération). Un workflow planifié hebdomadaire ([`security-audit.yml`](../../.github/workflows/security-audit.yml)) réutilise ce même cache vérifié chaque lundi même en l'absence de commit.
* **Vérification de type (`bun run typecheck`)** : Exécute `bun check` sur les sept configurations TypeScript (`tsconfig.json`, `tsconfig.tests.json`, `tsconfig.node.json`, `packages/core/tsconfig.json`, `packages/design/tsconfig.json`, `packages/ui/tsconfig.json`, `apps/design-system/tsconfig.json`) avec les options strictes sans émettre de code. C'est l'unique passage de vérification de types du pipeline : ni `build` ni les legs `e2e` ne le répètent.
* **Audit i18n (`bun run check:jsx-literals`)** : Signale les textes JSX potentiellement codés en dur pour relecture (en stdout et dans `$GITHUB_STEP_SUMMARY` lorsqu'il y a des résultats), sans bloquer la CI.
* **Lint (`bun run lint`)** : Exécute `bun lint --no-script --max-warnings=0` sur les règles TypeScript, React Hooks et `max-lines` définies dans `bunfig.toml`. Le plafond de 223 lignes sur `AGENTS.md` est vérifié par `src/tests/agents-line-limit.test.ts`.
* **Formatage (`bun run format:check`)** : Vérifie le formatage via `bun fmt --check .` (configuration `.prettierrc.json`) sans réécrire le dépôt. `bun run format` corrige en local ; les fichiers du moteur, les sorties de build et les chemins ignorés par la CI ne sont pas formatés.
* **actionlint + shellcheck (`bun run lint:workflows`)** : Vérifie la syntaxe, les expressions et les références des workflows, puis confie chaque bloc `run:` à shellcheck — c'est lui qui attrape les variables non protégées par des guillemets et les `set -euo pipefail` manquants ; `log-run.sh` et les scripts de promotion/retour arrière sont également contrôlés directement par shellcheck et leurs garde-fous sont testés hors ligne en CI. L'archive `actionlint` 1.7.12 est mise en cache sous `~/.cache/ci-tools` et son empreinte SHA-256 est contrôlée à chaque exécution avant extraction, puis le job **échoue si shellcheck est absent** : un linter silencieusement dégradé ne vaut pas mieux qu'aucun linter. En local, installer les deux sur le `PATH`.
* **Classifieurs de changement** : `code-scope.ts` (tous les événements) décide si le pipeline est nécessaire, `design-scope.ts` (tous les événements) décide si la charte graphique est impactée, `comment-only.ts` (PRs seulement) vérifie si le diff se limite à des commentaires, et `ui-scope.ts` (PRs et pushes sur `main` lorsque `tree-guard.ts` répond `run-heavy == 'true'`) sélectionne les tâches navigateur et la liste des fichiers `.spec.ts` ciblés pour `e2e-ui`. Quatre questions distinctes, voir §2. `comment-only.ts` s'exécute après l'installation : il lit les sources TypeScript et reconstruit deux bundles Vite (et ne reconstruit `design-dist/` que si un fichier modifié relève de `isDesignSystemPath`).
* **Résumé des échecs** ([`.github/ci/failure-summary.ts`](../../.github/ci/failure-summary.ts)) : les huit contrôles parallèles — `bun lint`, `bun fmt`, `bun check`, i18n, `actionlint`, `shellcheck`, tests de provenance et de retour arrière — tamponnent leur sortie via `log-run.sh --quiet` afin d'être rejoués dans le journal sans entrelacement, et seuls ceux qui échouent écrivent `.ci-logs/<nom>.log` ([`.github/ci/log-run.sh`](../../.github/ci/log-run.sh)). Une étape en `if: failure()` en affiche la fin dans `$GITHUB_STEP_SUMMARY`. Coût : quelques centaines de millisecondes dans une minute déjà payée. Sans cela, un échec réel n'est lisible que dans l'archive de journal — inaccessible depuis l'environnement filtré des agents. Une étape d'agent aurait résumé plus intelligemment, mais l'appel dépasserait la minute et facturerait une minute de plus sur **chaque** run en échec.
* **Garde-fou d'arbre** ([`.github/ci/tree-guard.ts`](../../.github/ci/tree-guard.ts), sortie `run-heavy`) : sur un `push` vers `main`, compare l'arbre fusionné à celui de la tête de PR et décide si les jobs lourds doivent rejouer (§2). Sur tout autre événement il répond `true` ; en cas de doute aussi.

### A bis. Job `build` (Build unique partagé — ~35 s, timeout : 5 min)
Démarre à `t = 0` en parallèle de `checks`, exécute `code-scope.ts` en première étape pour ne pas compiler sur un changement purement documentaire, puis compile **une seule fois** le bundle de production et le publie comme artefact du run. Les quatre legs navigateur, `deploy-alpha` et `verify-alpha` en dépendent et le téléchargent.

* **Compilation (`bun run build:vite`)** : `vite build` seul, sans revérification des types (`checks` reste requis avant toute fusion et avant les tests navigateur). Ce job ferme un trou réel : une PR qui ne touche que des fichiers sautant tous les legs navigateur (par exemple `packages/core/src/xiangqi-core/**`) n'était jusqu'ici jamais compilée, alors qu'un contrôle de types ne détecte pas toutes les erreurs de bundling.
* **Empreintes (`dist.sha256`)** : `find dist -type f | sort | xargs sha256sum` produit un manifeste publié avec le bundle. `deploy-alpha` et `promote.yml` le vérifient avant de publier, et `verify-alpha` compare l'empreinte du `index.html` servi à celle du build testé.
* **Validation de la configuration (`wrangler deploy --dry-run`)** : lit `wrangler.json` et le dossier `dist/` pour les trois cibles (`--env=""` pour la production, `--env alpha`, `--env beta`), sans token et sans publier. Une faute de frappe dans les routes ou dans `assets.directory` échoue ici, et non plus à la fin d'un pipeline sur `main`.
* **Nom de l'artefact, sans numéro de tentative** : il s'appelle `xiangqi-forge-dist`, et l'envoi est fait avec `overwrite: true`. Le numéro de tentative en aurait fait un nom différent à chaque relance, alors qu'une relance partielle (*Re-run failed jobs*) conserve le job `build` de la tentative précédente : tous les jobs qui téléchargeaient étaient alors certains de ne rien trouver. La provenance d'un déploiement ne repose pas sur ce nom mais sur le numéro de tentative enregistré à côté du build (§F). Contrepartie à connaître : l'action supprime l'artefact existant **avant** d'envoyer le nouveau, donc un envoi interrompu à mi-chemin laisse le run sans build ; dans ce cas, relancer tous les jobs du run.

**Pourquoi la relance partielle ne déploie pas.** Après un *Re-run failed jobs*, seuls les jobs en échec sont recréés ; `build` garde son artefact de la tentative précédente. Un job recréé appartient pourtant à la tentative en cours, et c'est **cette** tentative, et non plus celle du build, qui est enregistrée comme source d'Alpha et comme reçu Bêta. C'est pourquoi une relance ne doit servir qu'à remettre un run en état, jamais à publier un build d'une autre tentative : pour un déploiement de référence, relancer **tous** les jobs du run.
* **Conservation de l'artefact** : 7 jours sur `main`, 1 jour sur une PR. `dist/` pèse ~21 Mo (le WASM du moteur en représente les deux tiers) : conserver chaque build 90 jours, comme avant, remplissait le quota de stockage des Actions.
* **Pourquoi un check obligatoire distinct** : un job sauté via `needs` est publié comme `skipped`, ce que la protection de branche compte comme un succès. Un build en échec caché derrière ce job laisserait donc fusionner une PR cassée ; `Production Build (shared artifact)` figure pour cette raison dans les sept statuts requis (§6), et non parmi les jobs facultatifs.

### B. Job `unit-tests` (Tests Unitaires & Couverture — ~1 min 30, timeout: 5 min)
Démarre après `checks` (`needs: [checks]`) et ne tourne pas quand `code-changed` et `design-changed` valent tous deux `false`. Valide la logique métier, mesure la couverture et **la fait respecter** :
* **Tests unitaires & couverture (`bun run test:coverage`)** : Exécute la suite `bun test` en parallèle (`--parallel --isolate=global --environment=happy-dom --preload ./src/tests/setup.ts --path-ignore-patterns='**/dev-service.test.ts'`) et génère `coverage/lcov.info` ainsi que le tableau console (`text`). [`src/tests/setup.ts`](../../src/tests/setup.ts) déclare la suite française et ne précharge que le dictionnaire français : l'anglais replie sur sa table embarquée statiquement, et [`src/tests/test-project-assignment.test.ts`](../../src/tests/test-project-assignment.test.ts) vérifie qu'une suite qui affiche du texte dans une autre langue précharge elle-même ce qu'elle affirme. Les tests `src/tests/dev-service.test.ts` sont exécutés par l'étape conditionnelle `Dev-service Tests` uniquement lorsque `scripts/dev/` ou `src/tests/dev-service.test.ts` est modifié (avec repli *fail-safe* si `git fetch`/`git diff` échoue).
* **Résumé de couverture CI & seuil bloquant (`$GITHUB_STEP_SUMMARY`)** : Exécute `bun scripts/ci/generate-coverage-summary.mjs` sur `coverage/lcov.info` pour publier un tableau markdown des taux (`lines`, `functions`) et faire respecter les planchers globaux (`lines >= 88 %`, `functions >= 81 %`), avec un code de sortie non nul en cas de régression. Les seuils `statements` (`87 %`) et `branches` (`80 %`) sont temporairement suspendus en attente d'`oven-sh/bun#7100` (voir [`TD-002`](./dette-technique.md)).
* **Aucun artefact HTML en CI** : `coverage/lcov.info` est produit par `bun test` pour `generate-coverage-summary.mjs` en CI et pour les éditeurs en local (extension *Coverage Gutters*, SonarLint).

### C. Qualité SonarCloud — *Automatic Analysis* (hors workflow, 0 minute de runner)
L'analyse SonarCloud n'est plus un job. Le projet `ringotsar_xiangqi-forge` utilise **Automatic Analysis** : l'application SonarCloud sur GitHub lit les branches et les PRs directement, sans checkout, sans secret `SONAR_TOKEN`, sans artefact LCOV et **sans consommer de minute GitHub Actions**. L'analyse se relance à chaque push et chaque jour, ce qui rattrape les règles et vulnérabilités nouvellement publiées.
* **Périmètre déclaré** : les exclusions de fichiers et de duplication vivent dans `.sonarcloud.properties` (racine), relues en revue de PR ; la couverture reste dans l'interface SonarCloud (*Administration > General Settings > Code coverage*). Procédure : [`sonarcloud-automatic-analysis.md`](./sonarcloud-automatic-analysis.md). `sonar-project.properties` a été **supprimé** : Automatic Analysis l'ignore, et un fichier de configuration qui ne configure rien finit toujours par être modifié par erreur.
* **Couverture : non mesurée par Sonar.** Automatic Analysis ne sait pas importer un rapport LCOV, et sans rapport Sonar compterait toutes les lignes comme non couvertes : la porte de qualité par défaut (lecture seule sur le plan gratuit, qui impose 80 % de couverture sur le nouveau code) échouerait sur chaque PR. La parade est une exclusion de couverture large (`sonar.coverage.exclusions=**/*`) : la mesure vaut « – » et la condition n'est plus évaluée. Le contrôle vit dans `scripts/ci/generate-coverage-summary.mjs` (§3.B) et les chiffres sont publiés dans le résumé du run. Procédure détaillée : [`sonarcloud-automatic-analysis.md`](./sonarcloud-automatic-analysis.md).
* **Deux modes exclusifs** : un scan `sonar-scanner` en CI échoue tant qu'Automatic Analysis est activé. Ne pas rajouter de job `sonar` sans basculer le projet sur l'analyse CI, et ne jamais le rendre obligatoire (§6).
* **Ce qui n'est plus couvert** : l'analyse des dépendances (SCA, risques CVE) relève du plan payant et disparaît avec l'essai. Le contrôle CVE repose sur **OSV-Scanner** dans `checks` (§3.A), qui lit `bun.lock` en entier, transitives comprises. Dependabot, gratuit, ne le remplace pas : GitHub ne sait pas dériver les dépendances d'un `bun.lock`, donc ses alertes ne voient que les dépendances directes de `package.json`, et les *security updates* du paquet `bun` ne sont pas supportés.

### D. Jobs `e2e-ui` et `e2e-engine` (Tests Navigateur Desktop — ~3 min 30 ; délais limites : 13 min et 9 min)
Démarrent après le succès de `checks` et de `build` (`needs: [checks, build]`), sauf si `code-changed` vaut `false`, si la PR ne touche que des commentaires, ou si le classifieur `ui-scope.ts` indique que le sous-ensemble n'est pas concerné (`run-e2e-ui` / `run-e2e-engine` à `false`). Valident l'intégration complète de la SPA contre le bundle de production sur **deux runners indépendants** :
* **Téléchargement du bundle testé (`actions/download-artifact`)** : le dossier `dist/` produit par `build` est récupéré tel quel, puis servi par `vite preview` (la charte graphique dispose de son propre job `e2e-design`, qui télécharge `design-dist/` et le sert via `bun run design:preview` avec `E2E_TARGET=design`). Aucun leg ne recompile : ce que le navigateur évalue est exactement ce que `deploy-alpha` (ou `deploy-design-alpha`) publiera.
* **Deux caches, deux objets.** L'étape `Restore Playwright Chromium from cache` met en cache `~/.cache/ms-playwright` — **les binaires de navigateur, et eux seuls** — avec une clé basée sur la version **installée** de `@playwright/test` (`node_modules/@playwright/test/package.json`, §4). L'étape `Restore apt archives` (action composite [`.github/actions/apt-archive-cache`](../../.github/actions/apt-archive-cache/action.yml)) met en cache `/var/cache/apt/archives` — **les paquets Debian, et eux seuls**. Aucun des deux ne contient l'autre, et `cache-hit` ne parle jamais que du premier.
* **Pourquoi deux.** Les branchements de `ci.yml` ne portent que sur le cache **navigateur**, et leurs noms le disent : `Install Chromium and system packages [browser cache miss]` puis `Install system packages [browser cache hit]`. Les paquets système sont installés dans **les deux** branches — 28 paquets déjà fournis par l'image, plus 9 nouveaux et 4 mises à niveau, soit 32,1 Mo observés le 23 novembre 2026. Un cache navigateur touché n'en dispense donc pas : sans le second cache, chaque job de chaque run repayait ces 32,1 Mo.
* **Le plafond de 5 min dans `e2e-ui`** porte sur l'étape `Install system packages [browser cache hit]`, qui passe par `apt` et dure **15 à 35 s** au régime nominal. Il fait nommer l'étape fautive en cinq minutes au lieu de laisser mourir le job entier à son plafond ; dans `e2e-engine`, cette étape est limitée à 6 min. L'incident du 23 novembre 2026 n'était pas un verrou `dpkg` : le miroir a servi les archives à **71,1 kB/s** après avoir servi les index à **8051 kB/s** deux minutes plus tôt, et l'étape a consommé 7 min 31 s sur les 7 min 48 s restantes. L'étape du cache manqué n'est pas plafonnée : elle télécharge aussi le navigateur, dont la durée varie davantage.
* **`e2e-ui` (`bun run test:e2e:chromium-ui`)** : tests UI de bureau et audits axe (WCAG 2.1 A/AA) de l'application (`E2E_TARGET=app`), modulés par `E2E_UI_SPECS` (ciblage des `.spec.ts` modifiés). Les détails des violations figurent dans le log du job et les annotations en cas d'échec. La charte graphique compilée (`e2e/design-system.spec.ts`) s'exécute dans le job dédié `e2e-design` (`E2E_TARGET=design`).
* **`e2e-engine` (`bun run test:e2e:chromium-engine`)** : les 9 tests moteur WASM réel du projet `chromium-engine` (consolidés via `test.step` depuis 14 tests sans perte d'assertion), sur 1 worker, seul sur son runner (aucune contention CPU). `--no-deps` empêche de relancer le projet UI : sans lui, `dependencies` le ré-exécuterait d'abord.
* **Stabilité** : Playwright rejoue un test qui échoue **une seule fois** (`retries: 1`). Un second essai transformerait un test réellement instable en run vert, et le journal de la CI serait alors le seul endroit où le défaut subsiste encore. Le poste local relance aussi une fois, pour disposer de la vidéo et de la trace ; un test qui ne réussit qu'à la relance y fait échouer la commande (`failOnFlakyTests`).
* Captures d'écran uniquement en cas d'échec, en CI comme en local.
* **Résultats d'échec** : archive automatiquement les traces, vidéos et captures brutes Playwright (`test-results/`) pendant 7 jours en cas d'échec, sous deux artifacts distincts (`playwright-test-results-ui`, `playwright-test-results-engine`). Le rapport HTML n'est plus un reporter par défaut — il était généré à chaque run puis jeté sur les runs verts ; il reste disponible à la demande (`--reporter=html`).

### E. Jobs `e2e-mobile-chrome` et `e2e-mobile-safari` (Tests Navigateur Mobile — timeout: 9 min et 5 min)
Démarrent après le succès de `checks` et de `build` (`needs: [checks, build]`), sauf si `code-changed` vaut `false`, si la PR ne touche que des commentaires, ou si le classifieur `ui-scope.ts` les exclut (`run-e2e-mobile-chrome` / `run-e2e-mobile-safari` à `false`). Valident les résolutions mobiles sur **deux runners indépendants** : `mobile-chrome` (Chromium sur `ubuntu-26.04`) et `mobile-safari` (WebKit natif sur **`macos-26`**, ~1 min au lieu de ~5 min sous Linux ; **timeout ramené à 5 min** pour limiter la facture macOS — multiplicateur **×10** sur dépôt privé, gratuit sur dépôt public).
* **Téléchargement du bundle testé (`actions/download-artifact`)** : même artefact que les legs desktop, servi par `vite preview`, sans recompilation.
* **Caches différenciés selon l'OS** :
  * Sur `ubuntu-26.04` (`e2e-mobile-chrome`), `Restore Playwright chromium from cache` couvre `~/.cache/ms-playwright` avec la même clé que les tâches Chromium de bureau et de la charte (`${{ runner.os }}-ubuntu-26.04-playwright-<version>`), et `Restore apt archives` couvre les paquets Debian (`prefix: chromium`) avec un plafond de **6 min** sur `[browser cache hit]`.
  * Sur `macos-26` (`e2e-mobile-safari`), `Restore Playwright webkit from cache` couvre `~/Library/Caches/ms-playwright` avec la clé `${{ runner.os }}-macos-26-${{ runner.arch }}-playwright-webkit-<version>` (OS et architecture inclus pour éviter un mismatch binaire en cas de rotation). Aucun paquet `apt` n'est installé sur macOS.
  * Le workflow `.github/workflows/visual-validation.yml` conserve volontairement Chromium et WebKit sur `ubuntu-26.04` pour ses preuves visuelles comparatives.
* **Tests Playwright Mobile (`bun run test:e2e:mobile-chrome` / `test:e2e:mobile-safari`)** : `mobile-chrome` exécute les **33 scénarios** de `e2e/mobile-layout.spec.ts` (suite complète, formats `PREF-07` regroupés par mode via `test.step` et 6 langues non-`@webkit` regroupées sur une page partagée pour la stabilité des onglets). `mobile-safari` filtre via `grep: /@webkit/` sur les **16 scénarios** pertinents sous WebKit (débordements CSS/layout sur les bornes extrêmes, `100dvh`, SVG des pièces et du plateau, tap tactile non forcé, tiroir/modale/sheet, formats `PREF-07` `humanVsHumanLocal` regroupés via `test.step`, onglets sur `fr` et `zh-CN`, `COI/SAB`, `bfcache` retour/avance). Les tests de régression visuelle (`mobile-visual.spec.ts`) restent isolés sous `bun run test:e2e:visual` / `test:e2e:visual:update`.
* **Résultats d'échec** : archive automatiquement les traces/vidéos/captures brutes (`test-results/`) sous deux artifacts distincts (`playwright-test-results-mobile-chrome`, `playwright-test-results-mobile-safari`).

### F. Alpha automatique et promotion manuelle

`deploy-alpha` télécharge le bundle produit par `build`, vérifie `dist.sha256`, puis le publie via Wrangler. Une compilation ou un test en échec empêche la publication. Les PR ne déploient rien.

[`promote.yml`](../../.github/workflows/promote.yml) exige pour Bêta un run CI `push` réussi sur `main` dont `Verify Alpha deployment` a réussi. Il télécharge le build et le déploie sans recompilation. `Verify Beta deployment` contrôle ensuite le site réel et publie un reçu contenant le run Alpha, sa tentative, son SHA et une empreinte de tous les fichiers du build. Pour la production, le run source doit être une promotion Bêta réussie avec vérification et reçu valides ; le build Alpha est retéléchargé et son empreinte comparée au reçu avant déploiement. `Verify Production deployment` contrôle le site réel après publication. Les deux vérifications réutilisent le script HTTP d'Alpha et comparent l'index servi au build ; elles ne prouvent pas la recette humaine. Une approbation de production reste nécessaire pour celle-ci. Un verrou par cible couvre le déploiement et sa vérification au sein de ce workflow. Voir le [guide de déploiement](./cloudflare-deployment.md) pour les secrets, les limites de conservation et la procédure de retour arrière. **Contexte vérifié le 23 novembre 2026** : `promote.yml` a été exécuté deux fois, le 23 novembre 2026 à 06:47:19Z et 06:48:15Z (runs réussis, `workflow_dispatch` sur `main`, commit `b68f5f9`), mais par sa version antérieure à la refonte `e586afc` (07:44:37Z le même jour). `verify-beta`, `verify-production`, le reçu de provenance et les jobs de retour arrière n'ont donc encore jamais tourné ; le détail est dans le guide de déploiement.

### F ter. Retour arrière après approbation

Pour Alpha, Bêta et Production, les jobs de déploiement enregistrent avant publication la version
Cloudflare précédente et l'empreinte de la page servie, puis identifient le déploiement créé. Si la
vérification échoue, un job prépare un résumé et le job de retour attend dans l'environnement
`alpha-rollback`, `beta-rollback` ou `production-rollback`. Après approbation humaine, il refuse de
revenir en arrière si le déploiement actif a changé, restaure la version Cloudflare enregistrée puis
vérifie l'index et le site. Il vérifie aussi que l'approbation humaine est nouvelle pour cette demande,
ce qui empêche un environnement non protégé ou une approbation ancienne d'autoriser le retour. La
configuration effective des approbateurs et secrets reste nécessaire. Le [guide de déploiement](./cloudflare-deployment.md)
décrit les clics, les cas sans retour possible, la concurrence et les limites de propagation.

### F bis. Job `verify-alpha` (Vérification après déploiement — ~20 s, timeout : 5 min)

Une publication acceptée par Cloudflare n'est pas un site qui fonctionne. Ce job s'exécute après `deploy-alpha`, uniquement sur un push sur `main`, et interroge l'URL réelle avec `scripts/ci/verify-deployment.ts` :

* **Page d'accueil** : code `200`, `text/html`, coquille `id="root"` présente. L'appel réessaie pendant une minute (8 tentatives espacées de 10 s) : une propagation de domaine répond souvent `404` ou `5xx` au début.
* **En-têtes d'isolation** : `Cross-Origin-Opener-Policy: same-origin` et `Cross-Origin-Embedder-Policy: require-corp`. Sans eux, le navigateur refuse `SharedArrayBuffer` et le moteur perd ses workers multithread ; un `_headers` mal déployé se voyait jusqu'ici uniquement en production, à l'usage.
* **Empreinte** : le SHA-256 du `index.html` servi doit être identique à celui du build testé. C'est la preuve, après déploiement, que la promesse « on publie ce qu'on a testé » tient.
* **Ressources** : chaque `/assets/…` référencé par la page répond `200`, et les deux fichiers du moteur (`engine-worker.js`, `stockfish-nnue.wasm`) sont servis avec une taille plausible.
* **Hôte final** : aucune redirection vers un domaine technique (`*.workers.dev`).
* **Cloudflare Access** : Alpha est derrière Zero Trust **par choix**. Si la réponse est la page de connexion Access (hôte `*.cloudflareaccess.com`, ou titre « Cloudflare Access »), le script arrête tout et n'écrit **qu'une seule ligne** : soit « cible protégée, définir `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET` », soit « jeton de service refusé » quand un jeton a bien été envoyé. Six contrôles rouges qui répètent la même cause ne disent rien de plus que cette phrase. La procédure d'obtention du jeton est décrite pas à pas dans le [guide de déploiement](./cloudflare-deployment.md).
* **Coût** : aucun navigateur, aucune dépendance du projet installée — de simples requêtes HTTP. Le script est écrit en TypeScript et lancé par **Bun** (déjà l'outil de tous les autres jobs) : c'est ce qui lui permet d'importer `trimTrailingSlashes` depuis `packages/core/src/utils/` au lieu d'en garder une copie privée (§4). Le job reste court et ne peut pas échouer pour une raison de runner.

Il ne s'agit pas d'un check requis (§6) : il ne s'exécute que sur `main`, après le déploiement.

---

### G. Workflow manuel `visual-validation.yml` (preuves G0, sans déploiement)

Le workflow [Web visual validation](../../.github/workflows/visual-validation.yml) est séparé
des quatre jobs de gate existants. Il se lance volontairement sur une référence committée,
après sa mise à disposition sur la branche par défaut. Il ne modifie aucune protection de
branche et ne lance aucun déploiement.

- **Environnement :** Ubuntu 26.04, Node 22, Bun 1.5.0, installation figée (avec cache `~/.bun/install/cache`), build de production,
  Chromium et WebKit fournis par la version de Playwright du lockfile (mis en cache sous `~/.cache/ms-playwright`, accompagnés du cache Debian `apt-archive-cache` au préfixe `chromium-webkit` et d'un plafond `timeout-minutes: 6` sur `[browser cache hit]`) ; un worker de test.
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
vrai Android/iPhone. La [procédure commune](../how-to/mobile-test-plan.md), §8.1, décrit
l’exécution ; le [relevé local](../how-to/g0-prevalidation-report.md) distingue les preuves
réellement obtenues de la préparation. Aucun run de ce workflow n’est déclaré à sa création.

## 4. Caches et Artefacts : Deux Comptabilités Différentes

**Un cache ne stocke pas plusieurs exemplaires de la même chose.** C'est la réponse courte à la
question « pourquoi 399 Mo alors qu'on ne met en cache que deux moteurs ? » : ces 399 Mo ne sont
pas un cache. GitHub tient **deux comptes séparés**, et il faut les distinguer avant de parler
d'octets.

| | Cache (`actions/cache`) | Artefact (`actions/upload-artifact`) |
| :--- | :--- | :--- |
| Ce qu'on y range | ce qui est **reconstructible** : paquets Bun, binaires de navigateurs Playwright | ce que **ce run a produit** : `dist/`, rapport Playwright, captures visuelles |
| Nombre d'exemplaires | **un seul par clé** : une seconde sauvegarde avec la même clé est ignorée (« cache hit, not saving ») | **un exemplaire neuf par run et par job**, immuable |
| Durée de vie | éviction LRU au-delà de 10 Go ; stockage non facturé | `retention-days`, décompté du quota d'artefacts (500 Mo inclus) |
| Effet d'un nouveau run | réutilise l'entrée existante ; elle n'est remplacée que si la clé change | **ajoute** une entrée de plus |

Conséquence directe : mettre les moteurs en cache ne multiplierait **aucune** copie (une clé = une
entrée, réutilisée par tous les runs tant que la clé ne change pas). Ce n'est d'ailleurs pas ce que
fait le pipeline.

**Le moteur Fairy-Stockfish n'est jamais mis en cache.** Le `.wasm` (14,5 Mo) est versionné dans
`public/engine/`, copié dans `dist/` par le build, puis transporté par l'artefact
`xiangqi-forge-dist` (11,5 Mo compressé) que chaque job d'E2E télécharge. Les quatre familles de
caches du pipeline contiennent des paquets Bun, des outils CI externes vérifiés par SHA-256, des
navigateurs Playwright et des paquets Debian — rien du moteur.

### Les caches actuels

| Cache entre runs | Emplacement | Clé |
| :--- | :--- | :--- |
| **Bun Package Store** | `~/.bun/install/cache` | `${{ runner.os }}-bun-${{ hashFiles('bun.lock') }}` (repli sur le préfixe OS/Bun) |
| **Gemini CLI (revue manuelle)** | `~/.npm` | `${{ runner.os }}-gemini-cli-npm-<version npm résolue>`, sans repli |
| **Outils CI externes** (`osv-scanner`, `actionlint`) | `~/.cache/ci-tools` | `${{ runner.os }}-ci-tools-osv-v2.7.1+actionlint-v1.7.12` (`ci.yml`) et `${{ runner.os }}-ci-tools-osv-v2.7.1` (`security-audit.yml`), avec contrôle `sha256sum --check` à chaque exécution |
| **Playwright desktop & mobile** (Chromium) | `~/.cache/ms-playwright` | `${{ runner.os }}-ubuntu-26.04-playwright-<version>` |
| **Playwright mobile** (WebKit, `macos-26`) | `~/Library/Caches/ms-playwright` | `${{ runner.os }}-macos-26-${{ runner.arch }}-playwright-webkit-<version>` |
| **Playwright validation visuelle** (Chromium + WebKit) | `~/.cache/ms-playwright` | `${{ runner.os }}-ubuntu-26.04-playwright-chromium-webkit-<version>` |
| **Paquets Debian** (`apt`) | `/var/cache/apt/archives` | `${{ runner.os }}-ubuntu-26.04-apt-v2-<prefix>-<date UTC>` (`chromium`, `webkit` ou `chromium-webkit`) |

`<version>` est lu depuis `node_modules/@playwright/test/package.json` après
`bun install --frozen-lockfile`. Le cache navigateur est donc invalidé dès qu'une mise à jour de
`bun.lock` change la version résolue, et les étapes d'installation sont conditionnées par
`cache-hit`.

Le cache Gemini résout `@google/gemini-cli@latest` avant sa restauration. La même version semver
exacte alimente la clé et `gemini_cli_version`, sans `restore-keys` : une nouvelle version npm
crée donc une nouvelle entrée de cache sans épingler la version dans le dépôt.

**La clé `apt` tourne au jour, pas à chaque exécution, et c'est une limite assumée.** Un cache
GitHub est immuable pour une clé donnée : une clé fixe figerait les archives de la première
exécution, indéfiniment. La date UTC (`date -u +%F`, produite par une étape de l'action composite
puisque ni `ci.yml` ni `github.*` ne sait la calculer dans une clé) fait donc tourner l'entrée une
fois par jour : tous les jobs d'une même journée partagent une entrée, et la péremption est bornée à
24 h. L'étape `Report the restored archives` écrit dans le journal la date retenue, le nombre de
`.deb` présents et leur taille, pour que la part des exécutions où le cache a servi se lise sans
ajouter la moindre mesure.

**Le cache `apt` n'a jamais rien restauré avant le 2 décembre 2026, et le journal le disait.** La
restauration d'`actions/cache` s'exécute sous l'utilisateur `runner`, alors que l'image livre
`/var/cache/apt/archives` appartenant à `root` : `tar` ne pouvait y créer un seul fichier, sortait en
code 2, et l'action transformait l'échec en avertissement (`Failed to restore: "/usr/bin/tar" failed
with error … exit code 2`) en laissant `cache-hit` à `false`. Les jobs retéléchargeaient donc les
32,1 Mo que l'entrée contenait déjà. La forme du défaut le désignait : le **premier** job d'une
journée UTC trouvait le répertoire vide (cache manqué, rien à extraire, aucun avertissement) et
sauvegardait l'entrée, puis **tous** les jobs suivants de la même journée échouaient à la restaurer —
observé les 1er décembre (07:46 propre, 13:00 en échec) et 2 décembre 2026 (08:09 propre, 09:25 en
échec), sur les quatre legs navigateur et sur aucun des jobs qui n'utilisent pas l'action. L'étape
`Hand apt's archives to the runner` confie désormais le répertoire *et les `.deb` déjà présents* à
`runner` — `tar` écrase en place, donc un fichier qu'il ne peut pas ouvrir en écriture échoue aussi
sûrement qu'un répertoire où il ne peut pas entrer — ce qui rend l'extraction possible ; `apt` tourne
en `root` via `sudo` et se moque du propriétaire. Rien n'est supprimé : sur une exécution où le cache
navigateur est manqué, `playwright install --with-deps` télécharge les paquets **avant** cette
action, et les effacer viderait l'entrée sauvegardée en fin de job. Le suffixe `-v2` de la clé écarte les
entrées écrites avant la correction, qu'aucune écriture ne peut remplacer. L'étape `Report the
restored archives` transforme enfin un `cache-hit` sans aucun `.deb` en annotation `::error::`, pour
que le silence qui a masqué le défaut ne revienne pas — sans faire échouer le job, `apt` restant
correct et seulement plus lent.

Aucun cache ne rend `apt` gratuit : le premier job d'une nouvelle journée paie le transfert entier,
et il le paiera toutes les 24 h. Ce qui est supprimé, c'est la répétition — quatre jobs et une
vingtaine d'exécutions par jour qui retéléchargeaient les mêmes 32,1 Mo.

**L'image du runner fait partie de la clé.** `runner.os` vaut seulement `Linux` : sans le nom de
l'image, un WebKit téléchargé sur une autre version d'Ubuntu est restauré sur `ubuntu-24.04` puis
refuse de démarrer (`libicudata.so.78` introuvable, observé sur la PR #86), et
`playwright install-deps` ne peut pas réparer un binaire lié à une ICU plus récente. Changer
l'image imposée à `runs-on:` impose donc de changer aussi les clés de cache associées — c'est le
prix d'un cache partagé entre versions d'OS.

**Décision du 21 novembre 2026 : littéraux + un contrôle automatique.** L'image reste écrite en
clair dans les huit workflows et dans l'action composite — 34 occurrences, soit 27 `runs-on:`
(26 Ubuntu et 1 `macos-26` pour `e2e-mobile-safari`), 6 clés de cache Linux (5 Playwright + 1 `apt`)
et 1 clé de cache Playwright macOS — et `src/tests/workflow-runner-image.test.ts` échoue dès que
deux fichiers, ou un fichier et les clés de cache, ne disent plus la même image. Le test lit aussi
`.github/actions/**`, sans quoi la clé `apt` serait le seul littéral capable de dériver en silence.
Le test affiche alors la valeur trouvée fichier par fichier.

C'est ce que demandait la consigne « un changement d'image doit être une seule modification », sans
en payer le prix : une variable de dépôt (`vars.CI_RUNNER_IMAGE`) aurait sorti le réglage du dépôt,
où ni revue, ni `git log`, ni un clone ne le montrent ; un workflow réutilisable aurait imposé de
réécrire les jobs en appels, pour centraliser une ligne. Le compromis assumé est donc : un
changement d'image Ubuntu reste 32 remplacements (et `macos-26` 2 remplacements : `runs-on` + clé de
cache), **mais un oubli devient impossible** — la CI refuse le run avant qu'un navigateur incompatible
n'arrive sur le runner.

Il n'y a pas de cache de tests partagé entre runs, et plus aucun artefact de couverture n'est publié :
le rapport LCOV ne sert qu'en local, puisqu'Automatic Analysis ne peut pas l'importer (§3.C).

### Les artefacts actuels

| Artefact | Contenu | Conservation |
| :--- | :--- | :--- |
| `xiangqi-forge-dist` | `dist/` et `dist.sha256` produits par `build`, un seul par run, partagé par toutes ses tentatives | 7 jours sur `main`, 1 jour sur PR |
| `xiangqi-forge-design-dist` | `design-dist/` et `design-dist.sha256` produits par `build-design` | 90 jours sur `main`, 1 jour sur PR |
| `xiangqi-forge-design-release` | Reçu JSON de provenance de la dernière promotion design vérifiée (complété par le tag Git annoté `design-production-verified` sans expiration) | 90 jours |
| `playwright-test-results-*` | Traces, vidéos, captures et contextes d'erreur bruts (`test-results/`), **uniquement en cas d'échec** | 7 jours |
| `gitleaks-results.sarif` (créé par l'action Gitleaks) | Résultat du scan, envoyé aussi à l'onglet Sécurité | par défaut |
| `web-visual-*` | Captures, manifeste d'environnement, polices | 14 jours |

### Ce que pèsent réellement les 399 Mo — relevé du 21 novembre 2026 (noms de l'époque : les rapports HTML ont été remplacés par les artefacts bruts `playwright-test-results-*` le 29 décembre 2026)

L'API GitHub ne renvoie que les 100 artefacts les plus récents ; ils pèsent déjà **367 Mo**
(répartition ci-dessous), le reste étant plus ancien. Le poste dominant n'est pas `dist/` :

| Artefact | Poids cumulé (échantillon) | Occurrences | Poids moyen |
| :--- | ---: | ---: | ---: |
| `playwright-report-ui` | 134,3 Mo | 9 | 15,0 Mo |
| `xiangqi-forge-dist-*` (ancien nom, avec le numéro de tentative) | 103,4 Mo | 9 | 11,5 Mo |
| `playwright-report-mobile` | 84,6 Mo | 4 | 21,1 Mo |
| `playwright-report-engine` | 44,5 Mo | 2 | 22,3 Mo |
| `playwright-report-mobile-safari` | 0,7 Mo | 1 | 0,7 Mo |
| `gitleaks-results.sarif` | 0,5 Mo | 75 | 0,01 Mo |

Les rapports Playwright représentaient **~72 %** du volume. La raison est mécanique : à chaque job
en échec, Playwright archive une **trace** (instantanés du DOM, réseau, console) **et une vidéo**
pour chaque test raté ; un seul rapport mobile a atteint 50 Mo.

Deux précisions, souvent confondues :

1. Avec `retain-on-failure` (utilisé auparavant en CI, puis en local jusqu'au 22 décembre 2026), la caméra **filmait tous les tests**, puis jetait le film des tests réussis — et enregistrait deux vidéos (tentative initiale et relance) lorsqu'un test échouait deux fois en CI. Depuis le 29 novembre 2026 en CI, et depuis le 22 décembre 2026 en local, le réglage est `video: 'on-first-retry'` (aligné sur `trace: 'on-first-retry'`) : la caméra reste éteinte pendant la première tentative et ne s'allume qu'à la relance (`retries: 1`), ce qui évite tout encodage sur les passages verts et divise par deux le nombre de vidéos stockées sur un échec franc. En local, sur 33 tests de bureau exécutés un par un, ce seul changement de vidéo fait passer la durée de 174 à 150 s (moyenne de deux exécutions de chaque, le 22 décembre 2026).
2. L'envoi de l'artefact est lui-même conditionné à `if: failure()` : **sur un run vert, aucun
   rapport n'est publié du tout.**

**Décision du 21 novembre 2026 (affinée le 29 novembre 2026) : vidéo maintenue en CI sur relance (`on-first-retry`), rapports à 7 jours.** Le raisonnement initial est conservé ici pour que personne ne refasse
l'analyse si le stockage manque à nouveau — et pour que la réponse soit alors une décision
explicite, pas une redécouverte :

| Levier écarté | Ce qu'il aurait apporté | Pourquoi il a été écarté |
| :--- | :--- | :--- |
| Vidéo désactivée en CI (`video: isCI ? 'off' : 'retain-on-failure'`) | ~70 % de stockage en moins sur les échecs ; effet quasi nul sur la durée d'un run (quelques secondes, dont 2 à 5 s d'envoi d'artefact) | La vidéo est la seule preuve du geste, du défilement et du rythme : une trace montre l'état de la page, pas le mouvement. C'est le moyen le plus rapide de comprendre un échec visuel ou d'animation |
| Rapports conservés 3 jours au lieu de 7 | Division par ~2,3 du stockage des échecs | Un rapport d'un run de vendredi peut disparaître avant la fin de la revue du lundi ; 7 jours couvrent une revue de PR normale |

Conséquence assumée : le stockage reste autour de 400 Mo pour 500 Mo inclus. La marge (~100 Mo) se
surveille ; si elle se referme, le tableau ci-dessus est le point de départ de la décision, pas une
nouvelle enquête.

`dist/` pèse ~21 Mo sur disque mais **11,5 Mo** une fois compressé par l'artefact, et sa conservation
a été ramenée de 90 à 14 jours puis (le 29 novembre 2026, après mesure de 480,2 Mo cumulés sur 36 builds) à 7 jours sur `main` (1 jour sur PR) : la promotion ne lit qu'un run de `main`
récent, et un build plus ancien se reconstruit en relançant la CI sur son commit. Ce n'était
néanmoins pas le poste responsable des 399 Mo du 21 novembre : la version précédente de ce document l'affirmait à
tort, faute d'avoir mesuré artefact par artefact.

---

## 5. Matrice des Secrets & Permissions

### Permissions minimales du workflow
```yaml
permissions:
  contents: read        # Lecture du code source
```

Seul `checks` (Gitleaks) déclare en plus `pull-requests: read` au niveau du job. `security-audit.yml` demande `issues: write` : le scan hebdomadaire ouvre ou met à jour une issue quand il échoue, sinon personne ne voit son échec (aucune PR n'y est rattachée).

### Secrets GitHub Actions

| Nom du Secret | Obligatoire | Usage |
| :--- | :--- | :--- |
| `CLOUDFLARE_API_TOKEN` | Oui (pour CD) | Secret du GitHub Environment cible. `CLOUDFLARE_ACCOUNT_ID` est une variable du même environnement. |
| `CF_ACCESS_CLIENT_ID` | Recommandé | Jeton de service Cloudflare Access, pour que `verify-alpha` traverse le Zero Trust d'Alpha (procédure : [guide de déploiement](./cloudflare-deployment.md)). |
| `CF_ACCESS_CLIENT_SECRET` | Recommandé | Secret du même jeton, affiché **une seule fois** par Cloudflare à sa création. |
| `DESIGN_CF_ACCESS_CLIENT_ID` | Recommandé | Secret de dépôt : jeton de service Cloudflare Access utilisé par `verify-design-alpha` et `verify-design-production`. |
| `DESIGN_CF_ACCESS_CLIENT_SECRET` | Recommandé | Secret de dépôt associé à `DESIGN_CF_ACCESS_CLIENT_ID`. |
| `GITHUB_TOKEN` | Automatique | Fourni par GitHub Actions pour l'action Gitleaks et les statuts de checks. |

Les deux variables `CF_ACCESS_*` sont **facultatives au sens technique** : absentes, le job ne
casse pas, il s'arrête sur une phrase explicite (« cible protégée par Cloudflare Access… »). Elles
sont **nécessaires** pour obtenir une vérification réelle : sans elles, `verify-alpha` ne dit plus
si le site sert le build testé. Rien n'est jamais affiché dans les logs : GitHub masque la valeur
d'un secret, et le script n'imprime que le nom du contrôle et son résultat.

---

## 6. Protection de Branche (GitHub Settings)

### État vérifié le 21 novembre 2026 : ruleset actif, sept statuts requis, aucun contournement

La protection ne vit plus dans la protection de branche historique mais dans un **ruleset** de dépôt : [`Main : Require status checks to pass before merging`](https://github.com/ringotsar/xiangqi-forge/rules/27398878), ciblé sur la branche par défaut.

| Réglage | Valeur | Effet |
| :--- | :--- | :--- |
| Checks requis | sept, nommés comme les jobs | fusion impossible tant qu'un seul est rouge ou absent |
| Branche à jour (`strict_required_status_checks_policy`) | activé | la branche de la PR doit contenir `main` avant fusion |
| Suppression de `main` | bloquée | — |
| Force-push sur `main` | bloqué | — |
| Liste de contournement (*bypass*) | **vide** | personne, administrateur compris, ne peut fusionner avec un check rouge |

Les sept statuts requis (et les deux statuts obligatoires à ajouter dès la fusion du design system compilé) :

1. `Fast Checks (Gitleaks, OSV-Scanner, Types, i18n)`
2. `Production Build (shared artifact)`
3. `Unit & Integration Tests (bun test)`
4. `E2E Tests (ui)`
5. `E2E Tests (engine)`
6. `E2E Mobile Tests (mobile-chrome)`
7. `E2E Mobile Tests (mobile-safari)`
8. `Design System Build` *(obligatoire dès la fusion — pas optionnel : sans cela, une PR cassant le build de la charte ou `e2e-design` peut fusionner avec `run-heavy=false`)*
9. `E2E Tests (design-system)` *(obligatoire dès la fusion — requis pour que `tree-guard.ts` puisse sauter le rejeu sur `main` en toute sécurité)*

Ne jamais rendre obligatoires Sonar, le workflow visuel manuel, `Deploy Alpha` ni `Verify Alpha deployment` : ils ne s'exécutent pas sur les PRs, ou dépendent d'un service extérieur.

### Pourquoi `/branches/main/protection` dit le contraire

L'endpoint historique ignore les rulesets : il retourne `protection.enabled = false` alors que le ruleset est actif. C'est ce qui a fait écrire, dans la version précédente de ce document, qu'aucune protection n'existait. Les commandes fiables sont :

```bash
gh api repos/ringotsar/xiangqi-forge/rulesets
gh api repos/ringotsar/xiangqi-forge/rulesets/27398878 --jq '{enforcement, bypass_actors, rules}'
gh api repos/ringotsar/xiangqi-forge/rules/branches/main
```

Les rulesets, indisponibles sur un dépôt privé sans GitHub Pro, sont bien actifs ici : le ruleset a été créé le 16 novembre 2026.

### L'historique, et le piège qui a été retiré

Jusqu'au 20 novembre 2026, le ruleset autorisait un contournement permanent pour le rôle administrateur : la PR #77 a été fusionnée ce jour-là avec deux checks obligatoires en échec (`Fast Checks`, `Unit & Integration Tests`) et trois jobs sautés. Le contournement a été retiré le 21 novembre ; le ruleset ne peut plus être ignoré.

Auparavant, le workflow portait `paths-ignore` : une PR de documentation seule **ne déclenchait rien du tout**, donc n'obtenait aucun statut. Tant qu'aucun check n'était obligatoire, cela ne se voyait pas ; le jour où l'un d'eux le devenait, cette PR serait restée `BLOCKED` indéfiniment, sans qu'aucun réglage du YAML puisse le corriger depuis l'intérieur du workflow. Le remplacement par `code-scope.ts` (§2) supprime ce piège.

### Deux règles à retenir

**Un job sauté compte comme un succès.** Documentation GitHub : « A job that is skipped will report its status as "Success" ». C'est ce qui permet de garder une PR de documentation sans bloquer, puisque les jobs sont sautés par leur propre `if:` et restent donc publiés. Le corollaire est le suivant : un job qui **dépend** d'un job en échec est sauté, donc compté comme un succès. C'est pourquoi `build` est lui-même un check requis — sans cela, une compilation cassée ne bloquerait pas la fusion (§3.A bis).

**Renommer un job casse la protection.** Un check requis est identifié par son `name:` en toutes lettres. Renommer un job sans mettre à jour le ruleset dans la même PR laisse les PRs bloquées en « Expected », et rien dans le YAML ne peut le réparer. La PR #77 porte encore la trace d'anciens noms (`End-to-End Tests (${{ matrix.project }})`).

### Procédure de vérification

1. Ouvrir une PR : les sept statuts doivent apparaître.
2. Casser volontairement un check : l'état de fusion doit être `BLOCKED`, sans bouton de contournement.
3. Fusionner normalement : `main` repart en pipeline complet et déploie Alpha.

Voir aussi l'[analyse CI/CD](../explanation/ci-cd-e2e-analysis.md).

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

Total : 1 688,8 minutes brutes → **2 017 minutes facturées** (+19 % d'arrondi par job), soit ≈ 12,10 $ brut et **0,10 $ net** après les 2 000 minutes incluses.

**Stockage des artefacts.** Le relevé du 19 novembre affichait 398,9 Mo sur les 500 Mo inclus. La
version précédente de ce document attribuait ce volume aux `dist/` conservés 90 jours ; la mesure
artefact par artefact du 21 novembre (§4) montre l'inverse : les `dist/` ne pèsent que ~11,5 Mo
chacun, et **~72 % du volume venait des rapports Playwright** (traces et vidéos des runs en échec,
jusqu'à 50 Mo pour un seul rapport mobile). Les deux leviers sont chiffrés puis **écartés** en §4
(décision du 21 novembre 2026 : vidéo conservée, rapports à 7 jours) : le stockage reste donc à ce
niveau, et la marge de ~100 Mo se surveille — le tableau des leviers de §4 sert de point de départ
si elle se referme. La conservation des `dist/` (7 jours sur `main`,
1 jour sur PR) est, elle, déjà en place.

### Un job qui ne démarre pas

Quand le compte atteint sa limite de dépense, ou qu'un moyen de paiement est refusé, GitHub refuse de démarrer les jobs : le run est rouge, il dure une à quatre secondes, et **aucune étape ne s'exécute**. Le message est bien là, mais pas dans le journal — il est dans l'**annotation** du job, lisible par l'API sans rien télécharger :

```bash
gh api repos/{owner}/{repo}/check-runs/{id}/annotations --jq '.[].message'
# The job was not started because recent account payments have failed or your
# spending limit needs to be increased. Please check the 'Billing & plans' section…
```

Rien à corriger dans le dépôt : aucun code n'est en cause, aucun journal n'existe. Il faut attendre le renouvellement du quota ou relever la limite. La distinction compte, parce qu'un run rouge en une seconde ressemble à un échec de lint — et chercher une régression qui n'existe pas coûte plus cher que lire l'annotation.

### Leviers appliqués ou à l'étude

| Levier | Effet | Coût de maintenance |
| :--- | :--- | :--- |
| Retrait du job `sonar` (§3.C) | **−350 min/mois** | nul : analyse transférée côté SonarCloud |
| Contrôle complet payé une fois par PR (§2) | ≈ **−21 min par fusion sans rejeu** (26 mesurées sur un rejeu complet, 5 pour le plancher `checks` + `build` + déploiement + vérification), et ≈ −13 min par poussée de brouillon en moyenne, −21 sur une PR qui aurait déclenché le contrôle complet | un script de garde testé, quatre conditions réécrites |
| TypeScript 7 hors du groupe Dependabot ([`dependabot.yml`](../../.github/dependabot.yml)) | 0 min, et supprime les runs rouges qu'une montée majeure provoquait sur tout le groupe | nul : un bloc `ignore` commenté dans `dependabot.yml` (`typescript` n'est plus conservé que par `typedoc`) |
| Classifieurs de portée (§2) | −0 à −250 min/mois selon la part de PRs inertes ; à mesurer sur les runs suivants | ~150 lignes testées, deux classifieurs à relire |
| Remplacement de `paths-ignore` par `code-scope.ts` | **+~2 min par PR de documentation** (`checks` + `build`, qui exécutent chacun `code-scope.ts` en parallèle) — plancher incompressible : GitHub arrondit chaque job à la minute supérieure, donc sauter des étapes ne réduit pas la facture, seulement la durée. En échange, tous les statuts sont publiés | nul côté maintenance, un classifieur de plus |
| Seuils de couverture (`bun test`) | 0 min : ils s'exécutent dans `unit-tests` | nul |
| OSV-Scanner au lieu du SCA Sonar | 0 min : ~5 s dans `checks` | nul |
| Dependabot | 0 min pour les alertes (calcul côté GitHub) ; ~2–5 min/mois pour les PR mensuelles groupées (`bun` + `github-actions`) | [`dependabot.yml`](../../.github/dependabot.yml) en place |
| Audit OSV planifié | ~4 min/mois (1 min chaque lundi) | [`security-audit.yml`](../../.github/workflows/security-audit.yml) |
| Sharding `e2e-mobile` (`mobile-chrome` / `mobile-safari`) | Divise le chemin critique mobile par ~2 et élimine les timeouts à 10 min | matrice à 2 runners en place |
| Build unique partagé (§3.A bis) | −4 compilations par run ; les legs n'installent plus que leurs dépendances | un job de plus à relire |
| `retries: 1` au lieu de 2 | Un run vert ne peut plus masquer un test instable rejoué deux fois ; −1 à −2 min sur les runs instables | nul |
| Conservation des artefacts `dist/` : 7 j / 1 j | Une copie par déploiement au lieu de 90, puis réduction de moitié sur `main` et par trois sur PR (§4) | nul |
| Vidéo Playwright sur `on-first-retry`, en CI comme en local | Caméra éteinte sur les passages verts ; une seule vidéo au lieu de deux dans `playwright-test-results-*` sur un échec franc (§4) | nul |
| Vidéo Playwright totalement désactivée / rapports conservés 3 j | Retirerait le poste responsable de ~72 % du stockage relevé le 21/11 (§4) — **écarté le 21 novembre 2026** : la vidéo reste la seule preuve du mouvement | nul côté code, mais perte du matériel de diagnostic visuel |
| Répartition (`sharding`) de `e2e-engine` sur 2 runners (`--shard=1/2` et `2/2`) | −1 min 20 à −1 min 30 sur le chemin critique, mais +1 à +2 min facturées par exécution — **écarté le 22 décembre 2026** ([`ADR-031`](../decisions/ADR-031-no-e2e-engine-ci-sharding.md), coût en minutes et complexité CI / ruleset `27398878` ; à réexaminer uniquement si `e2e-engine` reste pénalisant après le Lot 6 de [`plan-acceleration-tests-e2e.md`](../roadmap/archive/plan-acceleration-tests-e2e.md)) | job/matrice supplémentaire, installation Chromium/`apt` dupliquée et évolution du ruleset |
| `verify-alpha` (§3.F bis) | **+~1 min par push sur `main`** | un script testé, quelques lignes de workflow |
| `wrangler --dry-run` dans `build` | 0 min : quelques secondes, et une configuration invalide échoue avant `main` | nul |

Le retrait de `sonar` suffit à repasser sous le quota gratuit. L'ensemble des leviers structurels (sharding desktop et mobile, classifieurs de portée, Dependabot groupé, build unique partagé) est désormais en place.
