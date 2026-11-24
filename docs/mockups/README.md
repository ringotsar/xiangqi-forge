# Maquettes — écrans de l'interface existante

**Statut :** ✅ Générées directement depuis l'application réelle via Playwright (`chromium` + `webkit`), prêtes à importer dans Figma comme base de revue avant refonte (`PREF-08`, `W-18`).

## Arborescence

```text
docs/mockups/
├── desktop/         # 36 captures — Desktop Chrome (Chromium, 1440×810 @ 2x DPR, clair & sombre)
├── mobile-chrome/   # 94 captures — Pixel 7 (Chromium : 390×844, 320×568, paysage 844×390, clair & sombre)
├── mobile-safari/   # 94 captures — iPhone 14 (WebKit : 390×844, 320×568, paysage 844×390, clair & sombre)
└── old/             # Archive des 6 premières maquettes approximatives pré-Playwright
```

## Régénération automatique

Les maquettes sont produites par [`scripts/mockups/generate-mockups.mjs`](../../scripts/mockups/generate-mockups.mjs) à partir du bundle de production (`dist/`) servi en local par `vite preview` :

```bash
# Régénérer l'ensemble des 3 dossiers (224 captures)
bun run mockups:generate

# Régénérer un seul profil cible
node scripts/mockups/generate-mockups.mjs --profile desktop
node scripts/mockups/generate-mockups.mjs --profile mobile-chrome
node scripts/mockups/generate-mockups.mjs --profile mobile-safari
```

Le script ne modifie jamais `docs/mockups/old/` ni ce `README.md`.

---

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

## Marche à suivre

1. **Revoir et annoter dans Figma.** Importer les PNG de `desktop/`, `mobile-chrome/` et `mobile-safari/` comme frames de référence de l'existant :
   - conserver ce qui est validé (structure, hiérarchie, tokens) ;
   - identifier ce qui est refondu (mise en page, espacement, réglages `PREF-08`, responsive `W-18`).
2. **Stabiliser le design system avant modification du code.** Toute évolution retenue alimente d'abord `docs/reference/design-system.html` avant réconciliation dans le code applicatif.
3. **Distinguer maquettes de revue et preuves de rendu CI.** Ces captures documentent l'interface existante pour le travail de design ; les références de non-régression visuelle restent gérées séparément par `e2e/mobile-visual.spec.ts` et `.github/workflows/visual-validation.yml`.
