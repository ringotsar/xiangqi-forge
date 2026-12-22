# Plan — Migration du design system vers une application compilée

**Statut :** `✅ Clos — Lots 1 à 8 livrés le 2026-12-21` · **Commits :** `8597c5a` (Lot 1), `b129439` (Lot 2), `d13ed2e` (Lot 3), `0148891` (Lot 4), `2836115` (Lot 5), `83d4514` (Lot 6), `040848c` (Lot 7), `33af06f` (Lot 8) · **Décision :** [`ADR-030`](../../decisions/ADR-030-design-system-compiled-app.md)

**Méthode.** Conformément à [`AGENTS.md`](../../../AGENTS.md) §0.13, les lots s'exécutent dans
l'ordre `1 → 8`. Chaque lot déclare sa seule dépendance préalable, sa raison de livraison, ce qui
change pour l'utilisateur, les fichiers touchés et les tests à écrire ou adapter.

---

## 1. Décisions structurantes validées (2026-12-21)

| Décision | Choix retenu | Effet direct sur le plan |
| :--- | :--- | :--- |
| **1. Partage des primitives** | **Option 1A** — `apps/design-system/` + paquet `packages/ui/` (`@xiangqi-forge/ui`) | Extraction des 17 primitives de `src/modules/ui-primitives/` et de leur CSS commun dans `@xiangqi-forge/ui` (rouvre [`ADR-027`](../../decisions/ADR-027-component-library-home.md) §4). `packages/core` et `packages/design` restent strictement sans React ni DOM. |
| **2. Publication sur `design.xiangqiforge.com`** | **Option 2B avec indépendance stricte** — tout dans [`.github/workflows/promote.yml`](../../../.github/workflows/promote.yml), retrait de `.github/workflows/design.yml` | Trois cibles (`beta`, `production`, `design`) : `design` publie uniquement `design.xiangqiforge.com` sans toucher l'app ; `production` publie `xiangqiforge.com` et ne publie `design.xiangqiforge.com` que si la charte a changé depuis sa dernière mise en production. |
| **3. Mode de rendu** | **Option 3A** — Application React côté client | Même modèle que l'application principale, sans pré-rendu serveur. Retrait du scénario « sans JavaScript » de [`e2e/design-system.spec.ts`](../../../e2e/design-system.spec.ts) au Lot 5 ; règles textuelles stockées dans des fichiers source lisibles en clair. |
| **4. Vérification & retour arrière** | **Option 4A** — Vérification HTTP + empreinte SHA-256 automatique sans jobs `*-rollback` dédiés | Un seul nouvel environnement GitHub (`design-alpha`, en plus de `design`) ; `scripts/ci/verify-deployment.ts --profile design` bloque la CI sur tout site cassé ; retour arrière manuel dans Cloudflare si nécessaire. |

---

## 2. Règle absolue de non-écrasement (modèle à 3 niveaux)

`docs/reference/design-system.html` définissait la **direction
visuelle cible** de la future refonte graphique de l'application (palette chaude, calques
d'échiquier avancés, états enrichis), héritée d'[`ADR-026`](../../decisions/ADR-026-visual-design-reference.md) §1.
**Aucun rendu cible validé de la charte ne doit être écrasé ou aligné vers le bas sur un composant
existant de l'application qui diverge visuellement ou fonctionnellement.**

Chaque élément de la charte est classé explicitement dans `apps/design-system/src/content/parity-registry.ts` :

| Niveau | Statut affiché | Règle d'implémentation | Exemples |
| :--- | :--- | :--- | :--- |
| **A — Partagé 1:1** | `Aligné` | Consomme directement `@xiangqi-forge/core`, `@xiangqi-forge/design` ou `@xiangqi-forge/ui`. | Jetons `UI_INTERFACE_TOKENS`, `BOARD_THEMES`, `PIECE_THEMES`, `isMoveLegal`, `pgn-parser`, calcul de contraste WCAG, `SegmentedControl`. |
| **B — Partagé avec écart documenté** | `Partiel` | Réutilise le primitif `@xiangqi-forge/ui` si son rendu correspond à la cible (ou via variante cible *opt-in*) ; sinon conserve le rendu cible et liste l'écart. | `Select`, `Switch`, `IconButton`, `Alert`, `Badge`, `Input` / `Textarea`, `ModalShell`, `Tooltip`. |
| **C — Cible de refonte** | `Cible charte` | Vit dans `apps/design-system/src/targets/` : préserve 100 % du rendu cible tout en consommant `@xiangqi-forge/core` et `@xiangqi-forge/design` dessous. | Échiquier interactif cible `#echiquier` (§6.4), sélecteur de thème cible (`6.5.2`), panneau sombre (`6.5.3`), curseur (`6.5.8`), progression indéterminée (`6.5.10`), case à cocher carte (`6.5.12`), toast (`6.5.14`), état vide (`6.5.17`), pagination (`6.5.18`), tableau de coups (`6.5.19`), barre d'outils (`6.5.20`), bandeau moteur (`6.5.21`), dépôt PGN (`6.5.22`), navigation (`6.5.23`), feuille mobile (`6.5.24`), visualisations d'évaluation (`6.5.25`). |

Conséquence architecturale : **`apps/design-system/` n'importe aucun fichier de `src/`**, uniquement
les paquets workspace (`@xiangqi-forge/core`, `@xiangqi-forge/design`, `@xiangqi-forge/ui`).

`docs/reference/design-system.html` et `docs/reference/design-system-rules.js` restent intacts
jusqu'au Lot 8 afin que les tests existants demeurent verts durant toute la migration.

---

## 3. Vue d'ensemble des lots

| Lot | Titre | Dépendance | Statut |
| :--- | :--- | :--- | :--- |
| **Lot 1** | Décision `ADR-030`, extraction de `@xiangqi-forge/ui` et socle `apps/design-system/` | aucune | `✅ Livré` |
| **Lot 2** | Sections fondations (§1–§5, §6.1–§6.3, §7 et §8) alimentées par `@xiangqi-forge/design` | Lot 1 | `✅ Livré` |
| **Lot 3** | Laboratoire vivant de l'échiquier cible (§6.4 `#echiquier`) sur `@xiangqi-forge/core` et `@xiangqi-forge/design` | Lot 1 | `✅ Livré` |
| **Lot 4** | Fiches des 25 composants (§6.5.1–§6.5.25) et laboratoire d'états (`#etats`) | Lot 1 | `✅ Livré` |
| **Lot 5** | Suite Playwright dédiée (`chromium-design`) et exécution CI strictement sélective | Lots 2, 3 et 4 | `✅ Livré` |
| **Lot 6** | Déploiement automatique sur `design.alpha.xiangqiforge.com` et vérification HTTP | Lot 5 + prérequis manuels | `✅ Livré` |
| **Lot 7** | Promotion unifiée dans `promote.yml` (`beta` / `production` / `design`) et retrait de `design.yml` | Lot 6 | `✅ Livré` |
| **Lot 8** | Nettoyage de l'ancien HTML statique, mise à jour de VitePress et de la documentation | Lots 5 et 7 | `✅ Livré` |

---

## 4. Détail des lots exécutables

### Lot 1 — Décision `ADR-030`, extraction de `@xiangqi-forge/ui` et socle `apps/design-system/`

- **Dépendance préalable** : aucune.
- **Raison de livraison** : Poser les deux nouvelles fondations (`packages/ui/` et `apps/design-system/`), éliminer la duplication CSS/jetons et mettre à jour tous les garde-fous statiques avant de migrer le contenu.
- **Ce qui change pour toi** : L'application principale et le design system consomment la même bibliothèque `@xiangqi-forge/ui` et la même feuille de style de jetons ; les commandes `bun run design:dev` et `bun run design:build` deviennent disponibles en local.
- **Fichiers touchés** :
  - `docs/decisions/ADR-030-design-system-compiled-app.md` (nouveau) et mise à jour des statuts/notes de `docs/decisions/README.md`, `ADR-026`, `ADR-027` et `ADR-028` ;
  - `packages/ui/` (`package.json`, `tsconfig.json`, déplacement des 17 fichiers de `src/modules/ui-primitives/` dans `packages/ui/src/`, extraction de `packages/ui/src/styles.css` avec `@source "./";`) ;
  - mise à jour des imports `@xiangqi-forge/ui` dans `src/`, `scripts/ci/design-system-rules.ts`, `scripts/ci/generate-design-system-rules.mjs` et régénération de `docs/reference/design-system-rules.js` ;
  - `apps/design-system/` (`package.json`, `tsconfig.json`, `vite.config.ts` avec `publicDir: false` et copie explicite des seuls visuels de marque **sans `public/engine/`**, `index.html`, `src/index.css`, `src/lib/repo-links.ts`, `src/content/parity-registry.ts`, `src/components/ParityBadge.tsx`, `CharterSidebar.tsx`, `ThemeFab.tsx`, `ParitySummaryTable.tsx`, `src/App.tsx`, `src/main.tsx`) ;
  - `package.json` (`typecheck` sur 7 projets, scripts `design:*`, `typecheck:ui`, `typecheck:design-app`, `lint:size`), `tsconfig.node.json`, `bunfig.toml`, `scripts/ci/check-jsx-literals.mjs`, `AGENTS.md`.
- **Tests à écrire ou adapter** :
  - `src/tests/module-boundaries.test.ts` (`packages/ui` feuille web React, isolation mutuelle `src/` ↔ `apps/design-system/`, `packages/core` et `packages/design` toujours purs) ;
  - `src/tests/component-library-rules.test.ts` (`packages/ui/src` et `apps/design-system/src`) ;
  - `src/tests/design-tokens.test.ts` (synchronisation sur `packages/ui/src/styles.css` et `@import '@xiangqi-forge/ui/styles.css';`) ;
  - `src/tests/home-screen-tokens.test.ts` et `src/tests/design-system-rules.test.ts` ;
  - `src/tests/design-system-build.test.ts` (nouveau : `repoFileUrl()`, existence des fichiers cités dans `PARITY_REGISTRY`, sortie `design-dist/` sans `engine/` ni `.wasm`).

### Lot 2 — Sections fondations (§1 à §5, §6.1–§6.3, §7 et §8) alimentées par `@xiangqi-forge/design`

- **Dépendance préalable** : Lot 1.
- **Raison de livraison** : Rendre palettes, typographie, icônes, ombres et comparaisons initiales directement depuis les jetons TypeScript afin qu'aucune valeur hexadécimale ne puisse diverger entre le code et la charte.
- **Ce qui change pour toi** : Changer un jeton dans `packages/design/src/ui-tokens.ts` met instantanément à jour la charte et l'application.
- **Fichiers touchés** : `apps/design-system/src/components/HexSwatch.tsx`, `apps/design-system/src/content/`, `apps/design-system/src/sections/` (`BrandSection.tsx`, `PaletteSection.tsx`, `TypographySection.tsx`, `DecorSection.tsx`, `IconsShadowsSection.tsx`, `LayoutMotionSection.tsx`, `ComparisonsLab.tsx`, `GovernanceSection.tsx`), en préservant les ancres `#marque`, `#couleurs`, `#typographie`, `#decor`, `#icones`, `#composition`, `#comparaisons`, `#mouvement`, `#reference`.
- **Tests à écrire ou adapter** : Test unitaire vérifiant que chaque jeton de `UI_INTERFACE_TOKENS` (clair/sombre) et chaque `--color-xiangqi-*` est rendu en §3, et que chaque chemin passé à `repoFileUrl()` existe sur disque.

### Lot 3 — Laboratoire vivant de l'échiquier cible (§6.4 `#echiquier`)

- **Dépendance préalable** : Lot 1 *(parallélisable avec le Lot 2)*.
- **Raison de livraison** : Supprimer les ~800 lignes dupliquées de logique SVG/thèmes/contraste/drag et éliminer le besoin du paquet généré `design-system-rules.js`, **sans écraser l'UI cible de l'échiquier** par l'ancien `XiangqiBoard.tsx` de l'app.
- **Ce qui change pour toi** : Le démonstrateur `#echiquier` réutilise `isMoveLegal`, `BOARD_THEMES`, `PIECE_THEMES`, le calcul de contraste WCAG et `@xiangqi-forge/ui` tout en préservant à 100 % le rendu SVG cible (pièce fantôme, `lastTrail`, étincelles de capture, Multi-PV 1/2/3 avec badge et contour de lisibilité, repères de glissement).
- **Fichiers touchés** : `packages/design/src/contrast.ts` (extraction pure de l'algorithme documenté dans [`board-contrast-algorithm.md`](../../reference/board-contrast-algorithm.md)), `packages/design/src/index.ts`, `apps/design-system/src/targets/board-lab/` (`BoardLabSection.tsx`, `BoardLabSvg.tsx`, `BoardLabControls.tsx`, `BoardLabContrastTable.tsx`).
- **Tests à écrire ou adapter** : Tests du contraste composite (dont le cas résolu `2,2 : 1` sur `red-lacquer`) dans `src/tests/design-tokens.test.ts` ; tests d'intégration du labo (Multi-PV, coups légaux/illégaux/capture, réinitialisation).

### Lot 4 — Fiches des 25 composants (§6.5.1–§6.5.25) et laboratoire d'états (`#etats`)

- **Dépendance préalable** : Lot 1 *(parallélisable avec les Lots 2 et 3)*.
- **Raison de livraison** : Assurer une cohérence native sur tout ce qui est partagé et préserver intégralement les maquettes cibles des composants non encore refondus dans l'app.
- **Ce qui change pour toi** : Chaque fiche affiche son badge (`Aligné`, `Partiel` ou `Cible charte`) et conserve les mentions *« Existant »*, *« Proposition »* et *« Écart actuel dans le code »*.
- **Fichiers touchés** : `apps/design-system/src/sections/CommandStatesSection.tsx`, `apps/design-system/src/sections/components/` (groupes modulaires `6.5.1` à `6.5.25`), `apps/design-system/src/targets/` (rendus cibles non encore présents dans l'app, branchés sur `@xiangqi-forge/core` et `@xiangqi-forge/design`, sans importer `src/modules/board-ui/` ni `src/modules/app-shell/`).
- **Tests à écrire ou adapter** : Tests comportementaux dans `src/tests/` pour toute nouvelle primitive éventuellement ajoutée dans `packages/ui/src/` (exigé par `component-library-rules.test.ts`).

### Lot 5 — Suite Playwright dédiée (`chromium-design`) et exécution CI strictement sélective

- **Dépendance préalable** : Lots 2, 3 et 4.
- **Raison de livraison** : Valider la charte compilée (interactions, géométrie 1280/390 px, clavier, mouvement réduit, contrastes, `axe` WCAG 2.1 A/AA clair/sombre) et n'exécuter sa compilation et ses tests UI **que** lorsqu'une modification peut réellement l'impacter.
- **Matrice de déclenchement CI** :

| Type de modification | Compilation & tests app | Compilation & tests design system |
| :--- | :--- | :--- |
| App seule (`src/**` hors brique partagée, moteur, locales…) | ✅ exécutés | ⏭️ sautés |
| Charte seule (`apps/design-system/**`, `wrangler.design.json`, `e2e/design-system.spec.ts`) | ⏭️ sautés | ✅ exécutés |
| Brique partagée (`packages/ui/**`, `packages/design/**`, `packages/core/src/xiangqi-core/**`, visuels de marque, `package.json`, `bun.lock`) | ✅ exécutés | ✅ exécutés en parallèle |
| Documentation Markdown seule (`docs/**/*.md`, `*.md`) | ⏭️ sautés (hors `docs-integrity` + Gitleaks) | ⏭️ sautés |

- **Fichiers touchés** : `playwright.config.ts` (projet `chromium-design`, port `5174`, `design-dist/` seul), `package.json` (`test:e2e:design`), `e2e/design-system.spec.ts` (migration vers `/`, retrait du bloc `reference without JavaScript`), `.github/ci/design-scope.ts`, `.github/ci/code-scope.ts`, `.github/ci/ui-scope.ts`, `.github/ci/comment-only.ts`, `.github/workflows/ci.yml` (jobs `build-design` et `e2e-design`, artefact `xiangqi-forge-design-dist`).
- **Tests à écrire ou adapter** : `src/tests/ci-code-scope.test.ts`, `src/tests/ci-ui-scope.test.ts`, nouveau `src/tests/ci-design-scope.test.ts` (incluant un **garde-fou d'arbre d'imports TypeScript** parcourant tous les imports depuis `apps/design-system/src/main.tsx`).

### Lot 6 — Déploiement automatique sur `design.alpha.xiangqiforge.com` et vérification HTTP

- **Dépendance préalable** : Lot 5 + prérequis manuels Cloudflare/GitHub (§5).
- **Raison de livraison** : Publier automatiquement toute modification de la charte poussée dans `main` sur `design.alpha.xiangqiforge.com`, sans recompiler après les tests, et vérifier par HTTP + empreinte SHA-256.
- **Fichiers touchés** : `wrangler.design.json` (`not_found_handling: "single-page-application"`, section `env.alpha` / `xiangqi-forge-design-alpha` / `design.alpha.xiangqiforge.com`), `scripts/ci/verify-deployment.ts` (`--profile design`), `.github/ci/design-scope.ts` (garde symétrique sur le dernier déploiement vérifié de `design-alpha`), `.github/workflows/ci.yml` (`deploy-design-alpha`, `verify-design-alpha`, sans jobs `*-rollback` — Option 4A).
- **Tests à écrire ou adapter** : `src/tests/cloudflare-deployment.test.ts`, `src/tests/verify-deployment.test.ts`, `src/tests/ci-design-scope.test.ts`.

### Lot 7 — Promotion unifiée dans `promote.yml` (`beta` / `production` / `design`)

- **Dépendance préalable** : Lot 6.
- **Raison de livraison** : Unifier les mises en production dans un seul workflow à verrou de concurrence unique et provenance stricte, tout en garantissant l'indépendance stricte entre app et charte (Option 2B).
- **Ce qui change pour toi** : `beta` reste réservé à l'app ; `design` publie uniquement la charte depuis un run `design-alpha` vérifié ; `production` publie l'app et ne publie `design.xiangqiforge.com` que si la charte a changé depuis sa dernière mise en production (rétention de 90 j sur `main` pour l'artefact `xiangqi-forge-design-dist` ; échoue explicitement s'il a expiré, sans recompilation non testée).
- **Fichiers touchés** : `.github/workflows/promote.yml`, `.github/ci/resolve-design-release.sh` (nouveau), suppression de `.github/workflows/design.yml`.
- **Tests à écrire ou adapter** : `.github/ci/test_release.py`, `src/tests/docs-workflow.test.ts`, `bun run lint:workflows`.

### Lot 8 — Nettoyage de l'ancien HTML statique, VitePress et documentation

- **Dépendance préalable** : Lots 5 et 7.
- **Raison de livraison** : Ne conserver qu'une seule source de vérité dans le dépôt.
- **Fichiers touchés** : suppression de `docs/reference/design-system.html`, `docs/reference/design-system-rules.js`, `scripts/ci/design-system-rules.ts`, `scripts/ci/generate-design-system-rules.mjs`, `scripts/docs/prepare-design.mjs`, `src/tests/design-system-rules.test.ts` ; mise à jour de `scripts/docs/prepare.mjs`, `docs/.vitepress/config.ts` (lien direct vers `https://design.xiangqiforge.com`), `src/tests/docs-site.test.ts`, `AGENTS.md`, `docs/README.md`, `ci-cd-architecture.md`, `cloudflare-deployment.md`, `module-responsibilities.md`, `board-contrast-algorithm.md`, `tests-automatises.md`, `scripts/README.md`, `.github/ISSUE_TEMPLATE/bug.yml`.
- **Tests à exécuter** : porte complète pré-PR (`bun run typecheck && bun run format:check && bun run lint && bun run test`), `bun run test:e2e:design`, `bun run docs:build`, `bun run lint:workflows`.

---

## 5. Prérequis manuels Cloudflare & GitHub (avant le premier déploiement du Lot 6)

1. **Cloudflare Zero Trust** : créer une application *Self-hosted* pour `design.alpha.xiangqiforge.com` et y rattacher la politique partagée **Allow** et la politique partagée **Service Auth**.
2. **Cloudflare Workers** : créer le Worker `xiangqi-forge-design-alpha` avant de restreindre le jeton API à ce Worker (si jeton restreint par Worker).
3. **GitHub → Settings → Environments** : créer l'environnement `design-alpha` (branche `main` uniquement) avec `CLOUDFLARE_ACCOUNT_ID` et `CLOUDFLARE_API_TOKEN`, et renseigner les secrets `DESIGN_CF_ACCESS_CLIENT_ID` / `DESIGN_CF_ACCESS_CLIENT_SECRET` au niveau du dépôt.
4. **Règles de protection de `main` (après fusion du Lot 5)** : ajouter `Design System Build` et `E2E Tests (design-system)` aux statuts requis (**obligatoire dès la fusion** afin que `tree-guard.ts` reste sûr ; les exécutions sautées hors périmètre charte comptent comme vertes).
