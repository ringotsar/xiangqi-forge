# Plan de migration — Bun 1.5.0 et outils natifs (Option B)

**Statut :** clos le 2026-12-19 — **Lots 1 (`a8afeae`), 2 (`a5097af`), 3 (`28c6d33`), 4 (`1f21f82`) livrés** ; **Lot 5 classé no-go (Vitest conservé)** : `bun test` ne lit pas `define` de `vite.config.ts` (`__APP_COMMIT__` non défini), ignore la configuration multi-projets (`pure`/`dom` et `./src/tests/setup.ts`) et ne propose que `text`/`lcov` en couverture (pas de `json-summary`).  
**Gains mesurés localement (Windows, Bun `1.5.0`) :** `format:check` 10 s → < 1 s (`bun fmt`), `typecheck` 23 s → ~0,7 s à chaud (`bun check`), `lint` 21 s → ~0,09 s (`bun lint` avec `bunfig.toml`, paquets ESLint retirés ; limite 223 lignes d'`AGENTS.md` vérifiée par `src/tests/agents-line-limit.test.ts`).  
**Périmètre retenu :** Option B — montée de version **Bun `1.4.5` → `1.5.0`** (épinglée) **et** évaluation puis adoption progressive des outils natifs intégrés à Bun 1.5 (`bun fmt`, `bun check`, `bun lint`, `bun test`).  
**Date de rédaction :** 2026-12-19.

Les six lots s'exécutent dans l'ordre **1 → 2 → 3 → 4 → 5 → 6**, du risque le plus faible au plus élevé, afin que chaque outil puisse être validé ou abandonné isolément sans bloquer les précédents. Les dépendances réelles sont indiquées lot par lot.

---

## Contexte et objectif

Aujourd'hui, le dépôt utilise **Bun `1.4.5`** pour gérer les dépendances et exécuter certains scripts CI, tandis que quatre outils externes (lancés via Node.js) assurent les contrôles qualité :

| Rôle en clair | Outil actuel | Équivalent natif Bun 1.5 |
| :--- | :--- | :--- |
| Mise en forme du code (espaces, guillemets, retours à la ligne) | `prettier` (`format` / `format:check`) | `bun fmt` |
| Vérification des types (éviter les erreurs de données) | `tsc` (`typecheck`) | `bun check` |
| Chasse aux mauvaises pratiques et règles du dépôt | `eslint` (`lint` / `lint:size`) | `bun lint` |
| Exécution des tests automatiques | `vitest` (`test` / `test:coverage`) | `bun test` |

**Objectif :** figer Bun sur `1.5.0` et remplacer chaque outil externe **uniquement** si son équivalent natif offre une parité complète avec nos garde-fous existants.

---

## État des lieux vérifié

### Épinglages actuels de Bun (`1.4.5`)

- `package.json` (ligne 7) : `"packageManager": "bun@1.4.5"`.
- `bun.lock` : `lockfileVersion: 3`, `configVersion: 1`.
- Workflows GitHub Actions (`oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6` # `v2.2.0`) — **17 occurrences** :
  - `.github/workflows/ci.yml` : 10 `bun-version: 1.4.5` (lignes 64, 293, 398, 446, 545, 637, 726, 828, 903, 988) et 8 libellés `Setup Bun (1.4.5)`.
  - `.github/workflows/design.yml` : 1 occurrence (lignes 33–36).
  - `.github/workflows/docs.yml` : 1 occurrence (lignes 33–36).
  - `.github/workflows/promote.yml` : 4 `bun-version: 1.4.5` (lignes 81, 124, 181, 259) et 1 libellé.
  - `.github/workflows/visual-validation.yml` : 1 occurrence (lignes 42–45).
- Documentation active à aligner : `AGENTS.md` (ligne 57), `README.md` (lignes 203 et 318), `docs/reference/ci-cd-architecture.md` (lignes 10, 102 et 203).
- Scripts exécutés directement par Bun : `scripts/dev/server.mjs` (contrôle uniquement `process.versions.bun` et lance `bun run dev`) et `.github/ci/{code-scope,comment-only,tree-guard,ui-scope,failure-summary}.ts`.

### Ce que ce plan ne modifie pas

- Les relevés et documents historiques qui consignent `1.4.4` au moment de leur rédaction (`docs/explanation/releve-w17-2026-11-18.md`, `docs/how-to/g0-prevalidation-report.md`, `docs/how-to/mobile-test-plan.md`, `docs/how-to/web-android-test-plan.md`, `docs/roadmap/current/multi-platform-roadmap.md`, `docs/roadmap/deferred/architecture-improvement-plans.md`).
- **Vite** (`dev` / `build` / `preview`), **Playwright** (tests E2E) et **Wrangler** (déploiement Cloudflare). Les changements Bun 1.5 sur `Bun.serve()` et `bun build` en mode production par défaut ne s'appliquent donc pas ici.

---

## Points de vigilance Bun 1.5

- **Chemins POSIX (`\`) :** sur Linux/macOS, Bun 1.5 traite désormais `\` comme un caractère de nom de fichier et non comme séparateur. Vérifier rapidement `.github/ci/*.ts` et `scripts/dev/server.mjs` (exécutés sur Ubuntu 24.04 en CI).
- **Cible Node `26.12.1` et ICU `79.1` (Unicode 18 / CLDR 49) :** peut modifier légèrement certains formatages `Intl` pour du code exécuté directement sous Bun (à contrôler en particulier si le Lot 5 migre vers `bun test`).
- **Assertions asynchrones dans `bun test` :** `.resolves`, `.rejects` et `toThrow()` sur fonction asynchrone ne bloquent plus implicitement ; ils doivent être précédés de `await`.
- **Extensibilité des outils natifs :** `bun lint` et `bun fmt` n'exécutent pas de plugins ou processeurs JavaScript arbitraires.

---

## Lots d'exécution

### Lot 1 — Monter Bun de `1.4.5` à `1.5.0` (socle)

- **Dépendances :** aucune.
- **Risque :** faible.
- **Actions :**
  1. Mettre à niveau Bun localement (`bun upgrade` vers `1.5.0`) et vérifier si `bun install` fait évoluer `bun.lock` (`lockfileVersion`).
  2. Mettre à jour `package.json` (`"packageManager": "bun@1.5.0"`).
  3. Remplacer les 17 `bun-version: 1.4.5` (et libellés `Setup Bun (1.4.5)`) par `1.5.0` dans `.github/workflows/{ci,design,docs,promote,visual-validation}.yml`.
  4. Auditer les séparateurs de chemin dans `.github/ci/*.ts` et `scripts/dev/server.mjs`.
  5. Si Cloudflare Pages reconstruit encore le site, aligner sa variable `BUN_VERSION` à `1.5.0` (point signalé dans `docs/explanation/ci-cd-e2e-analysis.md`, ligne 57).
- **Fichiers :** `package.json`, `bun.lock` (si modifié), `.github/workflows/{ci,design,docs,promote,visual-validation}.yml`.
- **Tests et vérifications :**
  - `bun --version` retourne `1.5.0`.
  - `bun install --frozen-lockfile --ignore-scripts`.
  - `bun run lint:workflows` (`actionlint` + `shellcheck`).
  - Porte existante verte : `bun run typecheck && bunx prettier --check . && bun run lint && bun run test && bun run build`.

---

### Lot 2 — Remplacer Prettier par `bun fmt`

- **Dépendances :** Lot 1.
- **Risque :** faible.
- **Constat vérifié :** `.prettierrc.json` ne contient que 4 options de base (`printWidth: 100`, `singleQuote: true`, `semi: true`, `trailingComma: "all"`) et aucun plugin.
- **Actions :**
  1. Comparer `bun fmt --check .` avec `bunx prettier --check .` sur tout le dépôt (`.ts`, `.tsx`, `.mjs`, `.json`, `.md`, `.yml`).
  2. Vérifier l'absence de reformatage massif non souhaité sur un essai `bun fmt`.
  3. **Si parité validée :** basculer les scripts `format` et `format:check` de `package.json` vers `bun fmt`, mettre à jour les appels dans `.github/workflows/ci.yml` si nécessaire, et retirer `prettier` des `devDependencies`.
  4. **Sinon :** documenter les écarts bloquants et conserver Prettier.
- **Fichiers :** `package.json`, `bun.lock` (si `prettier` est retiré), `.prettierrc.json` (conservé si lu par `bun fmt`).
- **Tests et vérifications :** `bun run format:check` vert ; `bunx vitest run src/tests/docs-integrity.test.ts`.

---

### Lot 3 — Remplacer `tsc` par `bun check`

- **Dépendances :** Lot 1.
- **Risque :** faible à moyen.
- **Constat vérifié :** le dépôt vérifie 4 configurations TypeScript standards (`tsconfig.json`, `tsconfig.node.json`, `packages/core/tsconfig.json`, `packages/design/tsconfig.json`), sans plugin compilateur personnalisé.
- **Actions :**
  1. Exécuter `bun check` sur chacune des 4 configurations et comparer ses diagnostics avec `bun run typecheck`.
  2. Tester temporairement (puis annuler) une violation représentative de chaque option stricte critique : `exactOptionalPropertyTypes: true`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`.
  3. **Si parité validée :** adapter les scripts `typecheck`, `typecheck:core`, `typecheck:design` et `build` dans `package.json`. Conserver `typescript` dans `devDependencies` tant que `typedoc` ou `typescript-eslint` en dépendent.
  4. **Sinon :** documenter l'option divergente et conserver `tsc`.
- **Fichiers :** `package.json`.
- **Tests et vérifications :** `bun run typecheck && bun run build`.

---

### Lot 4 — Remplacer ESLint par `bun lint`

- **Dépendances :** Lot 1.
- **Risque :** moyen.
- **Point bloquant identifié dans le code :** `eslint.config.mjs` (lignes 24–34) déclare un **`processor` JavaScript personnalisé** pour plafonner `AGENTS.md` à 223 lignes. Or `bun lint` n'exécute pas de plugins ou processeurs JavaScript arbitraires.
- **Contournement à vérifier :** `src/tests/agents-line-limit.test.ts` (déjà présent dans `PURE_TEST_FILES` dans `vitest-projects.ts`) couvre probablement la même règle ; vérifier son exactitude avant de retirer la règle `AGENTS.md` de `eslint.config.mjs`.
- **Actions :**
  1. Vérifier que `src/tests/agents-line-limit.test.ts` impose exactement le même plafond (223 lignes) que `eslint.config.mjs`.
  2. Comparer `bun lint` avec `bun run lint` sur les règles actives :
     - `js.configs.recommended` et `tseslint.configs.recommended` ;
     - `@typescript-eslint/no-unused-vars` (`args: 'all'`, `argsIgnorePattern: '^_'`, `reportUsedIgnorePattern: true`) ;
     - `react-hooks/rules-of-hooks` et `react-hooks/exhaustive-deps` ;
     - `max-lines` à 500 lignes de code (bloquant, hors tests / locales / `memorable-games-data.ts`).
  3. Vérifier la compatibilité de l'avertissement à 300 lignes (`eslint.size-warnings.config.mjs` / `bun run lint:size`).
  4. **Si parité validée :** adapter `lint` (et `lint:size`) dans `package.json`. Ne retirer `eslint`, `@eslint/js`, `typescript-eslint` et `eslint-plugin-react-hooks` que si plus aucun script ni workflow ne les appelle.
  5. **Sinon :** conserver ESLint (ou utiliser `bun lint` uniquement en contrôle rapide complémentaire, sans supprimer ESLint).
- **Fichiers :** `package.json`, `eslint.config.mjs`, `eslint.size-warnings.config.mjs`, `bun.lock` (si dépendances retirées).
- **Tests et vérifications :** test temporaire (puis annulé) d'une violation `max-lines` et `react-hooks/exhaustive-deps`, puis `bun run lint && bun run lint:size`.

---

### Lot 5 — Évaluer et (si compatible) migrer Vitest vers `bun test`

- **Dépendances :** Lots 1 à 4.
- **Risque :** élevé.
- **Trois contraintes vérifiées dans `vite.config.ts` (lignes 162–228) :**
  1. **Deux projets distincts :** `pure` (`isolate: false`, sans setup, environnement `node`) et `dom` (`isolate: true`, setup `./src/tests/setup.ts`, `happy-dom` activé par fichier via `@vitest-environment`).
  2. **Couverture V8 et seuils bloquants :** `lines: 88`, `statements: 87`, `functions: 81`, `branches: 80`, et export `json-summary` lu par `scripts/ci/generate-coverage-summary.mjs` en CI.
  3. **Assertions asynchrones Bun 1.5 :** auditer les `.resolves` / `.rejects` / `toThrow()` async non précédés de `await`.
- **Critère de décision (go / no-go) :**
  - **Go** uniquement si `bun test` :
    1. exécute l'intégralité des deux projets en respectant l'isolation `dom` et la non-isolation `pure` ;
    2. supporte `@vitest-environment happy-dom` par fichier et `./src/tests/setup.ts` ;
    3. produit `coverage/coverage-summary.json` compatible avec `scripts/ci/generate-coverage-summary.mjs` et respecte les quatre seuils.
  - **No-go :** conserver **Vitest** pour `test` et `test:coverage` (et laisser l'avertissement d'`AGENTS.md` §2 en place).
- **Fichiers (si Go) :** `package.json`, `vite.config.ts` (section `test`), `bunfig.toml` (si requis), `src/tests/test-project-assignment.test.ts`, `.github/workflows/ci.yml`.
- **Tests et vérifications :** `bun run test && bun run test:coverage && bun run coverage:summary`, puis `bunx vitest run` en comparaison tant que Vitest n'est pas retiré.

---

### Lot 6 — Mise à jour documentaire et validation CI finale

- **Dépendances :** résultats des Lots 1 à 5.
- **Actions :**
  1. Mettre à jour `AGENTS.md` (§2 et §3) selon les outils effectivement retenus (retirer « `bun test` is wrong here » **uniquement** si le Lot 5 est validé).
  2. Mettre à jour `README.md` (lignes 203 et 318), `docs/reference/ci-cd-architecture.md` (lignes 10, 102 et 203) et `docs/how-to/tests-automatises.md` si des commandes changent.
  3. Clore ce plan selon la règle `AGENTS.md` §3.6 (déplacement vers `docs/roadmap/archive/`, mise à jour de `docs/roadmap/archive/README.md` et de `docs/README.md`).
- **Tests et vérifications :**
  - Porte complète avec les commandes finales (ex. `bun run typecheck && bun run format:check && bun run lint && bun run test && bun run build && bun run lint:workflows`).
  - Exécution CI complète sur une pull request en brouillon (`--draft`) : `checks`, `build:vite`, `wrangler deploy --dry-run`, tests unitaires avec couverture et suites Playwright.
  - Vérification manuelle optionnelle du service de dev local (`bun run dev:service:install` / `start` / `remove`).

---

## Critères de réussite globaux

- Bun `1.5.0` utilisé de façon identique en local (`package.json`) et sur tous les workflows GitHub Actions.
- Aucun contrôle qualité affaibli ni supprimé : mêmes règles strictes TypeScript, mêmes plafonds `max-lines` (223 sur `AGENTS.md`, 500 bloquant / 300 avis sur le code), mêmes seuils de couverture et même fiabilité des tests.
- Chaque outil non compatible reste sur sa solution actuelle (`prettier`, `tsc`, `eslint` ou `vitest`), sans bloquer les autres lots.
