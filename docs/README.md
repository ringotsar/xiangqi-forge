# Documentation — Xiangqi Forge

Organisation du dossier `docs/` :

```text
docs/
├── README.md
├── architecture/       # Documentation de l'architecture en place
├── analyses/           # Analyses techniques et audits ponctuels
├── roadmap/
│   ├── current/        # Feuille de route active (prioritaire)
│   ├── deferred/       # Chantiers ajournés (après la feuille de route active)
│   └── archive/        # Anciens plans remplacés (conservés pour l'historique)
└── test-plans/         # Plans et protocoles de test
```

*(Les règles de travail pour modifier le code vivent à la racine dans [`AGENTS.md`](../AGENTS.md),
et la présentation utilisateur dans [`README.md`](../README.md).)*

---

## Architecture (`architecture/`)

| Document | Contenu |
|---|---|
| [`ci-cd-architecture.md`](./architecture/ci-cd-architecture.md) | Architecture, orchestration par paliers et contrôles de sécurité du pipeline GitHub Actions |

## Analyses techniques (`analyses/`)

| Document | Contenu |
|---|---|
| [`ci-cd-e2e-analysis.md`](./analyses/ci-cd-e2e-analysis.md) | Audit technique de la suite E2E Playwright en CI/CD et pistes d'amélioration |

## Feuilles de route (`roadmap/`)

### Actuelle (`roadmap/current/`)

| Document | Contenu |
|---|---|
| [`multi-platform-roadmap.md`](./roadmap/current/multi-platform-roadmap.md) | Plan unique de référence : web responsive (Desktop, Chrome Android, Safari iOS) et applications natives (Android prioritaire, iOS optionnel) |

### Ajournée (`roadmap/deferred/`)

| Document | Contenu |
|---|---|
| [`architecture-improvement-plans.md`](./roadmap/deferred/architecture-improvement-plans.md) | Backlog des chantiers d'amélioration de l'architecture (points livrés consignés, points restants ajournés ou repris par la roadmap actuelle) |
| [`pattern-detection-design.md`](./roadmap/deferred/pattern-detection-design.md) | Note de conception pour la recherche de motifs tactiques, d'ouverture et de finale (garde-fous anti-dette déjà intégrés à la roadmap actuelle) |
| [`pre-publication-checklist.md`](./roadmap/deferred/pre-publication-checklist.md) | Check-list de mise en ligne publique : SEO, mentions légales et RGPD, licences, en-têtes de sécurité, performance, exploitation, accessibilité |
| [`server-features-and-accounts.md`](./roadmap/deferred/server-features-and-accounts.md) | Cadrage des fonctionnalités serveur futures : comptes (éventuellement obligatoires), fonctions payantes, bases de données utilisateur et de problèmes, garde-fous de conception |

### Archivée (`roadmap/archive/`)

Voir [`roadmap/archive/README.md`](./roadmap/archive/README.md) pour les documents de travail remplacés par
[`multi-platform-roadmap.md`](./roadmap/current/multi-platform-roadmap.md).

## Plans de test (`test-plans/`)

| Document | Contenu |
|---|---|
| [`mobile-test-plan.md`](./test-plans/mobile-test-plan.md) | Protocole de validation manuelle sur téléphones et tablettes (matrice appareils, cas P0/P1, journal d'exécution) |
