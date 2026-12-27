# Provenance — logo de Xiangqi Forge

Fiches au format de [`docs/reference/provenance.md`](../../docs/reference/provenance.md) §3.

Le PNG conservé ici est la **source matricielle** (*master*) archivée depuis l'ancien
`public/logo_circle.png` lors du passage au logo vectoriel seul dans la PR #327. Ce dossier n'est
pas publié.

```yaml
asset: assets-src/logo/logo_circle.png
origin: création interne du projet (ancien fichier publié sous public/logo_circle.png, archivé lors de la PR #327)
version: image matricielle 284 411 o (état de `main` avant suppression dans la PR #327)
license: LicenseRef-Xiangqi-Forge-Proprietary (droits d'usage détenus par le responsable du projet)
retrieved: 2026-12-27 (archivage dans assets-src/logo/ depuis git show main:public/logo_circle.png)
sha256: a6ccb5f57a0c16375e6ea34f17ad68365482810eb30b916ceabebfe0c6676025
modifications: aucune ; copie exacte octet pour octet du fichier d'origine
evidence: historique Git du dépôt (`main:public/logo_circle.png`)
distribution: aucune (fichier source archivé ; non servi par l'application)
```

## Dérivés publiés dans `public/`

- `public/logo_circle.svg` (8 373 o, SHA-256 `1aba11368c6371ada769d2c92908d08f648ee857569cae1abf7abac4095a70aa`) :
  tracé vectoriel généré avec `vtracer` en palette exacte, puis retouché pour l'œil du cheval et
  le contour circulaire du médaillon (PR #327, #329 et #330).
- `public/favicon.png` (32×32 px) et `public/apple-touch-icon.png` (180×180 px) : icônes dérivées
  servies par `index.html` et `apps/design-system/index.html`.
