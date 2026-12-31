# Cadrage UX & ordonnancement — Refonte sans scroll et parcours d'accueil (`ADR-011`)

**Date :** 2026-11-18  
**Base :** commit `5c225a3` de `main` (après fusion de `C-01` + `C-02` et du durcissement E2E `W-12`)  
**Feuille de route de référence pour ce chantier :** [`docs/roadmap/current/multi-platform-roadmap.md`](../roadmap/current/multi-platform-roadmap.md) (`ADR-001`, `ADR-011`, `ADR-020`, `W-13`, `W-15`–`W-18`, `G0`, `C-03`, `C-09`/`C-10`)

> Ce document consigne l'arbitrage d'ordonnancement, les retours terrain relevés sur Chrome Android
> (Galaxy S26) et l'architecture d'interface retenue pour `ADR-011`. Le suivi d'exécution vit
> uniquement dans la feuille de route multi-plateforme (`W-15` à `W-18`) et dans le
> [plan de test Web Android](../how-to/web-android-test-plan.md) (`WA-UX-003` à `WA-UX-005`) :
> pas de backlog parallèle.

---

**Addendum (2026-12-29) — plateau mobile en `humanVsBot` refait :** le plan
[`plan-redesign-plateau-mobile-humanvsbot.md`](../roadmap/archive/plan-redesign-plateau-mobile-humanvsbot.md)
spécialise ce cadrage pour `humanVsBot` : plateau prioritaire (`PMB-03`), bande défilante de coups
(`PMB-04`), pause en `humanVsBot` par gel d'horloge sous dialogue modal — feuille basse sur mobile, modale centrée sur desktop (`PMB-06` ; le voile non-modal initial a été remplacé le 2026-12-31), barre du bas à six actions
et Quitter avec une sauvegarde par persona de bot, choisie au démarrage (`PMB-07`) ; le toast
« Partie sauvegardée » de l'accueil propose « Supprimer », qui efface le slot du bot et reste à
l'accueil (décision du 2026-12-30, revue PR #338) ; avant 2 coups joués, Quitter ne
sauvegarde rien, et « Nouvelle partie » dans le dialogue de reprise laisse la sauvegarde
du bot en place : elle est écrasée par la prochaine sauvegarde de ce bot, et quitter la
nouvelle partie avant 2 coups ne sauvegarde rien (décision du 2026-12-30). Voir aussi
[`board-commands.md`](../reference/board-commands.md) pour les commandes `pause` et `leave`.

## 1. Pourquoi traiter l'ergonomie web maintenant (avant `C-03+`)

1. **La Phase 0 initiale a réglé la conformité technique, pas la structure d'écran.**  
   `W-01` à `W-12` ont traité les débordements horizontaux, `100dvh`, les cibles tactiles ≥ 44 px,
   les safe areas et la stabilité E2E, mais `src/App.tsx` ouvre encore directement le mode Analyse
   et empile toute la colonne desktop sous le plateau sur mobile.
2. **Le web est la référence produit (`ADR-001` — « le web d'abord ») — mobile et desktop.**  
   Il sert déjà Chrome Android, Safari iOS/iPadOS (d'autant plus important que l'app iOS native est
   optionnelle) et le desktop.
3. **Les choix d'écrans faits ici servent de modèle direct à `apps/mobile` (Phase 2).**  
   La machine d'états d'écran (`home` → `setup` → `board`), la hiérarchie d'actions sans scroll et
   les clés i18n associées sont directement réutilisables sur Android natif ; itérer en React +
   Tailwind coûte beaucoup moins cher qu'en natif.
4. **Zéro travail jeté sur `W-13` et `G0-Android`, zéro perte sur `C-01`/`C-02`.**  
   Figer les captures `W-13` ou exécuter la campagne Android avant cette refonte obligerait à tout
   refaire ; à l'inverse, `@xiangqi-forge/core` (`C-01`/`C-02`) ne contient aucune UI et reste
   100 % acquis.

### Grille de tri retenue

| Catégorie | Traitement |
|---|---|
| **P0 — Bloquant / cassé** (débordement, contrôle inaccessible/tronqué, geste tactile pénible, modale inutilisable, lisibilité plateau/horloges/prises) | **Maintenant** (`W-15`–`W-18`), avant de reprendre `C-03` |
| **P1 — Architecture d'écrans & zéro scroll (`ADR-011`)** (page d'accueil, configuration d'avant-partie sans échiquier, verrouillage `100dvh` dans tous les modes, tiroirs mobiles, paysage) | **Maintenant** (`W-15`–`W-18`), avant `W-13` et `G0-Android` |
| **P2 — Détails cosmétiques mineurs** ou **cas propres à Safari iOS non reproductibles sans iPhone** (`ADR-020` / `G0-Safari`) | **Consigner** dans la roadmap ou le [plan Safari](../how-to/web-safari-test-plan.md) sans bloquer la suite |
| **Refactor interne du dessin des pièces et des thèmes** (`PieceIcon.tsx`, `themes.ts`) | Ne corriger maintenant que les défauts visibles ; laisser la restructuration interne à `C-09`/`C-10` |

---

## 2. Constats utilisateur (Chrome Android — Galaxy S26, 2026-11-18)

| Réf. | Portée | Problème observé | Comportement attendu |
|---|---|---|---|
| `WA-UX-003` | Mobile + Desktop | Absence de page d'accueil : l'application démarre directement sur l'échiquier en mode Analyse | Ouvrir sur une **page d'accueil dédiée**, claire et sans scroll, invitant à choisir son activité |
| `WA-UX-004` | Mobile + Desktop (tous modes) | La page défile verticalement pendant une partie contre l'ordinateur et dans les autres modes | **Zéro scroll de page (`100dvh`)** dans **tous** les modes, sur le modèle de *Xiangqi One* |
| `WA-UX-005` | Mobile + Desktop (`humanVsBot`, `humanVsHumanLocal`, `lab`) | En choisissant « Jouer contre un robot », l'échiquier et le panneau de choix du bot s'affichent ensemble et forcent à scroller | **Masquer l'échiquier** pendant la configuration (choix du bot/options sans scroll), puis **afficher l'échiquier uniquement au démarrage** de la partie, toujours sans scroll |

---

## 3. Architecture d'interface cible (`ADR-011` validé)

### 3.1 Trois écrans exclusifs, zéro scroll partout

L'application reste une SPA client-only sans bibliothèque de routage externe (`AGENTS.md` §1–§2).
Une projection pure dans `@xiangqi-forge/core/game-mode` détermine l'écran actif à partir de
l'état de session (réutilisable telle quelle dans `apps/mobile`) :

```text
type AppScreen = 'home' | 'setup' | 'board';
```

| Écran | Quand il est affiché | Échiquier visible ? | Règle de scroll |
|---|---|---|---|
| **`home`** | Au chargement initial, ou après clic sur « Accueil » (confirmé via `InterruptGameModal` si une partie en direct est en cours) | Non | **Zéro scroll** (`h-dvh overflow-hidden`) |
| **`setup`** | Modes à configuration préalable tant que `matchStatus === MatchStatus.SETUP` (`'setup'`) : **`humanVsBot`**, **`humanVsHumanLocal`**, **`lab`** (mobile et desktop) | **Non** | **Zéro scroll** (`h-dvh overflow-hidden`) |
| **`board`** | Partie démarrée ou terminée (`matchStatus === 'playing' \| 'ended'`) en `humanVsBot` / `humanVsHumanLocal` / `lab`, ou entrée directe en **`analysis`** et **`botVsBot`** (ainsi qu'après chargement d'une partie célèbre ou d'un PGN) | **Oui** | **Zéro scroll de page** (`h-dvh overflow-hidden`) ; seuls les tiroirs/modales ou la liste interne des coups sur desktop peuvent défiler dans leur propre conteneur (`overscroll-behavior: contain`) |

> **Effet bénéfique sur le démarrage et la batterie :** tant que l'utilisateur est sur `home` (ou
> sur `setup` hors analyse), aucun worker moteur WASM n'est sollicité pour analyser la position
> initiale.

### 3.2 Écran `home` — Page d'accueil compacte (3 actions + « Plus »)

Contenue dans `100dvh` sans défilement sur mobile portrait (dès `320×568` et sur Galaxy S26),
mobile paysage (`844×390`) et desktop :

- **Barre supérieure discrète** : sélecteur de langue, bascule clair/sombre, accès rapide aux
  préférences (thème plateau/pièces, réglages moteur, licences).
- **Bloc central épuré** : identité Xiangqi Forge (logo + sous-titre court) et **3 boutons
  principaux** à forte lisibilité (cibles ≥ 48 px) :
  1. **Jouer vs Robot** → ouvre `setup` (`humanVsBot`) ;
  2. **2 Joueurs local** → ouvre `setup` (`humanVsHumanLocal`) ;
  3. **Analyse** → ouvre `board` (`analysis`).
- **Bouton / menu « Plus »** (popover sur desktop, tiroir bas sur mobile, cibles ≥ 44 px, focus
  géré et fermeture sur `Escape`) regroupant :
  - **Laboratoire** → ouvre `setup` (`lab`) ;
  - **IA vs IA** → ouvre `board` (`botVsBot`) ;
  - **Parties célèbres** → ouvre la bibliothèque ; charger une partie bascule sur `board` (`analysis`) ;
  - **Importer un PGN** → ouvre la modale d'import ; charger un PGN bascule sur `board` (`analysis`).

### 3.3 Écran `setup` — Configuration plein écran sans échiquier

Affiché sur mobile et desktop tant que `matchStatus === MatchStatus.SETUP` (`'setup'`) pour
`humanVsBot`, `humanVsHumanLocal` et `lab` :

- **En-tête compact** : bouton `← Accueil`, titre du mode, accès thème/langue.
- **Corps centré sans scroll** (`max-w-lg` sur desktop, pleine largeur sur mobile, grilles denses
  calibrées pour tenir dès `320×568` et en paysage `844×390`) :
  - **`humanVsBot`** : grille compacte 2×2 des 4 personas de bots (nom, Elo indicatif, style
    court), sélecteur segmenté du camp (*Rouge* / *Aléatoire* / *Noir*), sélecteur compact de
    cadence (préréglages directs + ouverture en modale si cadence personnalisée) ;
  - **`humanVsHumanLocal`** : sélecteur compact de cadence et rappel concis du fonctionnement sur
    un même appareil ;
  - **`lab`** : résumé compact du bot personnalisé (bouton ouvrant `CustomDifficultyModal`), camp,
    cadence, résumé du moteur d'analyse (bouton vers `EngineSettingsModal`) et accès compact aux
    interrupteurs d'aides initiales (`ANALYSIS_AID_DEFINITIONS`).
- **Pied fixe** : bouton d'action principal **Commencer la partie** toujours visible sans scroller.
- **Transitions** :
  - *Commencer la partie* → `matchStatus = 'playing'` → bascule immédiate sur `board` (l'échiquier
    apparaît, la configuration disparaît) ;
  - *Changer d'adversaire / Nouvelle configuration* (après la fin de partie ou confirmation
    d'abandon) → `matchStatus = MatchStatus.SETUP` (`'setup'`) → retour sur `setup` (l'échiquier est de nouveau
    masqué) ;
  - *Rejouer (mêmes réglages)* depuis `GameOverModal` → relance directement sur `board`.

### 3.4 Écran `board` — Shell `100dvh` zéro scroll (inspiré de *Xiangqi One*)

#### Mobile portrait (`< lg`, orientation portrait)

Empilement vertical strict dans `height: 100vh; height: 100dvh; overflow: hidden;` :

1. **En-tête minimal (`44–48 px` + `safe-area-inset-top`)** : bouton `← Accueil` / menu de mode,
   badge du mode actif, bouton d'options rapides du plateau (thème, coordonnées, son, retourner le
   plateau hors partie humaine).
2. **Mini-bandeau d'évaluation sur 1 ligne (`~32 px`, conditionnel)** : affiché **uniquement**
   lorsque `aids.engineBanner` est actif (`analysis`, `botVsBot`, ou `lab` avec l'aide activée ;
   absent en `humanVsBot` et `humanVsHumanLocal`). Affiche score, meilleur coup (ou état de
   chargement/repli) et bouton vers les réglages moteur / détail MultiPV. Comptabilisé dans le
   budget vertical du shell et jamais entassé dans les compartiments du plateau (`ADR-017`).
3. **Scène de plateau flexible (`flex-1 min-h-0`)** :
   - Compartiment adversaire (haut : identité, pièces prises avec icônes du thème, horloge) ;
   - Plateau SVG (et jauge verticale compacte si `aids.evaluationBar` est actif), dimensionné à la
     fois par la largeur **et** par la hauteur disponible du conteneur afin que le plateau et les
     deux compartiments tiennent toujours à 100 % sans débordement vertical ni horizontal (sans
     modifier `marginX`/`marginY`/`cellSize`) ;
   - Compartiment joueur (bas : identité, pièces prises, horloge).
4. **Barre d'actions fixe en bas (`52–56 px` + `safe-area-inset-bottom`, cibles ≥ 44 px)** :
   - **`humanVsBot` / `humanVsHumanLocal` (en cours)** : *Annuler*, *Nulle* (et *60 coups* si
     éligible), *Abandonner*, *Coups* (ouvre le tiroir d'historique/options) ;
   - **`humanVsBot` / `humanVsHumanLocal` (terminée)** : *Rejouer*, *Changer de réglages* (retour
     `setup`), *Revue*, *Coups / PGN* ;
   - **`lab`** : *Annuler*, *Aides* (ouvre le tiroir des interrupteurs `ANALYSIS_AID_DEFINITIONS`
     avec indicateur d'aides actives), *Nulle / Abandonner*, *Coups / Plus* ;
   - **`analysis`** : `⏮`, `◀`, `▶/⏸`, `▶`, `⏭` et bouton *Analyse / Coups* ouvrant le tiroir ;
   - **`botVsBot`** : `▶/⏸`, *Relancer*, `◀`, `▶` et bouton *Coups / Graphe*.
5. **Tiroirs bas superposés (*bottom sheets*)** : construits sur `ModalShell` (piège de focus,
   `Escape`, fermeture au tap extérieur, hauteur max `~75dvh`, défilement interne
   `overscroll-behavior: contain` limité au contenu du tiroir). Hébergent l'historique des coups +
   export/import PGN, le graphe d'évaluation + lignes MultiPV, les aides du Laboratoire, la revue
   de partie et les réglages d'affichage, de manière extensible pour les futures aides (`ADR-017`).

#### Mobile paysage (`844×390` et petits écrans en paysage)

Disposition horizontale à deux zones dans `100dvh` (`overflow: hidden`) : plateau + compartiments
calibrés sur la hauteur à gauche ; colonne compacte d'en-tête, mini-éval (si active) et actions
principales à droite, avec les mêmes tiroirs/modales pour les panneaux détaillés.

#### Desktop (`lg:`)

Même invariant `h-dvh overflow-hidden` (zéro scroll de fenêtre) :
- Navigation latérale `h-dvh` (incluant retour à `home` et changement de mode) ;
- Colonne gauche `h-full min-h-0` centrant le plateau et ses compartiments dans la hauteur exacte
  du viewport ;
- Colonne droite `h-full min-h-0 flex flex-col` regroupant les contrôles du mode actif, la bannière
  moteur, le graphe et l'historique des coups, où seule la liste interne de `MoveHistoryTable` (ou
  d'un onglet secondaire) défile lorsque la partie comporte de nombreux coups.

---

## 4. Découpage en PR courtes (`W-15` → `W-18`)

Chaque PR laisse `typecheck`, `lint`, `test:coverage`, `build`, les E2E desktop/mobile et
SonarCloud au vert, et produit une preview Cloudflare testable sur Galaxy S26 :

1. **`W-15` — Machine d'écran + Page d'accueil (`home`) sans scroll (mobile & desktop)** :
   projection pure `resolveAppScreen` dans `@xiangqi-forge/core/game-mode`, composant `HomeScreen`
   (3 boutons principaux + menu « Plus » + préférences rapides), démarrage différé du moteur WASM,
   traductions 8 langues, mise à jour de `XiangqiPage` et des E2E existants.
2. **`W-16` — Écrans `setup` plein écran sans échiquier et sans scroll (`humanVsBot`,
   `humanVsHumanLocal`, `lab`)** : masquage complet du plateau pendant `MatchStatus.SETUP` (`'setup'`, mobile et
   desktop), sélecteurs compacts tenant en `100dvh` (portrait, paysage, `320×568`, Galaxy S26),
   transitions `home ↔ setup ↔ board`, tests unitaires et E2E dédiés.
3. **`W-17` — Shell `board` `100dvh` zéro scroll (style *Xiangqi One*) + mini-éval 1 ligne +
   tiroirs mobiles** : calibrage hauteur/largeur du plateau dans tous les modes et orientations,
   barre d'actions fixe par mode, *bottom sheets* pour coups/graphe/aides Labo/revue/options,
   cadrage desktop `h-dvh` sans scroll de page.
4. **`W-18` — Verrouillage E2E zéro scroll, accessibilité, captures `W-13` et validation
   Galaxy S26 (`G0-Android`)** : assertion Playwright anti-scroll sur `home`, chaque `setup` et
   chaque mode `board` (dont viewport Galaxy S26), scans `axe` des nouveaux écrans/tiroirs,
   génération et relecture des baselines visuelles Linux (`W-13`), puis campagne physique Chrome
   Android (`G0-Android`) avant la reprise de `C-03` (`G0-Safari` restant honnêtement
   `BLOQUÉ` / `NON EXÉCUTÉ` faute d'iPhone selon `ADR-020`).
