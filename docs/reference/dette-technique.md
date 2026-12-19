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
