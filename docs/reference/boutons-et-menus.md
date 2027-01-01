# Inventaire des boutons et des menus

Ce document inventorie **les boutons, interrupteurs, onglets et menus réellement montés par l'application**, par mode de jeu, en distinguant la partie **en cours** de la partie **terminée**, et pour chacun des trois viewports CSS. Il est daté de la branche `arena/58ef2500-xiangqi-forge` (`c7c0461`, 2026‑12‑30) ; un contrôle contre le code fait foi, pas ce document.

Ce que ce document est, et ce qu'il n'est pas :

- C'est un **inventaire** : chaque entrée nomme la surface, le `data-testid` (le contrat tenu par les tests E2E), le fichier qui la monte, son état d'activation et les portées où elle existe.
- Ce n'est **pas** le propriétaire des règles. Qui peut annuler, proposer la nulle ou abandonner est décidé par `boardCommandsFor` (`src/modules/board-ui/board-commands.ts`), dont les surfaces lisent la sortie via `hasBoardCommand` / `isBoardCommandEnabled` ; le §6 en donne la matrice dérivée, la règle et ses raccourcis vivent dans [`board-commands.md`](./board-commands.md).
- Ce n'est pas un catalogue de réglages : les clés, valeurs par défaut et préférences vivent dans le registre (`src/modules/preferences/registry.ts`), jamais ici (voir la charte, [`../README.md`](../README.md) §2).
- Les libellés cités sont ceux du dictionnaire français (`packages/core/src/i18n/locales/fr.ts`) entre guillemets ; le `testid`, lui, est stable quelle que soit la langue.
- La revendication de nulle des 60 coups sans prise — 自然限着 (« limitation naturelle »), la règle asiatique des soixante coups sans capture — est abrégée « nulle 60 coups » partout ci-dessous.

États de partie retenus : `MatchStatus.PLAYING` (**en cours**), `MatchStatus.ENDED` (**terminé**), `MatchStatus.SETUP` (**configuration**, traitée en §4) et `MatchStatus.IDLE` (mode analyse, pas de partie — traité avec « en cours » en §5.1). Les règles côté contrôleur sont décrites dans [`game-course.md`](./game-course.md).

---

## 1. Comment lire les tableaux

Chaque mode (§5) dispose d'un tableau à trois colonnes :

| Colonne | Portée |
|---|---|
| **Téléphone** | portrait, référence 390×844 (Pixel 7 / iPhone 14), compact 320×568 |
| **Tél. paysage** | référence 844×390 (hauteur CSS ≤ 560 px) |
| **Desktop** | référence 1440×810 (captures) / 1440×900 (E2E), largeur ≥ 1024 px |

Conventions :

- « présent » = monté et actif ; « présent, désactivé si … » = monté, grisé selon l'état ; « absent » = jamais monté sur cette portée.
- `testid` entre parenthèses : c'est lui que les tests recherchent ; deux surfaces ne montent jamais le même `testid` en même temps.
- Les lignes « Barre », « Bandeau », « Feuille » renvoient aux surfaces décrites en §3 et §7 au lieu de recopier leurs règles.
- « dés. » abrège « désactivé » quand l'état courant le grise.

---

## 2. Les trois portées viewports et leurs règles CSS

La détection est faite en JavaScript (`src/modules/board-ui/useBoardViewport.ts`), pas seulement en CSS : le shell **monte ou démonte** des composants selon la portée (jamais deux copies du même `testid`), et le CSS ne sert qu'à la compaction et au masquage.

| | **Téléphone (portrait)** | **Téléphone paysage** | **Desktop** |
|---|---|---|---|
| Référence | 390×844 ; 320×568 | 844×390 | 1440×810 ; 1440×900 |
| Détection | ni `≥ 1024 px` ni paysage compact | `innerWidth < 1024` **et** `innerHeight ≤ 560` (`LANDSCAPE_MAX_HEIGHT_PX`, hook `useIsLandscapeMobile`) | `innerWidth ≥ 1024` (`DESKTOP_MIN_WIDTH_PX`, hook `useIsDesktopViewport`) — breakpoint Tailwind `lg` |
| Compacité home/setup | `@media (orientation: portrait) and (max-height: 600px)` (home), `(max-height: 620px)` (setup) : réduction des espacements, masquage des hints ; `100dvh`, jamais de scroll | `@media (orientation: landscape) and (max-height: 520px)` (home, setup) : grille deux colonnes, hints et séparateur masqués ; en-tête setup réduit | aucune règle dédiée : pleine taille, sidebar sticky, colonne droite |
| Plateau | disposition verticale (`flex-col`) ; compartiments joueur empilés ; feuille en bas (`max-h 78dvh`) | disposition horizontale (`flex-row`) ; compartiments + rail d'actions en **colonne droite** (`compartmentsLayout="side"` via `useIsHeightLimitedLandscape`, hauteur ≤ 900 px) | grille 12 colonnes `lg:grid-cols-12` : plateau col. 1–7, colonne latérale col. 8–12 |
| Barre d'évaluation (`.board-eval-bar`) | masquée sous 360 px (`@media (max-width: 359px)`) | masquée (`@media (orientation: landscape) and (max-height: 560px)`) | visible si l'aide est active |
| Safe areas | `--safe-*` (encoche) sur home, header et barre d'action | idem + padding réduit (`0.5rem`, `main`) | sans objet |
| Cibles tactiles | `@media (pointer: coarse)` : ≥ 44×44 px (sauf sélecteurs natifs), champs à 16 px (anti-zoom iOS) | idem | densité desktop inchangée |

Deux précisions qui comptent pour lire l'inventaire :

- **Le téléphone paysage fusionne la barre d'action et la barre d'évaluation compacte dans la colonne droite du plateau** (`isMergedLandscapeRail` dans `BoardWorkspace.tsx`) — il n'y a pas de seconde colonne rail à côté des compartiments. Le rail passe en grille (`grid-cols-2`, `grid-cols-3` en mode analyse).
- **`useIsHeightLimitedLandscape` (paysage, hauteur ≤ 900 px)** vaut aussi pour une petite fenêtre de navigateur de bureau tournée en paysage : les compartiments migrent en colonne droite, même si la fenêtre est plus large que 844 px.

Sous `prefers-reduced-motion: reduce`, toutes les animations de l'application sont réduites à ~0 ms (`src/index.css`) ; aucun bouton n'apparaît ou ne disparaît.

---

## 3. Chrome commun — tous les modes, toutes les portées

Ces surfaces ne dépendent ni du mode ni de l'état de partie. Le plateau (§5) et les fenêtres (§7) s'y ajoutent.

### 3.1 Écran d'accueil (`home`, `HomeScreen.tsx`) — les cinq modes y mènent

Identique sur les trois portées (seuls la grille et les espacements changent, §2). Aucun mode n'est « en cours » ici : c'est le sas d'entrée.

| Contrôle | Type / `testid` | Note |
|---|---|---|
| Thème clair/sombre/système | `SegmentedControl` pilule — `dark-mode-toggle`, options `theme-option-system`, `theme-option-light`, `theme-option-dark` | en-tête, droite |
| Langue | `LanguageSelector` compact — `language-selector-trigger`, options `language-option-{code}` | en-tête, droite |
| Jouer vs Robot | carte primaire — `home-action-humanVsBot` | emphase (rouge), `ui.home.playBot` |
| Laboratoire | carte — `home-action-lab` | `ui.sidebar.modeLab` |
| Analyse | carte — `home-action-analysis` | `ui.home.analysis` |
| « Plus » | pilule — `home-btn-more` (`aria-haspopup="dialog"`) → feuille/dialogue `home-more-modal` | voir §3.1.1 |
| Logo / tagline / séparateur losange | non interactifs | |
| Toast « Partie sauvegardée » | `home-saved-toast` (~5 s après Quitter, si la partie a au moins 2 coups joués) : `home-saved-toast-discard` (« Supprimer ») efface le slot du bot et reste à l'accueil ; la croix ferme le toast et conserve la sauvegarde | |

#### 3.1.1 Feuille « Plus » (`home-more-modal`, `ModalShell`)

| Contrôle | `testid` | Note |
|---|---|---|
| Partie locale à deux | `home-more-humanVsHumanLocal` | mode secondaire |
| Bot contre bot | `home-more-botVsBot` | mode secondaire |
| Parties mémorables (bibliothèque) | `home-more-database` | ouvre `PgnImportModal` onglet bibliothèque |
| Charger PGN | `home-more-import` | ouvre `PgnImportModal` onglet import |
| Réglages généraux | `home-more-settings` | ouvre `GeneralSettingsDialog` (§7.6) |
| Licence | `home-more-license` | ouvre `LicenseModal` (§7.9) |
| Fermer la feuille | `home-more-close` | `✕` ; Escape et tap sur le fond ferment aussi |

En paysage compact (≤ 520 px), la grille passe en deux colonnes, les hints et le séparateur sont masqués ; en portrait compact (≤ 600 px) les cartes rétrécissent sans changer de place. Le contour de l'écran est verrouillé à `100dvh` (aucun scroll, D11 / W‑15).

### 3.2 Barre latérale (`Sidebar.tsx`) — écran plateau uniquement

Montée uniquement sur l'écran `board` (ni `home` ni `setup`). Deux présentations du même contenu :

| | **Desktop** (≥ 1024 px) | **Téléphone** (< 1024 px) |
|---|---|---|
| Présentation | colonne sticky pleine hauteur, repliable (chevron, `title` = « Réduire »/« Développer ») | tiroir hors-écran (`-translate-x-full`), ouvert par `btn-mobile-menu` |
| Fermeture | bouton chevron (desktop uniquement, `hidden lg:flex`) | `btn-mobile-close` (`✕`), tap sur `sidebar-backdrop`, Escape ; focus piégé et rendu au déclencheur |
| Items | identiques dans les deux présentations | identiques |

Items (expanded) : `sidebar-go-home` (retour à l'accueil — interrompt une partie en cours, voir `InterruptGameModal` §7.3), section « Modes de jeu » : `sidebar-mode-humanVsBot`, `sidebar-mode-analysis`, `sidebar-mode-humanVsHumanLocal`, `sidebar-mode-botVsBot`, `sidebar-mode-lab` ; section « Données & Outils » : `btn-open-database` (parties mémorables), `btn-open-import` (charger PGN), `btn-open-engine-settings` (ouvre `GeneralSettingsDialog` — malgré le nom, pas `EngineSettingsModal` ; `ui.sidebar.generalSettings`, en français « Paramètres »), `btn-open-license`. Repliée, la sidebar n'affiche que les icônes avec tooltip flottant (mêmes `testid`s) ; le bouton de repli n'apparaît pas en dessous de `lg`.

Sélectionner un mode pendant une partie **en cours** ouvre `InterruptGameModal` (§7.3) plutôt que de basculer à chaud. Le badge de mode (`GAME_MODES[mode].badgeLabel`) est aussi affiché dans l'en-tête mobile (§3.3) et la sidebar.

### 3.3 En-tête mobile (`MobileAppHeader.tsx`) — plateau, portées < 1024 px

Monté uniquement hors desktop (montage exclu, pas `display:none`).

| Contrôle | `testid` | Note |
|---|---|---|
| Ouvrir le tiroir | `btn-mobile-menu` | 44×44 px ; `title` « Ouvrir le menu » |
| Badge du mode | (pas de `testid`) | masqué sous 400 px (`hidden min-[400px]`) |
| Retourner le plateau | `btn-flip-board` | **monté seulement si `canFlipBoard`** — modes spectateur (analyse, bot contre bot), jamais en partie humaine ; `data-view` / `data-flipped` |
| Options d'affichage | `btn-mobile-sheet-options` | ouvre la feuille sur l'onglet `options` (§7.5) ; `title` « Options d'affichage du plateau » |

En paysage compact, l'en-tête passe en `h-11` (contre `h-12`). Le libellé chinois « 象棋分析器 » est masqué sous 360 px.

### 3.4 Bandeau de contexte de partie (`GameContextBar.tsx`) — desktop, modes non solo

Desktop uniquement (`isDesktopViewport && !isSolo`, soit analyse, bot contre bot, local à deux), non interactif : métadonnées PGN (événement, site, dates, résultat `game-context-result`). L'équivalent mobile vit dans l'onglet `moves` de la feuille (même composant).

### 3.5 Raccourcis clavier (toutes portées)

Flèches (`←`/`→` reculer/avancer dans l'historique, `↑`/`↓` début/fin) et `Espace` (relecture là où elle est autorisée) — voir [`board-commands.md`](./board-commands.md) §3–§4. Les raccourcis sont inactifs dans un champ, derrière une fenêtre, ou si le mode interdit la relecture (partie humaine en cours).

---

## 4. Écran de configuration (`setup`) — les quatre modes à partie

`resolveAppScreen` n'envoie ici que les modes de `SETUP_MODES` (`humanVsBot`, `humanVsHumanLocal`, `lab`, `botVsBot`) avec `MatchStatus.SETUP`. Le mode analyse n'a **pas** d'écran de configuration : il ouvre directement l'échiquier.

Commun aux quatre (`SetupScreen.tsx` + `SetupRoute.tsx`, montage identique sur les trois portées) :

| Contrôle | `testid` | Note |
|---|---|---|
| Retour à l'accueil / annuler le brouillon | `setup-back-home` | libellé « Retour » ou « Annuler » selon le contexte (`draftingHumanVsBot`) |
| Icône + nom du mode | (badge, non interactif) | masquée sous 360 px |
| Modale de cadence personnalisée | `custom-cadence-modal` (+ `custom-cadence-close`, champs `#custom-minutes` / `#custom-increment`, `custom-cadence-submit`) | ouverte depuis le sélecteur de cadence des modes concernés ; focus piégé, Escape ferme |

Différences CSS (§2) : en paysage ≤ 520 px la carte passe en deux colonnes (`.setup-card` en `grid-cols-2`), les hints (`.setup-optional-hint`) et les libellés compacts (`.setup-compact-label`) sont masqués, le bouton de démarrage rétrécit ; en portrait ≤ 620 px mêmes masquages sans passer en deux colonnes ; en desktop, `humanVsBot` affiche un aperçu de l'échiquier à gauche (`setup-split-layout`, `setup-board-preview`, purement décoratif, `aria-hidden`).

### 4.1 Contre l'ordinateur (`humanVsBot`)

Préparation en **deux étapes** (2026-12-30) : étape 1, choix du bot puis
**Continuer** (`solo-continue-btn`) — ou dialogue de reprise si ce bot a une
partie sauvegardée ; étape 2, camp, cadence, rythme et **Démarrer**
(`solo-start-btn`), avec **Choisir un autre bot** (`solo-settings-back-btn`)
pour revenir à l'étape 1.

| Contrôle | Téléphone | Tél. paysage | Desktop |
|---|---|---|---|
| Persona de bot — 4 cartes (Novice Li, Maître Zhang, Commandant Chen, Fairy-Stockfish 14) — `solo-difficulty-{easy,medium,hard,expert}` (+ badge play `solo-difficulty-{persona}-saved-badge` si une partie est sauvegardée contre ce bot) | présent, grille 1 col. (2 col. ≥ 420 px) | présent (grille 2 col. compactée) | présent + aperçu plateau à gauche |
| Continuer — `solo-continue-btn` (« Continuer », étape 1 → étape 2 ou dialogue de reprise) | présent | présent | présent |
| Côté — `solo-side-red` / `solo-side-random` / `solo-side-black` (`SegmentedControl`, étape 2) | présent | présent | présent |
| Cadence — `Select#time-control` (illimitée, préréglages, « Personnalisée ») + `btn-edit-custom-cadence` (seulement si cadence personnalisée) | présent | présent (hint « prochaine partie » masqué) | présent + hint sous le sélecteur |
| Rythme de réponse — `Select#solo-response-pace` | présent | présent | présent |
| Retour à l'étape 1 — `solo-settings-back-btn` (« Choisir un autre bot », étape 2) | présent | présent | présent |
| Démarrer — `solo-start-btn` (« Démarrer la partie », étape 2) | présent | présent (`min-h-11`, compacté) | présent |
| Dialogue de reprise (si sauvegarde du bot choisi) | `humanVsBot-resume-choice-dialog` : `humanVsBot-resume-choice-continue` / `humanVsBot-resume-choice-new` (bot, camp, trait, cadence, coups, date de sauvegarde ; « Nouvelle partie » laisse la sauvegarde en place, écrasée à la prochaine sauvegarde du bot) | identique | identique |

### 4.2 Partie locale à deux (`humanVsHumanLocal`)

| Contrôle | Téléphone | Tél. paysage | Desktop |
|---|---|---|---|
| Carte d'information « Rouge joue en premier » + résumé | présent, non interactif | présent | présent |
| Cadence — `Select#time-control` avec hint « Prochaine partie : … » (`active-time-control`, `next-time-control`) | présent | présent (hint masqué) | présent |
| Démarrer — `human-vs-human-local-start-btn` (« Démarrer la partie », rouge) | présent | présent | présent |

### 4.3 Laboratoire (`lab`)

| Contrôle | Téléphone | Tél. paysage | Desktop |
|---|---|---|---|
| Carte adversaire bot personnalisé — `lab-opponent` : `lab-opponent-settings-btn` (« Réglages du bot », ouvre `CustomDifficultyModal` §7.8) + libellés `lab-opponent-{depth,movetime,minMoveDelay}` (non interactifs) | présent | présent | présent |
| Côté (compact) — `solo-side-red` / `solo-side-random` / `solo-side-black` | présent | présent | présent |
| Cadence (compact) — `Select#time-control` + `btn-edit-custom-cadence` conditionnel | présent | présent (hint masqué) | présent |
| Moteur d'analyse — `lab-analysis-settings-btn` (« Régler l'analyse », ouvre `GeneralSettingsDialog` §7.6 → moteur via `settings-analysis-engine`) ; nom du moteur affiché (`lab-analysis-engine`) | présent | présent | présent |
| Aides à l'analyse — 3 interrupteurs `lab-aid-evaluationBar`, `lab-aid-bestMoveArrow`, `lab-aid-evaluationGraph` (grille 2 col.) — le `engineBanner` n'est **pas** proposé ici (réservé à l'analyse desktop, §5.1/§7.6) | présent | présent | présent |
| Démarrer — `solo-start-btn` (« Démarrer la partie », `soloGame.startGame`, émeraude) | présent | présent | présent |

Les trois interrupteurs persistent pour la session (état React `labAids`), pas dans le registre des préférences.

### 4.4 Bot contre bot (simulation, `botVsBot`)

| Contrôle | Téléphone | Tél. paysage | Desktop |
|---|---|---|---|
| Par camp (Rouge/Noir) : moteur — `Select simulation-engine-{red,black}` (Fairy-Stockfish HCE/NNUE, `LOCAL_ENGINE_NAMES`) ; copier — `simulation-copy-{red,black}` ; divulgation « Réglages avancés » (`<details><summary>`) contenant six champs numériques bornés : `simulation-{red,black}-{nodes,depth,movetimeMs,minMoveDelayMs,multiPv,skillLevel}` | présent (grille 2 col. ≥ 520 px) | présent | présent |
| Rythme — `Select#simulation-pace` (délai minimum commun) | présent | présent | présent |
| Cadence — `Select#simulation-cadence` (illimitée ou préréglage) | présent | présent | présent |
| Démarrer la simulation — `simulation-start` (« Lancer la simulation », émeraude) | présent | présent | présent |


---

## 5. Écran de plateau — par mode, par état, par portée

L'échiquier (`XiangqiBoard`) est commun ; chaque mode choisit quelles surfaces l'encadrent. Les portées téléphone ne montent **pas** les panneaux desktop et réciproquement ; les règles de présence viennent de `boardCommandsFor` (`src/modules/board-ui/board-commands.ts`), relayées par `useBoardCommandModel` (`src/modules/app-shell/useBoardCommandModel.ts`). La colonne « Tél. paysage » décrit le téléphone 844×390 : compartiments en colonne droite fusionnée avec le rail d'actions (§2).

Les blocs référencés ci-dessous :

- **A — Barre d'outils desktop** (`BoardToolbar`, `src/modules/board-ui/BoardToolbar.tsx`), desktop uniquement : `btn-flip-board` (seulement si `flip` proposé : analyse, bot contre bot), `btn-toggle-coordinates`, `btn-toggle-sound`, bouton thème (sans `testid`, ouvre le sélecteur d'apparence), et à droite `btn-undo-move` / `btn-restart-game` selon qu'`undo` / `restart` sont proposés.
- **B — Bandeau de relecture desktop** (`PlaybackControls`, `src/modules/board-ui/PlaybackControls.tsx`) : `btn-first-move`, `btn-prev-move`, `btn-play-pause` (monté seulement si la commande `playPause` existe : modes spectateur ou partie terminée), `btn-next-move`, `btn-last-move` ; `select-playback-speed` (« Rapide / Normale / Lente / Analyse ») seulement si la lecture/pause est proposée **et** le mode n'est pas `botVsBot` (pendant la simulation, lecture/pause pilote la partie elle-même).
- **C — Liste des coups** (`MoveHistoryTable`, desktop colonne droite §5.0-D et onglet `moves` de la feuille §7.5) : bouton position initiale `move-history-start-pos`, cellules `move-red-{n}` / `move-black-{n}` (clic = sauter au demi-coup), barre d'annotation `annotation-toolbar` quand `currentPly > 0` : `btn-glyph-best` (`!`), `btn-glyph-inaccuracy` (`?!`), `btn-glyph-mistake` (`?`), `btn-glyph-blunder` (`??`), `btn-glyph-brilliant` (`!!`), `btn-glyph-clear` (✕). L'en-tête de section porte `btn-start-game-review-table` (« Revue », seulement si `totalPlies > 0`).
- **D — Évaluation** : `EvaluationBar` (barre verticale à côté du plateau, aide `evaluationBar` ; aucun bouton ; masquée sous 360 px et en paysage ≤ 560 px) ; `EvaluationGraph` (graphique chronologique cliquable, aide `evaluationGraph` ; clic = sauter au demi-coup) ; `CompactEvalStrip` (téléphone uniquement, aide `engineBanner`, de facto le mode analyse ; boutons `btn-mobile-eval-details` → feuille onglet Analyse, `btn-mobile-engine-settings` → Réglages généraux).
- **E — Barre d'action mobile** (`MobileBoardActionBar`, composite ; groupes par mode dans `mobile-playback-simulation-actions.tsx` / `mobile-match-state-actions.tsx` (type partagé dans `mobile-buttons-props.ts`)) : barre fixe en bas (portrait, `layout="bar"`), colonne droite fusionnée (paysage, `layout="rail"`, grille `grid-cols-2`, `grid-cols-3` en analyse) ; cibles ≥ 44 px.
- **E bis — Bandeau de coups mobile** (`MobileMoveStrip`) : portrait uniquement, au-dessus de la barre d'action — bouton liste `mobile-move-strip-list` (ouvre la feuille sur l'onglet `moves`), piste défilante `mobile-move-strip-track` (jetons de coups, `aria-current="step"` sur le ply courant, sans `testid`), `mobile-move-strip-start` (position initiale), `mobile-move-strip-last` (uniquement si hors dernier coup ; sinon absent). Hauteur fixe 44 px.
- **F — Feuille mobile** (`MobileBoardSheet`, §7.5) : onglets conditionnés au mode et aux aides ; boutons listés par onglet en §7.5.
- **G — Bandeau de revue** (`GameReviewBanner`) : desktop (analyse uniquement, revue visible) ou bloc dans l'onglet `moves` ; boutons « Bilan complet » (titre `ui.review.fullSummaryTitle`, ouvre `GameReviewModal`), fermer (✕, conditionnel à `onDismiss`), coup précédent / suivant, « Prochaine erreur » (seulement si `review.criticalMoments.length > 0`) ; aucun `testid`.
- **H — Plaque moteur** : desktop, analyse uniquement (`EngineBanner.tsx`, détaillée) : réglages moteur (bouton engrenage, `title` « Configurer le moteur », sans `testid`) ouvrant `GeneralSettingsDialog` ; en dehors de l'analyse, rien.

Légende des colonnes : **Présent** = monté ; **dés. (…)** = monté mais grisé dans l'état décrit ; **absent** = jamais monté sur cette portée.

### 5.1 Analyse (`analysis`) — pas de joueur, pas d'horloge

Statut de partie : `idle` (l'analyse n'a pas de cycle « terminé »). État de fait : partie chargée (`totalPlies > 0`) ou vide (boutons de navigation grisés sauf `next`/`last` selon la position). La **revue de partie** (game review) est l'état de fin le plus proche — voir le bandeau G et §7.2/§7.4.

| Contrôle | Téléphone | Tél. paysage | Desktop |
|---|---|---|---|
| Barre A (plateau) | absent | absent | présent : `btn-flip-board`, `btn-toggle-coordinates`, `btn-toggle-sound`, thème ; **sans** `btn-undo-move` / `btn-restart-game` |
| Bandeau B | absent | absent | présent : `btn-first/prev/play-pause/next/last-move` ; `select-playback-speed` présent (conduite lent/rapide) |
| Coups C (+ annotation) | dans feuille | dans feuille | colonne droite : présent (dont `btn-start-game-review-table` si `totalPlies > 0`) |
| Évaluation D | `CompactEvalStrip` présent : `btn-mobile-eval-details`, `btn-mobile-engine-settings` ; `EvaluationBar` / `EvaluationGraph` selon aides | rail : `CompactEvalStrip` présent (si `engineBanner`) ; `EvaluationGraph` selon aides ; `EvaluationBar` masquée par CSS | `EngineBanner` présent si « Bandeau d'analyse » activé dans les réglages (défaut : activable seulement desktop analyse) ; `EvaluationBar` / `EvaluationGraph` selon aides |
| Barre d'action E | présent : `btn-first-move`, `btn-prev-move`, `btn-play-pause` (dés. si 0 coup), `btn-next-move`, `btn-last-move`, bouton coups `btn-mobile-sheet-moves` (icône + badge `mobile-moves-count`) | rail présent (grille 3×2), mêmes six boutons | absent |
| Feuille F | onglets `moves` + `analysis` (si graphique actif) + `options` ; `aids` absent ; boutons de l'onglet `moves` : revue, `btn-sheet-download-pgn`, `btn-sheet-open-database`, `btn-sheet-open-import`, `select-playback-speed` (mode analyse) ; onglet `options` : `mobile-open-general-settings`, interrupteur son `btn-toggle-sound`, **retourner le plateau `btn-sheet-flip-board`** | identique | absent |
| En-tête mobile §3.3 | `btn-flip-board` présent (mode spectateur), `btn-mobile-sheet-options`, `btn-mobile-menu` | identique | absent (sidebar) |
| Revue (bandeau G / `GameReviewModal`) | disponible, onglet `moves` + §7.2/§7.4 | identique | disponible, colonne droite + `GameReviewModal` |
| Contexte PGN §3.4 | dans la feuille (`!isSoloOrLab`) | identique | `GameContextBar` présent |
| « Abandon », « Nulle », « Annuler », « Rejouer » | absents (jamais en analyse) | absents | absents |
| Retourner le plateau | présent (en-tête, feuille, barre A si desktop) | présent | présent |

État « partie terminée » : **sans objet** — l'analyse ne produit pas de résultat ; la fenêtre `GameOverModal` ne s'ouvre pas ici. La revue se termine par « Analyse libre » ou « Rejouer » dans `GameReviewModal` (§7.4).

### 5.2 Contre l'ordinateur (`humanVsBot`) — la partie

Écran `board` après `setup` (§4.1). Statut `playing` (**en cours**) ou `ended` (**terminé**). Mode solo (`isSoloMode`) : les aides moteur sont masquées (fair play), pas de `GameContextBar` desktop.

| Contrôle | Téléphone | Tél. paysage | Desktop |
|---|---|---|---|
| **En cours** — barre A | absent | absent | présent : `btn-toggle-coordinates`, `btn-toggle-sound`, thème, **`btn-undo-move`** (dés. si reprise impossible), **sans** restart, **sans** flip |
| **En cours** — bandeau B | absent | absent | présent, **sans** `btn-play-pause` ni sélecteur de vitesse (partie humaine : pas de relecture pendant que l'horloge tourne) |
| **En cours** — panneau solo (`SoloGamePanel`) | absent (remplacé par barre d'action) | absent | colonne droite présent : `solo-download-pgn-btn` (dés. si 0 coup), **`solo-claim-draw-60-btn`** (si nulle 60 coups revendiquable), **`solo-resign-btn`** (dés. si aucun coup joué / bot en train de réfléchir), **`solo-draw-btn`** (dés. dans les mêmes cas), **`solo-start-btn`** (« Nouvelle partie » → écran de configuration) |
| **En cours** — barre d'action E | présent (barre, six actions) : `btn-undo-move` (si proposé), `btn-humanVsBot-pause` (icône Pause inchangée pendant la pause, barre inerte sous le dialogue de pause), `btn-humanVsBot-quit`, action nulle — `solo-claim-draw-60-btn` (si revendiquable, bouton émeraude) sinon `solo-draw-btn` (dés. si indisponible), `solo-resign-btn` (danger, dés. si indisponible), `btn-mobile-sheet-options` ; **sans** aides, **sans** lecture/pause, **sans** bouton Coups en portrait (couvert par le bandeau C) | rail présent (grille 2 col.), mêmes actions + Coups pleine largeur | absent |
| **En cours** — dialogue de pause | présent si partie `humanVsBot` en pause, dialogue plein écran (en-tête couvert, contenu inerte) : mobile = feuille basse `BottomSheetDialog`, desktop = modale centrée ; `btn-pause-resume` (primaire), `btn-pause-settings`, `btn-pause-quit` (dés. + motif si difficulté `custom`) ; tap sur le fond et Échap ne reprennent pas la partie | identique | présent si pause conservée après élargissement (colonne latérale inerte aussi) |
| **En cours** — feuille F | onglets `moves` + `options` ; onglet `moves` : revue + `btn-sheet-download-pgn` (si `totalPlies > 0`), **sans** `btn-sheet-open-database` / `btn-sheet-open-import` / `select-playback-speed` ; nulle de secours `solo-draw-btn` (si nulle 60 coups revendiquable) ; coups C ; onglet `options` : **`solo-start-btn`** (« Nouvelle partie »), `mobile-open-general-settings`, `btn-toggle-sound`, **sans** `btn-sheet-flip-board` | identique | absente |
| **En cours** — coups C + annotation | feuille | feuille | colonne droite présent |
| **En cours** — aides (D) | toutes masquées | toutes masquées | toutes masquées |
| **Terminé** — barre A | absent | absent | présent : `btn-restart-game` (« Recommencer », `ui.common.restart`), coordonnées/son/thème ; **sans** undo |
| **Terminé** — bandeau B | absent | absent | présent **avec** `btn-play-pause` (dés. si 0 coup) + `select-playback-speed` |
| **Terminé** — panneau solo | absent | absent | bannière « Partie terminée » : bouton **« Lancer la revue / Analyser »** (sans `testid`, `ui.soloGame.startReview`), `Download` (PGN, « Télécharger PGN »), bouton « Nouvelle partie » (sans `testid`, `soloGame.restart`, → configuration) ; boutons Abandon/Nulle désactivés ; `solo-claim-draw-60-btn` absent |
| **Terminé** — barre d'action E | présent (barre) : `btn-restart-game` (primaire, « Rejouer »), `solo-start-btn` (« Réglages » → configuration), `btn-mobile-review` (« Revue », dés. si 0 coup ou revue en cours), `btn-mobile-sheet-moves` | rail présent, mêmes quatre boutons (grille 2×2) | absent |
| **Terminé** — feuille F | onglets `moves` + `options` ; onglet `moves` : revue + `btn-sheet-download-pgn`, **avec** `select-playback-speed` (partie terminée) ; onglet `options` : `mobile-open-general-settings`, `btn-toggle-sound` ; pas de `solo-start-btn` d'onglet (réservé à « en cours ») | identique | absente |
| **Terminé** — revue | `btn-mobile-review` / `btn-start-game-review-table` / bannière G → `GameReviewModal` | identique | bannière panneau / `btn-start-game-review-table` / `GameReviewBanner` (G) → `GameReviewModal` |
| Fenêtres | `GameOverModal` à la fin (§7.1), `ResignConfirmModal` (§7.2) | identique | identique |

> Sur le panneau solo desktop, `solo-resign-btn`, `solo-draw-btn` et `solo-claim-draw-60-btn` partagent la même condition de désactivation : aucun coup joué, bot en train de réfléchir, ou partie terminée (`gameInProgress === false`). L'offre de nulle exige en outre `matchStatus === 'playing'` et `totalPlies > 0` ; la nulle des 60 coups dépend de `canClaim60MovesDraw` (voir §6). Sur la barre d'action mobile, l'activation vient de la liste de commandes (`boardCommandsFor`) : mêmes effets, testids `solo-resign-btn` / `solo-draw-btn` / `solo-claim-draw-60-btn` réutilisés.


### 5.3 Partie locale à deux (`humanVsHumanLocal`)

Écran `board` après `setup` (§4.2). Statut `playing` (**en cours**) ou `ended` (**terminé**). Ce mode n'est pas solo : la barre d'évaluation de contexte PGN desktop s'affiche, et la nulle par offre est possible dès `playing` (même à 0 coup). Aucun bot : ni `SoloGamePanel`, ni aides moteur.

| Contrôle | Téléphone | Tél. paysage | Desktop |
|---|---|---|---|
| **En cours** — barre A | absent | absent | présent : `btn-toggle-coordinates`, `btn-toggle-sound`, thème, `btn-undo-move` ; **sans** restart, **sans** flip |
| **En cours** — bandeau B | absent | absent | présent, **sans** lecture/pause ni vitesse |
| **En cours** — panneau local (`HumanVsHumanLocalPanel`) | absent | absent | colonne droite présent : `human-vs-human-local-download-pgn-btn` (dés. à 0 coup), carte de trait (non interactive), **`human-vs-human-local-claim-draw-60-btn`** (si revendiquable), bouton **Abandonner** (sans `testid`, dés. si terminé), bouton **Proposer la nulle** (sans `testid`, dés. si terminé) |
| **En cours** — barre d'action E | présent (barre) : `btn-undo-move` (si proposé), nulle — `human-vs-human-local-claim-draw-60-btn` (si revendiquable) sinon `btn-local-draw` (dés. si indisponible), `btn-local-resign` (danger, dés. si indisponible), `btn-mobile-sheet-moves` ; **sans** lecture/pause, **sans** aides | rail présent (grille 2 col.), mêmes boutons | absent |
| **En cours** — feuille F | onglets `moves` + `options` ; onglet `moves` : revue + `btn-sheet-download-pgn` (si `totalPlies > 0`), **bouton « Nouvelle partie » `human-vs-human-local-reconfigure-btn`** (raccourci de remise à plat, local + en cours uniquement), nulle de secours `btn-local-draw` (si nulle 60 coups revendiquable) ; coups C ; onglet `options` : `mobile-open-general-settings`, `btn-toggle-sound` ; **sans** `solo-start-btn`, **sans** retourner le plateau | identique | absente |
| **En cours** — coups C + annotation | feuille | feuille | colonne droite présent |
| **En cours** — aides (D) | masquées (fair play) | masquées | masquées |
| **En cours** — contexte PGN §3.4 | feuille (`!isSoloOrLab`) | identique | `GameContextBar` présent |
| **Terminé** — barre A | absent | absent | présent : `btn-restart-game` (« Recommencer », même cadence), coordonnées/son/thème ; **sans** undo |
| **Terminé** — bandeau B | absent | absent | présent **avec** `btn-play-pause` (dés. si 0 coup) + `select-playback-speed` |
| **Terminé** — panneau local | absent | absent | bannière de fin : bouton **« Nouvelle partie » `human-vs-human-local-reconfigure-btn`** (→ configuration) ; Abandon/Nulle désactivés |
| **Terminé** — barre d'action E | présent (barre) : `btn-restart-game` (primaire, « Rejouer »), **`human-vs-human-local-reconfigure-btn`** (libellé « Réglages », `ui.board.shortSetup`, titre « Nouvelle partie » → configuration), `btn-mobile-review` (« Revue de partie », dés. si 0 coup ou revue en cours), `btn-mobile-sheet-moves` | rail présent, mêmes quatre boutons | absent |
| **Terminé** — feuille F | onglets `moves` + `options` ; onglet `moves` : revue + `btn-sheet-download-pgn` + `select-playback-speed` (terminé) ; onglet `options` : réglages + son ; pas de raccourci de remise à plat ni de nulle de secours | identique | absente |
| **Terminé** — revue | `btn-mobile-review` / `btn-start-game-review-table` / bandeau G → `GameReviewModal` | identique | `btn-start-game-review-table` / bandeau G → `GameReviewModal` |
| Fenêtres | `ResignConfirmModal` (§7.2) ; `GameOverModal` si un résultat est produit | identique | identique |

### 5.4 Bot contre bot (simulation, `botVsBot`) — spectateur

Écran `board` après `setup` (§4.4). Statut `playing` (simulation **en cours**) ou `ended` (simulation **terminée**). Personne ne joue : lecture/pause pilote la simulation, le plateau est retournable, les aides spectateur y sont visibles (barre d'évaluation, flèche du meilleur coup, graphique), le bandeau détaillé non (réservé à l'analyse desktop).

| Contrôle | Téléphone | Tél. paysage | Desktop |
|---|---|---|---|
| **En cours** — barre A | absent | absent | présent : `btn-flip-board`, `btn-toggle-coordinates`, `btn-toggle-sound`, thème, **`btn-restart-game`** (simulation) ; **sans** undo |
| **En cours** — bandeau B | absent | absent | présent : `btn-first/prev/play-pause/next/last-move` (`btn-play-pause` toujours monté, actif) ; **sans** `select-playback-speed` (lecture/pause pilote la simulation) |
| **En cours** — panneaux | absents (ni solo ni local ni labo) | absents | absents ; colonne droite : coups C + graphique D |
| **En cours** — barre d'action E | présent (barre) : `btn-play-pause` (émeraude « Jouer » / ambre « Pause »), **`btn-restart-game`** (« Relancer » → nouvelle simulation), `btn-prev-move`, `btn-next-move`, `btn-mobile-sheet-moves` ; **sans** coups de partie humaine, **sans** premier/dernier | rail présent (grille 2 col.), mêmes cinq boutons | absent |
| **En cours** — feuille F | onglets `moves` + `analysis` (si graphique actif) + `options` ; onglet `moves` : revue + `btn-sheet-download-pgn` (si `totalPlies > 0`), **sans** vitesse (en simulation), **sans** base/import ; coups C ; onglet `options` : réglages + son + **`btn-sheet-flip-board`** | identique | absente |
| **En cours** — aides (D) | `EvaluationBar` / `EvaluationGraph` (spectateur) ; **sans** `CompactEvalStrip` (bandeau réservé analyse) ; graphique dans la feuille | identique (barre masquée par CSS) | `EvaluationBar` / `EvaluationGraph` présents (aides spectateur) ; **sans** `EngineBanner` |
| **En cours** — contexte PGN §3.4 | feuille | identique | `GameContextBar` présent |
| **Terminé** — barre A | absent | absent | présent : `btn-flip-board`, `btn-restart-game`, coordonnées/son/thème |
| **Terminé** — bandeau B | absent | absent | présent : `btn-first/prev/play-pause/next/last-move` (relecture des coups) ; **sans** `select-playback-speed` (exclu dans `botVsBot` quel que soit l'état) |
| **Terminé** — barre d'action E | présent (barre) : identique à « en cours » — `btn-play-pause`, `btn-restart-game` (« Relancer »), `btn-prev-move`, `btn-next-move`, `btn-mobile-sheet-moves` (dans le code, la branche `botVsBot` précède la branche « terminé ») | rail présent, mêmes cinq boutons | absent |
| **Terminé** — feuille F | onglets `moves` + `analysis` + `options` ; onglet `moves` : revue + `btn-sheet-download-pgn` + **`select-playback-speed`** (terminé) ; onglet `options` : réglages + son + `btn-sheet-flip-board` | identique | absente |
| **Terminé** — revue | `btn-mobile-review` / `btn-start-game-review-table` / bandeau G | identique | `btn-start-game-review-table` / bandeau G → `GameReviewModal` |
| Fenêtres | `GameOverModal` à la fin de la simulation si un résultat est produit (§7.1) ; pas de `ResignConfirmModal` | identique | identique |

### 5.5 Laboratoire (`lab`) — joueur humain contre bot personnalisé, avec aides

Écran `board` après `setup` (§4.3). Statut `playing` (**en cours**) ou `ended` (**terminé**). Mode solo : aides moteur à la main du joueur (interrupteurs persistants pour la session), jamais le bandeau d'analyse détaillé (réservé à l'analyse desktop). La **revue** est proposée partout sauf dans le bouton « Revue » de la barre d'action mobile en fin de partie (la place y est prise par le bouton « Aides ») ; le panneau desktop, l'en-tête de la liste des coups et la feuille `moves` gardent leur accès à la revue même ici.

| Contrôle | Téléphone | Tél. paysage | Desktop |
|---|---|---|---|
| **En cours** — barre A | absent | absent | présent : `btn-toggle-coordinates`, `btn-toggle-sound`, thème, `btn-undo-move` ; **sans** restart, **sans** flip |
| **En cours** — bandeau B | absent | absent | présent, **sans** lecture/pause ni vitesse |
| **En cours** — panneau solo (`SoloGamePanel`, adversaire = bot personnalisé) | absent | absent | présent, comme §5.2 (téléchargement PGN, `solo-claim-draw-60-btn`, `solo-resign-btn`, `solo-draw-btn`, `solo-start-btn`) |
| **En cours** — panneau labo (`LabAnalysisPanel`) | absent | absent | colonne droite présent : `lab-analysis-settings-btn` (« Régler l'analyse » → `GeneralSettingsDialog` §7.6), interrupteurs `lab-aid-{evaluationBar,bestMoveArrow,evaluationGraph}` (le bandeau `engineBanner` n'y figure pas) |
| **En cours** — barre d'action E | présent (barre) : `btn-undo-move` (si proposé), **`btn-mobile-sheet-aids`** (bouton « Aides » avec badge `mobile-lab-aids-count`, surbrillance violette si aides actives), nulle — `solo-claim-draw-60-btn` sinon `solo-draw-btn`, `solo-resign-btn`, `btn-mobile-sheet-moves` ; **sans** lecture/pause | rail présent (grille 2 col.), mêmes boutons | absent |
| **En cours** — feuille F | onglets `moves` + `aids` + `options` (+ `analysis` si graphique actif) ; onglet `aids` : `LabAnalysisPanel` (réglages + interrupteurs) ; onglet `moves` : revue (si `totalPlies > 0`) + `btn-sheet-download-pgn`, nulle de secours `solo-draw-btn` (si revendiquable) ; coups C ; onglet `options` : **`solo-start-btn`** (« Nouvelle partie »), réglages + son, **sans** flip | identique | absente |
| **En cours** — aides (D) | `EvaluationBar` / `EvaluationGraph` / flèche meilleur coup selon interrupteurs (barre masquée par CSS ≤ 560 px/≤ 359 px ; graphique dans la feuille) | identiques (barre masquée par CSS) | idem selon interrupteurs ; **sans** `EngineBanner` |
| **En cours** — coups C + annotation | feuille | feuille | colonne droite présent |
| **Terminé** — barre A | absent | absent | présent : `btn-restart-game` (« Recommencer », `ui.common.restart`), coordonnées/son/thème ; **sans** undo |
| **Terminé** — bandeau B | absent | absent | présent **avec** `btn-play-pause` (dés. si 0 coup) + `select-playback-speed` |
| **Terminé** — panneau solo | absent | absent | comme §5.2 : bannière « Partie terminée » avec bouton de revue (sans `testid`), PGN, recommencer ; boutons Abandon/Nulle désactivés |
| **Terminé** — panneau labo | absent | absent | présent : `lab-analysis-settings-btn` + interrupteurs toujours disponibles |
| **Terminé** — barre d'action E | présent (barre) : `btn-restart-game` (primaire, « Rejouer »), `solo-start-btn` (« Réglages » → configuration), **`btn-mobile-sheet-aids`** (« Aides », à la place du bouton Revue), `btn-mobile-sheet-moves` ; **pas** de `btn-mobile-review` | rail présent, mêmes quatre boutons | absent |
| **Terminé** — feuille F | onglets `moves` + `aids` + `options` (+ `analysis` selon aides) ; onglet `moves` : revue + PGN + `select-playback-speed` ; les interrupteurs d'aides restent actifs dans `aids` | identique | absente |
| **Terminé** — revue | via `btn-start-game-review-table` (en-tête de la liste), bouton de revue de l'onglet `moves`, ou bannière G — **pas** via la barre d'action | identique | via panneau solo (bannière), en-tête de liste, bandeau G → `GameReviewModal` |
| Fenêtres | `GameOverModal` (§7.1), `ResignConfirmModal` (§7.2) | identique | identique |

> Pourquoi la revue disparaît seulement de la barre mobile en labo : `boardCommandsFor` n'ajoute la commande `review` que si le mode n'est pas `lab` (la place est prise par `aids`). Les autres accès à la revue ne sont pas conditionnés au mode (§6).


---

## 6. Matrice des commandes du plateau (dérivée de `boardCommandsFor`)

Propriétaire de ces règles : `boardCommandsFor` (`src/modules/board-ui/board-commands.ts`), consommé par les trois surfaces (barre A / bandeau B / barre E) au travers de `useBoardCommandModel`. La matrice ci-dessous est une **photo datée** de ce que la liste propose (`●` proposée) ou non (`—` absente), pour `MatchStatus.playing` et `MatchStatus.ended`. L'activation (`enabled`) dépend des données de la partie, jamais du viewport.

### 6.1 En cours (`playing` ; analyse traitée avec `idle`)

| Commande | Analyse | `humanVsBot` | Locale | `botVsBot` | `lab` |
|---|---|---|---|---|---|
| `first` / `prev` / `next` / `last` | ● | ● | ● | ● | ● |
| `playPause` | ● | — | — | ● | — |
| `pause` | — | ● | — | — | — |
| `leave` | — | ● | — | — | — |
| `undo` | — | ● | ● | — | ● |
| `draw` (offre) | — | ● | ● | — | ● |
| `claimDraw` (60 coups) | — | ● | ● | — | ● |
| `resign` | — | ● | ● | — | ● |
| `restart` | — | — | — | ● | — |
| `reconfigure` | — | — | — | — | — |
| `review` | — | — | — | — | — |
| `aids` | — | — | — | — | ● |
| `flip` | ● | — | — | ● | — |

Pendant la pause `humanVsBot`, `undo`, `draw`, `claimDraw`, `resign`, `leave` et `reconfigure` sont désactivées ; seul le bouton Quitter du dialogue de pause reste actif.

### 6.2 Terminé (`ended`)

| Commande | Analyse¹ | `humanVsBot` | Locale | `botVsBot` | `lab` |
|---|---|---|---|---|---|
| `first` / `prev` / `next` / `last` | — | ● | ● | ● | ● |
| `playPause` | — | ● | ● | ● | ● |
| `undo` · `draw` · `claimDraw` · `resign` | — | — | — | — | — |
| `restart` | — | ● | ● | ● | ● |
| `reconfigure` | — | ● | ● | ● | ● |
| `review` | — | ● | ● | ● | — |
| `aids` | — | — | — | — | ● |
| `flip` | — | — | — | ● | — |

¹ L'analyse ne produit jamais d'état `ended` : la colonne n'a pas de sens.

Conditions d'activation (toutes portées confondues) :

- `first` / `prev` : `currentPly > 0`. `next` / `last` : `currentPly < totalPlies`.
- `playPause` : `mode === 'botVsBot'` **ou** `totalPlies > 0`.
- `undo` (parties humaines en cours) : `currentPly > 0`, `currentPly === totalPlies`, pas de reprise en attente (`resumePly`), bot au repos (`!isBotThinking`), partie non terminée.
- `draw` (offre) : partie en cours, et (`totalPlies > 0` **ou** locale), bot au repos.
- `claimDraw` : règle 自然限着 (« limitation naturelle ») — 60 coups sans prise ; exposition par `canClaim60MovesDraw`.
- `resign` : règle du contrôleur (`canResign`).
- `restart` : `mode === 'botVsBot'` ou partie terminée ; en `botVsBot`, « Rejouer » relance la simulation (`startBotVsBotGame`), sinon `handleRestart` reprend la même configuration.
- `reconfigure` : partie terminée — retour à l'écran de configuration (`requestReconfigure`).
- `review` : partie terminée et mode ≠ `lab` ; désactivée si `totalPlies === 0` ou si la revue charge (`isReviewLoading`).
- `aids` : `lab` uniquement.
- `flip` : modes spectateur (`analysis`, `botVsBot`) — jamais en partie humaine.

Différences **de rendu** entre portées (jamais de règles différentes) : la colonne droite desktop (A+B) répartit les commandes sur deux bandes ; le téléphone paysage fusionne la barre d'action et la barre d'évaluation compacte en colonne droite ; le téléphone portrait l'empile en bas avec le strip de coups au-dessus (§5, §2).

---

## 7. Fenêtres et boîtes de dialogue — tous modes, toutes portées

Montées à la demande (`lazy`, `AppSharedModals` / `MatchResultModals`) sur les trois écrans (`home`, `setup`, `board`). « Responsive » = `align="responsive"` : collée en bas en plein écran sur téléphone, centrée `sm:` et au-delà.

### 7.1 `GameOverModal` (fin de partie) — `game-over-modal`

S'ouvre quand `gameResult` est produit (solo, locale, simulation). Boutons : fermer `game-over-close-btn` (✕) ; action primaire **« Game Review et mode Analyse »** (sans `testid` ; libellé `ui.gameOver.reviewTitle` ; lance la revue de jeu via `onStartGameReview` si disponible, sinon `resetModeState`) ; secondaires « Télécharger PGN » (sans `testid`, `ui.common.downloadPgn`) et **« Rejouer »** (sans `testid`, `ui.common.replay` ; `isSolo` → même configuration solo via `startSoloGame`, locale → `startHumanVsHumanLocalGame`, simulation → `startBotVsBotGame`). Statistiques (résultat, raison `gameOver.reasons.*`, coups) non interactives.

### 7.2 `ResignConfirmModal` (abandon) — `resign-confirm-modal`, responsive

Partagée par les trois surfaces d'abandon (panneau desktop, barre d'action mobile, panneau local). Boutons : `resign-confirm-close-btn` (✕, « Continuer la partie »), `resign-confirm-cancel-btn` (« Continuer la partie »), `resign-confirm-btn` (« Abandonner », rose). L'horloge tourne pendant la question ; le titre visible est `resign-confirm-title`.

### 7.3 `InterruptGameModal` (interruption) — `interrupt-game-modal`, responsive

S'ouvre quand un changement de mode ou un retour accueil couperait une partie **en cours** (sidebar, `sidebar-go-home`, accueil → carte de mode, etc.). Boutons : `interrupt-game-close-btn` (✕), `interrupt-game-cancel-btn` (« Continuer la partie »), `interrupt-game-confirm-btn` (« Interrompre et changer », ambre). Carte de transition `interrupt-game-target-badge` (non interactive, mode courant → cible). Le texte descriptif dépend du contexte : `humanVsBotSave === 'save'` (« sera sauvegardée sur cet appareil », `interruptModal.suspendHumanVsBot`), `replace` (« remplacera la partie sauvegardée contre ce bot », `replaceSuspendedHumanVsBot`), `failed` (panneau d'erreur de sauvegarde, `suspendHumanVsBotError`), ou `draftingHumanVsBot` (brouillon `humanVsBot` en préparation, `prepareHumanVsBot`) ; sinon description générique `interruptModal.description`. La fermeture par ✕ et le bouton « Continuer la partie » appellent la même résolution (`cancelPendingModeChange`) ; « Interrompre et changer » appelle `confirmMatchTransition`.

### 7.4 `GameReviewModal` (résumé de revue) — `role="dialog"`, sans `testid`

Boutons : fermer (✕, sans `testid`) ; **« Examiner la première erreur »** (sans `testid`, `ui.review.firstMistake`, seulement s'il existe une gaffe/erreur ; ferme le dialogue et fait `onSelectPly` sur le coup) ; **« Passer en mode Analyse libre »** (sans `testid`, `ui.review.freeAnalysis`, affiche le bandeau de revue) ; **« Rejouer une partie »** (sans `testid`, `ui.review.replayGame` → `startSoloGame` sur la configuration courante) ; **« Télécharger PGN »** (sans `testid`, `ui.review.downloadPgn`).

### 7.5 Feuille mobile « Panneau de partie » (`MobileBoardSheet`) — `mobile-board-sheet`

Onglets (`role="tab"`), montés selon mode/aides ; le contenu défile en interne (`max-h 78dvh`, `overscroll-contain`).

| Onglet | `testid` | Monté quand | Contenu actionnable |
|---|---|---|---|
| Coups | `mobile-sheet-tab-moves` | toujours | revue (`btn-start-game-review-table`, dés. si `isReviewLoading`), `btn-sheet-download-pgn`, base `btn-sheet-open-database` / import `btn-sheet-open-import` (analyse seulement), vitesse `select-playback-speed` (analyse ou partie terminée), nulle de secours `solo-draw-btn` / `btn-local-draw` (partie interactive en cours + nulle 60 coups revendiquable), « Nouvelle partie » `human-vs-human-local-reconfigure-btn` (locale en cours), liste C + annotation |
| Analyse | `mobile-sheet-tab-analysis` | `aids.evaluationGraph` | `EvaluationGraph` (clic = saut au ply) |
| Aides | `mobile-sheet-tab-aids` | mode `lab` | `LabAnalysisPanel` : `lab-analysis-settings-btn`, interrupteurs `lab-aid-*` |
| Affichage | `mobile-sheet-tab-options` | toujours | `solo-start-btn` (« Nouvelle partie », solo/labo en cours), **Réglages généraux** `mobile-open-general-settings`, interrupteur son `btn-toggle-sound` (`role="switch"`), retourner le plateau `btn-sheet-flip-board` + côté courant (spectateur seulement) |

En-tête de la feuille : compteur `ply/total` (non interactif) et `btn-close-mobile-sheet` (✕). Le bouton d'action de la barre mobile ouvre l'onglet visé (`moves`, `analysis`, `aids`, `options`). Escape / tap sur le fond ferment ; geste de sortie non implémenté.

### 7.6 `GeneralSettingsDialog` (réglages généraux) — `general-settings-dialog`, responsive

Ouverte depuis la sidebar, la feuille (`options`), le strip d'évaluation (`btn-mobile-engine-settings` / bandeau H) ou l'accueil (« Paramètres »). Contenu : `LanguageSelector`, `DarkModeToggle` (libellé inclus), **Apparence du plateau** `settings-appearance` (ouvre `ThemeSelector`), interrupteur coordonnées `settings-coordinates`, interrupteur son `settings-sound`, interrupteur bandeau d'analyse `settings-analysis-banner` (**analyse desktop uniquement**), **Réglages du moteur** `settings-analysis-engine` (ouvre §7.7). Fermeture par ✕ (sans `testid`) ou Escape.

### 7.7 `EngineSettingsModal` (moteur d'analyse) — `engine-settings-*`

Mode du moteur (HCE / NNUE / ChessDB / API personnalisée), profondeur, lignes (MultiPV), délai, files d'attente. Boutons : `engine-settings-reset` (réinitialiser), `engine-settings-cancel`, `engine-settings-apply` (« Enregistrer »). Un changement de mode peut afficher `EngineSwitchWaitingWindow` (`engine-switch-step` en `aria-live`, un bouton `engine-switch-close` désactivé pendant le compte à rebours puis « fermer » pour abandonner la bascule). Ouverte depuis `settings-analysis-engine`.

### 7.8 `CustomDifficultyModal` (bot personnalisé) — sans `testid` racine

Réglages du bot personnalisé du labo. Champs affichés et ajustables : `custom-candidate-lines-value`, `custom-node-limit-value`, `custom-min-move-delay-value` (valeurs), paliers et curseurs selon l'implémentation ; boutons en pied : **réinitialiser** (sans `testid`, `ui.customDifficulty.reset`), annuler (sans `testid`, `engineModal.cancelButton`) et **Enregistrer** (sans `testid`, `ui.customDifficulty.apply`). Ouverte depuis le labo uniquement (setup ou brouillon — `isCustomDifficultyModalOpen`), jamais depuis une partie en cours.

### 7.9 `LicenseModal` — `license-modal`

Texte de licence et offre source. Boutons : `license-modal-close` (✕), `download-gpl-zip` (archive GPL), `license-modal-footer-close` (« Fermer ») ; titre `license-modal-title`.

### 7.10 `ThemeSelector` (apparence) — `theme-appearance-dialog`

Monté sans déclencheur (`showTrigger={false}`) : ouvert par le bouton thème (barre A / feuille) ou `settings-appearance`. Boutons : onglets de catégorie `theme-category-{chinese,western,fantasy,personalized}`, cartes de preset `theme-preset-{id}`, bascule coordonnées `theme-toggle-coordinates` (pied) ; l'onglet personnalisé accepte couleur/traits sur le plateau et les pièces (contrôles selon le panneau actif). Fermeture par ✕ ou Escape (`ModalShell`).

### 7.11 `PgnImportModal` (bibliothèque et import) — `pgn-modal`

Deux onglets : **Bibliothèque** `tab-database` (recherche `search-game-input`, filtres `database-category-filters`, entrées `game-item-{id}`, charger `btn-load-database-game` ; 10 parties historiques) et **Importer** `tab-import` (collage de PGN ou fichier, onglet `PgnImportTab`). Fermeture `pgn-modal-close` (✕) ou Escape ; erreur d'analyse affichée dans `pgn-error-banner` (`AlertTriangle` + liste) sans fermer ; `ModalShell` piège le focus et gère Escape.

### 7.12 Ouverture depuis les portées — récapitulatif

| Fenêtre | home | setup | board (desktop) | board (tél.) |
|---|---|---|---|---|
| `PgnImportModal` | ● (« Plus ») | — | ● (sidebar) | ● (feuille onglet `moves`, analyse) |
| `GeneralSettingsDialog` | ● (« Plus ») | ● (labo via `lab-analysis-settings-btn`) | ● (sidebar / bandeau H / strip D) | ● (feuille `options` / strip D) |
| `EngineSettingsModal` | ● (via §7.6) | ● (labo via §7.6) | ● (via §7.6) | ● (via §7.6) |
| `LicenseModal` | ● (« Plus ») | — | ● (sidebar) | ● (tiroir) |
| `ThemeSelector` | ● (via §7.6) | ● (labo via §7.6) | ● (barre A / bandeau H) | ● (feuille `options` / réglages) |
| `GameOverModal` / `GameReviewModal` | — | — | ● | ● |
| `ResignConfirmModal` / `InterruptGameModal` | — | — | ● | ● |
| `CustomDifficultyModal` | — | ● (labo uniquement) | — | — |
| `CustomCadenceModal` | — | ● | — | — |

---

## 8. Hors du périmètre du shell — présents dans le code mais non montés

| Composant | Où | Pourquoi exclu de l'inventaire |
|---|---|---|
| `GameModeSelector` (`game-mode-toggle`, `game-mode-option-{mode}`) | `src/modules/game-mode/GameModeSelector.tsx` | aucun point de montage dans le shell ; vestige composite |
| `SoloGameLobby` (branche « lobby » de `SoloGamePanel`) | `src/modules/solo-game/SoloGameLobby.tsx` | `matchStatus === 'setup'` est routé vers `SetupScreen` ; la branche n'est atteignable que hors shell (tests) |
| Branche « lobby » de `HumanVsHumanLocalPanel` (`isSetup`) | `src/modules/game-mode/HumanVsHumanLocalPanel.tsx` | idem : la configuration locale passe par `SetupScreen` (§4.2) |
| Composite `GameControls` (`PlaybackControls` + `BoardToolbar`) | `src/modules/board-ui/GameControls.tsx` | compatibilité ascendante / tests ; le shell monte les deux sous-composants |
| `GameControls` → `BoardToolbar` `onToggleTheme` / `onToggleStyle` | `src/modules/board-ui/GameControls.tsx` (props du composite) | props dépréciées, inutilisées par le shell |
| `DarkModeToggle` standalone | `src/modules/board-ui/DarkModeToggle.tsx` | utilisé plein écran dans `GeneralSettingsDialog` (§7.6) ; l'accueil utilise `SegmentedControl` |

Si un de ces composants est monté un jour, il entre dans §3 ou §5 **dans le même commit** que son branchement.

---

## 9. Entretien de ce document

- **Domaine commun.** Les `testid` sont le contrat E2E (`e2e/pages/XiangqiPage.ts`, `e2e/mobile-layout.spec.ts`) : les renommer sans mettre à jour ce document casse la revue, pas seulement les tests.
- **Une seule source par fait.** Les règles d'activation vivent dans `board-commands.ts` ; ce document en donne la photo (§6) et y renvoie. La taxonomie des réglages vit dans [`settings-taxonomy.md`](./settings-taxonomy.md) ; les modes, dans [`game-modes.md`](./game-modes.md) ; le déroulé d'une partie et la règle de l'abandon, dans [`game-course.md`](./game-course.md).
- **Mise à jour obligatoire dans le même commit** que tout changement de montage, de `testid`, d'état `MatchStatus` ou de portée (`useBoardViewport.ts`, `src/index.css`) touchant un bouton ou un menu listé ici.
- **Vérification** : `bun test src/tests/docs-integrity.test.ts` (index de la charte, liens) ; les portées se vérifient avec `bun run test:e2e:mobile-chrome` et les projets E2E du desktop sur les specs `mobile-layout`, `board-shell-desktop` et `desktop-formats`.

*Photo datée : branche `arena/58ef2500-xiangqi-forge`, `c7c0461`, 2026‑12‑30.*
