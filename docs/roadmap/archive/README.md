# Documents archivés

Ce dossier contient les documents de travail clos : plans remplacés par la feuille de route multi-plateforme
[`docs/roadmap/current/multi-platform-roadmap.md`](../current/multi-platform-roadmap.md) et
chantiers menés à leur terme.

| Document | Date | Remplacé par |
|---|---|---|
| [`plan-design-system-spa.md`](./plan-design-system-spa.md) | 2026-12-21 | — (chantier clos : huit lots livrés, `ADR-030` ; `@xiangqi-forge/ui` extrait, application compilée `apps/design-system/` validée 20/20 sous Playwright `chromium-design`, CI sélective + `design.alpha` + promotion unifiée dans `promote.yml`, ancien HTML statique retiré) |
| [`plan-migration-bun-1-5.md`](./plan-migration-bun-1-5.md) | 2026-12-19 | — (chantier clos : Bun `1.5.0` adopté sur `package.json` et les 5 workflows CI, `bun fmt`, `bun check` et `bun lint` + test `agents-line-limit` activés ; Lot 5 initialement classé no-go puis supplanté par la PR #299 — `bun test` adopté avec `TD-002`) |
| [`plan-tokens-design.md`](./plan-tokens-design.md) | 2026-11-30 | — (chantier livré : cinq lots, `C-09` + `#207` ; catalogue `@xiangqi-forge/design`, surbrillances sémantiques, 23 jetons d'interface clair/sombre, `HomeScreen.tsx` migré, synchro mécanique charte ↔ code par test) |
| [`plan-optimisation-minutes-ci.md`](./plan-optimisation-minutes-ci.md) | 2026-11-29 | — (chantier livré : sept lots, portée CI/E2E sur PR et `main`, isolation charte/application dans `e2e-ui`, suppression des rechargements sur 8 langues, parallélisation de `checks` et cache des outils vérifiés par SHA-256, accélération de `unit-tests`, caches de `visual-validation.yml`) |
| [`plan-bibliotheque-composants.md`](./plan-bibliotheque-composants.md) | 2026-12-02 | — (chantier livré : lots `BC-01` à `BC-11`, `ADR-027`, `--color-focus-ring`, primitives `IconButton`/`Tooltip`/`Switch`/`Field`/`Input`/`Select`/`Textarea`/`Alert`/`Badge`, migration `PgnImportModal` et `GeneralSettingsDialog`, tests anti-régression) |
| [`plan-fiches-composants.md`](./plan-fiches-composants.md) | 2026-11-28 | — (chantier livré : dix lots `DS-01` à `DS-10`, tableau d'états `8 → 13`, fiches composants `18 → 25`, écarts doc/code consignés, validation Chromium CI sur PR) |
| [`refonte-architecture.md`](./refonte-architecture.md) | 2026-11-26 | — (chantier livré : six lots, accueil 324,7 → 200,76 kB compressés, six cycles de modules ramenés à zéro, 80 Mo de captures sorties du dépôt) |
| [`plan-cliquet-max-lines.md`](./plan-cliquet-max-lines.md) | 2026-11-26 | — (chantier livré : dix fichiers sous 500 lignes de code, cliquet `max-lines` supprimé) |
| [`responsive-mobile-chrome-safari-plan.md`](./responsive-mobile-chrome-safari-plan.md) | 2026-11-17 | Phase 0 et annexe d'audit de la feuille de route |
| [`mobile-native-architecture-and-testing.md`](./mobile-native-architecture-and-testing.md) | 2026-11-16 | Sections 2, 4, 5 et 6 de la feuille de route |

Ces fichiers sont conservés pour l'historique et les détails d'implémentation (extraits de
code, références de lignes, comparatifs). Ils ne sont plus la référence d'exécution : leurs
chiffres et références de lignes peuvent être obsolètes, et certaines recommandations ont été
révisées dans la feuille de route.
