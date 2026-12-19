# Dette technique et contournements temporaires

Ce registre recense les contournements temporaires maintenus dans le dépôt, la raison pour laquelle
ils existent, et la condition exacte qui permet de les retirer.

## Contournements actifs

### TD-001 — Déclaration de `ubuntu-26.04` dans `.github/actionlint.yaml`

- **Statut :** actif (introduit le 2026-12-19, PR #292).
- **Fichier concerné :** [`.github/actionlint.yaml`](../../.github/actionlint.yaml).
- **Cause :** `ci.yml` épingle `actionlint v1.7.12` (dernière version publiée au 2026-12-19, datée
  du 2026-03-30). Sa liste interne de labels de runners GitHub s'arrête à `ubuntu-24.04` et rejette
  les 22 `runs-on: ubuntu-26.04` avec l'erreur `[runner-label]`. Le support d'`ubuntu-26.04` est
  fusionné en amont dans `rhysd/actionlint`, mais pas encore publié dans une release officielle.
- **Contournement :** `.github/actionlint.yaml` déclare `ubuntu-26.04` sous
  `self-hosted-runner.labels` afin de conserver toutes les autres vérifications d'`actionlint` (dont
  `shellcheck`) sans revenir à `ubuntu-24.04` ni masquer l'erreur globalement.
- **Risque / limite :** une faute de frappe éventuelle sur `ubuntu-26.04` ne serait pas signalée, mais
  ce risque est déjà couvert par `src/tests/workflow-runner-image.test.ts` qui impose un label
  littéral unique de forme `ubuntu-XX.XX` dans tous les workflows.
- **Condition de retrait :** dès qu'une release `rhysd/actionlint` supérieure à `v1.7.12` intégrant
  `ubuntu-26.04` est publiée :
  1. Mettre à jour la version et le SHA-256 d'`actionlint` dans `.github/workflows/ci.yml` (et la
     clé de cache `ci-tools` associée).
  2. Supprimer `.github/actionlint.yaml`.
  3. Vérifier que `bun run lint:workflows` passe en CI, puis archiver ou supprimer cette entrée.

### TD-002 — Seuils de couverture `statements` et `branches` suspendus (`oven-sh/bun#7100`)

- **Statut :** actif (introduit le 2026-12-19 lors de la migration de Vitest vers `bun test`).
- **Fichiers concernés :** [`scripts/ci/generate-coverage-summary.mjs`](../../scripts/ci/generate-coverage-summary.mjs), [`bunfig.toml`](../../bunfig.toml).
- **Cause :** en Bun `1.5.0`, `bun test --coverage --coverage-reporter=lcov` n'émet que les
  enregistrements `LF`/`LH` (lignes) et `FNF`/`FNH` (fonctions). Les métriques `statements`
  (instructions) et `branches` (`BRDA`, `BRF`, `BRH`) ne sont pas encore produites ; le sujet est
  suivi en amont dans [`oven-sh/bun#7100`](https://github.com/oven-sh/bun/issues/7100).
- **Contournement :** `scripts/ci/generate-coverage-summary.mjs` parse `coverage/lcov.info` et
  applique uniquement les deux seuils globaux disponibles (`lines >= 88 %`, `functions >= 81 %`).
  Les anciens seuils Vitest v8 retirés temporairement sont :
  - `statements >= 87 %`
  - `branches >= 80 %`
- **Risque / limite :** une baisse de couverture sur les branches conditionnelles (ex. `if`/`else`,
  opérateurs ternaires ou court-circuits non exercés sur une ligne déjà exécutée) n'est plus
  bloquée automatiquement par la CI. De plus, `bun test --coverage` n'émet dans `coverage/lcov.info`
  que les fichiers effectivement importés pendant les tests (sans option `include` équivalente à
  Vitest), donc un fichier source jamais importé échappe au dénominateur global.
- **Condition de retrait :** dès qu'une version de Bun livrant `oven-sh/bun#7100` (colonnes et
  enregistrements LCOV `BRF`/`BRH` et, si disponible, `statements`) est adoptée dans le dépôt :
  1. Ajouter l'agrégation `BRF`/`BRH` (branches) et, si émis, `statements` dans
     `parseLcovTotals` de [`scripts/ci/generate-coverage-summary.mjs`](../../scripts/ci/generate-coverage-summary.mjs).
  2. Rétablir dans `COVERAGE_THRESHOLDS` les seuils globaux retirés (`branches: 80` et, si
     disponible, `statements: 87`), ainsi que leurs lignes dans le tableau Markdown CI.
  3. Mettre à jour [`src/tests/generate-coverage-summary.test.ts`](../../src/tests/generate-coverage-summary.test.ts),
     vérifier la CI puis archiver ou supprimer cette entrée.
