# Documents archivés

Ce dossier contient les documents de travail clos : plans remplacés par la feuille de route multi-plateforme
[`docs/roadmap/current/multi-platform-roadmap.md`](../current/multi-platform-roadmap.md) et
chantiers menés à leur terme.

| Document | Date | Remplacé par |
|---|---|---|
| [`plan-extraction-fichiers-400-lignes.md`](./plan-extraction-fichiers-400-lignes.md) | 2027-01-01 | — (chantier clos : dix lots, issue #356 ; les sept fichiers entre 400 et 500 lignes ramenés sous 400 lignes de code, `HomeScreen.tsx` préventif inclus, TD-004 résolu) |
| [`plan-extraction-fichiers-500-lignes.md`](./plan-extraction-fichiers-500-lignes.md) | 2027-01-01 | — (chantier clos : douze lots, issue #347 ; les 11 fichiers > 450 lignes ramenés sous les cibles D2 — ≤ 400 application/paquets, ≤ 300 charte —, surveillance des fichiers de 400 à 500 lignes déportée en issue #356, TD-003 résolu) |
| [`plan-redesign-plateau-mobile-humanvsbot.md`](./plan-redesign-plateau-mobile-humanvsbot.md) | 2026-12-29 | — (chantier clos : huit lots PMB-01→PMB-08, issue #335 ; chantier 1 par PR #336, chantier 2 par `2287c1a`/`4606ca4`/`db5e589` + PMB-08 ; plateau mobile solo prioritaire, bande de coups, pause par gel d'horloge, barre à six actions, Quitter par persona ; baselines `W-13` et campagne `G0-Android` restent à exécuter en CI / sur appareil) |
| [`plan-acceleration-tests-e2e.md`](./plan-acceleration-tests-e2e.md) | 2026-12-22 | — (chantier clos : six lots livrés, `ADR-031` ; total séquentiel local `CI=1` ramené de 320,7 s à 208,6 s (−35,0 %), dont `chromium-ui` −35,1 %, `chromium-engine` −44,7 % sans sharding, `mobile-chrome` −35,5 % et `chromium-design` −3,2 %, 0 échec et 0 instabilité) |
| [`plan-design-system-spa.md`](./plan-design-system-spa.md) | 2026-12-21 | — (chantier clos : huit lots livrés, `ADR-030` ; `@xiangqi-forge/ui` extrait, application compilée `apps/design-system/` validée 21/21 sous Playwright `chromium-design`, CI sélective + `design.alpha` + promotion unifiée dans `promote.yml`, ancien HTML statique retiré) |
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
