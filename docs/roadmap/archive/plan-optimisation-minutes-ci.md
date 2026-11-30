# Plan d'optimisation des minutes GitHub Actions et de la portée CI/E2E

**État vérifié sur** : branche `arena/157b782e-xiangqi-forge`, base `main` `9021b75` · **Lot 1** : `cd20e17` · **Lot 2** : `96e272b` · **Lot 3** : `dde4a49` · **Lot 4** : `bd3d0a7` · **Lot 5** : `36ff5dd` · **Lot 6** : `8ca62cc` · **Lot 7** : ✅ livré le 2026-11-29 — **chantier terminé et archivé le 2026-11-29**.

**Référence d'architecture** : [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) reste l'unique propriétaire de la description durable du pipeline, des caches et des contrôles requis (`docs/README.md` §2). Ce plan est archivé conformément à [`AGENTS.md`](../../../AGENTS.md) §3 point 6.

**Méthode (`AGENTS.md` §0.13)** : Sept lots ordonnés **1 → 2 → 3 → 4 → 5 → 6 → 7**. Chaque lot livre un gain mesurable ou ferme un risque identifié, déclare uniquement le lot préalable qui justifie réellement sa position (ou « Aucun »), et liste les fichiers touchés ainsi que les tests à écrire ou à adapter.

---

## Ce que ce plan ne touche pas

* **Les 11 tâches de [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml) et les 7 contrôles requis de la règle de protection `27398878` restent inchangés** : la piste 5 (fusion de `verify-alpha` dans `deploy-alpha` ou de `build` dans `checks`) a été écartée.
* **Aucune tâche `e2e-design-system` séparée n'est créée** : l'isolation entre la charte graphique et l'application se fait par sélection des fichiers `.spec.ts` à l'intérieur de `e2e-ui` (Option B, Lot 2), sans dupliquer le démarrage d'une machine virtuelle Playwright ni modifier [`src/tests/workflow-runner-image.test.ts`](../../../src/tests/workflow-runner-image.test.ts) pour `ci.yml`.
* **Les réglages non demandés restent intacts (`AGENTS.md` §0.5)** : plafonds `timeout-minutes`, durées de conservation des rapports et paquets compilés (`retention-days`), relance unique `retries: 1` et enregistrement vidéo en cas d'échec dans [`playwright.config.ts`](../../../playwright.config.ts).

## Rappel hors code — Demandes de fusion en brouillon (0 fichier modifié)

Le filtrage `github.event.pull_request.draft == false` est déjà actif sur les cinq tâches lourdes de [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml) (`unit-tests`, `e2e-ui`, `e2e-engine`, `e2e-mobile-chrome`, `e2e-mobile-safari`) et dans la règle `27398878` (`review_draft_pull_requests: false`). Ouvrir les demandes de fusion en brouillon pendant les envois intermédiaires limite chaque exécution à `checks` et `build` (**2 à 3 minutes facturées** au lieu de 21 à 24), puis le passage en « prête pour relecture » déclenche une seule fois la suite complète sur l'état final.

---

## Vue d'ensemble

| Lot | État | Livraison | Lot préalable | Effet attendu |
| :--- | :---: | :--- | :--- | :--- |
| **Lot 1** | ✅ | `code-scope.ts` fiable sur `pull_request.synchronize`, charte graphique non ignorée, chemins hors chaîne ajoutés (`cd20e17`) | Aucun | Ferme la faille de déploiement non testé ; **-20 min** sur fichiers hors chaîne |
| **Lot 2** | ✅ | Isolation mutuelle charte graphique ↔ application dans `e2e-ui` (Option B) et ciblage des `.spec.ts` modifiés (`96e272b`) | Lot 1 | **-6 à -7 min** sur charte seule ou `.spec.ts` isolé ; **-15 à -20 s** sur code applicatif |
| **Lot 3** | ✅ | `ui-scope.ts` sur poussées `main` (`run-heavy`), resserrement du filtre `.github/` et chemins inertes E2E (`dde4a49`) | Lot 2 | **-15 à -19 min** sur fusions et demandes hors interface ; protège `ci.yml` avant fusion |
| **Lot 4** | ✅ | Suppression des `goto()` redondants, des 112 rechargements sur 8 langues et fusion des boucles moteur dans `e2e-ui` (`bd3d0a7`) | Aucun | **-3 à -5 min facturées** sur chaque exécution de `e2e-ui` |
| **Lot 5** | ✅ | Parallélisation des contrôles de `checks` (`log-run.sh --quiet`) et mise en cache d'`osv-scanner` et `actionlint` (`36ff5dd`) | Lot 3 | `checks` < 60 s (**-1 min** sur 35 à 50 % des exécutions de code) |
| **Lot 6** | ✅ | Préchargement sélectif des dictionnaires, `ESLint` en mémoire, dépôts Git modèles et `lcov` hors CI (`8ca62cc`) | Lots 1 et 3 | `unit-tests` < 120 s (**-1 min** sur environ la moitié des exécutions complètes) |
| **Lot 7** | ✅ | Caches Bun, Playwright (`chromium` + `webkit`) et `apt` dans `visual-validation.yml`, et clôture du chantier | Aucun | **-2 à -3 min** par validation visuelle manuelle |

---

## Lots

### Lot 1 — Fiabiliser `code-scope.ts` sur les demandes de fusion multi-commits, sortir la charte graphique des chemins ignorés et ajouter les chemins hors chaîne — ✅ livré le 2026-11-29

**Raison de livraison.** Dans [`.github/ci/code-scope.ts`](../../../.github/ci/code-scope.ts), `runCodeScope` sélectionnait le commit de base via `isZeroSha(PUSH_BEFORE_SHA) ? PR_BASE_SHA : PUSH_BEFORE_SHA`. Lors d'un envoi de commit sur une demande de fusion existante (`pull_request` de type `synchronize`), GitHub renseigne `PUSH_BEFORE_SHA` avec le commit précédent de la branche : le classifieur ne comparait alors que le dernier commit (observé le 29 novembre 2026 sur la demande de fusion n° 225, exécution `46265128508`, commit `6379dd6`). Un commit documentaire ajouté après un commit de code faisait passer `code-changed` à `false`, sautait `build`, `unit-tests` et les tâches navigateur, puis [`.github/ci/tree-guard.ts`](../../../.github/ci/tree-guard.ts) sautait aussi les tâches lourdes à la fusion sur `main`. Par ailleurs, `/^docs\//` masquait [`docs/reference/design-system.html`](../../reference/design-system.html) et [`docs/reference/design-system-rules.js`](../../reference/design-system-rules.js), tandis que `assets-src/**`, `LICENSE`, `.agents/**`, `.opencode/**`, `.gitattributes` et `.editorconfig` déclenchaient tout le pipeline pour rien.

**Ajustement vérifié à l'exécution.** [`eslint.size-warnings.config.mjs`](../../../eslint.size-warnings.config.mjs) est analysé par `bun run lint` ([`eslint.config.mjs`](../../../eslint.config.mjs) ligne 21) et formaté par `bun run format:check` : l'ignorer dans `code-scope.ts` aurait laissé fusionner un fichier mal formaté ou invalide. Il reste donc soumis à `checks` (comme `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore` et `osv-scanner.toml`) et sera classé inerte uniquement pour les navigateurs au Lot 3. Parallèlement, `assets-src/`, `.agents/` et `.opencode/` ont été ajoutés à [`.prettierignore`](../../../.prettierignore) pour maintenir l'alignement avec les chemins ignorés par `code-scope.ts`.

**Ce qui change pour l'utilisateur.** Un commit documentaire final ne peut plus masquer des commits de code précédents sur une demande de fusion ; une modification de la charte graphique atteint désormais le pipeline ; les modifications portant uniquement sur `assets-src/**`, `LICENSE`, `.agents/**`, `.opencode/**`, `.gitattributes` ou `.editorconfig` économisent **~20 minutes facturées**.

**Lot préalable.** Aucun.

**Fichiers touchés.**
* [`.github/ci/code-scope.ts`](../../../.github/ci/code-scope.ts) (`ignorablePaths` et sélection explicite de `PR_BASE_SHA` sur `GITHUB_EVENT_NAME === 'pull_request'` et de `PUSH_BEFORE_SHA` sur `'push'`).
* [`.prettierignore`](../../../.prettierignore) (ajout de `assets-src/`, `.agents/`, `.opencode/`).
* [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) (§2, description de `code-scope.ts`).

**Tests écrits et mis à jour.**
* [`src/tests/ci-code-scope.test.ts`](../../../src/tests/ci-code-scope.test.ts) : régression `pull_request.synchronize` avec commit de code suivi d'un commit documentaire (`PUSH_BEFORE_SHA` renseigné), repli sûr lorsque `PR_BASE_SHA` est vide sur `pull_request`, couverture de `docs/reference/design-system.{html,js}`, de `eslint.size-warnings.config.mjs` / `.prettierrc*` / `osv-scanner.toml` (actifs) et des nouveaux chemins ignorables.

- [x] Code — correction de `base` dans `runCodeScope`, exclusion de `design-system.{html,js}` de `/^docs\//`, ajout des chemins hors chaîne et alignement de `.prettierignore`
- [x] Tests — régressions `pull_request.synchronize` et couverture des chemins dans `src/tests/ci-code-scope.test.ts`
- [x] Documentation — mise à jour de `docs/reference/ci-cd-architecture.md` et vérification de `src/tests/docs-integrity.test.ts`

---

### Lot 2 — Isoler mutuellement la charte graphique et l'application dans `e2e-ui` (Option B) et cibler les fichiers `.spec.ts` modifiés — ✅ livré le 2026-11-29

**Raison de livraison.** La tâche `e2e-ui` exécutait systématiquement les 13 fichiers du projet `chromium-ui` (94 tests : 12 fichiers applicatifs totalisant 74 tests, plus [`e2e/design-system.spec.ts`](../../../e2e/design-system.spec.ts) totalisant 20 tests sur `file://`). Sur une modification purement applicative, `e2e/design-system.spec.ts` tournait inutilement (~15–20 s). Inversement, sur une modification de la charte seule (`docs/reference/design-system.html`, `docs/reference/design-system-rules.js` ou `e2e/design-system.spec.ts`), lancer les 12 fichiers applicatifs et `vite preview` coûtait 6 à 7 minutes facturées inutiles ; et modifier un seul fichier `e2e/<nom>.spec.ts` de bureau relançait les 12 autres.

**Ce qui change pour l'utilisateur.**
* Charte seule modifiée → `e2e-ui` n'exécute que `e2e/design-system.spec.ts` (20 tests), sans télécharger `xiangqi-forge-dist` ni démarrer `vite preview`, et saute les 3 autres tâches navigateur (**~1–2 min facturées au lieu de 8–9 min**).
* Application seule modifiée → `e2e-ui` exclut `e2e/design-system.spec.ts` et n'exécute que les 12 fichiers applicatifs (74 tests, **-15 à -20 s** sur chaque demande de fusion applicative).
* Fichier(s) `e2e/*.spec.ts` de bureau seul(s) modifié(s) → `e2e-ui` n'exécute que ce ou ces fichiers via `E2E_UI_SPECS` (**-5 à -7 min facturées**), avec repli sûr sur la tranche entière si un fichier `.spec.ts` a été supprimé.
* Fichier partagé (`public/logo_circle.svg` chargé aux lignes 734, 833 et 2959 de `design-system.html`, `playwright.config.ts`, `package.json`, `bun.lock`) ou demande de fusion mixte → `e2e-ui` exécute les 13 fichiers dans la même machine virtuelle (`all`).

**Lot préalable.** **Lot 1** (`code-scope.ts` ne doit plus classer `docs/reference/design-system.{html,js}` en `code-changed=false`).

**Fichiers touchés.**
* [`.github/ci/ui-scope.ts`](../../../.github/ci/ui-scope.ts) : retrait de `docs/reference/design-system.{html,js}` de `/^docs\//` dans `inertPaths` ; calcul et publication de `e2e-ui-scope` (`none` | `charter` | `app` | `all`, repli sûr `all`) et `e2e-ui-specs` dans `runUiScope`.
* [`playwright.config.ts`](../../../playwright.config.ts) : adaptation de `testMatch` / `testIgnore` de `chromium-ui` selon `E2E_UI_SCOPE` et `E2E_UI_SPECS`, et omission de `webServer` lorsque `E2E_UI_SCOPE === 'charter'`.
* [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml) : exposition de `e2e-ui-scope` et `e2e-ui-specs` dans `checks.outputs`, saut de `Download the tested build` dans `e2e-ui` lorsque `e2e-ui-scope == 'charter'` et passage de `E2E_UI_SCOPE` / `E2E_UI_SPECS` à `bun run test:e2e:chromium-ui`.
* [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) (§2 et §3.D).

**Tests écrits et mis à jour.**
* [`src/tests/ci-ui-scope.test.ts`](../../../src/tests/ci-ui-scope.test.ts) : couverture des modes `charter`, `app`, `all` (dont `public/logo_circle.svg` et demandes mixtes), de `e2e-ui-specs` et du repli sûr lors de la suppression d'un fichier `.spec.ts` via `runUiScope`.

- [x] Code — sorties `e2e-ui-scope` / `e2e-ui-specs`, filtrage dans `playwright.config.ts` et câblage dans `ci.yml`
- [x] Tests — cas `charter`, `app`, `all`, `e2e-ui-specs` et suppression de `.spec.ts` dans `src/tests/ci-ui-scope.test.ts`
- [x] Validation — `bun run typecheck`, `bunx vitest run src/tests/ci-ui-scope.test.ts src/tests/docs-integrity.test.ts src/tests/workflow-runner-image.test.ts` et vérification `playwright test --project=chromium-ui --list`

---

### Lot 3 — Étendre `ui-scope.ts` aux poussées `run-heavy` sur `main`, resserrer le filtre `.github/` et compléter les chemins inertes E2E — ✅ livré le 2026-11-29

**Raison de livraison.** Dans [`.github/ci/ui-scope.ts`](../../../.github/ci/ui-scope.ts), `/^\.github\//` rendait inerte tout `.github/`, y compris `.github/workflows/ci.yml`, `.github/actions/apt-archive-cache/action.yml` et les classifieurs navigateur (`.github/ci/{ui-scope,git-paths,comment-only}.ts`) : une régression de configuration Playwright ou `apt` sautait les 4 tâches navigateur sur la demande de fusion, puis échouait sur `main` où `tree-guard.ts` force `run-heavy=true`. Inversement, dans [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml), `classify-ui` ne tournait que sur `pull_request` : toute poussée sur `main` avec `run-heavy == 'true'` (par exemple une fusion touchant `.github/workflows/promote.yml` ou `.github/dependabot.yml`) relançait les 4 tâches navigateur même pour un fichier sans effet sur l'interface. Enfin, `.prettierrc.json`, `.prettierignore`, `osv-scanner.toml`, `eslint.size-warnings.config.mjs`, `LICENSE`, `assets-src/**`, `.agents/**` et `.opencode/**` manquaient dans `inertPaths`.

**Ce qui change pour l'utilisateur.** **-15 à -19 minutes facturées** sur les poussées `main` et les demandes de fusion hors interface (formatage, `osv-scanner.toml`, flux hors `ci.yml`, scripts de promotion), et vérification des tâches navigateur dès la demande de fusion lorsque `ci.yml`, `apt-archive-cache` ou un classifieur navigateur est modifié.

**Lot préalable.** **Lot 2** (partage les structures et sorties de `.github/ci/ui-scope.ts` et `src/tests/ci-ui-scope.test.ts`).

**Fichiers touchés.**
* [`.github/ci/ui-scope.ts`](../../../.github/ci/ui-scope.ts) : restriction des motifs `.github/` dans `inertPaths` aux seuls fichiers sans effet sur les tâches navigateur de `ci.yml` (`.github/workflows/**` hors `ci.yml`, `.github/ci/**` hors `ui-scope.ts`, `git-paths.ts` et `comment-only.ts`, `.github/{ISSUE_TEMPLATE,agents}/**`, `.github/dependabot.yml`) ; ajout de `assets-src/**`, `.prettierrc*`, `.prettierignore`, `eslint.size-warnings.config.mjs`, `osv-scanner.toml`, `LICENSE`, `.agents/**`, `.opencode/**` ; prise en charge de `PUSH_BEFORE_SHA` sur `push` (avec priorité maintenue à `PR_BASE_SHA` sur `pull_request` et repli sûr si la base manque ou vaut zéro).
* [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml) : placement de `guard` avant `classify-ui` et exécution de `classify-ui` aussi sur `push` lorsque `steps.guard.outputs.run-heavy == 'true'`.
* [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) (§2 et §3.A).

**Tests écrits et réécrits.**
* [`src/tests/ci-ui-scope.test.ts`](../../../src/tests/ci-ui-scope.test.ts) : réécriture des cas historiques `.github/workflows/ci.yml` et `.github/ci/ui-scope.ts` (désormais actifs aux côtés de `apt-archive-cache`, `git-paths.ts` et `comment-only.ts`), vérification que `.github/workflows/promote.yml`, `.github/ci/test_release.py` et les nouveaux chemins hors interface restent inertes, tests `PUSH_BEFORE_SHA` / `pull_request.synchronize` / base zéro et contrôle de l'ordre `guard` → `classify-ui` dans `ci.yml`.

- [x] Code — affinage de `inertPaths`, prise en charge de `PUSH_BEFORE_SHA` et ordonnancement `guard` → `classify-ui`
- [x] Tests — mise à jour de `src/tests/ci-ui-scope.test.ts`
- [x] Validation — `bun run typecheck`, `bun run lint`, `bunx prettier --check` et `bunx vitest run src/tests/ci-ui-scope.test.ts src/tests/docs-integrity.test.ts`

---

### Lot 4 — Accélérer la suite `e2e-ui` en supprimant les doubles navigations et les rechargements complets sur 8 langues — ✅ livré le 2026-11-29

**Raison de livraison.** `e2e-ui` consommait à lui seul **29,4 %** des minutes facturées (431 s en moyenne, 8 à 9 min fin novembre 2026) à cause : (1) des `beforeEach(() => xiangqi.goto())` qui montaient l'échiquier d'analyse et démarraient le moteur WASM avant des tests appelant aussitôt `gotoHome()` ou basculant vers un écran de configuration d'avant-partie, (2) de **112 rechargements complets de page** dans les tests de stabilité géométrique sur les 8 langues de `e2e-ui` (plus 8 rechargements et 8 démarrages WASM dans `mobile-layout.spec.ts`), et (3) de deux boucles distinctes dans [`e2e/laboratory.spec.ts`](../../../e2e/laboratory.spec.ts) qui rouvraient séparément `settings-analysis-engine` dans les 8 langues aux largeurs `1280` et `390`.

**Ce qui change pour l'utilisateur.** **-3 à -5 minutes facturées** sur chaque exécution de `e2e-ui` (désormais 93 tests au total dans `chromium-ui`, dont 72 applicatifs et 21 pour la charte après fusion des deux boucles `1280`/`390` de `laboratory.spec.ts`) et marge accrue sur `e2e-mobile-chrome` et `e2e-mobile-safari` (suppression de 19 démarrages WASM inutiles par exécution mobile), en conservant l'intégralité des assertions fonctionnelles et géométriques dans les 8 langues.

**Lot préalable.** Aucun.

**Fichiers touchés.**
* [`e2e/pages/XiangqiPage.ts`](../../../e2e/pages/XiangqiPage.ts) : ajout de `selectLanguage` (changement de langue en direct avec attente de `<html lang>` et de `document.fonts.ready`), `generalSettingsDialog` et `btnCancelEngineSettings`.
* [`e2e/laboratory.spec.ts`](../../../e2e/laboratory.spec.ts) : suppression du `goto()` systématique dans `beforeEach`, fusion des boucles `settings-analysis-engine` aux largeurs `1280` et `390` (maintien du contrôle des choix de moteur seuls à `320`) et bascule des 8 langues sans rechargement.
* [`e2e/board-shell-desktop.spec.ts`](../../../e2e/board-shell-desktop.spec.ts), [`e2e/setup.spec.ts`](../../../e2e/setup.spec.ts), [`e2e/pgn-database.spec.ts`](../../../e2e/pgn-database.spec.ts), [`e2e/solo-game.spec.ts`](../../../e2e/solo-game.spec.ts) et [`e2e/mobile-layout.spec.ts`](../../../e2e/mobile-layout.spec.ts) : ouverture directe des écrans utiles sans détour par le plateau d'analyse et changement de langue en mémoire sur les 8 langues.
* [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) (§2, mise à jour du décompte `72` / `93` tests de `chromium-ui`).

**Tests vérifiés.**
* Vérification de l'inventaire Playwright (`chromium-ui` : 93 tests dont 72 applicatifs + 21 charte ; `mobile-chrome` : 42 tests ; `mobile-safari` : 17 tests), `bun run typecheck`, `bun run lint`, `bunx prettier --check` et `src/tests/docs-integrity.test.ts` + `src/tests/module-boundaries.test.ts` sans suppression ni affaiblissement d'assertions (`AGENTS.md` §3).

- [x] Code — suppression des `goto()` écrasés, changement de langue sans rechargement complet et fusion des deux boucles `settings-analysis-engine` aux largeurs communes
- [x] Validation — `bun run typecheck`, `bunx eslint --max-warnings=0`, `bunx prettier --check`, inventaire `playwright test --list` et intégrité documentaire / frontières de modules

---

### Lot 5 — Ramener `Fast Checks` (`checks`) sous les 60 secondes et mettre en cache `osv-scanner` et `actionlint` — ✅ livré le 2026-11-29

**Raison de livraison.** Sur les changements de code, `checks` durait **52 à 73 secondes** (1,40 min facturée en moyenne ; 45 s consommées à elles seules par l'enchaînement séquentiel après `bun install`) car il retéléchargeait `osv-scanner` v2.7.1 et `actionlint` v1.7.12 à chaque exécution et enchaînait séquentiellement six étapes indépendantes en lecture seule. [`.github/workflows/security-audit.yml`](../../../.github/workflows/security-audit.yml) retéléchargeait également `osv-scanner` sans cache, et `log-run.sh` laissait des `.ci-logs/*.log` pour les commandes réussies, ce qui polluait `failure-summary.ts` lorsqu'une étape ultérieure échouait.

**Ce qui change pour l'utilisateur.** `checks` redescend vers **38–46 secondes**, économisant **1 minute facturée** sur 35 à 50 % des exécutions de code et supprimant l'exposition aux lenteurs de téléchargement des binaires externes, tout en n'affichant dans `$GITHUB_STEP_SUMMARY` que les seules commandes réellement en échec (y compris `actionlint`, `shellcheck` et les tests de provenance/retour arrière).

**Lot préalable.** **Lot 3** (`dde4a49`).

**Fichiers touchés.**
* [`.github/ci/log-run.sh`](../../../.github/ci/log-run.sh) et [`.github/ci/failure-summary.ts`](../../../.github/ci/failure-summary.ts) : mode tamponné `--quiet` sans entrelacement des sorties parallèles et écriture de `.ci-logs/<nom>.log` uniquement en cas de code de retour non nul.
* [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml) : cache `~/.cache/ci-tools` (`${{ runner.os }}-ci-tools-osv-v2.7.1+actionlint-v1.7.12`, avec vérification `sha256sum --check` maintenue à chaque exécution et auto-réparation si une entrée manque ou échoue au contrôle) et exécution parallèle en quatre voies des huit contrôles en lecture seule (`typecheck`, `lint`, `jsx-literals`, `format`, `actionlint`, `shellcheck`, `release-provenance`, `rollback-guards`).
* [`.github/workflows/security-audit.yml`](../../../.github/workflows/security-audit.yml) : réutilisation du cache `~/.cache/ci-tools` (`${{ runner.os }}-ci-tools-osv-v2.7.1` / `restore-keys: ${{ runner.os }}-ci-tools-osv-v2.7.1+`) vérifié par SHA-256.
* [`src/tests/ci-failure-summary.test.ts`](../../../src/tests/ci-failure-summary.test.ts) : couverture de `log-run.sh` (séquentiel, `--quiet` parallèle, codes de retour, exclusion des commandes réussies) et du câblage des caches/empreintes dans `ci.yml` et `security-audit.yml`.
* [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) (§3.A et §4).

**Tests vérifiés.**
* `src/tests/ci-failure-summary.test.ts`, `src/tests/workflow-runner-image.test.ts`, `src/tests/ci-code-scope.test.ts`, `src/tests/ci-ui-scope.test.ts`, `src/tests/docs-integrity.test.ts` et validation syntaxique YAML (`Bun.YAML.parse`) et Bash (`bash -n`).

- [x] Code — cache des binaires vérifiés par SHA-256 et parallélisation des contrôles de `checks`
- [x] Tests — `src/tests/ci-failure-summary.test.ts` et `src/tests/workflow-runner-image.test.ts`
- [x] Documentation — mise à jour de `docs/reference/ci-cd-architecture.md`

---

### Lot 6 — Maintenir `unit-tests` solidement sous la barre des 120 secondes — ✅ livré le 2026-11-29

**Raison de livraison.** `unit-tests` durait en moyenne **122 secondes** (2,46 min facturées), franchissant de peu le seuil de 120 s (3 min facturées) en raison : (1) de l'importation statique et du préchargement des 8 dictionnaires dans [`src/tests/setup.ts`](../../../src/tests/setup.ts) pour les ~56 suites Node pures qui ne chargent jamais `dictionary-loader.ts`, (2) des 5 sous-processus `spawnSync` d'ESLint dans [`src/tests/agents-line-limit.test.ts`](../../../src/tests/agents-line-limit.test.ts) (2,42 s pour 4 tests), (3) des initialisations répétées de dépôts Git dans `ci-code-scope.test.ts`, `ci-ui-scope.test.ts` et [`src/tests/ci-comment-only.test.ts`](../../../src/tests/ci-comment-only.test.ts), et (4) de l'écriture inutile de `coverage/lcov.info` et de toute l'arborescence HTML `coverage/lcov-report/` en CI dans [`vite.config.ts`](../../../vite.config.ts).

**Ajustement vérifié à l'exécution.** Dix-huit suites exécutées dans l'environnement `node` rendent des composants via `ReactDOMServer.renderToString(<LanguageProvider>...)` sans directive `// @vitest-environment happy-dom` : une simple garde `typeof window !== 'undefined'` aurait laissé `dictionaryFor` revenir à l'anglais sur ces suites. `src/tests/setup.ts` précharge donc les 8 dictionnaires dès que `typeof window !== 'undefined'` **ou** que `dictionary-loader.ts` a été importé par la suite (avec repli sûr vers le préchargement si la carte des modules évalués n'est pas exposée), tout en supprimant l'import statique au sommet de `setup.ts` pour épargner les suites Node pures.

**Ce qui change pour l'utilisateur.** `unit-tests` repasse durablement sous **120 secondes** (**-1 minute facturée** sur près de la moitié des exécutions complètes) et accélère l'exécution locale de `bun run test`.

**Lot préalable.** **Lots 1 et 3** (`cd20e17`, `dde4a49`).

**Fichiers touchés.**
* [`src/tests/setup.ts`](../../../src/tests/setup.ts) : import dynamique et appel de `preloadAllDictionaries()` uniquement lorsque `typeof window !== 'undefined'` ou que `dictionary-loader.ts` fait partie des modules chargés par la suite.
* [`src/tests/agents-line-limit.test.ts`](../../../src/tests/agents-line-limit.test.ts) : utilisation d'une instance unique `new ESLint().lintText(...)` dans le même processus.
* [`src/tests/ci-code-scope.test.ts`](../../../src/tests/ci-code-scope.test.ts), [`src/tests/ci-ui-scope.test.ts`](../../../src/tests/ci-ui-scope.test.ts) et [`src/tests/ci-comment-only.test.ts`](../../../src/tests/ci-comment-only.test.ts) : copie via `cpSync` d'un dépôt Git modèle créé une seule fois en `beforeAll`.
* [`vite.config.ts`](../../../vite.config.ts) et [`src/tests/vite-config.test.ts`](../../../src/tests/vite-config.test.ts) : fonction `resolveCoverageReporters` omettant `'lcov'` lorsque `CI` est actif (`['text', 'json-summary']` en CI, `['text', 'lcov', 'json-summary']` en local).
* [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) (§3.B).

**Tests vérifiés.**
* `CI=true bun run test:coverage && bun run coverage:summary` sur l'intégralité des 110 suites.

- [x] Code — préchargement sélectif dans `setup.ts`, `ESLint` en mémoire, dépôts Git copiés et `lcov` hors CI
- [x] Validation — `CI=true bun run test:coverage && bun run coverage:summary`
- [x] Documentation — mise à jour de `docs/reference/ci-cd-architecture.md`

---

### Lot 7 — Ajouter les caches Bun, Playwright et `apt` au flux manuel `visual-validation.yml` — ✅ livré le 2026-11-29

**Raison de livraison.** [`.github/workflows/visual-validation.yml`](../../../.github/workflows/visual-validation.yml) réinstallait les paquets Bun et retéléchargeait Chromium, WebKit et leurs paquets Debian sans aucun cache à chaque exécution manuelle (`compare` ou `propose`).

**Ce qui change pour l'utilisateur.** **-2 à -3 minutes facturées** (et d'attente) sur chaque campagne de validation visuelle dès la seconde exécution, avec protection `timeout-minutes: 6` sur l'installation `apt` (`[browser cache hit]`).

**Lot préalable.** Aucun.

**Fichiers touchés.**
* [`.github/workflows/visual-validation.yml`](../../../.github/workflows/visual-validation.yml) : ajout du cache `~/.bun/install/cache`, de la lecture de version `@playwright/test`, du cache `~/.cache/ms-playwright` sur `${{ runner.os }}-ubuntu-24.04-playwright-chromium-webkit-${{ steps.playwright-version.outputs.version }}`, de l'action `./.github/actions/apt-archive-cache` (`prefix: chromium-webkit`) et du plafond `timeout-minutes: 6` sur `[browser cache hit]`.
* [`src/tests/workflow-runner-image.test.ts`](../../../src/tests/workflow-runner-image.test.ts) : inclusion de `dependency-watch.yml` et vérification explicite des **25 occurrences** d'`ubuntu-24.04` (19 `runs-on:`, 5 clés Playwright et 1 clé `apt`).
* [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) (§3.G et §4).
* Clôture et archivage du présent plan dans `docs/roadmap/archive/` conformément à [`AGENTS.md`](../../../AGENTS.md) §3 point 6.

**Tests vérifiés.**
* `bunx vitest run src/tests/workflow-runner-image.test.ts src/tests/docs-integrity.test.ts` et validation YAML / Bash de `visual-validation.yml`.

- [x] Code — caches Bun, Playwright (`chromium` + `webkit`) et `apt` dans `visual-validation.yml`
- [x] Tests — `src/tests/workflow-runner-image.test.ts` et `src/tests/docs-integrity.test.ts`
- [x] Clôture — déplacement du plan dans `docs/roadmap/archive/` et mise à jour de `docs/roadmap/archive/README.md` et `docs/README.md` (`AGENTS.md` §3 point 6)
