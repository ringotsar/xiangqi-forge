# Captures d'écran — l'interface telle qu'elle est

**Statut :** ✅ Capturées sur l'application réelle par Playwright (`chromium` + `webkit`), sans
retouche. Ce sont des **captures**, pas des maquettes : rien n'est dessiné à la main, chaque image
est le rendu du paquet de production à un instant donné.

> **Elles ne sont pas versionnées.** `docs/screenshots/.gitignore` tient les PNG hors de Git : 74 Mo
> de sorties régénérables, qu'aucune revue ne lit en diff, pèseraient sur chaque clone. Seuls ce
> `README.md` et le `.gitignore` vivent dans Git. Lancer `bun run screenshots:generate` les recrée
> dans `desktop/`, `mobile-chrome/` et `mobile-safari/` (dossiers créés au besoin).

## Arborescence

```text
docs/screenshots/
├── README.md        # ce document, seul fichier versionné avec .gitignore
├── .gitignore       # *.png
├── desktop/         # 36 captures — Desktop Chrome (Chromium, 1440×810 @ 2x DPR, clair & sombre)
├── mobile-chrome/   # 94 captures — Pixel 7 (Chromium : 390×844, 320×568, paysage 844×390, clair & sombre)
└── mobile-safari/   # 94 captures — iPhone 14 (WebKit : 390×844, 320×568, paysage 844×390, clair & sombre)
```

Les captures d'avant refonte qui étaient versionnées jusqu'au lot F (dont un dossier `old/` de six
images pré-Playwright) restent lisibles dans l'historique Git, au commit `10e5691` et avant ; elles
n'ont pas été reportées ailleurs, faute d'un endroit où les déposer.

## Régénération

Les captures sont produites par
[`scripts/screenshots/generate-screenshots.mjs`](../../scripts/screenshots/generate-screenshots.mjs) à
partir du paquet de production (`dist/`, construit au besoin) servi localement par `vite preview` :

```bash
# Les 3 dossiers (224 captures)
bun run screenshots:generate

# Un seul profil
node scripts/screenshots/generate-screenshots.mjs --profile desktop
node scripts/screenshots/generate-screenshots.mjs --profile mobile-chrome
node scripts/screenshots/generate-screenshots.mjs --profile mobile-safari
```

Le script ne modifie jamais ce `README.md`.

## Inventaire des écrans capturés

Chaque écran est généré en thème **clair (`-light.png`)** et **sombre (`-dark.png`)**.
Sur `mobile-chrome` et `mobile-safari`, les écrans portrait sont déclinés en **`390×844`** (sans suffixe) et **`320×568`** (`-320x568`), et les écrans clés en paysage **`844×390`** (`-landscape`).

### 1. Accueil (`home`)
| Préfixe | Écran | Profils & formats |
| :--- | :--- | :--- |
| `home` | Accueil principal | `desktop` (`1440×810`), `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`, `844×390`) |
| `home-more` | Tiroir / modale **Plus** de l'accueil | `desktop` (`1440×810`), `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |

### 2. Préparation (`setup-*`)
| Préfixe | Écran | Profils & formats |
| :--- | :--- | :--- |
| `setup-human-vs-bot` | Préparation — Humain contre IA | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`, `844×390`) |
| `setup-lab` | Préparation — Laboratoire (adversaire sur mesure + aides) | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`, `844×390`) |
| `setup-human-vs-human` | Préparation — Humain contre humain local | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`, `844×390`) |
| `setup-bot-vs-bot` | Préparation — IA contre IA (simulation) | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`, `844×390`) |

### 3. Plateau (`board-*`)
| Préfixe | Écran | Profils & formats |
| :--- | :--- | :--- |
| `board-analysis` | Plateau — Mode Analyse (barre d'évaluation, flèche PV, bandeau/strip moteur) | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`, `844×390`) |
| `board-analysis-history` | Plateau — Mode Analyse avec partie chargée consultée à mi-parcours (ply 6) | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `board-human-vs-bot` | Plateau — Humain contre IA avec pendules Blitz actives et contrôles Annuler / Nulle / Abandonner activés | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`, `844×390`) |
| `board-human-vs-human` | Plateau — Humain contre humain avec pendules Blitz et coup joué | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `board-lab-aids` | Plateau — Laboratoire avec panneau / tiroir **Aides** ouvert et interrupteurs actifs | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `board-bot-vs-bot` | Plateau — Simulation IA contre IA en pause inspectable après ouverture | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |

### 4. Modales et tiroirs (`modal-*`)
| Préfixe | Écran | Profils & formats |
| :--- | :--- | :--- |
| `modal-general-settings` | Paramètres généraux (thème, langue, son, habillage, moteur) | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `modal-engine-settings` | Paramètres du moteur d'analyse (réglages avancés dépliés) | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `modal-appearance` | Apparence du plateau et des pièces + coordonnées | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `modal-database` | Bibliothèque de parties mémorables | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `modal-import-pgn` | Import PGN / FEN | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `modal-game-over` | Modale de résultat de fin de partie | `desktop`, `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `modal-mobile-options` | Tiroir mobile **Options** (`MobileBoardSheet`) | `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |
| `modal-mobile-moves` | Tiroir mobile **Coups** avec historique rempli (`MobileBoardSheet`) | `mobile-chrome` & `mobile-safari` (`390×844`, `320×568`) |

---

## Ce qu'on en fait

1. **Revoir et annoter.** Importer les PNG comme frames de référence de l'existant : conserver ce qui
   est validé (structure, hiérarchie, jetons), identifier ce qui change (mise en page, espacement,
   réglages `PREF-08`, responsive `W-18`).
2. **Stabiliser le design system avant de toucher au code.** Toute évolution retenue alimente d'abord
   `docs/reference/design-system.html`, puis le code applicatif.
3. **Ne pas les confondre avec les preuves de rendu CI.** Ces captures servent la revue de design ;
   la non-régression visuelle est tenue séparément par `e2e/mobile-visual.spec.ts` et
   `.github/workflows/visual-validation.yml`, qui comparent pixel par pixel et échouent.
