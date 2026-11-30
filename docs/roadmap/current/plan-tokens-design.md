# Plan d'action — Jetons de design et palette d'interface (`C-09` + `#207`)

**État vérifié sur :** `b339f5a` · **Lots 1 à 2 :** ✅ livrés le 2026-11-30 · **Lots 3 à 5 :** à exécuter dans l'ordre `3 → 4 → 5`.  
**Issue liée :** [#207](https://github.com/ringotsar/xiangqi-forge/issues/207) (symptôme des couleurs réinventées par écran ; à passer en validation / test une fois les 5 lots livrés).  
**Référence roadmap :** [`multi-platform-roadmap.md`](./multi-platform-roadmap.md) (`C-09`, `§ 2.3`, `§ 4.1`, `§ 4.4`) et [`design-system.html`](../../reference/design-system.html) (`§ 3.1`–`§ 3.5`, `§ 8`).

## Décisions actées avant démarrage (2026-11-30)

1. **Périmètre du fond global (Option A1) :** le lot 4 migre d'abord [`HomeScreen.tsx`](../../../src/modules/app-shell/HomeScreen.tsx) sur les nouveaux jetons sémantiques ; [`index.html`](../../../index.html) et [`App.tsx`](../../../src/App.tsx) conservent leurs surfaces `slate-50` / `slate-950` pour ne pas perturber les écrans froids existants (`setup`, `board`) ni casser les captures de référence en cours.
2. **Source unique des jetons d'interface (Option B2) :** les jetons sémantiques d'interface (`surface.*`, `text.*`, `border.*`, `brand.*`) sont aussi décrits en TypeScript pur dans `packages/design`, puis vérifiés par test contre [`src/index.css`](../../../src/index.css) et [`design-system.html`](../../reference/design-system.html).

**Règle de lotissement** (`AGENTS.md` §0.13) : exécution stricte `1 → 2 → 3 → 4 → 5`. Chaque lot indique son unique prérequis réel, son effet utilisateur, ses fichiers et ses tests.

---

## Lot 1 — Socle `packages/design` : catalogue plateau, pièces et préréglages (`C-09`, partie 1) — ✅ livré le 2026-11-30

- **Lot préalable :** aucun (repose sur les espaces de travail Bun livrés en `C-01`).
- **Raison de livraison :** extraire les types, catalogues et résolveurs de thèmes hors de `src/modules/board-ui/` sans dépendance au navigateur ni au stockage local (`KeyValueStorage` prévu en `C-03`), afin de disposer d'une source partagée et testable en Node pur.
- **Ce qui change pour l'utilisateur :** aucun changement fonctionnel ni visuel.
- **Fichiers :**
  - Créer `packages/design/package.json` (`@xiangqi-forge/design`), `packages/design/tsconfig.json` (`ES2022`, sans `DOM`), `packages/design/src/index.ts`, `packages/design/src/theme-types.ts`, `packages/design/src/theme-presets.ts` et `packages/design/src/themes.ts` (`BoardTheme`, `PieceTheme`, `ThemePreset`, `ThemeFeatureCapability`, `getBoardThemeCapabilities`, `getPieceThemeCapabilities`, `BOARD_THEMES`, `PIECE_THEMES`, `ALL_PRESETS`, `getBoardTheme`, `getPieceTheme`, `getPreset`).
  - Transformer [`src/modules/board-ui/themes.ts`](../../../src/modules/board-ui/themes.ts), [`theme-types.ts`](../../../src/modules/board-ui/theme-types.ts), [`theme-presets.ts`](../../../src/modules/board-ui/theme-presets.ts) et [`types.ts`](../../../src/modules/board-ui/types.ts) en façades web : ré-exportation des types/catalogues depuis `@xiangqi-forge/design/themes` et maintien des fonctions de persistance (`loadStoredBoardPieceTheme`, `saveStoredBoardPieceTheme`, `loadStoredShowCoordinates`, `saveStoredShowCoordinates`) côté `src/modules/board-ui/` jusqu'à `C-03`.
  - Mettre à jour [`package.json`](../../../package.json) (`@xiangqi-forge/design` en dépendance d'espace de travail, `typecheck`, `typecheck:design`, `build`), [`bun.lock`](../../../bun.lock), [`tsconfig.json`](../../../tsconfig.json), [`eslint.config.mjs`](../../../eslint.config.mjs), [`eslint.size-warnings.config.mjs`](../../../eslint.size-warnings.config.mjs) et [`vite.config.ts`](../../../vite.config.ts) (couverture).
  - Mettre à jour [`module-responsibilities.md`](../../reference/module-responsibilities.md) et [`AGENTS.md`](../../../AGENTS.md) pour refléter `packages/design`.
- **Tests :**
  - Étendre [`module-boundaries.test.ts`](../../../src/tests/module-boundaries.test.ts) : vérifier que `packages/design/src` ne contient aucun `.tsx`, aucun import React/DOM/React Native/`preferences`/empaqueteur propriétaire (`import.meta.*`, `require.context`), aucune référence aux tests, et que `packages/design/tsconfig.json` n'inclut pas `DOM`.
  - Maintenir au vert [`board-piece-theme.test.ts`](../../../src/tests/board-piece-theme.test.ts), [`piece-theme.test.ts`](../../../src/tests/piece-theme.test.ts), [`captured-piece-theme.test.tsx`](../../../src/tests/captured-piece-theme.test.tsx) et [`preferences.test.ts`](../../../src/tests/preferences.test.ts).

---

## Lot 2 — Palette sémantique des surbrillances du plateau (`C-09`, partie 2) — ✅ livré le 2026-11-30

- **Lot préalable :** Lot 1.
- **Raison de livraison :** remplacer les couleurs hexadécimales codées en dur dans [`BoardHighlights.tsx`](../../../src/modules/board-ui/BoardHighlights.tsx) (`#3b82f6`, `#f59e0b`, `#ef4444`, `#10b981`, `#0284c7`, `#06b6d4`) par une palette sémantique dans `packages/design` afin de garantir la lisibilité sur tous les thèmes de plateau et de préparer les futures annotations sans filtre SVG obligatoire ([`pattern-detection-design.md`](../deferred/pattern-detection-design.md#L613)).
- **Ce qui change pour l'utilisateur :** les marqueurs de dernier coup, de sélection, de cibles légales/captures, l'aura d'échec et la flèche de meilleure suite (`PV`) s'adaptent au thème de plateau actif.
- **Fichiers :**
  - `packages/design/src/theme-types.ts` et `packages/design/src/themes.ts` : définir `BoardOverlayTokens` (`lastMoveFrom`, `lastMoveTo`, `selectedSquare`, `legalTargetQuiet`, `legalTargetCapture`, `checkWarning`, `pvArrow`, avec fond et trait) et `resolveBoardOverlayTokens(boardTheme)`.
  - [`BoardHighlights.tsx`](../../../src/modules/board-ui/BoardHighlights.tsx) et [`XiangqiBoard.tsx`](../../../src/modules/board-ui/XiangqiBoard.tsx) : consommer `resolveBoardOverlayTokens`.
- **Tests :**
  - Créer `src/tests/design-tokens.test.ts` : vérifier la complétude des jetons de surbrillance pour chaque entrée de `BOARD_THEMES` et la distinction visuelle par rapport au fond `boardBg`.
  - Ajouter un garde-fou statique vérifiant l'absence de littéral `#hex` ou `rgba(...)` dans [`BoardHighlights.tsx`](../../../src/modules/board-ui/BoardHighlights.tsx).
  - Adapter [`board-layers.test.tsx`](../../../src/tests/board-layers.test.tsx) tout en préservant les `data-testid` et `data-uci`.

---

## Lot 3 — Jetons sémantiques d'interface (`#207`, Option B2)

- **Lot préalable :** Lot 1 (`packages/design` doit exister pour y loger les jetons d'interface selon B2).
- **Raison de livraison :** définir les jetons sémantiques clair/sombre (`surface.*`, `text.*`, `border.*`, `brand.*`) de la charte dans `packages/design` et les exposer dans [`src/index.css`](../../../src/index.css) via `@theme` et `.dark` pour supprimer l'empilement de valeurs arbitraires `bg-[#...]` (issue `#207`, symptôme `#190`).
- **Ce qui change pour l'utilisateur :** aucun changement tant que les composants ne consomment pas encore ces classes (lot 4).
- **Fichiers :**
  - Créer `packages/design/src/ui-tokens.ts` et l'exporter depuis `packages/design/src/index.ts` (et `@xiangqi-forge/design/ui-tokens`).
  - Mettre à jour [`src/index.css`](../../../src/index.css) pour déclarer les variables CSS correspondantes en clair et sous `.dark` dans `@theme`.
- **Tests :**
  - Étendre `src/tests/design-tokens.test.ts` : vérifier que chaque jeton d'interface possède ses variantes claire et sombre et que les noms/valeurs de [`src/index.css`](../../../src/index.css) correspondent exactement à `packages/design/src/ui-tokens.ts`.

---

## Lot 4 — Migration de `HomeScreen.tsx` sur les jetons (`#207`, Option A1)

- **Lot préalable :** Lot 3 (les classes utilitaires générées par `@theme` doivent exister).
- **Raison de livraison :** faire de [`HomeScreen.tsx`](../../../src/modules/app-shell/HomeScreen.tsx) l'écran de référence utilisant les jetons sémantiques en mode clair comme en mode sombre, sans toucher aux surfaces `slate-50` / `slate-950` de [`index.html`](../../../index.html) et [`App.tsx`](../../../src/App.tsx) (décision A1).
- **Ce qui change pour l'utilisateur :** rendu préservé sur l'accueil, avec bascule clair/sombre homogène sur les cartes, boutons, capsules et le tiroir/fenêtre « Plus ».
- **Fichiers :**
  - [`HomeScreen.tsx`](../../../src/modules/app-shell/HomeScreen.tsx) : remplacer les couleurs hexadécimales arbitraires par les classes issues des jetons sémantiques du lot 3.
- **Tests :**
  - Tests unitaires / rendu de `HomeScreen` en modes clair et sombre (absence de classe `dark:` inexistante ou d'hexadécimal arbitraire résiduel sur les surfaces couvertes par les jetons).
  - Tests de bout en bout Playwright, accessibilité `@axe-core/playwright` (contrastes clair et sombre) et contrôles mobiles (`e2e/mobile-layout.spec.ts`, `e2e/mobile-visual.spec.ts`).

---

## Lot 5 — Synchronisation mécanique charte ↔ code et clôture (`C-09` + `#207`)

- **Lot préalable :** Lots 2 et 4.
- **Raison de livraison :** automatiser la règle `§ 8` de [`design-system.html`](../../reference/design-system.html#L3846-L3852) pour empêcher toute nouvelle dérive entre la charte, [`src/index.css`](../../../src/index.css) et `packages/design`, puis clôturer ce plan.
- **Ce qui change pour l'utilisateur :** aucun changement visuel ; protection continue contre les dérives document/code.
- **Fichiers :**
  - Étendre `src/tests/design-tokens.test.ts` (ou [`docs-integrity.test.ts`](../../../src/tests/docs-integrity.test.ts)) : vérifier que les valeurs hexadécimales et variables CSS publiées dans [`design-system.html`](../../reference/design-system.html#L1220-L1480) correspondent à `packages/design` et [`src/index.css`](../../../src/index.css).
  - Mettre à jour [`multi-platform-roadmap.md`](./multi-platform-roadmap.md) (`C-09` passé à `✅`), archiver le présent plan dans `docs/roadmap/archive/`, mettre à jour [`docs/roadmap/archive/README.md`](../../roadmap/archive/README.md) et [`docs/README.md`](../../README.md), puis passer l'issue `#207` en validation / test avec renvoi vers la livraison.
- **Tests :**
  - Exécuter `e2e/design-system.spec.ts` et la porte complète avant PR (`bun run typecheck && bunx prettier --check . && bun run lint && bun run test`).
