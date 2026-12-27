# Plan de redesign — plateau mobile en partie contre l'ordinateur (`humanVsBot`)

**Statut :** chantier consigné le 2026-12-27, à la demande de l'utilisateur après comparaison
mesurée de la capture Forge et de la capture Xiangqi One du même soir. **Aucun lot n'est livré.**
Périmètre : l'écran `board` mobile (< `lg`) en mode `humanVsBot`, portrait d'abord ; le paysage
conserve son rail droit actuel, adapté aux nouveaux boutons sans nouveau layout. Les autres modes
(`analysis`, `botVsBot`, `lab`, `humanVsHumanLocal`) ne sont pas redesignés : ils ne changent que
là où ils partagent une surface avec `humanVsBot` (en-tête mobile, géométrie du plateau, liste de
commandes), et chaque lot le dit explicitement. Socle conservé sans re-discussion : l'architecture
`ADR-011` (`home` → `setup` sans plateau → `board` verrouillé `100dvh`, style *Xiangqi One*), le
zéro scroll de page, les tiroirs superposés et les cibles tactiles de 44 px des actions principales.
Références : [stratégie mobile](../../explanation/mobile-web-ux-remediation-strategy.md),
[liste de commandes du plateau](../../reference/board-commands.md),
[feuille de route multi-plateforme](./multi-platform-roadmap.md) (lots `W-15` à `W-18` livrés).

## 1. Constat mesuré (captures du 2026-12-27, même téléphone, Chrome Android)

Mesures au pixel sur les deux captures 1080 px de large (annexe A pour le détail) :

| | Forge | Xiangqi One |
|---|---|---|
| Plateau extérieur | 909 × 997 px (84 % de la largeur) | 970 × 1077 px (90 %) |
| Marge bord → première ligne | 105 px = **1,21 cellule** | 53 px = **0,49 cellule** |
| Grille (1re → dernière ligne) | 697 × 785 px | 863 × 970 px |
| **Cellule** | **87 px** | **108 px** (+24 %) |
| Grille / plateau | 77 % × 79 % | 89 % × 90 % |
| Coordonnées | dans le SVG, sur les 4 côtés | hors du plateau, haut et bas |
| Compartiments joueur | 2 rangées pleine largeur (identité `basis-full`, puis captures) | avatar sur deux lignes à gauche, nom en ligne 1, captures en ligne 2 |

La surface de grille de Xiangqi One est **53 % plus grande** à téléphone égal, alors que les pièces
ont la même taille relative des deux côtés (~0,9 cellule). L'écart ne vient donc ni des pièces ni
de la largeur du plateau, mais de trois postes, tous identifiés dans le code :

1. **La marge.** `src/modules/board-ui/use-board-geometry.ts` pose `DEFAULT_MARGIN = 68` pour une
   cellule de 56 (viewBox 584×640) : la grille ne commence qu'à 1,21 cellule du bord.
2. **Le cadre et les coordonnées.** `BoardGrid.tsx` dessine un double cadre (insets 12 et 18) et
   `BoardCoordinates.tsx` loge les chiffres *dans* ce SVG (`topY = 35`, `leftX = 31`, sur les
   quatre côtés) — c'est cette présence qui impose la grande marge.
3. **Les compartiments.** `CapturedPiecesCompartment.tsx` force l'identité en pleine largeur sur
   téléphone (`basis-full`) : le compartiment passe sur deux rangées, et le calibrage en hauteur
   (`useBoardStageFit`) rétrécit le plateau pour tout faire tenir.

À quoi s'ajoutent, vus sur la capture Forge, les postes que ce chantier supprime directement :
le badge « AU TRAIT » (redondant avec la pastille verte de trait), la mention « Pièces : 1 »
(redondante avec les jetons eux-mêmes), des jetons de pièces capturées de 28 px, une pastille
joueur de 14 px, et une bande de coups qui n'apparaît que ≥ 740 px de hauteur
(`hasRoomForMoveStrip` dans `MobileMoveStrip.tsx`) — absente sur la capture.

## 2. Objectifs, principes, et budget de hauteur

**Objectifs, dans l'ordre :** (1) maximiser la taille du plateau en portrait ; (2) une bande
d'historique horizontale *permanente*, visible dès le premier coup ; (3) une barre d'actions bas
à six boutons : **Annuler · Pause · Quitter · Nulle · Abandon · Paramètres**, et le bouton
paramètres supprimé en haut à droite ; (4) aligner ces surfaces sur la charte graphique
(jetons chauds de `packages/design` / `packages/ui` : `surface.card`, `border.warm`,
`brand.cinnabar`, `focus.ring`) au lieu du `slate` actuel du shell — le commentaire de
`packages/design/src/ui-tokens.ts` dit que les surfaces `slate` du shell sont « hors
périmètre, en attente d'une décision de migration » : **ce plan est cette décision**, limitée à
l'écran `board` mobile `humanVsBot`.

**Principes non négociables :** zéro scroll de page dans tous les formats (320×568, 390×844,
844×390) ; aucune pièce capturée masquée par un dépassement (le repli est le retour à la ligne
dans le compartiment, jamais le clipping) ; la pause ne change pas le statut de partie
(`MatchStatus` reste `playing`) ; Quitter ne navigue jamais sans une sauvegarde confirmée.

**Contrainte transverse — design system d'abord (ajoutée le 2026-12-27, à la demande de
l'utilisateur).** Toute surface touchée par ce chantier est construite avec les primitives React
de `@xiangqi-forge/ui` (`Button`, `IconButton`, `Badge`, `ModalShell`, `Tooltip` selon le cas)
et les jetons sémantiques de `packages/design` publiés en classes Tailwind par
`packages/ui/src/styles.css` (déjà importé par `src/index.css`) : `bg-surface-card`,
`border-border-warm`, `text-text-primary`/`text-text-secondary`, `bg-brand-cinnabar-*`,
`bg-surface-badge-warm`, `outline-focus-ring`… Aucun `slate-*`, `red-50`, `amber-*` ou hexadécimal
arbitraire nouveau dans les fichiers touchés. Exceptions assumées et bornées : les remplissages
SVG du plateau et des pièces (catalogue de thèmes `board-ui`, pas des jetons d'interface) et la
pastille verte de trait (pastille de statut, pas un composant). Si une primitive ne couvre pas le
besoin (bouton « danger » étiqueté, forme compacte de barre), on **étend la primitive dans
`packages/ui` et sa fiche dans `apps/design-system/` dans le même lot** — jamais de style ad hoc
recopié dans l'app. État relevé le 2026-12-27 : `Button` est déjà jetonisé (variantes
`primary`/`secondary`/`discreet`) ; `IconButton` et `Badge` ont encore des classes `slate`/`amber`
codées en dur dans leurs variantes — le lot `PMB-05` les tokenise. `HomeScreen` et `SetupScreen`,
déjà jetonisés, sont les modèles à suivre ; l'écran `board` mobile est le retardataire.
Correspondance cible surface → primitive/jetons :

| Surface | Primitive / jetons |
|---|---|
| Boutons de la barre (libellés) | `Button` (`secondary`/`discreet`, nouveau `danger` pour Abandon, nouvelle forme `compact`) |
| Boutons icône seule (< 360 px) | `IconButton` (`aria-label` obligatoire, cible 44 px garantie) |
| Badge d'écart matériel, pastille d'avatar | `Badge` ; avatar sur `surface.badge.warm` / `border.badge.warm` |
| Puces de la bande de coups | `Button` forme `compact`, variante `primary` quand `aria-current` |
| Surcouche « Partie en pause » | `ModalShell` (patron jetonisé des tiroirs de `HomeScreen`), `Button primary` Reprendre |
| Cartes compartiments, en-tête, `board-stage` | jetons `surface.card` / `surface.sheet` / `border.warm` / `text.*`, focus par `FOCUS_OUTLINE_CLASS` |

Critère vérifiable par lot : recherche `slate-`/`red-50`/`amber-`/`emerald-`/`#[0-9a-f]{6}` dans
les fichiers touchés = zéro occurrence nouvelle (les occurrences préexistantes hors surfaces
touchées relèvent de `PMB-05`), `design-tokens.test.ts` et les tests des primitives au vert,
fiche de charte mise à jour dans le même changement dès qu'une primitive change.

**Budget de hauteur cible (portrait, CSS px)** — valeurs de départ issues des classes actuelles,
à remesurer en `PMB-01` avant travaux :

| Poste | Aujourd'hui | Cible | Gain |
|---|---|---|---|
| En-tête mobile (`h-12`) | 48 | 48 (largeur libérée : plus de bouton réglages) | 0 |
| Compartiment adversaire | ~80–96 (identité pleine largeur, puis captures) | ~56 (avatar sur deux lignes, modèle *Xiangqi One*) | ~24–40 |
| Compartiment joueur | ~80–96 (identité pleine largeur, puis captures) | ~56 (avatar sur deux lignes, modèle *Xiangqi One*) | ~24–40 |
| Bande de coups | 0 sous 740 px ou 44 | ~36 permanente (puces de 36, cf. D3) | −36 |
| Barre d'actions | ~56 | ~56 (6 boutons, hauteur inchangée) | 0 |
| **Libéré pour le plateau** | | | **~12–44 nets** (bande déduite) |

Critère de sortie global du chantier : **cellule ≥ 38 px CSS à 390 px de large** (contre ~31,6
mesurés sur la capture : 87 px physiques ÷ DPR ≈ 2,75) et **grille ≥ 85 % du plateau**, à
390×844 comme à 320×568 (plancher déjà codé : la jauge d'évaluation se masque sous 360 px).

## 3. Maquette cible

![Maquette du plateau mobile redesigné](./mockup-plateau-mobile-humanvsbot.jpg)

*Maquette conceptuelle v2 générée le 2026-12-27 (`mockup-plateau-mobile-humanvsbot.jpg`), refaite
à la demande de l'utilisateur : avatars des deux joueurs de même taille, sur deux lignes (nom en
ligne 1, pièces capturées en ligne 2, modèle *Xiangqi One*), tous les numéros conservés sur les
quatre côtés du plateau et logo conservé dans l'en-tête. Disposition indicative — ce n'est ni une
capture ni une reproduction du thème actuel. Écarts restants, à ne pas reproduire : position de
départ en glyphes traditionnels (l'autre `styleMode` configurable, les icônes, reste la norme par
défaut) et caractères approximatifs du sous-titre du logo. En cas de conflit, la spécification du
§4 prime sur l'image.*

## 4. Spécification fonctionnelle cible (de haut en bas)

- **En-tête mobile.** Menu, **logo conservé tel quel** (cavalier, nom de marque et sous-titre),
  badge de mode : inchangés. Le bouton réglages en haut à droite
  (`btn-mobile-sheet-options`, `MobileAppHeader.tsx`, câblé dans `App.tsx`) est **supprimé** ; son
  action déménage dans la barre du bas (§4, dernier bouton). Le bouton de retournement n'existe
  déjà qu'en modes spectateurs : rien à faire.
- **Compartiments joueur, modèle *Xiangqi One* (arbitrage utilisateur du 2026-12-27).** Les deux
  compartiments ont la même structure et la même hauteur (~56 px) : à gauche, un grand avatar en
  disque (~56 px) **identique en taille pour les deux camps** (bot : icône sur `surface.badge.warm` ;
  humain : photo ou disque du camp), occupant toute la hauteur des deux lignes ; à droite, en
  **ligne 1** le nom du joueur (Elo, drapeau le cas échéant) et en **ligne 2** les pièces capturées
  par ce camp, en jetons de **20 px**. Le badge d'écart matériel (`+1,5`) ferme la ligne 2 du camp
  en avantage ; l'indicateur « le bot réfléchit » reste un icône `Cpu` en ligne 1 (nom accessible
  en lecteur d'écran). La pastille verte de trait (8 → 10 px, `animate-pulse` conservé) est portée
  par l'avatar du camp qui joue.
- **Plateau.** Marge réduite selon la variante tranchée en `PMB-01`/`PMB-03` (A : 36 unités,
  coordonnées conservées dans le SVG ; B, cible de la maquette : 28 unités, **toutes les
  coordonnées hors SVG** en HTML positionné en % — fichiers haut/bas *et* rangs gauche/droite,
  numéros **tous conservés**, exigence utilisateur confirmée le 2026-12-27). Jauge d'évaluation :
  comportement actuel conservé (masquée sous 360 px et en paysage).
- **Textes supprimés dans le compartiment du joueur.** Le badge texte « AU TRAIT » est **supprimé**
  (la pastille verte de l'avatar suffit visuellement ; l'information reste portée à
  l'accessibilité : `role="img"` + `aria-label` sur l'avatar, et texte `sr-only` « au trait » dans
  le compartiment) et la mention « Pièces : N » est **supprimée** ; seul le badge d'écart subsiste.
- **Bande d'historique permanente.** Toujours montée en portrait, **y compris à 0 coup** (puce
  « Position initiale » seule, hauteur réservée : aucun saut de layout au premier coup). Défilement
  horizontal interne, puce courante ramenée dans la vue sans jamais scroller la page (logique
  existante conservée), bouton « retour au direct » quand on consulte un coup passé (existant).
  Un bouton liste en tête de bande ouvre le tiroir « Coups » (PGN, export, base) — c'est lui qui
  remplace le bouton « Coups » supprimé de la barre du bas. Hauteur cible des puces : 36 px
  (décision D3).
- **Barre d'actions — six boutons, dans cet ordre, en partie `humanVsBot` en cours :**

  | # | Bouton | Icône | Comportement | État désactivé |
  |---|---|---|---|---|
  | 1 | Annuler | `Undo2` | annule le dernier coup (sémantique actuelle : paire humain/bot, `canUndo`) | existant |
  | 2 | Pause / Reprendre | `Pause` / `Play` | gèle horloge + bot, plateau inerte, surcouche « Partie en pause » | partie terminée ou en préparation |
  | 3 | Quitter | `LogOut` | sauvegarde l'instantané solo puis retour à l'accueil (reprise sur l'écran d'accueil, existant) | sauvegarde impossible → alerte, pas de navigation |
  | 4 | Nulle | `Handshake` | proposition de nulle, ou revendication 60 coups quand due (comportement actuel) | existant |
  | 5 | Abandon | `Flag` | abandon confirmé comme aujourd'hui, style danger de la charte | existant |
  | 6 | Paramètres | `SlidersHorizontal` | ouvre le tiroir mobile sur l'onglet options (action actuelle du bouton d'en-tête) | — |

  Sous 360 px de large, les libellés passent en icône seule (`aria-label` conservé, patron
  `compactIconOnly` déjà utilisé pour le bouton Coups de la barre actuelle). En partie terminée,
  la barre devient : Rejouer (primaire) · Revue · Réglages · Paramètres — la bande permanente
  garde l'historique accessible sans le bouton « Coups ».

- **Pause (nouvelle sémantique, mode solo uniquement).** Pendant la pause : l'horloge est gelée
  (capture/reprise `MatchClock`, primitives déjà exposées par `useGameClock`), la recherche du
  bot est annulée (`cancelPendingBot` du planificateur) et aucun coup du bot ne peut atterrir —
  un résultat tardif est jeté (jeton de génération existant) ; le plateau est inerte au pointeur
  *et* au contrôleur (garde dans le contrôleur, pas seulement visuelle) ; Annuler/Nulle/Abandon
  sont désactivés, Quitter et Paramètres restent possibles. À la reprise : l'horloge repart du
  temps restant capturé et, si c'est au bot de jouer, le planificateur est réarmé. La pause
  **n'est pas persistée** : quitter pendant la pause sauvegarde le temps capturé, et la reprise
  repart en `playing`. La pause `botVsBot` existante (simulation) ne change pas.
- **Quitter (nouvelle commande, infrastructure existante).** Réutilise `suspendCurrentSolo` +
  `saveSuspendedSoloMatch` (`useSoloSuspense.ts`, `solo-match-storage.ts`) : si un instantané
  précédent existe, confirmation de remplacement via les textes existants de
  `InterruptGameModal` (`interruptModal.replaceSuspendedSolo`) ; si la sauvegarde échoue, alerte
  et la partie continue. Le bouton « Reprendre » de l'accueil (`home-resume-solo`) est l'existant :
  aucun changement.

## 5. Lotissement

Lots ordonnés par dépendances réelles ; chaque lot doit pouvoir être revu avec ses propres tests
(Code / Tests / Validation, convention des plans existants). Aucun lot ne supprime ni ne
relâche un test préexistant : les valeurs figées (584×640, libellés) sont mises à jour avec leur
justification dans le même lot.

**Vue d'ensemble des dépendances :** `PMB-01` (mesures + décisions D1–D4) → `PMB-02`
(compartiments) → `PMB-04` (bande permanente, compensée par `PMB-02`) ; `PMB-03` (géométrie) est
indépendant de `PMB-02` mais après le choix D1 ; `PMB-05` (design system : primitives étendues et
tokenisées) avant `PMB-07` (barre) pour ne styler qu'une fois — mais la contrainte jetons du §2
s'applique **dès `PMB-02` et `PMB-04`**, qui livrent leurs surfaces déjà jetonisées ; `PMB-06`
(pause) avant `PMB-07` ; `PMB-08` clôt tout.

| Lot | Intitulé | Dépend de |
|---|---|---|
| `PMB-01` | Mesurer, décider (D1–D4), figer les critères | — |
| `PMB-02` | Compartiments avatar deux lignes : textes supprimés, avatar +, jetons − | `PMB-01` |
| `PMB-03` | Géométrie : marge 68 → 36 (A) ou 28 + coordonnées hors SVG (B) | `PMB-01` (D1) |
| `PMB-04` | Bande d'historique permanente | `PMB-02` |
| `PMB-05` | Design system : primitives étendues/tokenisées, surfaces `board` restantes migrées | `PMB-01` (consommé dès `PMB-02`) |
| `PMB-06` | Pause en partie contre l'ordinateur | `PMB-01` |
| `PMB-07` | Barre du bas à six boutons, Quitter, suppression du réglages d'en-tête | `PMB-04`, `PMB-05`, `PMB-06` |
| `PMB-08` | Validation complète, baselines, documentation, clôture | `PMB-02` → `PMB-07` |

### PMB-01 — Mesurer, décider, figer les critères

- [ ] Code — relevé « avant » par exécution : hauteurs CSS réelles des compartiments, part
  largeur/hauteur du calibrage (`useBoardStageFit` : qui lie, à 390×844 ?), cellule mesurée,
  aux formats 390×844, 360×740, 320×568, 844×390 ; consigné en annexe A de ce document.
- [ ] Décisions — **D1** géométrie : variante A (marge 36, coordonnées dans le SVG, chantier
  court) ou B (marge 28, **toutes** les coordonnées hors SVG en HTML positionné en % — fichiers
  haut/bas et rangs gauche/droite, numéros tous conservés, exigence utilisateur du 2026-12-27 ;
  chantier complet, grille 89–90 % comme la maquette) ; critère : la contrainte liante relevée
  ci-dessus. **Chaque décision est détaillée en annexe C** (contexte, explications, options avec
  avantages et inconvénients, enjeux, recommandation provisoire) ; l'arbitrage de l'utilisateur
  est requis avant les lots `PMB-03` (D1), `PMB-04` (D2, D3) et `PMB-07` (D4).
  **D2** bande en paysage : permanente aussi (colonne rail ?) ou portrait seul (écart assumé).
  **D3** hauteur des puces de la bande : 36 px (compromis lisibilité/hauteur) ou 44 px (cible
  tactile pleine, gain hauteur réduit d'autant). **D4** Quitter : confirmation seulement en
  remplacement d'instantané (recommandé, textes existants) ou jamais.
- [ ] Tests — aucun test nouveau ; vérifier que la batterie mobile actuelle est verte avant
  travaux (`mobile-move-strip`, `captured-pieces`, `board-coordinates`, `board-commands`).
- [ ] Validation — capture Playwright de référence (`bun run screenshots:generate`) archivée
  hors Git comme point de comparaison du lot `PMB-08`.

### PMB-02 — Compartiments avatar deux lignes : textes supprimés, avatar agrandi, jetons réduits

- [ ] Code — `CapturedPiecesCompartment.tsx` : suppression du badge « AU TRAIT » (`playerRow.toMove`
  en badge visible) en conservant la pastille verte et l'équivalent lecteur d'écran ; suppression
  de la branche « Pièces : N » (`ui.captured.pieceCount` retirée de `translation-ui.ts` et des
  8 dictionnaires de `packages/core/src/i18n/locales/`) ; nouvelle structure commune aux deux
  camps, modèle *Xiangqi One* : avatar en disque de ~56 px à gauche, **même taille pour le bot et
  pour l'humain**, couvrant les deux lignes (le `basis-full` mobile disparaît) ; à droite, ligne 1
  = nom (+ Elo, drapeau), ligne 2 = horloge si présente puis pièces capturées ; pastille verte
  de trait 8 → 10 px portée par l'avatar du camp qui joue. Surfaces livrées **déjà jetonisées**
  (contrainte §2) : carte en `surface.card`/`border.border-warm`, avatar sur
  `surface.badge.warm`/`border.badge.warm`, badge d'écart en primitive `Badge`, textes en
  `text-text-primary`/`text-text-secondary`, aucun `slate`/`red-50` nouveau.
- [ ] Code — `MiniPieceToken` : 28 → 20 px (SVG mis à l'échelle, `viewBox` inchangé), badge de
  compteur 15 → 12 px, espacements resserrés ; le repli à la ligne reste autorisé (jamais de
  masquage) et `useBoardStageFit` absorbe la hauteur par sa mesure existante.
- [ ] Tests — `captured-pieces.test.ts` et suites de jetons : absence des deux mentions, présence
  de la pastille de trait, tailles d'avatar identiques entre camps, tailles de jetons ; E2E mobile :
  avatars alignés sur deux lignes à 390 px.
- [ ] Validation — capture avant/après à 390×844 : compartiment ~56 px au repos comme en fin de
  partie (15 pièces capturées).

### PMB-03 — Géométrie du plateau : marge 68 → 36 (A) ou 28 + coordonnées hors SVG (B)

- [ ] Code (A) — `use-board-geometry.ts` : `DEFAULT_MARGIN` 68 → 36 (viewBox 520×576, grille
  86 %), cadre `BoardGrid.tsx` insets 12/18 → 6/11, positions `BoardCoordinates.tsx` resserrées
  (repli : rayon pièce 24 < 36, les pièces de bord gardent 12 unités d'air).
- [ ] Code (B, si D1 tranche B) — marge 28 (viewBox 504×560, grille 89 %), **toutes les
  coordonnées hors SVG** rendues en HTML autour du plateau dans `XiangqiBoard.tsx` : fichiers
  1–9 au-dessus et au-dessous, rangs 10–1 à gauche et à droite, positions en % du viewBox —
  aucun numéro supprimé (exigence utilisateur du 2026-12-27) ; le cadre devient un trait unique.
  Le bureau conserve alors soit A, soit B selon le coût mesuré — une seule géométrie par surface,
  jamais deux conversions parallèles.
- [ ] Code (les deux) — constantes à l'unisson : `BOARD_VIEWBOX_WIDTH/HEIGHT` de
  `useBoardViewport.ts`, `max-w-[584px]` de `XiangqiBoard.tsx`, `.board-frame` de `src/index.css`.
- [ ] Tests — `board-coordinates.test.ts` : valeurs attendues 584×640 remplacées par celles de la
  variante retenue *avec la justification du gain en commentaire de test* ; tests de géométrie
  (conversions aller-retour inchangées à marge nouvelle) ; E2E : plateau entier visible aux
  formats ci-dessus, cellule ≥ 38 px CSS à 390 px.
- [ ] Validation — baselines visuelles régénérées au lot `PMB-08` (groupées, pas par lot) ;
  contrôle visuel bureau : la marge réduite y est-elle acceptable aux thèmes bois ?

### PMB-04 — Bande d'historique permanente

- [ ] Code — `MobileMoveStrip.tsx` : suppression du garde-fou `hasRoomForMoveStrip` (hauteur
  ≥ 740) et du retour `null` à 0 coup ; puces en primitive `Button` forme `compact` à la hauteur
  D3 (variante `primary` quand `aria-current`, patron jetonisé du §2 — le `bg-red-700` actuel
  disparaît) ; bouton liste en tête (`IconButton`) ouvrant le tiroir « Coups » (nouvelle prop,
  câblée dans `BoardWorkspace.tsx` via `setMobileSheetTab('moves')`).
- [ ] Code — `BoardWorkspace.tsx` : la bande est montée en permanence en portrait (le calcul de
  hauteur du `board-stage` l'absorbe : elle vit dans le flux flex, hors du stage) ; en paysage
  selon D2. Ne pas dupliquer le bouton « Coups » : il disparaît de la barre au lot `PMB-07`.
- [ ] Tests — `mobile-move-strip.test.tsx` : rendu à 320×568 et à hauteur < 740, rendu à 0 coup
  avec hauteur réservée, défilement interne seul, bouton liste → tiroir ; test de rendu inchangé
  des `MoveChip` mémoire conservé.
- [ ] Validation — geste : défilement horizontal de la bande vs glisser-déposer des pièces
  (zones distinctes, aucun conflit attendu) sur appareil réel au lot `PMB-08`.

### PMB-05 — Design system : primitives étendues et tokenisées, surfaces restantes migrées

- [ ] Code — `packages/ui` d'abord : tokeniser les variantes encore codées en dur d'`IconButton`
  (`slate`/`red`/`amber`) et de `Badge` sur les jetons (`surface.card`, `border.warm`,
  `text.*`, tentes `brand.cinnabar` pour le danger avec modificateurs d'opacité aux sites
  d'appel) ; ajouter à `Button` la variante `danger` (bouton Abandon) et la forme `compact`
  (`min-h-11`, colonne icône+libellé resserrée, pour la barre du bas et les puces de la bande) ;
  tout nouveau jeton sémantique éventuel entre par `packages/design` (données + deux apparences)
  puis `packages/ui/src/styles.css`, jamais par un hexadécimal local.
- [ ] Code — migrer les surfaces `board` mobile restantes (`MobileAppHeader`, conteneur
  `board-stage` de `BoardWorkspace.tsx`, classes de base de `MobileBoardActionBar`, puce courante
  `bg-red-700` de `MobileMoveStrip`, anneau `amber` de tour des compartiments) sur les jetons et
  primitives ; le camp rouge se distingue par une bordure `brand.cinnabar` atténuée plutôt que par
  un fond rouge ; l'anneau de tour disparaît au profit de la pastille verte seule (un signal, un
  sens) ; parité clair/sombre partout, sur le patron de `HomeScreen`/`SetupScreen`.
- [ ] Code — fiches de la charte dans `apps/design-system/` mises à jour dans le même lot pour
  chaque primitive touchée (`comp-bouton` pour `danger`/`compact`, `comp-badge`, bouton icône),
  captures de la charte relues.
- [ ] Tests — `design-tokens.test.ts`, `button.test.tsx` et suites des primitives
  (`icon-button`/`badge` le cas échéant), spec `design-system.spec.ts` ; audit par recherche :
  zéro `slate-`/`red-50`/`amber-`/`emerald-`/hex arbitraire dans les fichiers des surfaces
  `board` mobile touchées (exceptions : remplissages SVG des thèmes, pastille de trait).
- [ ] Validation — captures clair/sombre de chaque surface migrée relues (contraste des pastilles,
  du badge d'écart et des puces), planche de la charte comparée au rendu réel de l'app.

### PMB-06 — Pause en partie contre l'ordinateur

- [ ] Code — modèle de commandes : `pause` et `leave` ajoutés à `BoardCommandId`
  (`board-commands.ts`, groupes `match` et `session`), émission en `humanVsBot` jouée, état
  `isSoloPaused` propagé par `useBoardCommandModel` ; le bureau ignore les deux ids tant que ses
  surfaces ne les dessinent pas (le test d'accord des surfaces doit rester vert).
- [ ] Code — contrôleur : `toggleSoloPause` dans le contrôleur de mode (nouveau hook extrait sur
  le patron de `useSimulationPauseState`) : pause = capture d'horloge + `cancelPendingBot` +
  garde « partie en pause » dans le planificateur et dans la réception des coups ; reprise =
  restauration d'horloge + réarmement du bot si son tour.
- [ ] Code — surcouche pause en primitive `ModalShell` dans `BoardWorkspace.tsx` (panneau en
  jetons `surface.sheet`/`border.border-warm`, patron des tiroirs jetonisés de `HomeScreen`) :
  titre, Reprendre en `Button primary` (focus déplacé dessus à l'ouverture), Quitter en `Button
  secondary` ; plateau inerte (`pointer-events-none` + garde contrôleur).
- [ ] Tests — unitaires : horloge gelée pendant la pause (temps restant identique après
  reprise), coup du bot résolu tardivement pendant la pause jamais appliqué, reprise rejoue le
  coup du bot ; E2E `solo-game`/`mobile-layout` : pause pendant la réflexion du bot, puis reprise.
- [ ] Validation — appareil réel : pause pendant que le bot « réfléchit » longuement (moteur
  réel), reprise propre, aucun doublon de coup.

### PMB-07 — Barre du bas à six boutons, Quitter, réglages déménagés

- [ ] Code — `MobileBoardActionBar.tsx` : branche `humanVsBot` en cours remplacée par les six
  boutons du §4 dans l'ordre Annuler · Pause · Quitter · Nulle · Abandon · Paramètres, en
  primitives du lot `PMB-05` (`Button` forme `compact` ; variantes `secondary`/`discreet`,
  `danger` pour Abandon, `primary` pour Rejouer en partie terminée) ; branche terminée adaptée
  (Rejouer · Revue · Réglages · Paramètres) ; sous 360 px, bascule en `IconButton` icône seule
  (`aria-label` obligatoire porté par la primitive) ; les modes
  `analysis`/`botVsBot`/`lab`/`humanVsHumanLocal` gardent leurs barres actuelles, avec Paramètres
  ajouté où l'en-tête le perdait (parties locales/lab).
- [ ] Code — Quitter : prop câblée `BoardWorkspace` → `App` vers la suspension existante
  (`useSoloSuspense`) ; annulation du bot en attente avant capture ; remplacement confirmé le cas
  échéant (D4) ; échec de sauvegarde = alerte et maintien sur le plateau.
- [ ] Code — `MobileAppHeader.tsx` : bouton `btn-mobile-sheet-options` et prop `onOpenOptions`
  supprimés, ainsi que leur câblage dans `App.tsx` ; le nouveau bouton Paramètres de la barre
  reprend le testid ou un testid assumé dans les tests mis à jour.
- [ ] Code — i18n : clés manquantes ajoutées aux 8 dictionnaires et aux types
  (`shortQuit`, libellés Pause/Reprendre de la barre, surcouche de pause) ; réutilisation de
  `gameControls.pause/play` et des clés courtes existantes partout où le texte est identique.
- [ ] Tests — `board-commands.test.tsx` (accord des trois surfaces), barre mobile (ordre, états
  désactivés, libellés < 360 px), E2E `mobile-layout` + `solo-game` : Quitter puis reprendre
  depuis l'accueil rejoue la partie au même coup avec le même temps restant ; aucun bouton
  réglages en en-tête ; jeu complet au doigt sur les six boutons.
- [ ] Validation — appareil réel (Galaxy S26, protocole
  [web-android-test-plan.md](../../how-to/web-android-test-plan.md)) : les six actions en partie
  réelle, retour à l'accueil et reprise retrouvée.

### PMB-08 — Validation complète, baselines, documentation, clôture

- [ ] Tests — porte complète du dépôt (colonne Bun d'`AGENTS.md` §3.1 : typecheck, format, lint,
  tests) ; E2E mobile `humanVsBot` rejouée aux formats 390×844, 360×740, 320×568, 844×390 avec
  zéro scroll asserté et cellule ≥ 38 px CSS à 390 px mesurée par la spec ou la capture.
- [ ] Validation — baselines visuelles `W-13` régénérées en une fois
  (`test:e2e:visual:update`, validées par relecture humaine, jamais en aveugle), captures
  `screenshots:generate` comparées à celles de `PMB-01` ; campagne appareil réel
  (`G0-Android`, [mobile-test-plan.md](../../how-to/mobile-test-plan.md)) : pause, Quitter/
  reprise, bande défilante, six boutons, lisibilité des jetons de 20 px.
- [ ] Documentation — mêmes changements : `reference/board-commands.md` (commandes `pause` et
  `leave`) ; addendum de liaison dans
  [mobile-web-ux-remediation-strategy.md](../../explanation/mobile-web-ux-remediation-strategy.md)
  ; tableau des lots `W-` de la feuille de route multi-plateforme annoté du renvoi vers ce plan.
- [ ] Clôture — le dernier lot livré archive ce plan dans le même changement (`AGENTS.md` §3,
  point 6) : déplacement vers `docs/roadmap/archive/`, lignes d'arbre et d'index mises à jour,
  en-tête du plan portant la clôture et les commits de livraison.

## 6. Risques et points d'attention

- **Contrainte liante inconnue.** Si le calibrage est lié par la hauteur à 390×844, la bande
  permanente et les coordonnées hors SVG (variante B) *réduisent* le plateau malgré les marges :
  c'est le relevé de `PMB-01` qui tranche, pas l'intuition. Les gains nets des compartiments (~12–44 px)
  financent la bande ; en deçà, D3 (puces de 44) tombe.
- **Annulation du bot.** `cancelPendingBot` invalide le jeton de génération : un résultat du
  moteur arrivé pendant la pause ou avant Quitter ne doit jamais être appliqué. C'est déjà la
  garantie du planificateur (`useBotMoveScheduler`) ; les tests de `PMB-06`/`PMB-07` la verrouillent
  pour les deux nouvelles commandes, pas seulement pour le changement de partie.
- **Horloge et instantané.** Quitter pendant la pause doit sauvegarder le temps *capturé* à la
  pause, pas un temps qui a continué de couler : le chemin de sauvegarde lit la capture de pause
  en priorité. Reprendre depuis l'accueil repart en `playing` — aucune pause persistée.
- **Géométrie partagée.** La marge est globale : `PMB-03` change aussi le bureau et les autres
  modes. Si D1 retient deux géométries (mobile B, bureau A), le coût est un second couple de
  constantes dans le calibrage (`useBoardStageFit` connaît déjà le ratio) — à compter dans le lot.
- **Tests figés.** `board-coordinates.test.ts` fige 584×640 et le clic au pixel près ; la mise à
  jour des valeurs doit garder les mêmes assertions de structure (conversions, cadre, ratios),
  seule la géométrie change.
- **320×568.** À hauteur réduite, la bande permanente + les compartiments avatar deux lignes laissent peu
  de hauteur au plateau : le plancher de cellule (24 px, cf. le commentaire CSS existant sur la
  jauge masquée sous 360 px) doit rester tenu ; sinon la jauge n'est pas la seule candidate au
  masquage — arbitrage en `PMB-01`.

## 7. Hors périmètre

Refonte du bureau ; gameplay des autres modes ; nouveau statut `MatchStatus` pour la pause ;
persistance d'une partie en pause ; nouveau tiroir « Coups » (la bande permanente + le tiroir
existant suffisent) ; thèmes de plateau et jeu de pièces (la maquette montre des glyphes
traditionnels par commodité de génération, le jeu d'icônes actuel reste la norme).

## Annexe A — Méthode et mesures des captures (2026-12-27)

Captures Chrome Android 1080×2340, plateau localisé par couleur de fond, lignes de grille
détectées par projection (bandes propres entre rangs, médiane des espacements) :

| Mesure | Forge | Xiangqi One |
|---|---|---|
| Plateau extérieur (px phys.) | 909 × 997 | 970 × 1077 |
| Première ligne (haut) | y = 920 | y = 715 |
| Espacement cellule | 87,1 px | 108,0 px |
| Marge latérale | 105 px (1,21 cell.) | 53 px (0,49 cell.) |
| Diamètre des pièces | 0,93 cellule | 0,95 cellule |
| Coordonnées | 4 côtés, dans le SVG | haut/bas, hors plateau |

Le même relevé sera rejoué en `PMB-01` aux formats CSS de référence ; cette annexe deviendra
alors le « avant » du chantier.

## Annexe B — Correspondance demande → lots

| Demande d'origine | Lot(s) |
|---|---|
| Optimiser la taille du plateau (analyse Xiangqi One) | `PMB-01` (D1), `PMB-02`, `PMB-03`, `PMB-04` |
| Aligner le design sur la charte graphique | `PMB-05`, contrainte transverse §2 appliquée dès `PMB-02` |
| Respecter le design system : primitives React et jetons Tailwind au maximum (contrainte ajoutée le 2026-12-27) | §2 (correspondance surface → primitive/jetons), `PMB-05` (extension/tokenisation des primitives), vérifié à chaque lot par l'audit de recherche du §2 |
| Supprimer « Au trait » (redondant avec la pastille verte) | `PMB-02` |
| Agrandir la pastille de l'icône joueur (« avatar sur deux lignes », modèle *Xiangqi One*, avatars des deux camps de même taille) | `PMB-02` (disque ~56 px commun, trait 8 → 10 px) |
| Garder les numéros de ligne et le logo | `PMB-03` (variante B : tous les numéros hors SVG, aucun supprimé) ; logo inchangé en en-tête (§4) |
| Réduire les pièces capturées | `PMB-02` (28 → 20 px) |
| Supprimer « Pièces : N » | `PMB-02` |
| Gagner le maximum de place en hauteur | `PMB-02`, `PMB-03`, `PMB-04` (budget §2) |
| Bande d'historique horizontale permanente | `PMB-04` |
| Boutons : Annuler · Pause · Quitter · Nulle · Abandon · Paramètres | `PMB-06`, `PMB-07` |
| Quitter enregistre l'état courant | `PMB-07` (infrastructure existante) |
| Supprimer le bouton paramètres en haut à droite | `PMB-07` |

## Annexe C — Fiches de décision D1 à D4 (arbitrage requis)

*Fiches rédigées le 2026-12-27 à la demande de l'utilisateur : pour chaque décision, contexte,
explications, options avec avantages et inconvénients, enjeux et recommandation provisoire. Les
chiffres de cellule supposent un viewport de 390 px de large et un plateau limité par la largeur
utile (~358 px après paddings du stage), hors variante déjà mesurée en `PMB-01` ; les écarts
relatifs entre options restent valables si la hauteur lie, l'arbitrage final de D1 se fait sur le
relevé de `PMB-01`.*

### D1 — Géométrie du plateau : marge 36 (A) ou 28–32 avec coordonnées hors SVG (B)

**Contexte.** La marge actuelle (`DEFAULT_MARGIN = 68` dans `use-board-geometry.ts`, pour une
cellule de 56 unités) met la première ligne à 1,21 cellule du bord : mesurée sur capture, la
grille n'occupe que 77 % × 79 % du plateau et la cellule fait ~31,6 px CSS à 390 px de large,
contre 108 px physiques (~39 px CSS) chez Xiangqi One. Les coordonnées actuelles vivent *dans*
le SVG (`BoardCoordinates.tsx`, fichiers haut/bas et rangs gauche/droite), ce qui impose cette
marge ; l'utilisateur exige que tous les numéros soient conservés (2026-12-27).

**Explications.** Le rayon extérieur d'une pièce n'est pas 24 mais 27 unités (cercle décoratif
`radius + 3` de `PieceArtwork.tsx`) : toute marge inférieure à ~30 unités fait toucher le bord
du SVG (coupé par `overflow-hidden`) et chevaucher le cadre du plateau aux cases de bord.
Deux leviers distincts : réduire la marge *interne* au SVG (les pièces y gagnent directement),
et sortir les coordonnées du SVG (elles ne coûtent plus de marge interne, mais prennent de la
place *autour* du plateau : gouttières latérales pour les rangs, lignes haut/bas pour les
fichiers — cette place est prise sur la largeur/hauteur utile du stage).

**Option A — marge 36, coordonnées conservées dans le SVG** (viewBox 520×576, grille 86 % × 88 %,
marge 0,64 cellule ; cadre inset 12/18 → 6/11, chiffres resserrés à « 21 »/« 19 » unités).
- Avantages : cellule ~38,5 px CSS à 390 px (+22 %) ; numéros inchangés dans leur rendu et leur
  logique (retournement, thèmes) ; aucun changement de layout autour du plateau ; le bureau
  bénéficie du même gain avec une seule géométrie ; chantier court (constantes + positions).
- Inconvénients : la grille reste à 86–88 % du plateau (l'esthétique « pleine page » de la
  maquette n'est pas atteinte) ; le cadre bois perd de son épaisseur visuelle ; les doodles du
  thème « dessin d'enfant » (marges de `board-drawing.tsx`) se resserrent.

**Option B — marge 32, toutes les coordonnées hors SVG en HTML positionné en %** (viewBox 512×568,
grille 88 % × 89 %, marge 0,57 cellule ; fichiers 1–9 au-dessus/dessous, rangs 10–1 à gauche/droite).
La marge 28 de la première version du plan est écartée : 1 unité d'air seulement autour du
cercle extérieur des pièces de bord.
- Avantages : grille à 88–89 % du plateau, la plus proche de Xiangqi One et de la maquette ;
  les numéros restent lisibles sur le fond de page (hors bois) ; marge interne minimale possible
  sans clipping (5 unités autour du cercle extérieur).
- Inconvénients : cellule ~35 px CSS à 390 px, soit **~3 px de moins que A** — les gouttières
  latérales (~36 px) et les lignes de fichiers (~32 px de hauteur, coûteuses si la hauteur lie)
  se paient sur le plateau ; alignement HTML/SVG au pixel près à maintenir (sous-pixel, thèmes,
  retournement) ; pendant l'animation de retournement du plateau, les chiffres HTML ne suivent
  pas le mouvement ; une géométrie différente mobile/bureau devient tentante, donc deux couples
  de constantes dans le calibrage.

**Enjeux.** C'est le poste principal du gain de cellule du chantier : se tromper de variante
coûte jusqu'à ~8 % de cellule (D1 tranche entre le gain maximal et l'alignement visuel sur
Xiangqi One). Risques annexes : clipping des pièces de bord si la marge passe sous ~30 unités ;
cohérence bureau/mobile si deux géométries coexistent ; les tests qui figent 584×640
(`board-coordinates.test.ts`, constantes de `useBoardStageFit`) doivent être mis à jour sans
relâchement.

**Recommandation provisoire : A d'abord** (lot `PMB-03` variante A, marge éventuellement 36–40
ajustable au vu des captures), **B seulement si le relevé de `PMB-01` prouve qu'il reste de la
largeur libre inutilisable** (gouttières déjà présentes) telle que la cellule B mesurée égale
celle de A. Dans les deux cas, aucun numéro n'est supprimé.

### D2 — Bande de coups permanente : portrait seul ou aussi en paysage

**Contexte.** En paysage (844×390), l'écran est déjà au plus tendu : plateau limité par la
hauteur (~306 px utiles, cellule ~27 px CSS), jauge d'évaluation masquée par la CSS existante,
rail droit de 196–216 px portant l'éval compacte et la barre d'actions en grille 2 colonnes. La
bande actuelle n'y est jamais montée (le rail affiche un bouton « Coups » ouvrant le tiroir).

**Explications.** Une bande horizontale a besoin de largeur pour être utile : ses puces font
44 px de large minimum et chacune porte un coup entier. En colonne de 196 px, deux puces
visibles et un défilement permanent : la bande devient un contrôle opaque. La seule place
raisonnable en paysage est sous le plateau, dans la colonne de gauche — mais chaque pixel de
hauteur y est pris au plateau, déjà limité par la hauteur.

**Option 1 — portrait seul, écart assumé en paysage** (le rail paysage conserve un bouton
« Coups » ouvrant le tiroir, à côté des six actions dans la grille 2 colonnes).
- Avantages : zéro coût pour le plateau en paysage (cellule ~27 px préservée) ; l'historique
  reste accessible en paysage par le tiroir existant ; aucun nouveau layout à valider.
- Inconvénients : la promesse « bande permanente » n'est vraie qu'en portrait — un écart à
  consigner honnêtement dans le plan et l'aide ; deux surfaces d'historique à maintenir
  (bande + bouton), déjà le cas aujourd'hui.

**Option 2 — permanente aussi, sous le plateau à gauche.**
- Avantages : geste identique dans les deux orientations ; l'historique est visible sans ouvrir
  de tiroir, y compris en paysage.
- Inconvénients : ~36 px de hauteur pris au plateau (−14 % de cellule en paysage, ~23 px CSS,
  sous le plancher de lisibilité visé) ; éval compacte et actions déjà serrées dans le rail ;
  nouveau layout paysage à valider sur tous les formats courts (320×568 paysage, etc.).

**Option 3 — permanente dans le rail, entre l'éval et les actions.**
- Avantages : plateau paysage intact.
- Inconvénients : bande de 196 px illisible et peu manipulable (deux puces, défilement
  horizontal dans une colonne étroite, conflit possible avec le scroll vertical du rail) ;
  bénéfice quasi nul sur le bouton « Coups » existant.

**Enjeux.** Faible en valeur absolue (le paysage est secondaire sur téléphone), mais c'est un
piège classique : « permanent partout » dégrade le seul format où chaque pixel compte déjà.
L'enjeu réel est la cohérence du geste d'historique entre orientations.

**Recommandation provisoire : option 1** (portrait seul ; en paysage, le bouton « Coups » du
rail ouvre le même tiroir). Réévaluable si une refonte paysage dédiée est un jour ouverte.

### D3 — Hauteur des puces de la bande : 36 px ou 44 px

**Contexte.** Les puces actuelles font 44 px de haut (`h-11`), la cible tactile pleine que le
CSS du projet impose aux boutons sous pointeur grossier (`min-height: 44px` dans `src/index.css`).
La bande devenant permanente, chaque pixel de hauteur de puce est un pixel retranché au plateau
si la hauteur lie. Le budget du §2 suppose 36 px.

**Explications.** Une puce de bande n'est pas une action destructive : elle *consulte* une
position, un tap à côté se corrige en un autre tap (et le bouton « retour au direct » ramène au
coup courant). Sa largeur excède toujours 44 px (texte du coup), seul l'axe vertical est réduit.
Le gain mesuré est faible : passer de 44 à 36 px rend 8 px de hauteur, soit ~0,8 px de cellule
CSS (~2 %) quand la hauteur lie. Le coût est une dérogation à la règle maison des 44 px, à
inscrire dans la fiche de la forme `compact` du design system.

**Option 1 — 36 px, dérogation documentée pour la navigation d'historique.**
- Avantages : 8 px de hauteur rendus au plateau (l'objectif explicite du chantier) ; 36 px reste
  au-dessus du minimum WCAG 2.5.8 AA (24 px) et les cibles font plus de 44 px de large ;
  conséquence d'un tap manqué bénigne (consultation seule).
- Inconvénients : dérogation à la règle des 44 px du projet, à porter dans la charte
  (forme `compact` hauteur réduite, réservée à la navigation non destructive) ; sans exception
  CSS dédiée, la règle `pointer: coarse` réimpose 44 px (spécificité supérieure à `h-9`) —
  il faut une classe d'exception explicite et testée ; audit d'accessibilité à passer en `PMB-08`.

**Option 2 — 44 px, plein respect de la cible tactile.**
- Avantages : aucune dérogation ; geste homogène avec les autres boutons ; la forme `compact`
  du design system garde `min-h-11` partout.
- Inconvénients : 8 px de hauteur constants pris au plateau dans tous les formats portrait —
  à 320×568, la cellule tombe de ~25,3 à ~24,5 px CSS, au-dessus du plancher de 24 mais sans
  marge ; le gain net du budget §2 fond d'autant.

**Enjeux.** Accessibilité et cohérence du design system contre l'objectif « maximum de place ».
Le risque utilisateur d'une puce de 36 px est faible (consultation seule), mais une dérogation
non documentée devient un précédent silencieux dans le code.

**Recommandation provisoire : option 1 (36 px)**, avec exception écrite dans la fiche de la
forme `compact` (« navigation d'historique uniquement, largeur ≥ 44 px, conséquence non
destructive ») et validation d'accessibilité au lot `PMB-08`. Si cet audit est défavorable,
repli à 44 px sans autre changement (le budget §2 perd alors ~8 px, absorbés par les gains de
`PMB-02`).

### D4 — Quitter : confirmation avant sauvegarde, ou départ direct

**Contexte.** Quitter réutilise la suspension existante : `captureSoloMatch` +
`saveSuspendedSoloMatch` écrivent un **unique** emplacement (`xiangqi-forge_suspended_solo_v1`).
Aujourd'hui, cette sauvegarde se déclenche en passant par le changement de mode, avec la modale
`InterruptGameModal` (textes « suspendre » / « remplacer la partie suspendue » / échec). Le
nouveau bouton Quitter crée un chemin direct : il faut décider quand il demande confirmation.

**Explications.** L'intention de l'utilisateur qui tape « Quitter » n'est pas ambiguë : partir
(en conservant la partie) est exactement ce que le bouton promet. La confirmation ne protège
donc pas contre une erreur de l'utilisateur courant, mais contre la **perte de la partie
précédemment suspendue** dans l'unique emplacement : si une partie A est suspendue et que
l'utilisateur, dans une partie B, tape Quitter, A est écrasée sans recours. Cas distinct :
l'échec de sauvegarde (stockage plein ou bloqué) — `suspendCurrentSolo` renvoie `false` et
positionne `soloSaveFailed` ; dans tous les cas, Quitter ne doit pas naviguer sur un échec.

**Option 1 — jamais de confirmation** (sauvegarde directe, remplacement silencieux).
- Avantages : un tap, le geste le plus rapide ; aucun texte nouveau.
- Inconvénients : écrasement irréversible et silencieux d'une partie suspendue précédente —
  perte de données sans avertissement, le seul scénario de perte du chantier.

**Option 2 — confirmation seulement si une partie suspendue existe déjà** (réutilise les textes
et la modale existantes de remplacement).
- Avantages : protège l'unique scénario de perte ; parcours nominal en un tap (le cas courant :
  aucun instantané en attente, ou l'instantané vient d'être repris et donc libéré) ; aucun texte
  nouveau à traduire.
- Inconvénients : une modale occasionnelle de plus dans le parcours, à câbler au-delà du chemin
  « changement de mode » actuel (`willSuspendSolo` ne couvre que `pendingModeChange === 'home'`
  via le contrôleur de mode).

**Option 3 — confirmation toujours.**
- Avantages : symétrie parfaite, aucun cas à distinguer.
- Inconvénients : deux taps à chaque départ, y compris quand il n'y a rien à perdre —
  l'habitude qui s'installe fait cliquer la confirmation sans la lire, ce qui annule sa valeur
  protectrice ; friction sur le geste que le bouton existe précisément pour rendre rapide.

**Enjeux.** Perte de données (option 1) contre fatigue de confirmation (option 3). Dans les
trois options : en cas d'échec de sauvegarde, alerte et maintien sur le plateau ; le bot en
réflexion est annulé avant capture pour un instantané cohérent ; la reprise depuis l'accueil
(existante) repart en partie jouée, y compris si Quitter a été tapé pendant une pause
(`PMB-06`, temps capturé à la pause).

**Recommandation provisoire : option 2.** Un tap quand il n'y a rien à perdre, la modale
existante quand une partie suspendue serait écrasée.
