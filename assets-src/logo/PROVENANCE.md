# Provenance — logo de Xiangqi Forge

Fiches au format de [`docs/reference/provenance.md`](../../docs/reference/provenance.md) §3.

**`public/images/logo_circle.svg` est désormais la source vectorielle de référence (*master* actuel)** :
il a été retouché directement en vectoriel (disque de fond unique, œil blanc plein,
suppression du chemin `#FDF6E2` et du `<clipPath>` redondants, recentrage/réduction du motif,
identifiants SVG explicites).

Le PNG conservé ici (`assets-src/logo/logo_circle.png`) **n'est plus la référence du SVG** : il
est gardé uniquement à titre d'**archive historique matricielle d'origine** (ancien fichier publié
sous `public/logo_circle.png` avant le passage au logo vectoriel seul dans la PR #327) et ne
reflète plus les retouches ni le cadrage actuel du SVG. Ce dossier n'est pas publié.

```yaml
asset: assets-src/logo/logo_circle.png
origin: création interne du projet (ancien fichier publié sous public/logo_circle.png, archivé lors de la PR #327)
version: archive historique matricielle d'origine, 284 411 o (état de `main` avant suppression dans la PR #327 ; ne reflète plus les retouches vectorielles de public/images/logo_circle.svg)
license: LicenseRef-Xiangqi-Forge-Proprietary (droits d'usage détenus par le responsable du projet)
created: 2026-12-27 (archivage dans assets-src/logo/ depuis git show main:public/logo_circle.png)
sha256: a6ccb5f57a0c16375e6ea34f17ad68365482810eb30b916ceabebfe0c6676025
modifications: aucune ; copie exacte octet pour octet du fichier d'origine
evidence: historique Git du dépôt (`main:public/logo_circle.png`)
distribution: aucune (archive historique ; non servie par l'application et ne sert plus de source aux fichiers de public/)
```

## Référence vectorielle et dérivés publiés dans `public/`

- `public/images/logo_circle.svg` (**référence vectorielle actuelle**, 6 907 o bruts / 3 184 o gzip-9,
  SHA-256 `31c5534717e6fe4469563450794f5d7c28a6de99652f4cf65829b9139888447e`) :
  tracé initialement avec `vtracer` (palette explicite crème `#FDF6E2` / blanc `#FEFEFE` /
  noir `#110F10` / rouge `#C6020B`, filtre d'îlots `40`), puis modifié directement en vectoriel :
  cercle de fond parfait unique (PR #327, #329 et #330), œil blanc plein `#FEFEFE`,
  suppression du `<path fill="#FDF6E2"/>` redondant peint par-dessus le `<circle>` de même couleur
  (1 468 o bruts / 617 o gzip-9 retirés), recentrage/réduction du motif
  (`translate(11.93,39.93) scale(0.95)`, soit `95 %` autour du centre décalé de `(−18, +10)`)
  pour dégager la marge crème en haut à droite du croissant rouge, suppression du `<clipPath>`
  (devenu inutile une fois le motif strictement contenu dans le disque, laissant un seul `<circle>`),
  ajout d'identifiants SVG explicites (`disc-background`, `emblem`, `horse`, `crescent`,
  `horse-eye`) et rangement dans `public/images/`.
- `public/favicon.png` (32×32 px, 1 820 o, SHA-256 `9f534df006dfbad5f162e91d2401d341a1c5d0c9368d7b036d46c330003fe47b`) :
  dérivé matriciel régénéré directement depuis `public/images/logo_circle.svg`
  (`inkscape public/images/logo_circle.svg --export-type=png --export-width=32 --export-height=32 --export-background-opacity=0 --export-filename=public/favicon.png`,
  puis réenregistrement sans perte Pillow `optimize=True, compress_level=9`).
- `public/apple-touch-icon.png` (180×180 px, 11 105 o, SHA-256 `17088242dde658e451f5fcf72cbe9f84eacedf6d498f8850431224d499722531`) :
  dérivé matriciel régénéré directement depuis `public/images/logo_circle.svg`
  (`inkscape public/images/logo_circle.svg --export-type=png --export-width=180 --export-height=180 --export-background-opacity=0 --export-filename=public/apple-touch-icon.png`,
  puis réenregistrement sans perte Pillow `optimize=True, compress_level=9`).
