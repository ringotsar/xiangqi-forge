# Dette technique et contournements temporaires

Ce registre recense les contournements temporaires maintenus dans le dépôt, la raison pour laquelle
ils existent, et la condition exacte qui permet de les retirer.

## Contournements actifs

### TD-001 — Déclaration de `ubuntu-26.04` dans `.github/actionlint.yaml`

- **Statut :** actif (introduit le 2026-12-19, PR #292).
- **Fichier concerné :** [`.github/actionlint.yaml`](../../.github/actionlint.yaml).
- **Cause :** `ci.yml` épingle `actionlint v1.7.12` (dernière version publiée au 2026-12-19, datée
  du 2026-03-30). Sa liste interne de labels de runners GitHub s'arrête à `ubuntu-24.04` et rejette
  les 20 `runs-on: ubuntu-26.04` avec l'erreur `[runner-label]`. Le support d'`ubuntu-26.04` est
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

## Entrées résolues

### TD-004 — Fichiers de production entre 400 et 500 lignes de code (issue #356)

- **Statut :** résolu le 2027-01-01 par le chantier de découpage préventif
  ([`plan-extraction-fichiers-400-lignes.md`](../roadmap/archive/plan-extraction-fichiers-400-lignes.md),
  issue #356 ; commits `ad5c3e8` (lot 1), `0d79543` (lot 2), `e0f0150` (lot 3), `d31ec56` (lot 4), `1d9de29` (lot 5), `8d3253b` (lot 6), `612d831` (lot 7), `79af935` (lot 8), `fc69d68` (lot 9) ; lot 10 = archivage). La cause et le risque ci-dessous sont conservés pour l'historique.
- **Fichiers concernés :** les sept fichiers entre 400 et 500 lignes de code au relevé du
  2027-01-01 (`bun run lint:size`, Bun 1.5.0) — `ThemeSelector.tsx` (448, marge de 52 lignes
  avant le plafond bloquant de 500), `SoloGameLobby.tsx` (429), `BoardWorkspace.tsx` (425),
  `useBotMoveScheduler.ts` (424), `opponent-engine.ts` (418), `SetupScreen.tsx` (415) et
  `EngineAdvancedSettings.tsx` (402) — plus `HomeScreen.tsx` (399) en surveillance, premier
  entrant probable dans la bande. La liste complète, les marges et les tranches prévues sont
  dans le plan lié ci-dessous, qui fait foi pour les nombres.
- **Cause :** la croissance ordinaire des fonctionnalités. Le chantier #347 (PR #355) a ramené
  les onze fichiers au-delà de 450 lignes sous 400 lignes, mais sept fichiers de 400 à 500
  lignes subsistent : le prochain ajout fonctionnel sur `ThemeSelector.tsx` (52 lignes de marge)
  peut franchir le plafond bloquant et forcer une extraction dans l'urgence, au milieu d'un
  autre chantier, plutôt que choisie. C'est déjà arrivé une fois : en passe 4 de la PR #338,
  l'état d'erreur du dégel de la pendule en partie contre l'ordinateur a été placé dans le
  crochet des contrôles de pause plutôt que dans le crochet d'état, en partie pour ne pas
  franchir le plafond du contrôleur de mode.
- **Risque / limite :** extraction précipitée et mélangée à un changement fonctionnel, donc
  plus difficile à prouver sans effet de bord ; compromis de placement dictés par le comptage
  plutôt que par les responsabilités. S'y ajoute une fatigue d'avertissement : 26 fichiers
  au-dessus du seuil d'avertissement de 300 lignes avant ce chantier noient le signal des fichiers qui approchent
  réellement le plafond bloquant.
- **Condition de retrait (tenue) :** chantier #356 clos — plan archivé dans `roadmap/archive/`,
  `bun run lint:size` sans fichier entre 400 et 500 lignes (21 avertissements sur 373 fichiers,
  maximum 393 lignes sur le head), porte complète verte ; entrée déplacée
  dans « Entrées résolues » et lien du plan corrigé vers `roadmap/archive/`.

### TD-003 — Fichiers de production proches du plafond `max-lines` (issue #347)

- **Statut :** résolu le 2027-01-01 par le chantier de découpage préventif
  ([`plan-extraction-fichiers-500-lignes.md`](../roadmap/archive/plan-extraction-fichiers-500-lignes.md),
  issue #347). La cause et le risque ci-dessous sont conservés pour l'historique.
- **Fichiers concernés :** les onze fichiers au-delà de 450 lignes de code au relevé du
  2027-01-01 (`bun run lint:size`, Bun 1.5.0) — `useGameModeController.ts` (497, marge de
  3 lignes avant le plafond bloquant de 500), `XiangqiBoard.tsx` (492), `GameControls.tsx`
  (482), `TypographySection.tsx` (478), `MobileBoardActionBar.tsx` et `MobileBoardSheet.tsx`
  (476), `useMatchSetup.ts` (465), `engine-service.ts` (464), `OverlayDisclosureSheets.tsx`
  (463), `Sidebar.tsx` (456) et `Select.tsx` (452). La liste complète, les marges et les
  tranches prévues sont dans le plan lié ci-dessus, qui fait foi pour les nombres.
- **Cause :** la croissance ordinaire des fonctionnalités, malgré des extractions déjà
  livrées (le chantier du cliquet `max-lines` clos le 2026-11-26, puis les extractions de
  PMB-07 dans la PR #338). Le plafond de 500 lignes (`max-lines` dans `bunfig.toml`) n'est
  franchi par aucun fichier, mais le prochain ajout fonctionnel sur les fichiers à moins
  de 25 lignes de marge échouera au lint et forcera une extraction dans l'urgence, au milieu
  d'un autre chantier, plutôt que choisie. C'est déjà arrivé une fois : en passe 4 de la
  PR #338, l'état d'erreur du dégel de la pendule en partie contre l'ordinateur a été placé
  dans le crochet des contrôles de pause plutôt que dans le crochet d'état, en partie pour
  ne pas franchir le plafond du contrôleur de mode.
- **Risque / limite :** extraction précipitée et mélangée à un changement fonctionnel, donc
  plus difficile à prouver sans effet de bord ; compromis de placement dictés par le comptage
  plutôt que par les responsabilités. S'y ajoute une fatigue d'avertissement : 43 fichiers
  au-dessus du seuil d'avertissement de 300 lignes noient le signal des fichiers qui
  approchent réellement le plafond bloquant.
- **Résolution :** les lots 2 à 11 du plan sont livrés dans la même demande de fusion
  (`552c658` … `7031a60`, correctifs `28427db`, `58c2df3`, `e110cd8`, clôture au lot 12) :
  les onze fichiers sont ramenés sous les cibles D2 (≤ 400 lignes de code pour
  l'application et les paquets, ≤ 300 par fichier résultant de la charte), l'audit des
  façades du lot 12 ne laisse aucune passerelle transitoire, et `bun run lint:size` ne
  signale plus aucun fichier au-delà de 450 lignes (26 avertissements au-delà de 300,
  contre 43 à l'ouverture). La surveillance des fichiers de 400 à 500 lignes (7 fichiers
  entre 402 et 448 lignes à la clôture) est déportée en issue #356, la liste se
  recalculant par `bun run lint:size`.
