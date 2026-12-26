# Plan d'accélération des tests E2E (couverture fonctionnelle inchangée)

**Date** : 2026-12-22 · **Branche** : `optimize_e2e_tests_speed` · **État** : Clôturé le 2026-12-22 — 6/6 lots livrés (commits `5898918`, `98deb9d`, `437c012`, `5f99cbc`, `7a2876f`, `c0e1fec`, suivis des correctifs de revue `f581ae9`, `0493025`, `18cc3f6`, `51b8f87`, `fb86596`, `9a4003e`, `652317a` et correctif moteur `90fb3fe`).

**Propriétaires durables (`docs/README.md` §2)** : [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) (pipeline CI, caches, contrôles requis et leviers écartés), [`docs/how-to/tests-automatises.md`](../../how-to/tests-automatises.md) (conventions et précautions des tests automatisés) et [`docs/reference/provenance.md`](../../reference/provenance.md) (provenance des ressources embarquées).

**Méthode (`AGENTS.md` §0.13)** : Six lots ordonnés **1 → 2 → 3 → 4 → 5 → 6**. Chaque lot livre un gain mesurable sans affaiblir la couverture fonctionnelle, indique uniquement le lot préalable qui justifie réellement sa position (ou « Aucun »), et distingue les **mesures datées** (relevé du 18 novembre 2026 dans [`docs/explanation/ci-cd-e2e-analysis.md`](../../explanation/ci-cd-e2e-analysis.md) ; relevés du 29 novembre 2026 dans [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md)) des **ordres de grandeur** attendus.

---

## Ce que ce plan ne touche pas et décisions actées

* **Décision actée le 2026-12-22 ([`ADR-031`](../../decisions/ADR-031-no-e2e-engine-ci-sharding.md)) — Pas de répartition (`sharding`) de `e2e-engine` sur deux machines CI (ex-piste 3b écartée)** :
  * **Raisons** : **coût** (+1 à +2 minutes facturées par exécution de la CI sur un dépôt privé soumis au plafond mensuel de 2 000 minutes incluses) et **complexité** (tâche ou matrice CI supplémentaire, duplication du démarrage machine / cache Chromium / `apt`, et mise à jour de la règle de protection de branche `27398878` si les noms de statuts requis évoluent).
  * **Condition de révision** : ne rouvrir cette piste que si, après la livraison complète du Lot 6 (ex-piste 3a), la durée de `e2e-engine` reste durablement pénalisante sur le chemin critique.
  * **Propriétaires durables** : [`ADR-031`](../../decisions/ADR-031-no-e2e-engine-ci-sharding.md) et [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) §7 afin de survivre à l'archivage de ce plan (`docs/README.md` §1).
* **Réglages CI et locaux déjà traités par la PR `#321` (`a3427ce`)** : `video: 'on-first-retry'`, `screenshot: 'only-on-failure'`, `retries: 1`, `failOnFlakyTests: !isCI`, fermeture de la page des tests réussis via [`e2e/support/fixtures.ts`](../../../e2e/support/fixtures.ts) et règles de lint E2E dans [`bunfig.toml`](../../../bunfig.toml) sont déjà en place. Ces réglages, ainsi que `retention-days`, `timeout-minutes` et la règle `27398878`, ne sont pas modifiés par ce plan (`AGENTS.md` §0.5).
* **Couverture fonctionnelle non négociable (`AGENTS.md` §3)** : aucun test supprimé ni affaibli ; `chromium-engine` reste à 100 % sur le vrai moteur WebAssembly (WASM) Fairy-Stockfish (analyse et adversaire) avec ses vérifications UCI (`attributionErrors`, `prematureBarReadings`, `reconstructSearches`) ; les tests dédiés à la création différée des workers ([`e2e/home.spec.ts`](../../../e2e/home.spec.ts), [`e2e/setup.spec.ts`](../../../e2e/setup.spec.ts)) et aux animations ([`e2e/home.spec.ts`](../../../e2e/home.spec.ts), [`e2e/design-system.spec.ts`](../../../e2e/design-system.spec.ts)) conservent leur comportement réel.

---

## Mesure de référence préalable (baseline du 2026-12-22)

Mesurée localement sur le commit `b648c3d` (post-PR `#321`), en mode **`CI=1`** (`vite preview` sur `dist/` et `design-dist/`, 2 processus Playwright pour UI/mobile/design et 1 pour le moteur, Google Fonts réel actif, `0` échec et `0` test instable sur les 3 passes) :

| Projet | Tests | Passe 1 | Passe 2 | Passe 3 | Médiane |
| :--- | ---: | ---: | ---: | ---: | ---: |
| `chromium-ui` | 73 | 120,7 s | 123,3 s | 122,5 s | **122,5 s** |
| `chromium-engine` | 14 | 120,5 s | 120,6 s | 117,5 s | **120,5 s** |
| `mobile-chrome` | 49 | 44,8 s | 45,6 s | 46,1 s | **45,6 s** |
| `chromium-design` | 21 | 34,6 s | 34,2 s | 34,1 s | **34,2 s** |
| **Total (séquentiel)** | **157** | **320,7 s** | **323,7 s** | **320,2 s** | **320,7 s** |

*(Note : `mobile-safari` / WebKit n'est pas installé sur cette machine Windows ; son filtrage `@webkit` est vérifié via `playwright test --list --project=mobile-safari`.)*

---

## Mesures finales (après Lots 1–6) et comparaison

Mesurées localement sur le commit `c0e1fec` *(avant les renforcements post-revue `0493025` : attente réelle `300 ms` sur l'accueil, contrôles `document.fonts`, réouverture mobile à `390 px` pour `de`/`zh-CN`, vérification `setup-screen` multi-formats dans `PREF-07` — et avant `fb86596`, qui porte `chromium-design` à **22 tests** avec le test de polices locales)*, dans les mêmes conditions (`CI=1`, `vite preview` sur `dist/` et `design-dist/`, polices servies localement, `0` échec et `0` test instable sur les 2 passes) :

| Projet | Tests (avant → après) | Médiane avant (3 passes) | Passe 1 après | Passe 2 après | Médiane après (2 passes) | Écart | Gain |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `chromium-ui` | 73 → 67 | 122,5 s | 79,5 s | 79,4 s | **79,5 s** | −43,0 s | **−35,1 %** |
| `chromium-engine` | 14 → 9 | 120,5 s | 65,4 s | 67,7 s | **66,6 s** | −53,9 s | **−44,7 %** |
| `mobile-chrome` | 49 → 34 | 45,6 s | 29,8 s | 29,1 s | **29,4 s** | −16,2 s | **−35,5 %** |
| `chromium-design` | 21 → 21 | 34,2 s | 33,4 s | 32,8 s | **33,1 s** | −1,1 s | **−3,2 %** |
| **Total (séquentiel)** | **157 → 131** | **320,7 s** | **208,0 s** | **209,1 s** | **208,6 s** | **−112,1 s** | **−35,0 %** |

La baisse du nombre de tests (`157 → 131`) reflète exclusivement le regroupement via `test.step` des grilles de formats, des 6 langues non-`@webkit` d'onglets mobiles et des séquences `ply 0–2` / interruption de `engine-analysis.spec.ts` : **aucune assertion fonctionnelle ni aucun marquage `@webkit` (16 tests `mobile-safari` après regroupement `PREF-07`) n'a été retiré**. *(Compromis assumé sur le montage à froid `PREF-07` : toutes les assertions de mise en page sont conservées sur chaque format, mais seul le format le plus serré — `1280×600` en bureau dans `e2e/desktop-formats.spec.ts`, `320×568` en mobile dans `e2e/mobile-layout.spec.ts` — monte désormais le plateau à froid ; les formats suivants comme `844×390`, `1440×900` ou `1920×1080` vérifient un redimensionnement post-montage.)* `chromium-engine` n'est plus le goulot d'étranglement (66,6 s face à 79,5 s pour `chromium-ui`), ce qui conforte [`ADR-031`](../../decisions/ADR-031-no-e2e-engine-ci-sharding.md).

### Validation CI complète (médiane sur 3 runs verts sans reprise, jusqu'à `51977010346` / `90fb3fe`)

Comparaison entre le dernier passage CI complet de la base (`a3427ce`, PR #321, run `51129346057`, 2026-12-22) et les **3 passages CI complets verts sans reprise** de la PR #323 (`51829275886` sur `0493025`, `51926998043` sur `9a4003e` et `51977010346` sur `90fb3fe`), même périmètre de 9 tâches actives toutes vertes :

| Tâche CI | Avant — PR #321 (`51129346057`) | `51829275886` (`0493025`) | `51926998043` (`9a4003e`) | `51977010346` (`90fb3fe`) | Médiane (3 runs propres) | Gain médian |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `E2E Tests (ui)` | 203 s (3 min 23 s) | **120 s** | 124 s | 134 s | **124 s (2 min 04 s)** | **−38,9 %** (−79 s) |
| `E2E Tests (engine)` | 173 s (2 min 53 s) | **102 s** | 113 s | 110 s | **110 s (1 min 50 s)** | **−36,4 %** (−63 s) |
| `E2E Mobile Tests (mobile-chrome)` | 87 s (1 min 27 s) | 76 s | **72 s** | 87 s | **76 s (1 min 16 s)** | **−12,6 %** (−11 s) |
| `E2E Mobile Tests (mobile-safari)` | 92 s (1 min 32 s) | 80 s | **70 s** | 77 s | **77 s (1 min 17 s)** | **−16,3 %** (−15 s) |
| `E2E Tests (design-system)` | 71 s (1 min 11 s) | 61 s | 79 s | **56 s** | **61 s (1 min 01 s)** | **−14,1 %** (−10 s) |
| **Somme des 5 tâches E2E** | **626 s (10 min 26 s)** | **439 s** | **458 s** | **464 s** | **458 s (7 min 38 s)** | **−26,8 %** (−2 min 48 s) |
| **Délai total CI (chemin critique)** | **248 s (4 min 08 s)** | **170 s** | **180 s** | **176 s** | **176 s (2 min 56 s)** | **−29,0 %** (−1 min 12 s) |

*Détail Playwright pur du run final `51977010346` (`90fb3fe`, **0 test instable** sur les 5 suites) :* `ui` **67 passed en 1,5 m**, `engine` **9 passed en 1,1 m** (étape **`69 s`**, contre `133 s` et `4 flaky` sur `51946303651`), `mobile-chrome` **34 passed en 26,1 s**, `mobile-safari` **16 passed en 33,0 s**, `design-system` **22 passed en 21,9 s**. *Autres tâches : `Design System Build` **28 s**, `Fast Checks` **35 s**, `Production Build` **32 s**, `Unit & Integration Tests (bun test)` **46 s**.*

*(Traçabilité — le run intermédiaire `51946303651` sur `652317a`, avant le correctif moteur `90fb3fe`, avait relevé `ui` 112 s, `engine` 167 s avec `4 flaky, 5 passed`, `mobile-chrome` 67 s, `mobile-safari` 71 s, `design-system` 71 s et un chemin critique de 220 s. L'analyse de ces 4 reprises a permis d'identifier et de corriger l'interblocage d'`applyUciLine` sur `engineService.pause()`.)*

Top 15 des tests les plus lents après optimisation (médiane sur les 2 passes) :

| Médiane | Projet | Test |
| ---: | :--- | :--- |
| 15,06 s | `chromium-engine` | `verifies initial verdict, shallow-report filtering, bar cadence and cached revisits across plies 0–2` |
| 11,24 s | `chromium-engine` | `interrupting ply 0 keeps attribution intact and returning to it completes its analysis` |
| 11,03 s | `chromium-engine` | `changing engine while the bot is thinking neither stops it nor reconfigures it` |
| 8,92 s | `chromium-design` | `places examples beside their rules and shows the previous comparisons` |
| 8,81 s | `chromium-design` | `exposes accessible reference and example controls` |
| 7,78 s | `chromium-engine` | `holding the arrow keys through the game never gives a position the evaluation of another one` |
| 7,66 s | `chromium-engine` | `changing engine during an analysis hands the position over to the new engine` |
| 7,63 s | `chromium-ui` | `keeps appearance actions stable when selecting a preset (batch 2)` |
| 7,58 s | `chromium-ui` | `keeps appearance actions stable when selecting a preset (batch 1)` |
| 5,99 s | `chromium-ui` | `keeps engine choices, badges and setting controls stable (batch 2)` |
| 5,70 s | `chromium-ui` | `keeps engine choices, badges and setting controls stable (batch 1)` |
| 4,74 s | `chromium-design` | `keeps interactive examples stable at 390px` |
| 4,58 s | `chromium-design` | `keeps interactive examples stable at 1280px` |
| 4,45 s | `chromium-ui` | `keeps compact preference menus fitted and the home controls stable at 1280px` |
| 4,43 s | `chromium-ui` | `keeps compact preference menus fitted and the home controls stable at 320px` |

Top 15 de la baseline (médiane sur les 3 passes, avant Lots 1–6) :

| Médiane | Projet | Test |
| ---: | :--- | :--- |
| 12,62 s | `chromium-engine` | `the evaluation bar takes a first value, then the conclusion of the engine, instead of following every depth` |
| 11,33 s | `chromium-engine` | `coming back to a position whose analysis was interrupted completes it` |
| 11,26 s | `chromium-engine` | `coming back to a position the engine has finished analysing shows its verdict at once, without a new analysis` |
| 11,19 s | `chromium-engine` | `changing engine while the bot is thinking neither stops it nor reconfigures it` |
| 10,10 s | `chromium-engine` | `the evaluation bar skips the first, unreliable reports of the engine on a new position` |
| 9,66 s | `chromium-engine` | `changing engine during an analysis hands the position over to the new engine` |
| 8,89 s | `chromium-design` | `exposes accessible reference and example controls` |
| 8,88 s | `chromium-ui` | `keeps board actions stable when changing view and sound in every language` |
| 8,77 s | `chromium-ui` | `keeps engine choices, badges and setting controls stable at 1280px` |
| 8,28 s | `chromium-ui` | `keeps appearance actions stable when selecting a preset at 390px` |
| 8,20 s | `chromium-ui` | `keeps appearance actions stable when selecting a preset at 320px` |
| 8,20 s | `chromium-engine` | `holding the arrow keys through the game never gives a position the evaluation of another one` |
| 8,11 s | `chromium-ui` | `transitions setup -> board on Start, stays on board for Replay, and hides board on Reconfigure` |
| 7,70 s | `chromium-design` | `places examples beside their rules and shows the previous comparisons` |
| 7,40 s | `chromium-ui` | `keeps engine choices, badges and setting controls stable at 390px` |

---

## Vue d'ensemble

| Lot | État | Livraison (ex-piste) | Lot préalable | Effet attendu (ordre de grandeur) |
| :--- | :---: | :--- | :--- | :--- |
| **Lot 1** | ✅ | Réglages locaux Playwright (`bun run dev` / `E2E_PREVIEW=1`) et harmonisation de la clé de cache Chromium de `e2e-mobile-chrome` (ex-piste 6) | Aucun | Exécutions locales nettement plus fluides ; 1 cache manqué évité en CI par mise à jour Playwright |
| **Lot 2** | ✅ | Neutraliser le vrai moteur WASM dans les tests purement interface et mobiles (ex-piste 1) | Aucun | −25 à −45 % sur `e2e-ui`, `e2e-mobile-chrome` et en local |
| **Lot 3** | ✅ | Servir localement les polices de caractères et unifier `waitUntil: 'domcontentloaded'` (ex-piste 2) | Aucun | −10 à −25 s sur les boucles 8 langues ; zéro dépendance réseau externe |
| **Lot 4** | ✅ | Supprimer les attentes d'horloge réelles et réduire les intervalles de scrutation (ex-piste 5) | Lot 2 | −12 à −20 s cumulées sur `e2e-ui` et `e2e-design` |
| **Lot 5** | ✅ | Inverser les boucles `langue × largeur`, activer `reducedMotion` hors tests d'animation et regrouper les grilles de formats (ex-piste 4) | Lots 2 et 3 | −30 à −50 % sur les suites multilangues et multi-formats |
| **Lot 6** | ✅ | Optimiser le chemin critique `e2e/engine-analysis.spec.ts` sans répartition multi-machines (ex-piste 3a) | Aucun | −35 à −60 s sur `e2e-engine` et en local, à coût CI nul |

---

## Lots

### Lot 1 — Réglages locaux Playwright et harmonisation de la clé de cache Chromium de `e2e-mobile-chrome` (ex-piste 6)

**Raison de livraison.** Depuis la PR `#321` (`a3427ce`), `retries: 1`, `screenshot: 'only-on-failure'` et `video: 'on-first-retry'` sont déjà appliqués en local comme en CI. En revanche, [`playwright.config.ts`](../../../playwright.config.ts) lance encore `npx vite` (ligne 53) en local sans option pour servir le paquet de production (`vite preview`), et dans [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml), `e2e-mobile-chrome` (ligne 797) utilise la clé de cache `...-playwright-chromium-...` alors que `e2e-ui` (ligne 606), `e2e-engine` (ligne 703) et `e2e-design` (ligne 967) utilisent `...-playwright-...` pour le même binaire Chromium.

**Ce qui change pour toi.** Les exécutions E2E locales passent par `bun run dev` avec un mode `E2E_PREVIEW=1` optionnel pour tester le paquet de production ; en CI, un seul binaire Chromium est téléchargé et partagé entre les quatre tâches Ubuntu lors d'une montée de version de Playwright. Les réglages vidéo/capture/reprise issus de la PR `#321` ne changent pas.

**Lot préalable.** Aucun.

**Fichiers touchés.**
* [`playwright.config.ts`](../../../playwright.config.ts) : remplacer `npx vite` par `bun run dev -- --host 127.0.0.1 --port 5173 --strictPort` et ajouter `E2E_PREVIEW=1` pour activer `vite preview` en local sur les deux serveurs (app et design system).
* [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml) : harmoniser la clé de cache Chromium de `e2e-mobile-chrome` (ligne 797) sur `${{ runner.os }}-ubuntu-26.04-playwright-${{ steps.playwright-version.outputs.version }}`.
* [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) (§3.E et §4, mise à jour de la clé de cache documentée) et [`docs/how-to/tests-automatises.md`](../../how-to/tests-automatises.md) (`E2E_PREVIEW=1`).

**Tests à vérifier.**
* `src/tests/workflow-runner-image.test.ts` (garde-fou d'image et clés de cache).
* `src/tests/visual-validation-config.test.ts`, `src/tests/docs-integrity.test.ts` et `bun run lint:workflows`.

- [x] Code — `bun run dev` / `E2E_PREVIEW=1` dans `playwright.config.ts` et clé de cache harmonisée dans `ci.yml`
- [x] Documentation — mise à jour de `docs/reference/ci-cd-architecture.md` (§3.E et §4) et `docs/how-to/tests-automatises.md`
- [x] Validation — `workflow-runner-image.test.ts`, `visual-validation-config.test.ts`, `docs-integrity.test.ts`, `typecheck`, `lint` et `format:check`

---

### Lot 2 — Neutraliser le vrai moteur WASM dans les tests purement interface et mobiles (ex-piste 1)

**Raison de livraison.** Dès que le plateau s'affiche, `useEngineAnalysis` ([`src/modules/engine/useEngineAnalysis.ts`](../../../src/modules/engine/useEngineAnalysis.ts)) initialise le moteur via `LocalWorkerProvider.select()` ([`src/modules/engine/providers/local-worker-provider.ts`](../../../src/modules/engine/providers/local-worker-provider.ts)), qui crée un worker réel chargeant `stockfish-hce.wasm` (1,6 Mo, 64 Mo de table de hachage, 2 fils pendant 4 s par défaut selon [`packages/core/src/engine/settings.ts`](../../../packages/core/src/engine/settings.ts)). Sur une machine CI à 2 cœurs avec 2 processus Playwright parallèles, les tests purement interface (`chromium-ui`, `mobile-chrome`, `mobile-safari`) subissent une forte contention processeur. De plus, [`e2e/time-controls.spec.ts`](../../../e2e/time-controls.spec.ts) (lignes 36–43) passe par le mode analyse dans son `beforeEach` alors que 4 tests sur 5 partent aussitôt en `humanVsHumanLocal`.

**Ce qui change pour toi.** Les tests d'interface, d'accessibilité et de mise en page mobile ne lancent plus le moteur WASM et s'exécutent plus vite et de manière plus stable.

**Lot préalable.** Aucun.

**Fichiers touchés.**
* Nouveau module `e2e/support/mock-engine-worker.ts` et extension de [`e2e/support/fixtures.ts`](../../../e2e/support/fixtures.ts) (introduit par PR `#321`) interceptant `/engine/engine-worker.js*` pour fournir un mini-worker UCI instantané (en conservant la fermeture de page des tests réussis).
* Application aux specs `chromium-ui`, `mobile-chrome` et `mobile-safari` ; les tests vérifiant la création différée des workers ([`e2e/home.spec.ts`](../../../e2e/home.spec.ts) et [`e2e/setup.spec.ts`](../../../e2e/setup.spec.ts)) continuent d'observer la vraie construction `window.Worker` (`0` sur Accueil/Préparation, `> 0` en Analyse), et l'option `useRealEngine: true` reste disponible pour forcer le vrai WASM hors `chromium-engine`.
* [`e2e/time-controls.spec.ts`](../../../e2e/time-controls.spec.ts) : conserver le `beforeEach` pour précharger instantanément `BoardWorkspace` avant le gel de `page.clock` (évite le blocage `React.lazy()`) et ajouter `{ waitUntil: 'domcontentloaded' }`.
* [`docs/how-to/tests-automatises.md`](../../how-to/tests-automatises.md) : documenter la fixture et sa liste d'exceptions.

**Garde-fou.** Le projet `chromium-engine` n'utilise **jamais** cette fixture et exécute 100 % du vrai moteur WASM (analyse et adversaire).

**Tests à vérifier.**
* `bun run test:e2e:chromium-ui`, `bun run test:e2e:mobile-chrome`, `bun run test:e2e:mobile-safari` et `bun run test:e2e:chromium-engine`.

- [x] Code — fixture d'interception `/engine/engine-worker.js*` (avec en-têtes COOP/COEP/CORP) et option `useRealEngine` (`e2e/home.spec.ts` et `e2e/setup.spec.ts` vérifient toujours la vraie construction `window.Worker` — 0 sur Accueil/Préparation, > 0 en Analyse — et `useRealEngine: true` reste disponible si un autre projet doit lancer le vrai WASM)
- [x] Code — `waitUntil: 'domcontentloaded'` ajouté dans `e2e/time-controls.spec.ts` (`beforeEach` conserve le préchargement instantané de `BoardWorkspace` avant le gel de `page.clock` afin d'éviter le blocage `React.lazy()`)
- [x] Documentation — mise à jour de `docs/how-to/tests-automatises.md`
- [x] Validation — `chromium-ui`, `mobile-chrome` et `chromium-engine` (vrai WASM) au vert

---

### Lot 3 — Servir localement les polices de caractères et unifier `waitUntil: 'domcontentloaded'` (ex-piste 2)

**Raison de livraison.** [`index.html`](../../../index.html) (lignes 49–54) et [`apps/design-system/index.html`](../../../apps/design-system/index.html) (lignes 34–39) chargent cinq familles Google Fonts (`Cinzel`, `Inter`, `JetBrains Mono`, `Noto Serif SC`, `Outfit`) depuis le réseau externe. Chaque test Playwright démarrant avec un cache HTTP vide, chaque changement de langue dans `XiangqiPage.selectLanguage()` ([`e2e/pages/XiangqiPage.ts`](../../../e2e/pages/XiangqiPage.ts), lignes 213–223) attend `document.fonts.ready` sur Internet. En outre, plusieurs appels `page.goto('/')` n'utilisaient pas `{ waitUntil: 'domcontentloaded' }` : [`e2e/home.spec.ts`](../../../e2e/home.spec.ts) (ligne 489 après diff), [`e2e/design-system.spec.ts`](../../../e2e/design-system.spec.ts) (ligne 1912 après diff) et [`e2e/mobile-visual.spec.ts`](../../../e2e/mobile-visual.spec.ts) (ligne 74).

**Ce qui change pour toi.** Zéro latence réseau et zéro dépendance externe sur Google Fonts pendant les tests comme en production (ce qui traite aussi l'item `LEG-04` de [`docs/how-to/pre-publication-checklist.md`](../../how-to/pre-publication-checklist.md)), tout en conservant les métriques typographiques exactes pour les contrôles de débordement.

**Lot préalable.** Aucun.

**Choix d'empaquetage retenu.** Fichiers `.woff2` découpés par plages Unicode versionnés sous `public/fonts/` avec une fiche `assets-src/fonts/PROVENANCE.md` (aucune nouvelle dépendance npm, conforme à `AGENTS.md` §2 et `LEG-04`).

**Fichiers touchés.**
* [`index.html`](../../../index.html) (lignes 49–54) et [`apps/design-system/index.html`](../../../apps/design-system/index.html) (lignes 34–39) : retirer les `<link>` vers `fonts.googleapis.com` et `fonts.gstatic.com` et brancher les feuilles `@font-face` locales.
* Fichiers de polices locaux (découpés par plages Unicode pour maîtriser le poids de `Noto Serif SC`) et fiche `PROVENANCE.md` (licence OFL-1.1, origine, version, empreinte SHA-256).
* [`docs/reference/provenance.md`](../../reference/provenance.md) (`AGENTS.md` §5.11) et [`docs/how-to/pre-publication-checklist.md`](../../how-to/pre-publication-checklist.md) (`LEG-04` et `CONT-03`).
* [`e2e/home.spec.ts`](../../../e2e/home.spec.ts) (ligne 489), [`e2e/design-system.spec.ts`](../../../e2e/design-system.spec.ts) (ligne 1912) et [`e2e/mobile-visual.spec.ts`](../../../e2e/mobile-visual.spec.ts) (ligne 74) : aligner `page.goto` sur `{ waitUntil: 'domcontentloaded' }`.

**Garde-fous.**
* Mesurer l'impact exact sur la taille de `dist/` et de l'artefact `xiangqi-forge-dist` (~21 Mo sur disque, ~11,5 Mo compressés selon [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) §4).
* Vérifier qu'aucune requête vers `fonts.googleapis.com` ni `fonts.gstatic.com` n'est émise au chargement.

**Tests à vérifier.**
* Test typographique [`e2e/home.spec.ts`](../../../e2e/home.spec.ts) (lignes 24–44), `bun run test:e2e:chromium-ui`, `bun run test:e2e:design`, `bun run test:e2e:mobile-chrome` et `src/tests/docs-integrity.test.ts`.

- [x] Décision — choix d'empaquetage (`public/fonts/` vs `@fontsource/*`) validé (`public/fonts/` sans dépendance npm)
- [x] Code — polices locales intégrées (17 fichiers : 15 WOFF2 + `fonts.css` compacté CSS Fonts 4 `?v=20261222` + `OFL-1.1.txt`, **400 377 octets / 391,0 Kio** dans `dist/fonts/` et `design-dist/fonts/`, provenance OFL-1.1 consignée, `Cache-Control` à 2 niveaux dans `public/_headers` et extrait sans `COOP`/`COEP` dans `design-dist/_headers`, appel HTML versionné `?v=20261222` dans `index.html` et `apps/design-system/index.html`), `waitUntil: 'domcontentloaded'` unifié
- [x] Documentation — mise à jour de `docs/reference/provenance.md` et `docs/how-to/pre-publication-checklist.md`
- [x] Validation — mesure de taille `dist/`/`design-dist/`, absence de requête externe et suites E2E au vert

---

### Lot 4 — Supprimer les attentes d'horloge réelles et réduire les intervalles de scrutation (ex-piste 5)

**Raison de livraison.** Plusieurs tests attendent en temps réel des délais fixes de l'interface : 2 × 3 s de `GAME_OVER_MODAL_DELAY_MS` ([`packages/core/src/solo-game/constants.ts`](../../../packages/core/src/solo-game/constants.ts), ligne 211) dans [`e2e/setup.spec.ts`](../../../e2e/setup.spec.ts) (lignes 79–91), 3 s dans [`e2e/solo-game.spec.ts`](../../../e2e/solo-game.spec.ts) (lignes 66–71), la garde de 500 ms de `LanguageSelector` ([`src/modules/board-ui/LanguageSelector.tsx`](../../../src/modules/board-ui/LanguageSelector.tsx), ligne 103) dans [`e2e/home.spec.ts`](../../../e2e/home.spec.ts) (ligne 266), et la cadence de réponse par défaut d'1 s (`solo-response-pace`) dans les tests solo. Par ailleurs, deux fonctions de scrutation (`waitForViewportSettled` et `waitForSettledStyle`) laissent Playwright élargir son intervalle à 250–500 ms. *(Revue PR #323 : l'attente réelle de 300 ms vérifiant l'absence de worker sur l'accueil est conservée pour attraper un chargement asynchrone, et `.withRules(['color-contrast'])` a été retiré de `e2e/accessibility.spec.ts` car `.withTags(WCAG_TAGS)` l'écrasait — l'audit WCAG complet reste donc actif en thème sombre.)*

**Ce qui change pour toi.** Suppression de ~12 à 20 s d'attentes mortes cumulées sans modifier une seule ligne de code applicatif ; les tests de fin de partie vérifient même explicitement le délai de 3 s.

**Lot préalable.** **Lot 2** (élimine d'abord la contention WASM sur les tests solo et mobile).

**Fichiers touchés.**
* [`e2e/setup.spec.ts`](../../../e2e/setup.spec.ts) (lignes 79–91) et [`e2e/solo-game.spec.ts`](../../../e2e/solo-game.spec.ts) (lignes 66–71) : utiliser `page.clock` pour franchir instantanément les 3 s avant la modale de fin de partie ; sur `solo-game.spec.ts` (lignes 100–116), choisir `solo-response-pace = 0`.
* [`e2e/home.spec.ts`](../../../e2e/home.spec.ts) (ligne 266) : avancer la garde de 500 ms de `LanguageSelector` via `page.clock`.
* [`e2e/mobile-layout.spec.ts`](../../../e2e/mobile-layout.spec.ts) (ligne 19) : préciser `intervals: [50]` dans `waitForViewportSettled` ; choisir `solo-response-pace = 0` sur le scénario `humanVsBot` (lignes 194–246).
* [`e2e/accessibility.spec.ts`](../../../e2e/accessibility.spec.ts) : conserver l'audit WCAG complet sur la passe sombre de l'accueil et des écrans de configuration (retrait de `.withRules(['color-contrast'])` sans effet).
* [`e2e/design-system.spec.ts`](../../../e2e/design-system.spec.ts) (ligne 21) : préciser `intervals: [50]` dans `waitForSettledStyle`.

**Garde-fou.** Geler `page.clock` uniquement **après** le montage des écrans chargés à la demande (`lazy()`), conformément au constat documenté dans [`e2e/time-controls.spec.ts`](../../../e2e/time-controls.spec.ts) (lignes 11–26).

**Tests à vérifier.**
* Suites modifiées dans `chromium-ui`, `mobile-chrome` et `chromium-design`.

- [x] Code — `page.clock` (hors attente réelle de 300 ms sur l'accueil), `solo-response-pace = 0`, audit WCAG complet conservé en thème sombre et `intervals: [50]`
- [x] Validation — passages `chromium-ui`, `mobile-chrome` et `chromium-design` au vert

---

### Lot 5 — Inverser les boucles `langue × largeur`, activer `reducedMotion` hors tests d'animation et regrouper les grilles de formats (ex-piste 4)

**Raison de livraison.** Quatre suites imbriquent `for (const width of [...])` à l'extérieur et `for (const language of ALL_E2E_LANGUAGES)` à l'intérieur : elles changent de langue et ouvrent les mêmes modales jusqu'à 24 fois dans un même test (plafonds de 90 à 120 s), créant une longue traîne qui laisse le second processus Playwright inactif. Sous 640 px, `waitForDropdownSettled()` ([`e2e/pages/XiangqiPage.ts`](../../../e2e/pages/XiangqiPage.ts), lignes 21–28) attend en plus l'animation de tiroir (280 ms) à chaque ouverture. Enfin, les grilles de formats ([`e2e/mobile-layout.spec.ts`](../../../e2e/mobile-layout.spec.ts) et [`e2e/desktop-formats.spec.ts`](../../../e2e/desktop-formats.spec.ts)) démarrent autant de pages vierges que de combinaisons `(mode × format)`.

**Ce qui change pour toi.** Division par ~3 du nombre d'ouvertures de modales et de changements de langue, meilleur équilibrage sur 2 processus Playwright, et réduction forte du nombre de démarrages de page complets, en conservant **toutes** les combinaisons `(langue × largeur)` et tous les marquages `@webkit`.

**Lot préalable.** **Lots 2 et 3** (polices locales = `document.fonts.ready` instantané ; WASM neutralisé = mesures de géométrie stables et rapides).

**Fichiers touchés.**
* [`e2e/laboratory.spec.ts`](../../../e2e/laboratory.spec.ts) (lignes 192–311), [`e2e/board-shell-desktop.spec.ts`](../../../e2e/board-shell-desktop.spec.ts) (lignes 102–145 et 171–271), [`e2e/setup.spec.ts`](../../../e2e/setup.spec.ts) (lignes 148–201) et [`e2e/pgn-database.spec.ts`](../../../e2e/pgn-database.spec.ts) (lignes 22–72) : inverser `langue × largeur` (8 ouvertures au lieu de 16–24), découper chaque test long en 2 lots de 4 langues et activer `reducedMotion: 'reduce'` dans les blocs purement géométriques.
* [`e2e/desktop-formats.spec.ts`](../../../e2e/desktop-formats.spec.ts) (lignes 28–60) : regrouper les 3 formats par mode via `setViewportSize` et `test.step` (6 → 2 tests).
* [`e2e/mobile-layout.spec.ts`](../../../e2e/mobile-layout.spec.ts) : regrouper les formats `PREF-07` par mode (lignes 566–616, 15 → 5 tests en conservant les marquages `@webkit` sur `humanVsHumanLocal`) ; garder `fr` et `zh-CN` isolés pour `@webkit` et regrouper les 6 autres langues sur une page partagée côté Chromium (lignes 817–866).
* [`docs/reference/ci-cd-architecture.md`](../../reference/ci-cd-architecture.md) : mettre à jour les compteurs de tests cités si le nombre de scénarios change.

**Garde-fous.**
* Ne jamais activer `reducedMotion: 'reduce'` dans les tests dédiés aux transitions et animations ([`e2e/home.spec.ts`](../../../e2e/home.spec.ts) lignes 156–283, [`e2e/design-system.spec.ts`](../../../e2e/design-system.spec.ts)).
* Vérifier que chaque combinaison `(langue × largeur)` reste nommée via `test.step` afin de garder un diagnostic immédiat en cas d'échec.

**Tests à vérifier.**
* `bun run test:e2e:chromium-ui`, `bun run test:e2e:mobile-chrome` et `bun run test:e2e:mobile-safari`.

- [x] Code — inversion des boucles, découpage en 2 lots de 4 langues et `reducedMotion` hors animations
- [x] Code — regroupement des grilles de formats et des 6 langues non-`@webkit`
- [x] Documentation — mise à jour des compteurs dans `docs/reference/ci-cd-architecture.md` (`chromium-ui` : 67, `mobile-chrome` : 34, `mobile-safari` : 16 `@webkit`)
- [x] Validation — passages `chromium-ui`, `mobile-chrome` et liste `mobile-safari` au vert

---

### Lot 6 — Optimiser le chemin critique `e2e/engine-analysis.spec.ts` sans répartition multi-machines (ex-piste 3a)

**Raison de livraison.** Les 14 tests de [`e2e/engine-analysis.spec.ts`](../../../e2e/engine-analysis.spec.ts) s'exécutent en séquence sur 1 seul processus (`workers: 1`) et constituaient le chemin critique de la CI (3 min 11 s mesurées le 18 novembre 2026 dans [`docs/explanation/ci-cd-e2e-analysis.md`](../../explanation/ci-cd-e2e-analysis.md)). Quatre appels à `collectPositionFens()` (lignes 123, 149, 355 et 380) déclenchent 68 clics sur `btnNextMove` pour relire les 18 FEN constants de la partie par défaut (`dan-ti-pao-classic`, [`src/modules/game-database/memorable-games-data.ts`](../../../src/modules/game-database/memorable-games-data.ts) lignes 632–682). Plusieurs tests attendent également des recherches complètes de 4 s (`searchTimeSeconds: 4`, `depth: 18`) alors qu'ils n'en ont pas besoin, et le test 7 attend `waitForTimeout(1000)` (ligne 349) pour un délai d'anti-rebond de 120 ms (`EVALUATION_DEBOUNCE_MS`, [`src/modules/engine/engine-service.ts`](../../../src/modules/engine/engine-service.ts) ligne 79).

**Ce qui change pour toi.** Réduction sensible du temps d'attente total de la CI sur le vrai moteur WASM **sans** ajouter de machine ni modifier la règle de protection de branche `27398878` (la répartition multi-machines ex-piste 3b ayant été écartée le 2026-12-22).

**Lot préalable.** Aucun (indépendant des lots interface, car `chromium-engine` reste à 100 % sur le vrai WASM).

**Fichiers touchés.**
* [`e2e/engine-analysis.spec.ts`](../../../e2e/engine-analysis.spec.ts) et [`e2e/pages/XiangqiPage.ts`](../../../e2e/pages/XiangqiPage.ts) :
  1. Remplacer les 4 appels à `collectPositionFens()` par une lecture ou un calcul unique des 18 FEN déterministes de la partie par défaut.
  2. Pré-configurer `depth: 8, searchTimeSeconds: 1` dans `localStorage` (`ENGINE_SETTINGS_STORAGE_KEY` de [`packages/core/src/engine/settings.ts`](../../../packages/core/src/engine/settings.ts)) pour les tests de visibilité DOM sans aides (tests 10, 11 et 12, lignes 452–518) et sélectionner `solo-response-pace = 0` sur le test 10 (`humanVsBot`).
  3. Ramener `waitForTimeout(1000)` (ligne 349) à `400` ms (> 3 × `EVALUATION_DEBOUNCE_MS = 120`).
  4. Mutualiser via `test.step` les vérifications observant la même recherche initiale de la position 0 (tests 1, 4, 5, 6 et 7), et valider expérimentalement sur un runner CI 2 cœurs la borne `searchTimeSeconds: 2` sur les tests du seuil `ANALYSIS_DISPLAY_MIN_DEPTH = 10` (en vérifiant que `search.depths` atteint toujours au moins 10 et que `mostScoresReported > maxReadingsPerPosition` reste stable).

**Garde-fous.**
* Ne jamais affaiblir `attributionErrors`, `prematureBarReadings` ni `reconstructSearches`.
* Conserver intégralement les tests sur le vrai adversaire bot (`expert` et `hard`).
* **Clôture du chantier (`AGENTS.md` §3 point 6)** : à la livraison de ce dernier lot, déplacer ce plan de `docs/roadmap/current/` vers `docs/roadmap/archive/`, ajouter sa ligne dans [`docs/roadmap/archive/README.md`](./README.md), mettre à jour [`docs/README.md`](../../README.md) et consigner les commits de livraison dans l'en-tête.

**Tests à vérifier.**
* `bun run test:e2e:chromium-engine` en local et sur une exécution CI complète (vérifier stabilité et absence de reprise sur les 9 tests).

- [x] Code — mise en cache unique des 18 FEN de `dan-ti-pao-classic` (avec contrôle `displayedFen() === cached[0]`)
- [x] Code — limites `localStorage` ciblées (`depth: 8, searchTimeSeconds: 1` sur tests 10–12), `solo-response-pace = 0` (tests 10, 13, 14) et `waitForTimeout(400)`
- [x] Code — mutualisation en `test.step` des tests 1+4+5+6+7 et 2+8 (14 → 9 tests sans perte d'assertion) ; `searchTimeSeconds: 4` par défaut conservé sur le test unique `ply 0–2` pour préserver la marge CI sur le seuil `ANALYSIS_DISPLAY_MIN_DEPTH = 10`
- [x] Clôture — archivage du plan (`docs/roadmap/archive/plan-acceleration-tests-e2e.md`) et relevé final comparé à la mesure de référence
