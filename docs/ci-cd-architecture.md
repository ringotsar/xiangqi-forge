# Architecture CI/CD — Xiangqi Forge

Ce document décrit l'architecture, l'orchestration et les standards de sécurité de la chaîne d'intégration et de déploiement continus (CI/CD) de Xiangqi Forge.

---

## 1. Principes Directeurs

1. **Client-Only & Zero-Secret** : Xiangqi Forge est une SPA statique hébergée sur Cloudflare Pages. Aucun secret ne doit fuiter dans le bundle client Vite ni dans les logs de la CI.
2. **Reproductibilité Déterministe** : Exécution sous Bun 1.4.4 avec verrouillage strict (`bun install --frozen-lockfile --ignore-scripts`).
3. **Parallélisme & Feedback Rapide** : Découpage en 3 jobs concurrents à $t=0$ pour un retour visuel granulaire sur les Pull Requests en moins de 25 secondes pour les contrôles statiques.
4. **Optimisation des Ressources** : Mise en cache agressive des binaires Playwright Chromium et préservation des quotas d'exécution GitHub Actions.

---

## 2. Vue d'Ensemble du Pipeline

Le workflow est défini dans [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) et orchestré sur tout push et pull request ciblant la branche `main`.

Afin de préserver les minutes d'exécution GitHub Actions et d'éviter les déploiements superflus, les modifications portant exclusivement sur la documentation ou la configuration locale d'édition sont ignorées (`paths-ignore`) :
* Documentation et notes (`docs/**`, `**.md`)
* Configuration IDE locale (`.vscode/**`, `*.code-workspace`)
* Métadonnées Git (`.gitignore`)

```mermaid
graph TD
    Trigger([Push ou PR sur main]) --> Checks[Job: Fast Checks<br/>~15s]
    Trigger --> Unit[Job: Unit Tests & SonarCloud<br/>~25s]
    Trigger --> E2E[Job: E2E Tests Playwright<br/>~1m15s]

    subgraph "Checks (Parallèle)"
        Checks --> Gitleaks[Gitleaks Secret Scan]
        Checks --> OSV[OSV-Scanner Vulnérabilités]
        Checks --> Types[tsc --noEmit]
        Checks --> I18n[check:jsx-literals]
    end

    subgraph "Unit Tests (Parallèle)"
        Unit --> Vitest[Vitest v8 Coverage]
        Vitest --> LCOV[coverage/lcov.info]
        LCOV --> Sonar[SonarCloud Scanner]
    end

    subgraph "E2E Tests (Parallèle)"
        E2E --> Build[vite build]
        E2E --> CacheBrowser[Cache Playwright Chromium]
        CacheBrowser --> PWRun[playwright test]
    end

    Checks & Unit & E2E --> Gate{Tous les jobs au vert ?}
    Gate -->|Oui & push main| Deploy[Job: Deploy Cloudflare<br/>deploy:prod via Hook sécurisé]
    Gate -->|Non| Stop([Échec & Notification PR])
```

---

## 3. Détail des Jobs

### A. Job `checks` (Fast Feedback — ~15 s, timeout: 5 min)
Exécute tous les contrôles sans exécution de code applicatif lourd, 100% sous Bun (sans téléchargement superflu de Node.js) :
* **Détection de secrets (Gitleaks)** : Analyse l'historique et le diff Git pour interdire la présence de tokens, clés privées ou webhooks exposés.
* **Audit des dépendances (Google OSV-Scanner v1.9.2)** : Analyse directement le fichier `bun.lock` contre la base de vulnérabilités open-source OSV.dev avec une version binaire strictement épinglée pour sécuriser la chaîne d'approvisionnement.
* **Vérification de type (`tsc --noEmit`)** : Compile le projet avec les options TypeScript les plus strictes sans émettre de code.
* **Audit i18n (`bun run check:jsx-literals`)** : Vérifie l'absence de chaînes de caractères codées en dur dans le JSX afin de garantir la complétude des 8 dictionnaires de langues.

### B. Job `unit-tests` (Tests Unitaires, Couverture & SonarCloud — ~25 s, timeout: 10 min)
Valide la logique métier et alimente l'analyse statique :
* **Tests unitaires & couverture (`bun run test:coverage`)** : Exécute l'intégralité de la suite Vitest (règles Xiangqi, protocole moteur UCI, sessions, notation PGN) et génère les formats LCOV (`coverage/lcov.info`) et JSON summary (`coverage/coverage-summary.json`).
* **Résumé de couverture CI (`$GITHUB_STEP_SUMMARY`)** : Exécute `scripts/generate-coverage-summary.mjs` pour injecter automatiquement un tableau markdown récapitulatif des taux de couverture (lignes, branches, fonctions, instructions) directement visible sur la page du run GitHub Actions.
* **Analyse SonarCloud** : Consomme `sonar-project.properties` et le rapport LCOV pour surveiller la dette technique, la couverture et les vulnérabilités de code. Le scan s'exécute automatiquement lorsque le secret `SONAR_TOKEN` est présent.

### C. Job `e2e` (Build & Tests Navigateur — ~1 m 15 s, timeout: 10 min)
Valide l'intégration complète de la SPA en conditions réelles :
* **Build de production (`bun run build`)** : Vérifie la compilation Vite, l'élimination des `console.log` et l'empaquetage des moteurs WebAssembly (`fairy-stockfish`).
* **Cache Playwright Chromium** : Met en cache `~/.cache/ms-playwright` basé sur le hash de `bun.lock`. En cas de cache touché, seules les dépendances système de l'OS (`playwright install-deps chromium`) sont installées en ~2s, évitant le téléchargement de ~150 Mo.
* **Tests E2E Playwright** : Exécute les scénarios de test Chromium sur le serveur de prévisualisation local.
* **Rapport d'échec** : Archive automatiquement le rapport HTML et les traces Playwright (`playwright-report/`) pendant 7 jours en cas d'échec.

### D. Job `deploy` (Déploiement Continu — Conditionnel, timeout: 3 min)
Déclenché uniquement lors d'un `push` sur la branche `main` après succès des 3 jobs précédents :
* Exécute `scripts/deploy-prod.mjs` via `bun run deploy:prod`.
* Lit la variable `CLOUDFLARE_DEPLOY_HOOK_URL`, masque systématiquement le token dans les logs et déclenche la mise à jour de Cloudflare Pages.

---

## 4. Matrice des Caches et Performances

| Cache | Emplacement | Clé de cache | Gain estimé |
| :--- | :--- | :--- | :--- |
| **Bun Package Store** | `~/.bun/install/cache` | `${{ runner.os }}-bun-${{ hashFiles('bun.lock') }}` | ~10 à 15 secondes cumulées par pipeline |
| **Playwright Chromium** | `~/.cache/ms-playwright` | `${{ runner.os }}-playwright-${{ hashFiles('bun.lock') }}` | ~45 secondes par run E2E |
| **Vitest Cache** | `node_modules/.vitest` | Géré en mémoire dans le job unitaire | ~5 secondes sur recalculs |

---

## 5. Matrice des Secrets & Permissions

### Permissions minimales du workflow
```yaml
permissions:
  contents: read        # Lecture du code source
  pull-requests: read   # Analyse des PRs par SonarCloud
```

### Secrets GitHub Actions

| Nom du Secret | Obligatoire | Usage |
| :--- | :--- | :--- |
| `CLOUDFLARE_DEPLOY_HOOK_URL` | Oui (pour CD) | URL du webhook de déploiement Cloudflare Pages (masquée dans les logs). |
| `SONAR_TOKEN` | Recommandé | Token d'authentification pour SonarCloud. Si absent, le step est ignoré. |
| `GITHUB_TOKEN` | Automatique | Fourni par GitHub Actions pour l'action Gitleaks et les statuts de checks. |

---

## 6. Protection de Branche (GitHub Settings)

Pour garantir qu'aucun code cassé n'atteigne la branche de production `main`, les checks suivants doivent être marqués comme obligatoires (**Required status checks**) dans les paramètres du dépôt GitHub :
1. `checks` (Fast Checks)
2. `unit-tests` (Unit & Integration Tests)
3. `e2e` (End-to-End Tests)

> [!NOTE]
> En cas d'activation de checks obligatoires avec `paths-ignore`, une PR modifiant **exclusivement** des fichiers ignorés (ex: documentation seule) ne déclenche pas le workflow. Pour fusionner sans encombre, il convient soit d'autoriser l'administrateur à bypasser sur ces PRs, soit de ne pas marquer les checks comme bloquants sur les changements exclusifs de documentation.
