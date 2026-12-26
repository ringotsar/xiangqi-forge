# Provenance des polices auto-hébergées (`public/fonts/`)

```yaml
asset: public/fonts/*
origin: https://fonts.google.com/ (via fonts.googleapis.com / fonts.gstatic.com)
version: Google Fonts CSS2 API snapshot retrieved 2026-12-22
license: OFL-1.1 (SIL Open Font License 1.1)
retrieved: 2026-12-22
modifications: subsetted to latin/latin-ext/cyrillic/cyrillic-ext/vietnamese (UI fonts) and used CJK characters (Noto Serif SC) ; fonts.css compacted to 15 variable-font blocks (CSS Fonts 4) with ?v=20261222 cache-busting query strings
evidence: public/fonts/OFL-1.1.txt (notices de droits d'auteur des 5 familles et texte intégral OFL-1.1)
distribution: Web (dist/ and design-dist/)
```

## Sous-ensemble `Noto Serif SC` (146 caractères uniques)

```text
《》一七三不中九二五仕会作俥傌八六兵击分判前十华协卒单变古名后吕周和嘉器四困圣士复大天头官对将將局川帅帥平当彭後徐德情惟拐提操斗时明星杀李来杨析柳桐棋楚毙汉江河湖漢炮然王璘田甲界百相着砲红绝群联聚胡自良荣虎裕规角认议许谱象负赛超趣車车输进违述退适進郑重野钦银长门限陶雅馬马龙１２３４５６７８９
```

## Inventaire des fichiers et empreintes SHA-256

| Fichier | Famille | Sous-ensemble | Graisse | Taille (octets) | SHA-256 |
| :--- | :--- | :--- | :--- | ---: | :--- |
| `cinzel-latin-ext-600.woff2` | Cinzel | latin-ext | `600 700` | 14540 | `8fc2606f8ae6c569f444e138dba052d9a6e3f0657f9031796503bbb94eced600` |
| `cinzel-latin-600.woff2` | Cinzel | latin | `600 700` | 25904 | `09941fb1c169c38fd414536b37690057fc01b3117a5c63dd6571186540c8f370` |
| `inter-cyrillic-ext-400.woff2` | Inter | cyrillic-ext | `400 900` | 25988 | `3dbdfc81234bd786067d769931f1d0906c68d28680f642b5a3f2de7b46abb0fe` |
| `inter-cyrillic-400.woff2` | Inter | cyrillic | `400 900` | 18780 | `1edcfd00add24ab7d3d5615c581ebcfcb05f18490679092d25ed39551dba086c` |
| `inter-vietnamese-400.woff2` | Inter | vietnamese | `400 900` | 10300 | `b3d4ae8f6a279afbc6693def1554dfdd725aa35e3fef0ded09e227c644a858be` |
| `inter-latin-ext-400.woff2` | Inter | latin-ext | `400 900` | 85164 | `8bfb02595f5ea5b0869793008207c2b3cd9f8bebb4760c53f761c23c5d80b110` |
| `inter-latin-400.woff2` | Inter | latin | `400 900` | 48368 | `7607354f1c7c3affaa83d5efbc70b35528d5f4a9d2976f5537c21a5ffc9caa90` |
| `jetbrains-mono-cyrillic-ext-400.woff2` | JetBrains Mono | cyrillic-ext | `400 800` | 1640 | `62213be8a78b42f1e29d1452d91e2f8b3e745572a9dd98d3941e39fa00b37d76` |
| `jetbrains-mono-cyrillic-400.woff2` | JetBrains Mono | cyrillic | `400 800` | 8872 | `e17cfd15fb96909d64095015f958207063a0c07191da3512df7d560a781aebdf` |
| `jetbrains-mono-vietnamese-400.woff2` | JetBrains Mono | vietnamese | `400 800` | 5888 | `c89b9cc0bc6262bd4f8d8494b6961601f3aefa829d08c2e3635f4d501d3a47c2` |
| `jetbrains-mono-latin-ext-400.woff2` | JetBrains Mono | latin-ext | `400 800` | 11624 | `db5ff4db83e580426280e9337a58dc57d3a83784a1b03ad80914651594441d52` |
| `jetbrains-mono-latin-400.woff2` | JetBrains Mono | latin | `400 800` | 31432 | `83c005d49d8a6a50474c73a5a36ac0468076e9c4a29da7bdb14995d80560a5be` |
| `outfit-latin-ext-400.woff2` | Outfit | latin-ext | `400 900` | 14808 | `0f53d1c03b3918d744a843b5039001ee31695ca1e255e3914188df81beb461e9` |
| `outfit-latin-400.woff2` | Outfit | latin | `400 900` | 32292 | `6c18d579fd87c3776be068b762cbc83fde3acb543d49eabd3ade842eb987e887` |
| `noto-serif-sc-subset-600.woff2` | Noto Serif SC | text-subset (146 chars) | `600 900` | 53212 | `a4a96193e76e19f798856df9425ab1d0ebe43c746d49cc361b1b0d6eb1897802` |
| `fonts.css` | Feuille `@font-face` (15 blocs CSS Fonts 4, `?v=20261222`) | — | — | 6831 | `77fa70f62cd225761f9e8298d7e0a444cdce5510f6cd0bdabf215ad85931ca0c` |
| `OFL-1.1.txt` | Notices & licence OFL-1.1 | — | — | 4734 | `f12678c7899eb719d8d1dfc7cfd2cc0529f5f00d86845aea267e0ee9c8ce9ceb` |

Total polices WOFF2 : **388812 octets** (379.7 KiB). Total `public/fonts/` (17 fichiers) : **400377 octets** (391.0 KiB).

> **Cache et mise à jour des binaires.** `public/_headers` sert `/fonts/*.woff2` avec
> `Cache-Control: public, max-age=31536000, immutable` et `/fonts/fonts.css` avec
> `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` ; `design-dist/_headers`
> reprend uniquement ces règles `/fonts/*` (sans `COOP`/`COEP`) via `extractDesignHeaders()` dans
> `apps/design-system/vite.config.ts`. Si un fichier `.woff2` est régénéré (par exemple ajout de
> sinogrammes dans `noto-serif-sc-subset-600.woff2`), incrémenter le paramètre `?v=AAAAMMJJ` dans
> `public/fonts/fonts.css` ainsi que dans `index.html` et `apps/design-system/index.html` (contrôlé
> par `src/tests/design-system-build.test.ts`).
