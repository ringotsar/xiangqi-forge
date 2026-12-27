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
created: 2026-12-27 (archivage dans assets-src/logo/ depuis git show main:public/logo_circle.png)
sha256: a6ccb5f57a0c16375e6ea34f17ad68365482810eb30b916ceabebfe0c6676025
modifications: aucune ; copie exacte octet pour octet du fichier d'origine
evidence: historique Git du dépôt (`main:public/logo_circle.png`)
distribution: aucune (fichier source archivé ; non servi par l'application)
```

## Dérivés publiés dans `public/`

- `public/logo_circle.svg` (6 959 o bruts / 3 183 o gzip-9, SHA-256 `ecc5c06cf2af90ec9b5d1df121b28e2b7bdfb61b416579f52fd3bbfa9a5d4147`) :
  tracé vectoriel généré avec `vtracer` (palette explicite crème `#FDF6E2` / blanc `#FEFEFE` /
  noir `#110F10` / rouge `#C6020B`, filtre d'îlots `40`), cercle de fond parfait et `<clipPath>`
  (PR #327, #329 et #330), suppression du `<path fill="#FDF6E2"/>` redondant peint par-dessus
  le `<circle>` de même couleur (1 468 o bruts / 617 o gzip-9 retirés), puis recentrage/réduction
  du motif (`translate(11.93,39.93) scale(0.95)`, soit `95 %` autour du centre décalé de
  `(−18, +10)`) pour dégager la marge crème en haut à droite du croissant rouge.
- `public/favicon.png` (32×32 px, 2 760 o, SHA-256 `a14d784d85f5b22856733ad39543289ab629a8b088429cf4c70942bfbd8dac04`) :
  icône d'onglet navigateur redimensionnée depuis `assets-src/logo/logo_circle.png` (PR #327) et
  servie par `index.html` et `apps/design-system/index.html`.
- `public/apple-touch-icon.png` (180×180 px, 25 866 o, SHA-256 `9de24e3914c90621e78ce442b8cc84477ffe654772c2d1c5330cf646860817f5`) :
  icône d'écran d'accueil iOS dérivée de `assets-src/logo/logo_circle.png` (retraitée lors de la
  PR #327) et servie par `index.html` et `apps/design-system/index.html`.
