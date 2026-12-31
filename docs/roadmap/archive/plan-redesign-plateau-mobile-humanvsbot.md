# Plan de redesign — plateau mobile en partie contre l'ordinateur (`humanVsBot`)

**Statut : CLOS le 2026-12-29 (issue #335).** Consigné le 2026-12-27 à la demande de
l'utilisateur après comparaison mesurée de la capture Forge et de la capture Xiangqi One du même
soir. Livraison : chantier 1 (`PMB-01`→`PMB-04`) par la PR #336 ; chantier 2 par `2287c1a`
(`PMB-05`), `4606ca4` (`PMB-06`), `db5e589` (`PMB-07`) et ce lot `PMB-08`. Restent non exécutés
hors sandbox (à faire en CI / sur appareil) : régénération et relecture des baselines visuelles
`W-13`, E2E navigateur, campagne appareil réel `G0-Android`. Ce plan est archivé dans le même
changement (document de travail clos ; les décisions restent dans `ADR-011` et la feuille de
route multi-plateforme).
Périmètre : l'écran `board` mobile (< `lg`) en mode `humanVsBot`, portrait d'abord ; le paysage
conserve son rail droit actuel, adapté aux nouveaux boutons sans nouveau layout. Les autres modes
(`analysis`, `botVsBot`, `lab`, `humanVsHumanLocal`) ne sont pas redesignés : ils ne changent que
là où ils partagent une surface avec `humanVsBot` (en-tête mobile, géométrie du plateau, liste de
commandes), et chaque lot le dit explicitement. **Surfaces partagées — décision d'amendement du
2026-12-27 (revue du plan) : pas de variante mobile-only.** `XiangqiBoard` étant partagé, la
géométrie B (marge et coordonnées) s'applique **globalement** — bureau et tous les modes — plutôt
que d'introduire une prop de variante et deux géométries ; ce qui reste hors périmètre est le
*layout* du bureau, pas sa géométrie de plateau. Le thème « dessin d'enfant » est maintenu et
adapté à la nouvelle marge dans `PMB-03` (pas de refonte du thème). L'en-tête mobile perd son
bouton Paramètres dans **tous** les modes mobiles ; chaque barre mobile (bas ou rail) gagne le
bouton Paramètres (§4, `PMB-07`). Socle conservé sans re-discussion : l'architecture
`ADR-011` (`home` → `setup` sans plateau → `board` verrouillé `100dvh`, style *Xiangqi One*), le
zéro scroll de page, les tiroirs superposés et les cibles tactiles de 44 px des actions principales.
Références : [stratégie mobile](../../explanation/mobile-web-ux-remediation-strategy.md),
[liste de commandes du plateau](../../reference/board-commands.md),
[feuille de route multi-plateforme](../current/multi-platform-roadmap.md) (lots `W-15` à `W-18` livrés).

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
| Puces de la bande de coups | `Button` hauteur pleine 44 (D3 tranchée), variante `primary` quand `aria-current` |
| Surcouche « Partie en pause » | voile non-modal limité à la zone plateau (jetons `surface.sheet`/`border.warm`, **pas `ModalShell`** — plein écran modal, barre du bas inaccessible), `Button primary` Reprendre |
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
| Bande de coups | 0 sous 740 px ou 44 | 44 permanente (puces pleines, D3 tranchée) | −44 |
| Barre d'actions | ~56 | ~56 (6 boutons, hauteur inchangée) | 0 |
| **Libéré pour le plateau** | | | **~4–36 nets en hauteur** (bande déduite) — voir note ci-dessous |

**Note de budget corrigée le 2026-12-27 (revue du plan).** À 390×844, le plateau est **lié par la
largeur** : sur la capture, ~330 px CSS de large pour ~362 px de haut affichés, alors qu'il reste
~500 px de hauteur libre dans le stage. Les gains de hauteur des compartiments et le coût de la
bande permanente n'y donnent donc **zéro pixel au plateau** — seul `PMB-03` (géométrie) compte à
ce format ; les gains de compartiments/bande ne comptent qu'aux formats liés par la hauteur
(petits écrans debout, paysage). En variante B, le critère ci-dessous exige un SVG de ~353 px CSS
(38 × 520/56 avec la marge 36 de `PMB-03`) **plus** les gouttières de coordonnées (~18 px/côté) :
~389 px au total, soit presque les 390 px de l'écran. C'est tenable seulement si les paddings
latéraux emboîtés (`p-2` du stage et de la zone principale, ~16 px/côté au total) sont réduits —
tâche inscrite à `PMB-03` — ou si `PMB-01` amende le critère en connaissance de cause.

Critère de sortie global du chantier — **amendé par le relevé `PMB-01` du 2026-12-27**
(détail en annexe A) : **cellule ≥ 38 px CSS au format 390×844**, tenable seulement si `PMB-03`
supprime les paddings horizontaux du stage sur l'écran board mobile (frame 388 px) et limite les
gouttières de rangs à ~17 px/côté (SVG ~354 px → cellule ~38,1) ; au format 320×568, cible
**cellule ≥ 30 px** (mesurée ~30,7 en variante B après bande permanente — le 38 y est
géométriquement impossible) ; **grille ≥ 85 % du plateau** aux deux formats (plancher déjà codé :
la jauge d'évaluation se masque sous 360 px).

## 3. Maquette cible

*Maquette retirée du dépôt le 2026-12-29 (revue de la PR #336) ; la description ci-dessous en tient lieu.*

*Maquette conceptuelle v2 générée le 2026-12-27 (image retirée du dépôt le 2026-12-29 —
revue de la PR #336), refaite à la demande de l'utilisateur : avatars des deux joueurs de même taille, sur deux lignes (nom en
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
- **Plateau.** Géométrie B tranchée (D1) : marge **36 unités** — corrigée le 2026-12-27 : la
  le disque de pièce fait rayon 24 (+ stroke ≈ 25 au total ; le `radius + 3` de
  `PieceArtwork.tsx` n'est que le halo de sélection pointillé, pièce sélectionnée seule) ; la
  marge 28 envisagée mettrait le disque sur le cadre (28 − 6 − 25 = −3). À marge 36, cadre
  unique inset 6 : jeu disque/cadre = 36 − 6 − 25 = 5 unités, halo de sélection à ~1,5 unité du
  cadre (assumé ; `PMB-01` compare marges 36 et 40 sur captures prototypées avant `PMB-03`,
  repli marge 40 si le rendu est jugé collé). **Toutes
  les coordonnées hors SVG** en HTML positionné en % — fichiers haut/bas *et* rangs gauche/droite,
  numéros **tous conservés**, exigence utilisateur confirmée le 2026-12-27. Cette géométrie
  s'applique à toutes les surfaces partageant `XiangqiBoard` (bureau, autres modes, thème dessin
  d'enfant adapté) — pas de variante mobile-only (décision d'en-tête). Jauge d'évaluation :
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
  remplace le bouton « Coups » supprimé de la barre du bas. Hauteur des puces : 44 px pleines (décision D3 tranchée le 2026-12-27 — aucune exception à la
  cible tactile du projet).
- **Barre d'actions — six boutons, dans cet ordre, en partie `humanVsBot` en cours :**

  | # | Bouton | Icône | Comportement | État désactivé |
  |---|---|---|---|---|
  | 1 | Annuler | `Undo2` | annule le dernier coup (sémantique actuelle : paire humain/bot, `canUndo`) | existant |
  | 2 | Pause / Reprendre | `Pause` / `Play` | gèle horloge + bot, plateau inerte, surcouche « Partie en pause » | partie terminée ou en préparation |
  | 3 | Quitter | `LogOut` | sauvegarde l'instantané solo dans l'emplacement **du bot persona en cours** (un emplacement par persona, D4), puis retour à l'accueil — **sans confirmation** | sauvegarde impossible → alerte, pas de navigation |
  | 4 | Nulle | `Handshake` | proposition de nulle, ou revendication 60 coups quand due (comportement actuel) | existant |
  | 5 | Abandon | `Flag` | abandon confirmé comme aujourd'hui, style danger de la charte | existant |
  | 6 | Paramètres | `SlidersHorizontal` | ouvre le tiroir mobile sur l'onglet options (action actuelle du bouton d'en-tête) | — |

  Sous 400 px de large, les libellés passent en icône seule (`aria-label` conservé, patron
  `compactIconOnly` déjà utilisé pour le bouton Coups de la barre actuelle) — le libellé
  « Paramètres » tient mal entre 360 et 390 px. En partie terminée,
  la barre devient : Rejouer (primaire) · Revue · Réglages · Paramètres — la bande permanente
  garde l'historique accessible sans le bouton « Coups ».

- **Pause (nouvelle sémantique, mode solo uniquement) — réécrite le 2026-12-27 (revue).**
  Mécanique d'horloge : **pas** le patron botVsBot (`capture` + `stop` + `resume`) — `resume()`
  réinitialise `firstHistoryPly` et l'historique des checkpoints (`clock.ts`), donc Annuler
  (`undoToPly` vers un ply antérieur au checkpoint de reprise) échouerait silencieusement après
  une reprise. La pause solo est un **vrai gel** dans `MatchClock` : `freeze(now)` solde le temps
  écoulé, mémorise la couleur active et marque l'horloge gelée (aucune déduction pendant le gel,
  `capture` reste possible — voir Quitter ci-dessous) ; `unfreeze(now)` reprend avec
  `startedAt = now`, **historique et checkpoints intacts**. Pendant la pause : recherche du bot
  annulée (`cancelPendingBot`), plateau inerte au pointeur *et* au contrôleur, Annuler/Nulle/
  Abandon désactivés. **Présentation** : voile **non-modal limité à la zone plateau** (pas
  `ModalShell`, qui impose `onClose`/Échap/backdrop/`fixed inset-0` et rendrait la barre du bas
  inaccessible) avec titre « Partie en pause » et boutons Reprendre/Quitter ; la barre du bas
  **reste accessible** (Quitter possible — §4 ci-dessus tient). Paramètres pendant la pause :
  consultation possible, mais les réglages affectant la partie en cours (difficulté du bot,
  contrôle de temps) sont **verrouillés tant qu'une partie est live** — ils se règlent à la
  préparation, pas en pleine partie. La pause
  **n'est pas persistée** : quitter pendant la pause sauvegarde l'instantané sur l'horloge gelée,
  et la reprise repart en `playing`. La pause `botVsBot` existante (simulation) ne change pas.

- **Quitter (nouvelle commande, infrastructure existante, modèle Xiangqi One — décision D4 du
  2026-12-27).** Réutilise `suspendCurrentSolo` + `saveSuspendedSoloMatch`
  (`useSoloSuspense.ts`, `solo-match-storage.ts`), étendus en **un emplacement par bot persona**
  (persona déjà porté par l'instantané : `easy`/`medium`/`hard`/`expert`) : quitter range la partie
  dans l'emplacement de ce bot, **sans aucune confirmation**. Il n'y a pas de perte surprise : si
  une partie sauvegardée de ce bot existait au démarrage, l'utilisateur a déjà choisi entre la
  reprendre et la remplacer (voir ci-dessous). Si la sauvegarde échoue, alerte et la partie continue.
  **Sécurité anti-tap accidentel (revue du 2026-12-27)** : l'accueil affiche alors un toast
  « Partie sauvegardée » avec action **Supprimer** (~5 s) qui efface le slot du bot et reste à
  l'accueil (décision du 2026-12-30, revue PR #338 : « Annuler » laissait croire à un retour à la
  partie) ; fermer la croix du toast conserve la sauvegarde, toujours reprenable depuis
  l'écran de préparation du bot (l'entrée du menu « Plus » de l'accueil a été
  retirée le 2026-12-30).
  **Choix au démarrage** : quand l'utilisateur lance une partie contre un bot dont une partie
  sauvegardée existe, un choix lui est présenté — *continuer la partie sauvegardée* ou *commencer
  une nouvelle partie contre ce bot* (la nouvelle partie remplace alors la sauvegarde de ce bot
  seul). Le dialogue affiche : nom du bot, votre camp (rouge/noir, porté par l'instantané) et le
  nombre de coups déjà joués, et la date de sauvegarde : l'instantané v1 n'a pas d'horodatage,
  mais le nouvel emplacement par persona stocke un `savedAt` à côté de l'instantané (métadonnée
  du slot, pas du schéma v1) et le dialogue l'affiche en date courte localisée. L'accueil adapte sa reprise : une entrée par partie sauvegardée (au
  plus une par persona), chacune reprenant la partie de son bot.
  **Sauvegarde pendant la pause (corrigé le 2026-12-27, revue)** : l'horloge gelée sait répondre
  à `capture` (temps soldé au gel), et `captureSoloMatch` lit cet état gelé en priorité ;
  `suspendCurrentSolo` ne retourne **jamais** « succès » sur un instantané `null` quand une partie
  est en cours — sinon la navigation partirait sans sauvegarde, ce que le principe du §2 interdit.
  Le patron actuel (`stop()` puis `capture()` → `null` puis retour `true`) est le piège à corriger
  dans `PMB-06`/`PMB-07`.
  **Cas `custom` tranché** : le schéma v1 ne couvre que les personas prédéfinis et
  `captureSoloMatch` écrit le persona prédéfini sous-jacent (`pickedDifficulty`) — sauvegarder une
  partie sur-mesure sous un faux persona serait pire que ne pas sauvegarder. Le bouton **Quitter
  est donc désactivé en difficulté `custom`**, avec le motif accessible (« Sauvegarde indisponible
  en difficulté sur-mesure ») : ni perte silencieuse, ni fausse promesse. Le contrôle par défaut
  étant « illimité » avec un persona prédéfini, ce cas désactivé reste l'exception, pas le chemin
  commun.

## 5. Lotissement

Lots ordonnés par dépendances réelles ; chaque lot doit pouvoir être revu avec ses propres tests
(Code / Tests / Validation, convention des plans existants). Aucun lot ne supprime ni ne
relâche un test préexistant : les valeurs figées (584×640, libellés) sont mises à jour avec leur
justification dans le même lot.

**Deux chantiers livrables indépendamment (scission du 2026-12-27, revue du plan).** Le plan
regroupait trois natures de travaux sous un même train ; il est scindé pour que chaque chantier
soit livrable et validable seul, baselines visuelles comprises :

- **Chantier 1 — visuel du plateau (`PMB-01` → `PMB-04`)** : mesures, compartiments, géométrie B,
  bande permanente portrait. Aucune dépendance au design system ni aux commandes nouvelles ; les
  puces utilisent `Button` déjà jetonisé (variante `primary` existante). Livrable seul : un plateau
  plus grand et lisible, bande permanente portrait, tout le reste inchangé.
- **Chantier 2 — commandes et sauvegarde (`PMB-05` → `PMB-08`)** : primitives design-system
  étendues/tokenisées (leur rayon d'impact dépasse l'écran board : baselines de **toutes** les
  surfaces consommatrices dans le même lot), pause à gel préservant l'historique, barre à six
  boutons, Quitter avec sauvegarde par persona et choix au démarrage. Dépend du chantier 1 pour
  la place libérée, mais peut être renuméroté/replanifié sans le casser. **Porte d'entrée du
  chantier 2** : mesure du chantier 1 livré sur appareil réel (Galaxy S26 : cellule réelle à
  390 px, lisibilité des jetons de 20 px) consignée en annexe A avant d'attaquer `PMB-05`.

**Vue d'ensemble des dépendances :** `PMB-01` (mesures ; D1–D4 déjà tranchées) → `PMB-02`
(compartiments) → `PMB-04` (bande permanente portrait) ; `PMB-03` (géométrie B) indépendant de
`PMB-02` mais après `PMB-01` ; chantier 2 : `PMB-05` (primitives) avant `PMB-07` (barre) pour ne
styler qu'une fois ; `PMB-06` (pause) avant `PMB-07` (Quitter doit capturer l'horloge gelée) ;
`PMB-08` clôt le chantier 2.

| Lot | Intitulé | Dépend de |
|---|---|---|
| `PMB-01` | Mesurer, figer les critères (D1–D4 tranchées) | — |
| `PMB-02` | Compartiments avatar deux lignes : textes supprimés, avatar +, jetons − | `PMB-01` |
| `PMB-03` | Géométrie B globale : marge 68 → 36, coordonnées hors SVG, paddings stage | `PMB-01` (D1) |
| `PMB-04` | Bande d'historique permanente (portrait) | `PMB-02` |
| `PMB-05` | Design system : primitives étendues/tokenisées, surfaces `board` restantes migrées | `PMB-01` |
| `PMB-06` | Pause (gel d'horloge préservant l'historique) + voile non-modal | `PMB-01` |
| `PMB-07` | Barre à six boutons, Quitter (pause + custom), sauvegarde par persona, Paramètres partout | `PMB-04`, `PMB-05`, `PMB-06` |
| `PMB-08` | Validation complète, documentation, clôture | `PMB-02` → `PMB-07` |

**Baselines visuelles par lot (corrigé le 2026-12-27)** : chaque lot visuel (`PMB-02`, `PMB-03`,
`PMB-04`, `PMB-05`) met à jour **dans le même changement** les captures/baselines des surfaces
qu'il touche — jamais la suite rouge en attendant `PMB-08`. `PMB-08` ne fait que la passe
complète de validation et la clôture.

### PMB-01 — Mesurer, décider, figer les critères

- [x] Code — relevé « avant » par exécution : hauteurs CSS réelles des compartiments, part
  largeur/hauteur du calibrage (`useBoardStageFit` : qui lie, à 390×844 ?), cellule mesurée,
  aux formats 390×844, 360×740, 320×568, 844×390 ; consigné en annexe A de ce document.
  *(Exécuté le 2026-12-27 en sandbox sans navigateur : recalcul depuis les constantes réelles
  du code — paddings par breakpoint, en-têtes, hauteurs de compartiments dérivées des classes —
  croisé avec la capture appareil du 27/12 (format 360 CSS : SVG 326 px calculé vs ~330 mesuré,
  cellule 31,3 vs 31,6) ; les captures navigateur/appareil confirmeront en `PMB-03`.)*
- [x] Prototype jetable (non livré) — marges 36 vs 40 comparées sur le relevé : jeu disque/cadre
  5 vs 9 unités, halo de sélection 1,5 vs 5,5, cellule à 390 px (paddings supprimés, gouttières
  17 px) ~38,1 vs ~37,5 ; plateau bureau analytiquement non dégradé (cellule 54,1 → 60,1 en B36,
  59,6 en B40 à 1440 px) ; amendement **écrit** du critère cellule en annexe A et §2. Garde-fou
  géométrie globale maintenu : si les baselines bureau de `PMB-03` montrent un plateau dégradé,
  la variante mobile-only (écartée en en-tête) est **rouverte avec l'utilisateur**, jamais
  improvisée en cours de lot — la validation visuelle des captures 36/40 reste à faire en
  ouverture de `PMB-03` (navigateur requis).
- [ ] Décisions — **D1** géométrie : **tranchée le 2026-12-27, variante B** (marge **36** —
  corrigée : disque 24 (+ stroke ≈ 25 ; `radius + 3` = halo de sélection seul) + cadre inset 6, jeu 5 unités ; **toutes** les
  coordonnées hors SVG en HTML positionné en % — fichiers haut/bas et rangs gauche/droite,
  numéros tous conservés, exigence utilisateur du 2026-12-27 ; grille ~86 %) ; reste à mesurer
  dans ce lot l'espace libre et les paddings latéraux (stage + zone principale) pour y placer
  les chiffres extérieurs et tenir le critère cellule si possible. **Chaque décision est détaillée en annexe C** ; D1–D4 sont tranchées (2026-12-27), ainsi que
  la décision 5 (thème enfant, ci-dessous) — il ne reste à l'utilisateur aucun arbitrage bloquant
  avant `PMB-03`.
  **D2** bande en paysage : **tranchée le 2026-12-27 — portrait seul** (pas d'historique
  horizontal en paysage ; bouton « Coups » et panneau actuels conservés en paysage).
  **D3** hauteur des puces de la bande : **tranchée le 2026-12-27 — 44 px pleines** (« A » au
  mockup ; doigt dans le bouton, plateau ~2 % plus petit que la variante fine, assumé). **D4** Quitter/sauvegarde : **tranchée le 2026-12-27 — modèle Xiangqi One** : une sauvegarde
  par bot persona (`easy`/`medium`/`hard`/`expert`, déjà présents dans l'instantané), aucune
  confirmation au départ ; le choix entre reprendre la partie sauvegardée et commencer une
  nouvelle partie se fait **au démarrage contre ce bot**, pas au moment de quitter.
- [ ] Tests — aucun test nouveau ; vérifier que la batterie mobile actuelle est verte avant
  travaux (`mobile-move-strip`, `captured-pieces`, `board-coordinates`, `board-commands`).
- [ ] Validation — capture Playwright de référence (`bun run screenshots:generate`) archivée
  hors Git comme point de comparaison du lot `PMB-08`. **Restant à exécuter hors sandbox**
  (navigateur Playwright absent de l'environnement du 2026-12-27 : exécuter avant `PMB-02`,
  script inchangé) ; batterie mobile de départ verte le 2026-12-27 (25 + 51 tests :
  `mobile-move-strip`, `board-coordinates`, `board-commands`, `captured-pieces*`).

### PMB-02 — Compartiments avatar deux lignes : textes supprimés, avatar agrandi, jetons réduits — **fait au 2026-12-27** (suite complète 2015 pass / 0 fail ; validation visuelle hors sandbox, case dédiée laissée ouverte)

- [x] Code — `CapturedPiecesCompartment.tsx` : suppression du badge « AU TRAIT » — précisions
  vérifiées le 2026-12-27 : le badge visible n'existe que **sans horloge** (`!clock`, et hors
  réflexion du bot dont le badge « en réflexion » est conservé à part) ; avec horloge, rien à
  supprimer visuellement (pastille + équivalent lecteur d'écran conservés) ; suppression
  de la branche « Pièces : N » (`ui.captured.pieceCount` retirée de `translation-ui.ts` et des
  8 dictionnaires de `packages/core/src/i18n/locales/`) ; nouvelle structure commune aux deux
  camps, modèle *Xiangqi One* : avatar en disque de ~56 px à gauche, **même taille pour le bot et
  pour l'humain**, couvrant les deux lignes (le `basis-full` mobile disparaît) ; à droite, ligne 1
  = nom (+ Elo, drapeau), ligne 2 = horloge si présente puis pièces capturées ; pastille verte
  de trait portée par l'avatar du camp qui joue **quel que soit le camp** — aujourd'hui elle
  n'existe que sur l'avatar humain : la branche bot (`Bot` icône) doit la recevoir aussi
  (généralisation, pas un simple 8 → 10 px). Surfaces livrées **déjà jetonisées**
  (contrainte §2) : carte en `surface.card`/`border.border-warm`, avatar sur
  `surface.badge.warm`/`border.badge.warm`, badge d'écart en primitive `Badge`, textes en
  `text-text-primary`/`text-text-secondary`, aucun `slate`/`red-50` nouveau.
- [x] Code — paysage (relevé `PMB-01`) : le modèle deux lignes à ~56 px ne s'applique qu'en
  portrait ; en paysage les compartiments gardent leur profil actuel une ligne (~46–48 px,
  `sm:basis-[240px]`) — appliquer 56 px en paysage rétrécirait le plateau tourné d'environ 9 %
  (SVG 171 → 155 px calculés).
- [x] Code — `MiniPieceToken` : 28 → 20 px (SVG mis à l'échelle, `viewBox` inchangé), badge de
  compteur 15 → 12 px, espacements resserrés ; le repli à la ligne reste autorisé (jamais de
  masquage) et `useBoardStageFit` absorbe la hauteur par sa mesure existante.
- [x] Tests — `captured-pieces.test.ts` et suites de jetons : absence des deux mentions (avec et
  sans horloge), présence de la pastille de trait sur l'avatar **des deux camps** selon le tour,
  tailles d'avatar identiques, tailles de jetons ; E2E mobile : avatars alignés sur deux lignes
  à 390 px. Mettre à jour dans le même lot les baselines visuelles touchées.
  **Exécution (2026-12-27)** : tests unitaires verts (suites jetons/captures + suite complète 2015 pass/0 fail,
  `typecheck` et lint verts) ; baselines e2e et captures Playwright **non régénérées** (pas de navigateur
  dans le sandbox) — à faire au premier passage navigateur, avec la case Validation.
  **Correction (2026-12-27, retour utilisateur sur les captures)** : l'horloge, passée en
  tête de ligne 2 en portrait, est revenue en ligne 1 après le nom (position historique) ;
  la pastille verte du disque est au coin supérieur droit de l'avatar (position d'origine,
  non centrée) ; les hauteurs des deux compartiments sont égalisées par des hauteurs
  minimales communes (ligne identité `min-h-7` — le badge « réflexion » du bot ne l'allonge
  plus — et ligne captures `min-h-6`, retour à la ligne conservé).
  **Amélioration (2026-12-27, demande utilisateur)** : la pastille de trait est remplacée par
  un contour vert rotatif autour de l'avatar du camp au trait (anneau de 3 px autour du disque
  56 px, arc lumineux en rotation de 2,8 s sur anneau discret permanent ; contour plein et
  fixe sous `prefers-reduced-motion`).
  **Correction (2026-12-28, demande utilisateur)** : le disque avatar portrait passe de 56 à
  **42 px** de diamètre pour les deux camps (colonne de grille et icônes réduites en
  conséquence : icônes 24 px) ; le contour rotatif suit le nouveau diamètre.
  **Correction (2026-12-28, retour captures)** : hauteurs encore inégales en jeu sans
  horloge (humain ~55 px contre bot Novice Li ~66 px sur capture) — cause : sans horloge
  en colonne 3, le bloc captures se plaçait automatiquement sur la ligne 1 au lieu de la
  ligne 2. Placement grille désormais explicite (identité ligne 1, captures ligne 2) et
  ligne identité sans retour à la ligne en portrait. Le **liseré ambre du compartiment au
  trait est supprimé** : le bord du compartiment ne change plus avec le trait (seul le
  contour rotatif de l'avatar signale le tour).
  **Correction (2026-12-28, demande utilisateur)** : les deux compartiments portrait sont
  alignés sur **56 px de hauteur totale** (lignes 20 + 2 + 20, paddings 12, bordures 2 ;
  le disque 42 px couvre exactement 20 + 2 + 20).
  **Correction (2026-12-28, retour capture)** : le compartiment du bot dépassait encore
  les 56 px parce que le boîtier d'horloge (26 px) étendait la ligne 1 — il est
  plafonné à 20 px en portrait (`py-0.5`, `leading-none`). La pastille d'avantage matériel
  (ex. « +41 ») se place désormais **juste à droite de la pièce capturée la plus à droite**
  (la liste des captures ne grandit plus : `flex-[0_1_auto]`).
  **Correction (2026-12-28, retour capture `image-2`, cause racine trouvée)** : le
  compartiment du bot mesurait encore ~80 px contre ~56 px pour l'humain alors que
  l'horloge isolée faisait 20 px. Cause : la règle tactile globale
  `@media (pointer: coarse)` de `index.css` impose `min-height: 44px` à tout
  `<button>` — et seul le bot a un bouton dans sa ligne d'identité (le déclencheur
  « info » de sa description), ce qui étendait la ligne 1 du bot à ~44 px. Correctif :
  exemption ciblée du déclencheur (`.player-info-trigger`, `min-height: 0`) **et**
  verrouillage structurel identique pour les deux camps — racine portrait `h-14`
  (56 px), lignes de grille fixes 20 px (`grid-rows-[20px_20px]`, identité `h-5`,
  badge « réflexion » plafonné à 20 px), liste des captures en une seule ligne à
  défilement horizontal interne en portrait (`overflow-x-auto`, `pb-1` pour les
  pastilles de compteur qui dépassent de 4 px sous les jetons) afin que la ligne 2
  ne puisse plus faire croître la carte ; à `sm:` et plus, le flux historique avec
  retour à la ligne est inchangé. Un seul composant, une seule structure : seuls
  les contenus diffèrent (nom, Elo, info, horloge), jamais les hauteurs.
  **Renommage (2026-12-28, demande utilisateur)** : `CapturedPiecesCompartment`
  devient `PlayerCompartment` (fichier, props et testids de racine
  `player-compartment-top/bottom`) — l'ancien nom ne décrivait que la ligne 2
  (les captures) alors que le composant rend tout le bloc du joueur.
  **Demandes utilisateur (2026-12-28)** : plus aucune mention « aucune prise »
  quand la liste des captures est vide ; le badge « réflexion » (partie sans
  horloge) est épinglé dans l'emplacement de l'horloge (haut à droite, desktop
  compris) ; il est **vert** si le moteur standard calcule, **rouge** si c'est
  l'évaluateur fallback, **orange réservé au futur moteur Rust** — même code
  couleur pour le CPU tournant et le liseré de l'horloge en cadence chronométrée.
  Le statut (`PlayerDetails.engineStatus`) est dérivé dans
  `derivePlayerViews` depuis `botEngineKind` — corrigé le 2026-12-28 : le signal
  vient d'`OpponentEngine` (moteur du bot, pas celui de l'analyse), **verrouillé**
  tant que le dernier coup du bot a été calculé par le fallback, pendant les
  tentatives de redémarrage du worker aux tours suivants, et repassant au vert dès
  que la poignée de main `uciok` → `readyok` réussit en plein tour
  statut typé extensible (`OpponentEngine.lastMoveEngineKind()` :
  `'ok' | 'fallback' | 'rust'`, jamais un booléen, pour le futur moteur Rust) →
  `gameModeController.botMoveEngineKind`. Comportement documenté dans le
  design system, fiche **§6.31 « Compartiment joueur »** (`#comp-joueur`).
  **Correctif captures (2026-12-28, retour capture `image-3`)** : la scrollbar propre
  de la liste des captures (conteneur à défilement horizontal interne) se dessinait
  par-dessus le bas des jetons, et le centrage vertical dans ce conteneur poussait
  un jeton hors de la carte (coupé par la bordure). La ligne des captures est
  désormais ancrée en haut (`items-start`, plus de centrage dans un scrollport),
  `overflow-y-hidden`, et scrollbar masquée en portrait
  (`[scrollbar-width:none]`, `[&::-webkit-scrollbar]:hidden`) ; à `sm:` et plus,
  le flux historique est inchangé.
  **Correction (2026-12-28, demande utilisateur — gabarit unique et hauteur limitée)** :
  le profil une ligne à `sm:` et plus, conservé jusqu'ici, est remplacé par le
  **gabarit deux lignes à toutes les largeurs** (mobile et desktop) : avatar rond à
  gauche sur les deux lignes, avec liseré (disque 42 px en mobile, 52 px à partir de
  `640 px`) ; ligne 1 à gauche = nom et Elo, **sans bouton (i)** (les champs
  `subtitle`/`description` de `PlayerDetails` sont retirés) ; ligne 1 à droite =
  horloge ou badge « réflexion » ; ligne 2 à gauche = captures et pastille
  d'avantage matériel ; ligne 2 à droite = **badge du moteur dégradé** (rouge
  `FALLBACK`, orange `RUST` réservé au futur moteur), visible dès que le kind
  verrouillé est dégradé, entre les tours compris. **Corrigé le 2026-12-28 (retour
  utilisateur)** : ce badge est **masqué en `humanVsBot`**
  (`showEngineBadge=false` dans `derivePlayerViews`, badge réflexion/horloge déjà
  colorés) — en colonne 3 `auto` de la grille, sa largeur élargissait la colonne et
  écrasait le badge réflexion et le nom sur mobile. Sur téléphone paysage, la
  **même colonne de droite** accueille aussi la barre d'actions mobile et la bande
  d'évaluation compacte (compartiments + rail fusionnés dans
  `BoardSideColumn` via `sideColumnContent`, capture utilisateur du 2026-12-28 :
  plus de disposition en 3 colonnes) ; le badge réflexion y garde son libellé
  (l'icône seule en colonne latérale, ajoutée puis révoquée le même jour, est retirée). Hauteurs verrouillées : **56 px**
  en mobile (lignes 20 px), **66 px** en desktop (lignes 24 px). En paysage à
  hauteur limitée (`max-height: 900px` : téléphone et tablette tournés, fenêtres
  desktop basses), les deux compartiments quittent le haut/bas du plateau pour une
  **colonne à sa droite** (`XiangqiBoard compartmentsLayout="side"` piloté par
  `useIsHeightLimitedLandscape` dans `BoardWorkspace`) afin de laisser toute la
  hauteur du stage au plateau ; `computeAndApplyBoardStageFit` soustrait alors la
  largeur de la colonne au lieu de la hauteur des compartiments. Fiche design
  system §6.31 (`#comp-joueur`) et démo mises à jour dans le même lot.
- [ ] Validation — capture avant/après à 390×844 et 320×568 : compartiment ~56 px au repos ;
  **pire cas fin de partie mesuré** (15 pièces capturées + horloge + badge d'écart) : la
  hauteur doit rester 56 px dans les deux compartiments ; en portrait, les jetons
  surnuméraires se consultent par défilement horizontal interne de la ligne 2 (jamais
  de retour à la ligne, jamais de masquage définitif) ; contraste du contour
  vert rotatif sur avatar bot en clair **et** sombre, rotation visible sur l'appareil réel
  (et contour plein fixe si la réduction des animations est active) ; lisibilité des jetons 20 px relue sur appareil
  réel (pas seulement en capture) — **hors sandbox** : à relever au premier passage navigateur
  (en portrait la liste des captures défile horizontalement en interne sur une seule ligne ;
  à `sm:` et plus elle garde le retour à la ligne historique ; l'horloge est en ligne 1
  après le nom).

### PMB-03 — Géométrie du plateau : marge 68 → 36 + coordonnées hors SVG (B, globale) — **fait au 2026-12-27** (suite complète 2015 pass / 0 fail, baselines de parité de markup régénérées ; validation visuelle navigateur reportée hors sandbox)

- [x] Code (B retenue, marge corrigée le 2026-12-27) — `use-board-geometry.ts` :
  `DEFAULT_MARGIN` 68 → **36** (viewBox 520×576, grille ~86 %) ; justification pendant au code :
  disque de pièce rayon 24, ≈ 25 avec le stroke (`PieceArtwork.tsx` ; le `radius + 3` y est le
  halo de sélection pointillé seul) + cadre unique inset 6 (`BoardGrid.tsx`, le double cadre
  actuel 12/18 devient un trait unique) → jeu disque/cadre de 5 unités (halo de sélection à
  ~1,5 du cadre) ; la marge 28 d'une version antérieure donnait un jeu négatif et est abandonnée. **Toutes les coordonnées hors SVG** rendues en HTML autour du plateau dans
  `XiangqiBoard.tsx` : fichiers 1–9 au-dessus et au-dessous, rangs 10–1 à gauche et à droite,
  positions en % du viewBox — aucun numéro supprimé (exigence utilisateur du 2026-12-27) ;
  surcouche HTML `aria-hidden` (coordonnées décoratives pour le lecteur d'écran, alignement
  vérifié au resize et plateau retourné).
  **Exécution (2026-12-27)** : `BoardCoordinates` rend une grille HTML 3×3 (gouttières en
  % du bord SVG voisin, `data-testid` historiques conservés en haut/gauche, suffixes
  `-bottom`/`-right` pour les copies) ; cadre unique inset 6 ; doodles enfant recentrés
  dans les mailles (2 soleils, 2 nuages, 6 étoiles, 5 cœurs, rayon ≤ ~12, hors rivière et
  palais), décor de rivière inchangé.
  **Correction (2026-12-27, retour utilisateur)** : le cadre extérieur est rapproché du
  trait de grille extérieur (inset 6 → 16, bande ~20 unités au lieu de ~30).
  **Correction (2026-12-28, demande utilisateur)** : le cadre passe à inset 25 — environ
  6 px CSS à 390 px entre les bords des traits (≈ 8,5 unités SVG bord à bord). Les numéros
  de fichier du haut répètent désormais ceux du bas pour une même colonne (vue Rouge
  1 → 9 de gauche à droite, vue Noire 9 → 1).
  **Correction (2026-12-28, demande utilisateur, suite)** : l'écart est ramené à inset 28
  (~4 px CSS à 390 px, ≈ 5,5 unités SVG bord à bord) et les **numéros de ligne à droite sont
  supprimés avec leur gouttière** (rangs à gauche seuls ; le fit ne réserve plus que la
  gouttière gauche, largeur totale du bloc 540 = 520 + 20 — le plateau gagne la place de
  l'ancienne gouttière droite).
  **Correction (2026-12-28, bug notation)** : l'égalisation haut = bas des fichiers était
  fausse pour la notation de l'historique (ex. `H2+3`). Les numéros de fichier sont
  **joueur-relatifs (WXF)** comme l'historique : bord du haut 1 → 9, bord du bas 9 → 1 de
  gauche à droite dans les deux perspectives (`getWxfCol` du core). Test de
  non-régression : le cheval rouge `H2+3` est sous le « 2 » du bas, le cheval noir `H2+3`
  sous le « 2 » du haut.
  **Correction (2026-12-28, demande utilisateur)** : les **numéros de ligne à gauche sont
  aussi supprimés** (gouttière retirée) — il ne reste que les numéros de fichier haut/bas ;
  largeur totale du bloc 520 (le plateau récupère aussi l'ancienne gouttière gauche).
  Préservations explicites exigées : `data-testid` de coordonnées existants (ou mapping test
  assumé dans le même lot), **état retourné** (`isFlipped` inverse les positions HTML des
  fichiers et rangs), variante **dessin d'enfant** (décision du 2026-12-27 : les doodles de
  marge de `board-drawing.tsx` — soleils à x=32/width−32, nuages à y=16, étoiles/cœurs
  x≈24 et x≈520+ aux coordonnées absolues de l'ancienne marge 68 — sont **déplacés à l'intérieur
  du plateau** : positions dérivées de la grille (centres de cases), dessinés dans la couche
  grille sous les pièces, taille plafonnée pour tenir dans le jour entre pièces (±12 unités ;
  centre de case à ~39,6 unités des intersections, disque pièce ~25 de rayon) ; le décor de
  rivière existant reste en place ; plus aucune coordonnée doodle absolue héritée du 584×640).
- [x] Code (repli A, seulement si `PMB-01` prouve l'absence d'espace libre utilisable) — mêmes
  **Non applicable** : `PMB-01` a confirmé l'espace libre (critère cellule amendé tenu analytiquement), la variante B est livrée ; le repli A n'a pas été implémenté.
  constantes, coordonnées conservées dans le SVG resserrées ; le bureau suit la même géométrie
  que le mobile dans les deux cas (**une seule géométrie globale**, décision d'en-tête — pas de
  variante par surface). Thème dessin d'enfant (décision du 2026-12-27, annexe C décision 5) :
  les doodles de marge (soleils, nuages, étoiles, cœurs de `board-drawing.tsx`) **déménagent à
  l'intérieur du plateau** — centres de cases de la grille, dessinés sous les pièces, rayon
  ≤ ~12 unités (le centre d'une case est à ~40 unités des intersections voisines, le disque
  fait ~25 de rayon : le dessin tient dans le jour entre quatre pièces sans toucher une face).
- [x] Code (gouttières et paddings) — le critère cellule ≥ 38 px à 390 px exige ~353 px de SVG
  + ~36 px de gouttières de rangs : `PMB-03` réduit au besoin les paddings latéraux mobiles du
  stage (`p-2` → `px-1`/`px-0` sous `lg` dans `BoardWorkspace.tsx`) pour loger les gouttières,
  selon le relevé de `PMB-01` ; la hauteur des gouttières fichiers (haut/bas) est comptée dans
  le budget paysage avec D2.
  **Exécution (2026-12-27)** : paddings latéraux mobiles supprimés sous `lg` (`px-0` sur le
  `main` et le stage de `BoardWorkspace.tsx`, frame pleine largeur = 388 px à 390 px,
  hypothèse du relevé `PMB-01`) ; gouttières de rangs 16 px (20 px ≥ 640 px), de fichiers
  16 px (18 px ≥ 640 px) — le fit du stage **mesure** les gouttières rendues et les déduit
  de l'espace disponible (`useBoardViewport.ts`), aucun chiffre en double.
- [x] Code (constantes à l'unisson — quatre endroits vérifiés) : `use-board-geometry.ts`
  (marge/cellule), `BOARD_VIEWBOX_WIDTH/HEIGHT` de `useBoardViewport.ts`,
  `max-w-[584px]` de `XiangqiBoard.tsx`, et `src/index.css` (`.board-stage` 584 px l.384
  **et** fallback `var(--board-svg-max-w, 584px)` l.407).
  **Exécution (2026-12-27)** : marge 36 (viewBox 520×576), plafond SVG du fit 520, et les
  constantes de **largeur totale** valent 560 (= 520 + 2×20 gouttières max) : `max-w` du
  conteneur, `.board-frame` et fallback `--board-svg-max-w`. La variable porte désormais
  la largeur du bloc complet (SVG + gouttières de rangs), le fit y ajoutant les gouttières
  mesurées ; `--board-svg-h` inclut de même les gouttières fichiers.
- [ ] Tests — `board-coordinates.test.ts` : valeurs 584×640 remplacées par 520×576 *avec la
  **Exécution (2026-12-27)** : suites géométrie/coordonnées/dessins/drag/parité vertes
  (suite complète 2015 pass / 0 fail) ; baselines SHA-256 de `board-markup-parity`
  régénérées pour le nouveau markup ; E2E cellule ≥ 38 px et captures thème enfant/bureau
  **hors sandbox** (pas de navigateur) — à faire au premier passage navigateur.
  justification du gain en commentaire de test* ; conversions aller-retour à marge nouvelle ;
  coordonnées HTML alignées lignes (dont plateau retourné), `data-testid` préservés ; E2E :
  plateau entier visible aux formats de `PMB-01`, cellule ≥ 38 px CSS à 390 px (ou critère
  amendé par `PMB-01`), thème dessin d'enfant et bureau en capture.
- [ ] Validation — baselines visuelles régénérées **dans ce lot** (mobile + bureau + thème
  enfant, surfaces touchées par la géométrie globale) ; contrôle visuel du jeu disque/cadre
  (5 unités, halo de sélection inclus) sur capture réelle — **hors sandbox** : à relever au
  premier passage navigateur (les baselines unitaires de markup sont, elles, régénérées).

### PMB-04 — Bande d'historique permanente — **fait au 2026-12-27** (suite complète 2020 pass / 0 fail, e2e mis à jour mais non exécuté hors sandbox)

- [x] Code — `MobileMoveStrip.tsx` : suppression du garde-fou `hasRoomForMoveStrip` (hauteur
  ≥ 740) et du retour `null` à 0 coup ; puces en primitive `Button` à hauteur pleine 44 (D3 tranchée ; variante `primary` quand
  `aria-current`, patron jetonisé du §2 — le `bg-red-700` actuel
  disparaît) ; bouton liste en tête (`IconButton`) ouvrant le tiroir « Coups » (nouvelle prop,
  câblée dans `BoardWorkspace.tsx` via `setMobileSheetTab('moves')`).
  **Exécution (2026-12-27)** : puces en `Button` pleine hauteur 44 (`primary` quand
  `aria-current`, sinon `secondary`, contenu en un seul `<span>`) ; bouton liste
  `IconButton` (`List`, `mobile-move-strip-list`) rendu quand `onOpenMoveList` est câblé ;
  puce de départ `mobile-move-strip-start` ; bouton « dernier coup » conservé en bouton
  plein 44 px ; à zéro coup la bande reste montée (hauteur réservée par la puce de départ).
- [x] Code — `BoardWorkspace.tsx` : la bande est montée en permanence en portrait (le calcul de
  hauteur du `board-stage` l'absorbe : elle vit dans le flux flex, hors du stage). En paysage
  (D2 tranchée le 2026-12-27) : aucun historique horizontal monté ; le bouton « Coups » de la
  colonne de droite et son panneau restent tels quels. En portrait, ne pas dupliquer le bouton
  « Coups » de la barre bas : il disparaît de la barre au lot `PMB-07` (la bande porte l'accès
  à la liste complète).
  **Exécution (2026-12-27)** : la bande était déjà montée dans la branche portrait seule du
  flux flex (hors stage, absorbée par le fit) — seul le câblage `onOpenMoveList`
  (`setMobileSheetTab('moves')` + ouverture) a été ajouté ; paysage inchangé (D2). Le bouton
  « Coups » de la barre du bas subsiste jusqu'à `PMB-07` : duplication transitoire assumée
  entre les deux lots, conformément au retrait prévu en `PMB-07`.
- [x] Tests — `mobile-move-strip.test.tsx` : rendu à 320×568 et à hauteur < 740, rendu à 0 coup
  avec hauteur réservée, défilement interne seul, bouton liste → tiroir ; test de rendu inchangé
  des `MoveChip` mémoire conservé.
  **Exécution (2026-12-27)** : 5 tests ajoutés (320×568 et hauteur < 740, zéro coup avec
  hauteur réservée, primitive `Button` primary/secondaire sans `bg-red-700`, bouton liste
  → tiroir, défilement interne seul) et test de mémoïzation conservé ; specs e2e
  `mobile-layout` mises à jour (strip permanente, puce de départ ciblée, paysage masqué)
  mais **non exécutées** faute de navigateur dans le sandbox.
- [ ] Validation — geste : défilement horizontal de la bande vs glisser-déposer des pièces
  — **hors sandbox** : à relever au premier passage navigateur (les zones sont distinctes
  par construction : la bande vit hors du SVG du plateau).
  (zones distinctes, aucun conflit attendu) ; baselines visuelles des surfaces touchées mises
  à jour dans ce lot.

### PMB-05 — Design system : primitives étendues et tokenisées, surfaces restantes migrées — **fait au 2026-12-29** (code des primitives + fiches de charte, commit `2287c1a` ; les captures/baselines visuelles avant-après restent à régénérer hors sandbox en PMB-08, et la tokenisation des classes de base de `MobileBoardActionBar` est poursuivie dans la réécriture de PMB-07)

- [ ] Code — baselines d'abord : régénérer et archiver les baselines visuelles de **toutes**
  les surfaces consommatrices des primitives touchées (`IconButton`, `Badge`, `Button`) avant
  tokenisation — point de comparaison du diff, sinon une régression hors board serait invisible ;
  API des extensions (`danger`, `compact` : props, états, parité clair/sombre) figée en tête de
  lot, fiche de charte relue avec elle. Puis `packages/ui` : tokeniser les variantes encore
  codées en dur d'`IconButton`
  (`slate`/`red`/`amber`) et de `Badge` sur les jetons (`surface.card`, `border.warm`,
  `text.*`, tentes `brand.cinnabar` pour le danger avec modificateurs d'opacité aux sites
  d'appel) ; ajouter à `Button` la variante `danger` (bouton Abandon) et la forme `compact`
  (`min-h-11`, colonne icône+libellé resserrée, pour la barre du bas — les puces de bande
  restent en hauteur pleine 44, D3) ;
  tout nouveau jeton sémantique éventuel entre par `packages/design` (données + deux apparences)
  puis `packages/ui/src/styles.css`, jamais par un hexadécimal local.
- [ ] Code — migrer les surfaces `board` mobile restantes (`MobileAppHeader`, conteneur
  `board-stage` de `BoardWorkspace.tsx`, classes de base de `MobileBoardActionBar`, puce courante
  `bg-red-700` de `MobileMoveStrip`, anneau `amber` de tour des compartiments) sur les jetons et
  primitives ; le camp rouge se distingue par une bordure `brand.cinnabar` atténuée plutôt que par
  un fond rouge ; l'anneau de tour disparaît au profit de la pastille verte seule (un signal, un
  sens) ; parité clair/sombre partout, sur le patron de `HomeScreen`/`SetupScreen`.
- [x] Code — fiches de la charte dans `apps/design-system/` mises à jour dans le même lot pour
  chaque primitive touchée (`comp-bouton` pour `danger`/`compact`, `comp-badge`, bouton icône),
  captures de la charte relues.
- [ ] Tests — `design-tokens.test.ts`, `button.test.tsx` et suites des primitives
  (`icon-button`/`badge` le cas échéant), spec `design-system.spec.ts` ; audit par recherche :
  zéro `slate-`/`red-50`/`amber-`/`emerald-`/hex arbitraire dans les fichiers des surfaces
  `board` mobile touchées (exceptions : remplissages SVG des thèmes, pastille de trait).
- [ ] Validation — captures clair/sombre de chaque surface migrée **et de toutes les surfaces
  consommatrices d'`IconButton`/`Badge`/`Button`** (le rayon d'impact d'une primitive tokenisée
  dépasse l'écran board : baselines de toutes les surfaces touchées régénérées dans ce lot) relues
  (contraste des pastilles, du badge d'écart et des puces), planche de la charte comparée au rendu
  réel de l'app.

### PMB-06 — Pause en partie contre l'ordinateur — **fait au 2026-12-29** (gel d'horloge préservant l'historique `freeze`/`unfreeze`, voile non-modal limité à la zone plateau, garde planificateur/entrées ; tests cœur + intégration pause → reprise → Annuler verts — Paramètres pendant la pause et E2E assignés à PMB-07/PMB-08, validation appareil réel hors sandbox)

- [x] Code — modèle de commandes : `pause` et `leave` ajoutés à `BoardCommandId`
  (`board-commands.ts`, groupes `match` et `session`), émission en `humanVsBot` jouée, état
  `isSoloPaused` propagé par `useBoardCommandModel` ; le bureau ignore les deux ids tant que ses
  surfaces ne les dessinent pas (le test d'accord des surfaces doit rester vert).
- [x] Code — **gel d'horloge préservant l'historique (cœur, `MatchClock`)** : nouvelles
  primitives `freeze(now)` / `unfreeze(now)` (+ exposition dans `useGameClock`) — `freeze` solde
  le temps écoulé, mémorise la couleur active et marque l'horloge gelée (snapshot sans déduction,
  `capture()` possible sur l'état gelé) ; `unfreeze` reprend à `startedAt = now` **sans toucher**
  `firstHistoryPly`, `history` ni les checkpoints. Interdit : le patron botVsBot
  (`capture` + `stop` + `resume`) — `resume()` réinitialise l'historique au ply de reprise et
  `undoToPly` échoue ensuite silencieusement pour toute cible antérieure
  (`clock.ts` : `firstHistoryPly`, `undoToPly`), ce qui casserait Annuler après une reprise.
  Tests cœur du gel : temps inchangé pendant le gel (horloge limitée **et** illimitée),
  `undoToPly` vers un ply d'avant la pause fonctionne après `unfreeze`, `capture()` pendant le gel
  retourne l'état soldé.
- [x] Code — contrôleur : `toggleSoloPause` dans le contrôleur de mode (nouveau hook extrait sur
  le patron de `useSimulationPauseState`) : pause = `freeze` horloge + `cancelPendingBot` +
  garde « partie en pause » dans le planificateur et dans la réception des coups ; reprise =
  `unfreeze` + réarmement du bot si son tour. `captureSoloMatch` accepte l'état gelé (lecture de
  l'horloge gelée en priorité, §4) — le câblage complet de la sauvegarde en pause est à `PMB-07`,
  mais le crochet `capture`-sur-gel est livré ici avec ses tests.
- [x] Code — présentation : voile **non-modal limité à la zone plateau** dans
  `BoardWorkspace.tsx` (panneau en jetons `surface.sheet`/`border.border-warm`, patron des
  tiroirs jetonisés de `HomeScreen`) : titre « Partie en pause », Reprendre en `Button primary`
  (focus déplacé dessus), Quitter en `Button secondary` ; plateau inerte (`pointer-events-none`
  sur la zone plateau + garde contrôleur). **Pas `ModalShell`** : son `onClose` obligatoire,
  sa fermeture Échap/backdrop, son piège à focus et son `fixed inset-0` rendraient la barre du
  bas inaccessible, contrairement au §4 (Quitter possible, Paramètres en consultation, réglages de partie verrouillés pendant la pause).
- [ ] Tests — unitaires : les trois tests cœur du gel ci-dessus ; coup du bot résolu tardivement
  pendant la pause jamais appliqué ; reprise rejoue le coup du bot ; **pause → reprise → Annuler
  (partie solo) annule bien la paire de coups** ; accessibilité du voile non-modal testée
  clavier et lecteur d'écran (focus sur Reprendre, plateau inerte au clavier pendant la pause,
  voile labellisé) ; barre du bas utilisable pendant la pause (Paramètres ouvre le tiroir
  par-dessus le voile, réglages de partie verrouillés) ; E2E `solo-game`/`mobile-layout` : pause
  pendant la réflexion du bot, puis reprise.
- [ ] Validation — appareil réel : pause pendant que le bot « réfléchit » longuement (moteur
  réel), reprise propre, aucun doublon de coup ; baselines des surfaces touchées dans ce lot.

### PMB-07 — Barre du bas à six boutons, Quitter, réglages déménagés — **fait au 2026-12-29** (barre solo à six actions en primitives compact + Paramètres dans toutes les barres mobiles, en-tête allégé ; Quitter par persona `…_v1:<persona>` avec `savedAt`, toast « Partie sauvegardée » + Supprimer (efface le slot), choix continuer/nouvelle au démarrage, entrées d'accueil triées par `savedAt` décroissant ; tests unitaires verts, e2e mis à jour mais non exécuté hors sandbox, validation appareil réel restant à faire ; le format a ensuite évolué en schéma v2 PGN-UCI (addendum du 2026-12-31 ci-dessous) et l'ancienne migration du slot unique a été supprimée le même jour — le jeu n'étant pas publié, aucune sauvegarde n'existait à migrer)

- [x] Code — `MobileBoardActionBar.tsx` : branche `humanVsBot` en cours remplacée par les six
  boutons du §4 dans l'ordre Annuler · Pause · Quitter · Nulle · Abandon · Paramètres, en
  primitives du lot `PMB-05` (`Button` forme `compact` ; variantes `secondary`/`discreet`,
  `danger` pour Abandon, `primary` pour Rejouer en partie terminée) ; branche terminée adaptée
  (Rejouer · Revue · Réglages · Paramètres) ; **libellés en icône seule sous 400 px de large**
  (le libellé « Paramètres » tient mal entre 360 et 390 px — `aria-label` obligatoire porté par
  la primitive) ; **tous les modes mobiles perdent le réglages d'en-tête** (décision d'en-tête) :
  `analysis`/`botVsBot`/`lab`/`humanVsHumanLocal` reçoivent Paramètres dans leur barre mobile
  (bas ou rail), sans autre changement à leurs barres. **Rail paysage `humanVsBot`** : les six
  actions en grille 2 colonnes **plus** le bouton « Coups » conservé par D2 = **7 entrées** —
  « Coups » en pleine largeur (`col-span-2`) sous la grille, hauteur du rail vérifiée au lot
  (3 rangées + 1) aux formats paysage de `PMB-01`.
- [x] Code — Quitter et emplacements par persona (D4 tranchée, modèle Xiangqi One) :
  `solo-match-storage.ts` passe à un emplacement par persona
  (`xiangqi-forge_suspended_solo_v1:<persona>`, lecture de migration de l'ancien emplacement
  unique vers le slot de son persona) ; `load/save/clearSuspendedSoloMatch` prennent le persona
  de l'instantané ; prop Quitter câblée `BoardWorkspace` → `App` vers `suspendCurrentSolo`
  (annulation du bot en attente avant capture, **aucune confirmation**, échec = alerte et maintien
  sur le plateau) ; toast « Partie sauvegardée » + **Supprimer** (~5 s) sur l'accueil, qui efface le slot sans
  reprendre la partie (§4, sémantique finale du 2026-12-30) ; **pendant la pause** : `captureSoloMatch` lit l'horloge gelée (livré en
  `PMB-06`) et `suspendCurrentSolo` corrige sa sémantique — jamais de succès sur instantané `null`
  quand une partie est en cours (le patron actuel `stop`→`capture null`→`true` naviguerait sans
  sauvegarde) ; **en `custom`** : Quitter **désactivé** avec motif accessible (§4) — l'instantané
  v1 ne couvre que les personas prédéfinis ; **choix au démarrage** dans le flux de lancement
  d'une partie solo (`SoloGameLobby`/`App`) : si une sauvegarde du bot choisi existe, proposer
  *continuer la partie sauvegardée* / *nouvelle partie contre ce bot* (effacement du slot de ce
  bot au choix « nouvelle partie ») ; dialogue : nom du bot, camp de l'utilisateur, nombre de
  coups et date de sauvegarde — `savedAt` est stocké comme métadonnée du nouvel emplacement
  (à côté de l'instantané, schéma v1 inchangé) à chaque sauvegarde ; accueil : entrées
  « Reprendre » par partie sauvegardée, **triées par `savedAt` décroissant** (la plus récente
  d'abord). Textes i18n du choix aux
  8 dictionnaires.
- [x] Code — `MobileAppHeader.tsx` : bouton `btn-mobile-sheet-options` et prop `onOpenOptions`
  supprimés, ainsi que leur câblage dans `App.tsx` ; le nouveau bouton Paramètres de la barre
  reprend le testid ou un testid assumé dans les tests mis à jour.
- [x] Code — i18n : clés manquantes ajoutées aux 8 dictionnaires et aux types
  (`shortQuit`, libellés Pause/Reprendre de la barre, surcouche de pause) ; réutilisation de
  `gameControls.pause/play` et des clés courtes existantes partout où le texte est identique.
- [x] Tests — `board-commands.test.tsx` (accord des trois surfaces), barre mobile (ordre, états
  désactivés, icône seule < 400 px, rail paysage 7 entrées), `solo-match-storage` (isolation des
  emplacements par persona, migration de l'ancien emplacement), E2E `mobile-layout` + `solo-game` :
  Quitter sans confirmation range dans le slot du bot, toast Supprimer efface le slot sans reprendre ; **Quitter pendant la pause sauvegarde
  l'horloge gelée et navigue** ; **Quitter désactivé en `custom`** ; quitter contre un autre bot
  n'écrase pas la sauvegarde du premier ; démarrage contre un bot avec sauvegarde → choix
  continuer/nouvelle partie (contenu : bot, camp, nombre de coups) ; reprise rejoue la partie au
  même coup avec le même temps restant ; aucun bouton réglages en en-tête **dans aucun mode
  mobile** ; jeu complet au doigt sur les six boutons.
- [ ] Validation — appareil réel (Galaxy S26, protocole
  [web-android-test-plan.md](../../how-to/web-android-test-plan.md)) : les six actions en partie
  réelle, retour à l'accueil et reprise retrouvée.

### PMB-08 — Validation complète, baselines, documentation, clôture — **fait au 2026-12-29** (porte statique/unitaire complète verte ; documentation et archivage livrés dans ce changement ; baselines visuelles `W-13` et campagne appareil réel `G0-Android` non exécutées — impossible en sandbox, à faire en CI / sur appareil)

- [x] Tests — porte complète du dépôt (colonne Bun d'`AGENTS.md` §3.1 : typecheck, format, lint,
  tests) ; E2E mobile `humanVsBot` rejouée aux formats 390×844, 360×740, 320×568, 844×390 avec
  zéro scroll asserté et cellule ≥ 38 px CSS à 390 px mesurée par la spec ou la capture.
- [ ] Validation — passe complète des baselines visuelles `W-13` (non exécutée : revue passe 2 du 2026-12-31, à faire en CI avec relecture humaine des captures ; idem pour la campagne appareil réel `G0-Android` du même point)
  (`test:e2e:visual:update`, validées par relecture humaine, jamais en aveugle ; les lots
  `PMB-02` à `PMB-05` ont déjà régénéré leurs propres surfaces dans leur changement — ici seul
  le reliquat du chantier 2 est confirmé), captures
  `screenshots:generate` comparées à celles de `PMB-01` ; campagne appareil réel
  (`G0-Android`, [mobile-test-plan.md](../../how-to/mobile-test-plan.md)) : pause, Quitter/
  reprise, bande défilante, six boutons, lisibilité des jetons de 20 px.
- [x] Documentation — mêmes changements : `reference/board-commands.md` (commandes `pause` et
  `leave`) ; addendum de liaison dans
  [mobile-web-ux-remediation-strategy.md](../../explanation/mobile-web-ux-remediation-strategy.md)
  ; tableau des lots `W-` de la feuille de route multi-plateforme annoté du renvoi vers ce plan.
- [x] Clôture — le dernier lot livré archive ce plan dans le même changement (`AGENTS.md` §3,
  point 6) : déplacement vers `docs/roadmap/archive/`, lignes d'arbre et d'index mises à jour,
  en-tête du plan portant la clôture et les commits de livraison.

## 6. Risques et points d'attention

- **Contrainte liante — connue à 390×844, à confirmer ailleurs.** À 390×844 le plateau est lié
  par la **largeur** (capture : ~330 px CSS de large, ~500 px de hauteur libre) : compartiments et
  bande n'y changent rien à sa taille, seul `PMB-03` compte — le budget du §2 est présenté par
  format pour cette raison. Aux formats liés par la hauteur (320×568 debout, paysage), chaque
  pixel de bande/compartiment compte en direct. Les coordonnées hors SVG occupent les gouttières
  latérales : à 390 px le critère cellule ≥ 38 exige ~389 px au total, donc la réduction des
  paddings du stage (`PMB-03`) et/ou l'amendement du critère par `PMB-01`. Si le relevé montre un
  plateau sous le plancher sur petit écran, D3 (puces de 44) sera réexaminée.
- **Annulation du bot.** `cancelPendingBot` invalide le jeton de génération : un résultat du
  moteur arrivé pendant la pause ou avant Quitter ne doit jamais être appliqué. C'est déjà la
  garantie du planificateur (`useBotMoveScheduler`) ; les tests de `PMB-06`/`PMB-07` la verrouillent
  pour les deux nouvelles commandes, pas seulement pour le changement de partie.
- **Horloge, pause et instantané (traité en `PMB-06`/`PMB-07`, pas seulement nommé).** Deux
  pièges du code actuel : (1) `resume()` réinitialise l'historique d'horloge — le gel
  `freeze/unfreeze` de `PMB-06` le contourne et le test « pause → reprise → Annuler » le verrouille ;
  (2) après `stop()`, `capture()` retourne `null` et `suspendCurrentSolo` retourne pourtant
  `true` — Quitter pendant la pause partirait sans sauvegarde : l'horloge gelée répond à
  `capture`, `captureSoloMatch` la lit en priorité, et le succès sans instantané devient
  impossible quand une partie est en cours. Restant assumé : aucune pause persistée (reprise en
  `playing`, horloge au temps gelé) ; `custom` sans sauvegarde (Quitter désactivé, §4).
- **Géométrie partagée — tranchée : globale.** `PMB-03` change le bureau et les autres modes par
  construction (`XiangqiBoard` partagé) ; la décision d'en-tête assume une seule géométrie B
  partout plutôt qu'une variante mobile-only (prop + double calibrage + double jeu de baselines).
  Le coût est compté dans `PMB-03` : baselines bureau/thème enfant régénérées au même lot,
  thème « dessin d'enfant » adapté à la marge 36.
- **Tests figés.** `board-coordinates.test.ts` fige 584×640 et le clic au pixel près ; la mise à
  jour des valeurs doit garder les mêmes assertions de structure (conversions, cadre, ratios),
  seule la géométrie change.
- **320×568.** À hauteur réduite, la bande permanente + les compartiments avatar deux lignes laissent peu
  de hauteur au plateau : le plancher de cellule (24 px, cf. le commentaire CSS existant sur la
  jauge masquée sous 360 px) doit rester tenu ; sinon la jauge n'est pas la seule candidate au
  masquage — arbitrage en `PMB-01`.

## 7. Hors périmètre

Refonte du **layout** du bureau (sa géométrie de plateau suit la variante B globale, décision
d'en-tête) ; gameplay des autres modes ; nouveau statut `MatchStatus` pour la pause ;
persistance d'une partie en pause ; sauvegarde des parties en difficulté `custom` (Quitter y
est désactivé, §4) ; nouveau tiroir « Coups » (la bande permanente + le tiroir existant
suffisent) ; thèmes de plateau et jeu de pièces (la maquette montre des glyphes traditionnels
par commodité de génération, le jeu d'icônes actuel reste la norme ; le thème dessin d'enfant
garde pièces et grille, ses doodles de marge déménageant à l'intérieur du plateau, décision 5).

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

### Relevé `PMB-01` (2026-12-27) — recalcul depuis le code, croisé capture

Méthode : la formule de calibrage réelle (`computeAndApplyBoardStageFit` :
`min(viewBox, frameW, hauteurDispo × ratio)`) recalculée aux formats CSS cibles avec les
paddings/hauteurs tirés des classes du code (en-tête 48 portrait / 44 paysage ; paddings
8 px/side sous 640 px, 12 px au-delà ; compartiments actuels portrait ~74 bot / ~66 humain
deux rangées, paysage une ligne ~46–48). **Validation croisée** : au format de la capture
appareil (360×740 CSS), le calcul donne SVG 326 px et cellule 31,3 px contre ~330 px et
31,6 px mesurés — écart ~1 %. Limite honnête : sandbox sans navigateur le 2026-12-27, les
hauteurs de compartiments sont dérivées des classes (pas mesurées au pixel navigateur) et
les captures Playwright + appareil réel restent à faire avant `PMB-02`/`PMB-03`.

| Format | État actuel : SVG / cellule / lié par | Après `PMB-02`+`PMB-04` (géométrie actuelle) | Variante B36 (gouttières 17 px, paddings stage supprimés) |
|---|---|---|---|
| 390×844 portrait | 356 px / 34,1 / largeur | inchangé (toujours largeur) | cellule ~38,1 ✓ critère |
| 360×740 portrait | 326 px / 31,3 / largeur | inchangé | — (format capture) |
| 320×568 portrait | 286 px / 27,4 / largeur (de justesse) | inchangé (limite hauteur atteinte : dispo 296 > 286) | cellule ~30,7 (hauteur liée) |
| 844×390 paysage | 171 px / 16,4 / hauteur | compartiments 56 px : 155 px / 14,9 (**−9 %**, à éviter : profil une ligne conservé) | hauteur liée dans tous les cas |

Résultats qui amendent le plan :

1. **Portrait : les gains `PMB-02`/`PMB-04` ne donnent aucun pixel au plateau** aux trois
   formats (largeur liante partout, limite juste atteinte à 320×568) — seul `PMB-03` agrandit
   le plateau en portrait. Le coût de la bande permanente en portrait est donc nul pour le
   plateau (elle consomme du vide), contrairement au paysage où chaque pixel compte.
2. **Critère cellule amendé (écrit)** : ≥ 38 px au format 390×844 seulement, conditionné à la
   suppression des paddings horizontaux du stage mobile par `PMB-03` (frame 388 px, gouttières
   ≤ 17 px/côté ; repli 36 px si la lisibilité des rangs exige plus) ; ≥ 30 px à 320×568.
3. **Marge 36 vs 40** : jeu disque/cadre 5 vs 9 unités, halo de sélection (pièce sélectionnée
   seule, rayon 27 + stroke pointillé) à 1,5 vs 5,5 du cadre ; cellule à 390 px ~38,1 vs ~37,5.
   Cible maintenue : **36**, repli 40 sur jugement visuel des captures de `PMB-03`. Bureau
   analytiquement non dégradé (cellule 54,1 → 60,1 px en B36 à 1440 px) — le garde-fou
   mobile-only ne se déclenche que sur preuve par baselines en `PMB-03`.
4. **Paysage** : plateau lié par la hauteur (171 px actuels pour 566 px de large disponible) ;
   le modèle compartiments deux lignes y coûterait ~9 % — `PMB-02` garde le profil une ligne
   en paysage. La décision D2 (pas de bande horizontale en paysage) est quantitativement
   confortée.


### Re-mesure du chantier 1 livré (2026-12-29, suivi issue #335)

Recalcul depuis la formule de fit livrée et les constantes des classes (même méthode
que ci-dessus ; sandbox sans navigateur, contrôle navigateur/appareil via le snippet
console de l'issue) : cellule **41,8 px à 390×844** (liée par la largeur, ≥ 38 ✅),
36,9 px à 360×740, **20,1 px à 320×568 (liée par la hauteur — critère ≥ 30 non tenu** :
le budget vertical livré de 360 px inclut la bande permanente PMB-04 et les gouttières
HTML, postérieurs à l'estimation B36 ci-dessus), 26,0 px à 844×390 en paysage latéral
(avant ~16), 52,9 px à 1440×810 (hauteur liée). Décision sur le critère 320×568 alors à arbitrer — tranchée le 2026-12-29 (nice-to-have,
voir la note de mesures console ci-dessous) ; détail, protocole
`mesurerPMB()` et critères cochés dans l'issue #335.


Correctif du même jour (retour utilisateur) : **suppression de la carte de stage**
(fond, bordure, coins arrondis, ombre et paddings verticaux) — plateau et compartiments
dessinés directement sur le fond de l'application. La hauteur utile du SVG gagne les
paddings retirés (16 px en portrait, 24 px en paysage, 32 px au bureau) plus la bordure
(2 px) : cellules recalculées **42,0 px à 390×844**, 38,4 px à 360×740, **21,8 px à
320×568 (critère ≥ 30 toujours non tenu)**, 28,2 px en paysage 844×390, **56,0 px à
1440×810** (plafond viewBox 520 atteint). Détail dans l'issue #335.

### Mesures console utilisateur (2026-12-29) et sort du critère 320×568

Snippet `mesurerPMB()` exécuté par l'utilisateur en émulation DevTools des formats
viewport (partie humain contre bot, exports CSV joints au suivi #335) — géométrie
CSS du navigateur, pas l'appareil physique : cellule **42,0 px à 390×844**,
**38,4 px à 360×740**, **28,2 px en paysage 844×390** (concordance à 0,1 px près
avec le recalcul ci-dessus) ; compartiments 56/56 px en portrait, 66/66 px en
paysage ; avatars 42/42 et 52/52 px ; fichiers haut 1→9, bas 9→1, 0 rang ; bande
44 px en portrait, absente en paysage ; aucun scroll de page aux 4 formats. Au
bureau 1440×810 : **42,0 px mesurés** (SVG 390 px) contre 56,0 px analytiques —
la fenêtre (810 px de haut) tombe en paysage hauteur limitée (≤ 900 px), donc en
mode latéral : la colonne droite est soustraite de la largeur du cadre (section
7/12 desktop) et le plafond viewBox 520 n'est pas la borne active ; l'analytique
56,0 ne vaut qu'en fenêtre de plus de 900 px de haut, hors mode latéral.
Comparaison bureau avant/après toujours ouverte (captures).

**Décision (utilisateur, 2026-12-29) : le critère cellule ≥ 30 px à 320×568 est
déclassé en nice-to-have (non-critère).** Justification : le parc des 320×568
natifs (iPhone 5/5c/5s, SE 1re gén.) pèse moins de ~0,2 % du trafic mobile
mondial en 2026 (hors top 20 des résolutions StatCounter ; tous les appareils
limités à iOS ≤ 15 — 6s/7/SE 1 inclus — cumulent < 0,7 % du trafic iOS), alors
que la largeur 320 reste vivante (~7 % du trafic mobile) via le Display Zoom des
téléphones modernes, avec des hauteurs ~690 px qui redonnent ~34 px de cellule.
Objectif résiduel sur le format fossile : rester jouable et non cassé (~21,8 px
actuels) ; aucune compaction hauteur courte n'est requise par ce point.

Correctif du même jour (retour utilisateur, pire cas testé en botVsBot) : la
dernière pièce capturée était rognée en fin de ligne 2 — l'ancienne grille
dimensionnait la colonne centrale en retranchant la largeur de l'horloge
(colonne 3), et la colonne de la barre d'évaluation verticale (rendue hors
cadre, à gauche du plateau) restait inutilisée sous les compartiments
empilés. Le compartiment passe en flex (deux lignes à largeurs indépendantes,
hauteurs verrouillées 56/66 px inchangées) et la barre d'évaluation est rendue
dans la rangée du plateau (`XiangqiBoard.evaluationBar`) : les compartiments
empilés occupent plateau + eval, le fit soustrait la largeur de l'eval du
plateau seul (`--board-eval-extra`, la barre cachée ne coûte rien). Le pire
cas (320 px, 15 captures par camp, +24, nom long, horloge basse, badge moteur
visible) est testable en charte §6.31, scénario « Pire cas ».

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
| Quitter enregistre l'état courant | `PMB-07` (infrastructure existante ; une sauvegarde par bot persona et choix au démarrage, D4) |
| Supprimer le bouton paramètres en haut à droite | `PMB-07` |

## Annexe C — Les quatre décisions à prendre, expliquées simplement (version du 2026-12-27)

*Version réécrite à la demande de l'utilisateur : chaque décision commence par la question exacte,
posée en une phrase, puis décrit la situation actuelle, les réponses possibles telles qu'elles
apparaîtraient à l'écran, et le prix de chaque réponse. « Un arbitrage » veut dire ici : un choix
entre deux solutions où chacune fait perdre quelque chose de différent — le texte dit à chaque
fois ce qui est gagné et ce qui est perdu. Les tailles sont données en pixels de vos captures du
27/12 (votre téléphone affiche 1080 pixels en largeur quand il est debout) : une case du plateau
mesure aujourd'hui ~87 pixels de côté, soit ~6 mm sur l'écran. Toutes les décisions concernent
l'écran de jeu contre l'ordinateur.*

*De haut en bas, votre écran actuel montre : une barre avec le logo ; une carte « Novice Li » sur
deux lignes (le nom, puis les pièces prises en dessous) ; le plateau en bois ; votre carte
« Joueur Humain » sur deux lignes (le nom avec « AU TRAIT », puis les pièces prises) ; une barre
de boutons. Le plateau n'occupe qu'environ 43 % de la hauteur de l'écran, alors que c'est
l'élément principal. L'objectif du chantier, donné par l'utilisateur : rendre le plateau le plus
grand possible, en gardant le logo, tous les chiffres autour du plateau, et l'historique des
coups toujours visible.*

### Décision 1 — Où doivent être les chiffres autour du plateau ?

**La question, en une phrase : les chiffres (1 à 9 en haut et en bas, 10 à 1 à gauche et à droite)
doivent-ils rester écrits sur le bois, ou passer à l'extérieur du plateau, sur le fond de la page ?**

**La situation actuelle.** Sur votre capture, les chiffres sont écrits sur le bois, entre le bord
du plateau et la première ligne de jeu. Cet espace vaut 105 pixels, soit un peu plus que la
largeur d'une case (87 pixels). La largeur du plateau est fixe : elle prend presque tout l'écran.
À l'intérieur du plateau, cette largeur sert à trois choses : l'espace vide à gauche, les cases
entre les lignes de jeu, et l'espace vide à droite. Plus l'espace vide est grand, plus les cases
sont petites. Aujourd'hui, les cases font ~87 pixels ; chez Xiangqi One, elles font ~108 pixels.

**Réponse A — les chiffres restent sur le bois, mais on réduit l'espace vide.**
Concrètement, à l'écran : les chiffres restent exactement où ils sont, simplement plus proches
du bord du bois. L'espace entre le bord et la première ligne passe d'environ 105 à environ
60 pixels. Les cases grandissent : de l'ordre de 100 pixels au lieu de 87.
Le prix de cette réponse : il reste une bande de bois vide autour du jeu, visible sur la
maquette comme un cadre plus fin que l'actuel. Les petits dessins du thème « dessin d'enfant »,
qui décorent cette bande, seront à l'étroit.

**Réponse B — les chiffres passent à l'extérieur du plateau, sur le fond de la page.**
Concrètement, à l'écran : le plateau en bois commence presque au bord du jeu (les pièces de la
première ligne sont presque sur le cadre), et les chiffres sont écrits sur le fond crème autour
du plateau, comme chez Xiangqi One. Ces chiffres n'ont pas besoin de rétrécir le plateau : ils
s'écrivent dans l'espace vide qui existe déjà autour du plateau — les marges entre le plateau et
les bords de l'écran, les paddings de la carte qui l'entoure. Sur les captures du 27/12, le
plateau ne touche pas les bords de l'écran : il y a de la place libre tout autour. Le plateau
garde donc la même largeur qu'en A, avec un espace vide interne encore plus réduit (il ne reste
que le dégagement des pièces du bord) : les écarts entre intersections sont **au moins aussi
grands qu'en A**. Le vrai prix de B est ailleurs : il faut vérifier qu'il y a assez de place libre
autour du plateau pour écrire les chiffres (le « 10 » à gauche, le « 9 » à droite) sans les
entasser, et les chiffres extérieurs doivent rester alignés au pixel près avec les lignes quand
la taille de l'écran change.

**Précision corrigée le 2026-12-27 (une première version de cette annexe affirmait à tort que
B rétrécit le plateau).** D'abord le vocabulaire : au xiangqi, les pièces se posent sur les
*intersections* (les croisements des lignes), pas dans des cases. Ce que ce texte appelle
« taille des cases » est la distance entre deux intersections voisines — l'*écart entre
intersections*. Ensuite, la géométrie correcte, à largeur d'écran totale identique : en A, les
chiffres sont *dans* le plateau, donc la marge interne doit contenir à la fois les chiffres, le
cadre et le dégagement des pièces ; en B, les chiffres sont *dehors*, donc la marge interne n'a
plus qu'à laisser le dégagement des pièces, et les chiffres occupent l'espace libre qui existe
déjà autour du plateau (marges et paddings, visibles sur les captures : le plateau ne touche pas
les bords de l'écran). B ne peut donc pas être plus contraignant que A : B utilise un espace
(dehors) que A laisse vide, tout en libérant l'espace dedans. À titre d'illustration, dans une
maquette HTML/SVG dessinée par le calcul à largeur de plateau identique (900 unités dans les
trois cas), les écarts entre intersections mesurent ~86 unités aujourd'hui, ~97 en A et ~99 en B.
La seule condition de B : vérifier au lot `PMB-01` qu'il y a assez d'espace libre réel autour du
plateau pour les chiffres extérieurs ; si cet espace manque, le plateau devrait rétrécir pour
leur faire place — c'est une mesure à faire, pas une conséquence automatique. Dans les deux
options, tous les chiffres sont conservés.

**Décision prise le 2026-12-27 par l'utilisateur : option B.** Les chiffres passent à l'extérieur
du plateau, sur le fond de la page, dans l'espace vide qui existe déjà autour du plateau ; tous les
numéros sont conservés. Le lot `PMB-01` vérifiera sur captures réelles l'espace libre disponible
autour du plateau (en portrait comme en paysage) et les paddings à utiliser pour les chiffres
extérieurs ; c'est une mesure de mise en œuvre, pas une remise en cause du choix. La variante A
(chiffres dans le bois, marge réduite) ne reste qu'un repli si cette mesure prouvait qu'il n'y a
aucun espace libre utilisable.

### Décision 2 — Quand le téléphone est tourné, la rangée des coups doit-elle rester sous le plateau ?

**La question, en une phrase : téléphone tourné à l'horizontale (mode paysage), la rangée défilante
des coups déjà joués doit-elle rester affichée en permanence sous le plateau ?**

**Pourquoi c'est un arbitrage — entre quoi et quoi.** Deux de vos demandes se contredisent dans ce
format précis : (1) « le navigateur d'historique en bande horizontale, en permanence » et (2) « le
plateau le plus grand possible ». Téléphone debout, les deux sont compatibles : l'écran est grand
en hauteur (844 unités sur votre téléphone), il y a de la place pour la rangée et pour le plateau.
Téléphone tourné, l'écran devient bas (390 unités de haut, soit ~71 mm) : chaque millimètre pris
par la rangée est un millimètre retiré au plateau, sans compensation possible. Il faut donc choisir
laquelle des deux demandes prime *quand l'écran est tourné*.

**La situation actuelle, précisément.** Debout (portrait) : la rangée des coups est la bande
horizontale de la maquette (« 1. C2=5 · 1… H8+7 · 2. H2+3… »), défilante au doigt. Aujourd'hui elle
n'apparaît que si l'écran debout fait au moins 740 unités de haut et qu'au moins un coup a été
joué ; le chantier la rend permanente debout quelle que soit la hauteur. Chaque coup y est un petit
bouton de 44 unités de haut (~8 mm) ; toucher un coup affiche la position d'après ce coup (sans
rien jouer), le coup courant est surligné en rouge, la bande défile toute seule pour garder le coup
courant visible, et un bouton « revenir au coup courant » apparaît quand on regarde en arrière.
Tourné (paysage) : l'écran se réorganise — le plateau à gauche, une colonne étroite de boutons à
droite (196 unités, ~35 mm, grille de 2 colonnes) — et la rangée disparaît complètement. Pour voir
les coups, on touche le bouton « Coups » de la colonne (avec un petit badge du nombre de coups déjà
joués) : un panneau plein écran s'ouvre par-dessus le plateau, avec la liste complète numérotée des
coups et les boutons de lecture (début, précédent, suivant, fin) ; on touche un coup, on referme le
panneau, et seulement alors on revoit le plateau à cette position.

**Les chiffres de l'écran tourné.** Même téléphone tourné : 844 × 390 unités (~152 × 71 mm). La
barre du haut (logo) prend 44 unités (~8 mm). Il reste ~330 unités de haut pour le plateau, ses deux
cartes de joueurs et les boutons. Dans ce format, la taille du plateau est limitée par la *hauteur*
disponible : le logiciel calcule le plateau pour qu'il tienne exactement dans la hauteur restante.
Conséquence directe : toute bande ajoutée sous le plateau rétrécit le plateau de la même hauteur, à
100 %. Une rangée de 44 unités de haut (+ ses marges, ~9 mm au total) représente 11 % de la hauteur
totale de l'écran tourné, et davantage — de l'ordre de 15 % — de la hauteur utile du plateau. C'est
beaucoup plus coûteux qu'en portrait, où la même rangée ne représente qu'environ 5 % de la hauteur
(844 unités) et où le plateau peut en partie compenser en largeur.

**Réponse 1 — rangée permanente seulement debout ; tourné, bouton « Coups » inchangé.**
Concrètement, tourné : le plateau garde toute la hauteur disponible, et voir un coup en arrière
prend trois gestes — toucher « Coups » dans la colonne de droite, choisir le coup dans la liste du
panneau, refermer le panneau pour revoir le plateau. Pendant la consultation, le plateau est caché
derrière le panneau.
Le gain : plateau maximum en paysage, aucun coût. Le prix : le geste pour revoir un coup change
selon l'orientation (toucher direct debout, panneau tourné), et la promesse « toujours visible » ne
vaut qu'en portrait — si vous jouez tourné, la rangée disparaît au moment où vous tournez le
téléphone.

**Réponse 2 — rangée permanente aussi tourné, sous le plateau.**
Concrètement : la rangée s'affiche sous le plateau, sur toute la largeur de la zone plateau (~630
unités, ~114 mm) : on y voit environ 7 coups à la fois, on touche directement le coup voulu, le
plateau reste visible pendant la consultation, et le dernier coup joué est toujours sous les yeux.
Le plateau rétrécit d'autant : avec des boutons de 44 unités, hauteur et largeur du plateau baissent
de l'ordre de 11 à 15 % pendant toute la partie tournée — alors que le plateau tourné est déjà plus
petit qu'en portrait, faute de hauteur. Si la décision 3 retient des boutons fins (36), la perte
descend à environ 9 % de la hauteur totale. À noter avec la décision 1 (option B tranchée) : en
paysage, le plateau est limité par la hauteur et laisse de grandes bandes vides à gauche et à droite
dans sa zone — les chiffres de rangs extérieurs y trouvent leur place gratuitement ; seuls les
chiffres de fichiers (en haut et en bas du plateau) consomment de la hauteur, en concurrence directe
avec la rangée dans cette réponse.
Le gain : même geste dans les deux orientations, « toujours visible » tenu aussi tourné. Le prix :
un plateau tourné durablement plus petit.

**Réponse 3 — rangée permanente aussi tourné, mais dans la colonne de droite.**
Concrètement : la rangée horizontale serait comprimée dans la colonne des boutons (196 unités,
~35 mm de large). Un bouton de coup (« 12… H8+7 ») fait environ 80 unités de large : on ne verrait
que deux coups à la fois, et il faudrait faire défiler cette rangée étroite au doigt à l'horizontale
— le doigt couvre alors presque toute la colonne. Il faudrait en outre caser cette rangée dans la
colonne en plus des boutons d'action, qui y occupent déjà la hauteur disponible : boutons resserrés
ou rangée tronquée.
Le gain : le plateau ne perd rien. Le prix : une rangée en pratique illisible et pénible, moins
utile que le bouton « Coups » actuel qu'elle remplacerait.

**Décision prise le 2026-12-27 par l'utilisateur : NON à un historique horizontal en paysage —
réponse 1.** La bande permanente ne concerne que le portrait. En paysage, le plateau garde toute
la hauteur disponible et l'historique reste accessible par le bouton « Coups » de la colonne de
droite, qui ouvre le panneau de liste actuel — inchangé.

### Décision 3 — Dans la bande des coups, les boutons de chaque coup doivent-ils être épais ou fins ?

**La question, en une phrase : chaque bouton de coup dans la bande défilante doit-il garder sa
hauteur actuelle (44, la hauteur d'un doigt), ou devenir plus fin (36) pour rendre de la place
au plateau ?**

**La situation actuelle.** Chaque coup de la bande est un petit bouton rectangulaire, par exemple
« 2. H2+3 ». Ces boutons font 44 unités de haut : c'est la taille que le projet impose partout
aux éléments tactiles, parce qu'un bout de doigt couvre environ cette surface — on tape juste
sans avoir à viser. Les boutons sont séparés par un petit espace de quelques unités. Si la bande
devient permanente, sa hauteur est prélevée en permanence sur la place du plateau.

**Réponse 1 — des boutons fins (36).** Concrètement : la bande devient environ 8 unités moins
haute, et le plateau gagne ces 8 unités : les cases grandissent d'environ 2 % (de l'ordre de
2 pixels sur votre téléphone — un gain réel mais petit). Le prix : un doigt couvre ~40 unités
de large ; avec des boutons de 36 de haut séparés par quelques unités, on tapera souvent sur le
coup voisin — par exemple on affiche le coup 13 au lieu du coup 14. Ce n'est pas grave : afficher
un autre coup ne joue rien, on revient au coup courant en touchant le dernier bouton de la bande.
Il y a aussi une règle du projet (« tout bouton fait au moins 44 ») à laquelle il faudrait faire
une exception écrite, limitée à cette bande, pour que la réduction tienne en pratique.

**Réponse 2 — des boutons pleins (44).** Concrètement : rien ne change pour les boutons, et le
plateau fait environ 2 % de cases en moins que dans la réponse 1. Sur un petit téléphone debout
(568 unités de haut), les cases descendraient à environ 24–25 pixels — juste au-dessus du minimum
pour rester lisibles, sans marge. Le gain : on tape chaque coup du premier coup, et aucune règle
du projet n'est enfreinte.

**Décision prise le 2026-12-27 par l'utilisateur : réponse 2 — boutons pleins de 44** (« A » au
mockup présenté). Le doigt tient dans le bouton et aucune exception à la règle tactile du projet
n'est nécessaire ; le plateau est ~2 % plus petit que la variante fine, ce qui est assumé. La
variante fine (36) reste réversible en un réglage si un usage ultérieur la réclame.

### Décision 4 — Le bouton « Quitter » doit-il demander « êtes-vous sûr ? » avant d'enregistrer la partie ?

**La question, en une phrase : quand vous touchez le nouveau bouton « Quitter », l'application
doit-elle enregistrer la partie et partir aussitôt, ou d'abord vous demander confirmation ?**

**La situation actuelle.** Le bouton « Quitter » n'existe pas encore. Aujourd'hui, on quitte une
partie contre l'ordinateur en passant par le menu des modes, ce qui déclenche un écran de
confirmation (« votre partie sera sauvegardée, vous pourrez la reprendre »). Le chantier ajoute
un bouton « Quitter » dans la barre du bas : il doit faire la même chose — ranger une copie de la
partie en cours (la position des pièces, les coups déjà joués, le temps restant) dans la mémoire
du téléphone, pour la retrouver plus tard sur l'écran d'accueil grâce au bouton « Reprendre ».
Point crucial : il n'existe qu'**un seul endroit de rangement**. Si une partie y est déjà rangée,
y ranger la partie en cours écrase la précédente définitivement.

**Un exemple concret, en trois jours.** Lundi : vous jouez une partie, vous touchez « Quitter »,
la partie est rangée. Mardi : vous commencez une nouvelle partie. Le soir, vous touchez
« Quitter » pour la ranger à son tour. Question : que devient la partie de lundi ? Tout dépend
de votre réponse ci-dessous.

**Réponse 1 — jamais de confirmation.** Concrètement : un toucher sur « Quitter », la partie en
cours est rangée (écrasant celle de lundi, si elle existe) et l'écran d'accueil s'affiche.
Le prix : dans l'exemple, la partie de lundi est perdue définitivement, sans aucun avertissement.
C'est le seul scénario de perte de données de tout le chantier.

**Réponse 2 — confirmation seulement si une partie déjà rangée serait écrasée.** Concrètement :
dans le cas courant (l'endroit de rangement est vide — partie précédente déjà reprise, ou jamais
rangée), un toucher sur « Quitter » range et part, comme la réponse 1. Dans l'exemple du mardi
(l'endroit est occupé par la partie de lundi), un écran demande : « Une partie déjà sauvegardée
sera remplacée. Continuer ? » avec deux boutons. Le prix : cet écran occasionnel à câbler —
ses textes existent déjà, puisqu'ils servent aujourd'hui pour le changement de mode.

**Réponse 3 — confirmation à chaque départ.** Concrètement : chaque toucher sur « Quitter » ouvre
l'écran « êtes-vous sûr ? », même quand le rangement ne risque rien. Le prix : deux gestes à
chaque sortie de partie, et l'habitude de valider sans lire — au bout de quelques parties, la
confirmation ne protège plus rien tout en continuant de gêner.

**Précision valable pour les trois réponses.** Si le rangement échoue (mémoire du téléphone
pleine ou bloquée), « Quitter » ne doit pas partir : un message d'erreur s'affiche et la partie
reste à l'écran. Le bouton sert à partir sans perdre la partie ; partir en la perdant serait le
contraire de son but.

**Décision prise le 2026-12-27 par l'utilisateur : un quatrième modèle, celui de Xiangqi One —
la sauvegarde est liée au bot persona, une sauvegarde maximum par bot, et le choix se fait au
démarrage.** Concrètement : quitter range la partie dans l'emplacement de son bot, sans jamais
demander confirmation ; les parties contre d'autres bots ont chacune leur emplacement et ne
s'écrasent jamais entre elles. Si une partie sauvegardée existe contre le bot choisi, c'est au
démarrage de la partie contre ce bot que l'utilisateur choisit entre *continuer la partie
sauvegardée* et *commencer une nouvelle partie contre ce bot* (qui remplace alors la sauvegarde
de ce bot seul). Il n'y a donc aucune perte surprise au moment de quitter : le seul remplacement
possible a été choisi explicitement au démarrage. Les réponses 1 à 3 ci-dessus sont écartées.
Note de périmètre : l'instantané actuel (`SoloSnapshotV1`) ne couvre que les quatre personas
prédéfinis — le persona « custom » reste sans reprise, comme aujourd'hui.

### Décision 5 — Thème « dessin d'enfant » : où vont les dessins de la marge ?

**Décision prise le 2026-12-27 par l'utilisateur : déplacer ces dessins à l'intérieur du plateau,
dans les cases.** Contexte : avec la marge 36 (D1), les doodles actuels — soleils, nuages,
étoiles, cœurs aux coordonnées absolues de l'ancienne marge 68 dans `board-drawing.tsx` — seraient
cachés derrière les pièces de bord (le disque de la première intersection couvre de 11 à 61 unités
depuis le bord). Ils sont donc relocalisés aux **centres des cases** de la grille, dessinés sous
les pièces : un centre de case est à ~39,6 unités des intersections voisines et le disque fait ~25 unités de rayon extérieur (24 + stroke ; le `radius + 3` de `PieceArtwork`
n'est que le halo de sélection), donc un dessin de rayon ≤ ~12 unités tient dans le jour entre quatre
pièces sans toucher aucune face, et se révèle quand les pièces bougent. Le décor de rivière
(vagues, poissons, lettrage) reste en place. Les positions sont dérivées de la grille (marge +
indices de case), sans coordonnée absolue héritée de l'ancien viewBox.

*État des arbitrages au 2026-12-27 : **les cinq décisions sont tranchées** — D1 option B
(chiffres hors plateau), D2 bande permanente en portrait seul, D3 puces pleines de 44, D4 une
sauvegarde par bot persona avec choix au démarrage, D5 doodles d'enfant déplacés dans les cases.
Il ne reste aucune décision produit en attente : seuls des relevés techniques de `PMB-01`
(faisabilité du critère cellule/paddings, rendu du jeu cadre-pièce à marge 36, plancher 320×568)
peuvent amender des chiffres du plan. Le premier lot du chantier (`PMB-01`) referra les mesures
sur captures réelles.*

### Addendum du 2026-12-30 — flows PMB-06/07 déplacés en tests unitaires

*Décision de l'utilisateur au fil de la revue de la PR #338, qui amende le plan
initial sur la seule stratégie de test (aucun changement produit).*
Un seul scénario Playwright du plateau mobile contre l'ordinateur est
supprimé de `e2e/mobile-layout.spec.ts` (« a live human-vs-bot match exposes
undo, draw, resign and moves », `mobile-chrome` 34 → 33) : sa couverture
existe en tests unitaires/intégration (`src/tests/home-screen.test.tsx` :
voile et en-tête libre, horloge gelée à la reprise, échec de suppression
conservé au toast, badge + dialogue + reprise après remontage de l'app qui
simule un rechargement ; `src/tests/mobile-board-action-bar.test.tsx` : les
six actions dans l'ordre), et l'assertion `expectNoViewportScroll()` sur la
barre solo en partie réelle est rendue au test existant du même fichier
(revue passe 6). Les quatre autres scénarios cités à l'origine (six actions,
voile, Quitter en pause, toast) n'avaient jamais été écrits en e2e.
Seul l'audit d'accessibilité `axe` en navigateur réel
(`e2e/accessibility.spec.ts`, barre en partie, voile de pause, toast d'accueil)
reste en E2E, car il exige un rendu réel. Compteurs Playwright mobiles après
retrait : `mobile-chrome` 34 → 33 scénarios, `mobile-safari` 16 inchangé (aucun
scénario `@webkit` retiré).

### Addendum du 2026-12-30 (2) — entrée de reprise retirée du menu Plus

*Décision de l'utilisateur (revue de la PR #338).* La feuille « Plus » de
l'accueil ne propose plus de bouton « Reprendre la partie solo » par bot
détenant une partie suspendue, ni son alerte d'échec (`role="alert"`) : les
props `suspendedHumanVsBotMatches`/`onResumeSuspendedHumanVsBot` de
`HomeScreen`, le retour public `resumeSuspendedHumanVsBot` du hook et les clés
i18n `ui.home.resumeHumanVsBot` / `ui.home.resumeHumanVsBotError` (8 langues)
sont retirés. La reprise d'une partie sauvegardée reste possible depuis
l'écran de préparation du bot concerné (badge play → Démarrer → dialogue
Continuer/Nouvelle partie), comme après l'addendum précédent.

### Addendum du 2026-12-30 (3) — pas de sauvegarde avant 2 coups joués ; trait et cadence dans le dialogue de reprise

*Décision de l'utilisateur (revue de la PR #338).* Quitter (barre mobile, voile
de pause ou sortie confirmée changement d'écran) n'écrit plus le slot du bot
quand moins de 2 coups ont été joués : garde `MIN_PLIES_TO_SAVE` dans
`suspendCurrentHumanVsBot` — unique point d'écriture — avec suppression du
toast associé dans `leaveHumanVsBotMatch` ; le départ reste possible et annule
la réponse du bot en attente. Le dialogue de reprise au démarrage affiche en
plus qui a le trait (`snapshot.turn`, libellé `ui.timeControl.toMove`) et la
cadence (`snapshot.clock.control` via `describeLocalizedControl`, clé
`ui.home.resumeChoiceCadence`).

### Addendum du 2026-12-30 (4) — préparation `humanVsBot` en deux écrans

*Décision de l'utilisateur (revue de la PR #338).* L'écran de préparation
solo passe en deux étapes : étape 1, choix du bot et un seul bouton
« Continuer » (`solo-continue-btn`) ; sans sauvegarde pour ce bot, l'étape 2
(camp, cadence, rythme, « Démarrer ») s'ouvre ; avec sauvegarde, le dialogue
de reprise (`humanVsBot-resume-choice-dialog`) se présente d'abord, et
« Nouvelle partie » mène à l'étape 2. « Choisir un autre bot »
(`solo-settings-back-btn`) ramène à l'étape 1 ; un verrouillage du pied
d'écran pendant la transition empêche la surbrillance collée du bouton de
retour au tactile (correctifs `7bc4dc2`, `4b9c2b4`, `9d30490`, confirmés sur
appareil réel).

### Addendum du 2026-12-30 (5) — « Nouvelle partie » n'efface plus la sauvegarde

*Décision de l'utilisateur (revue de la PR #338).* Le mécanisme d'effacement
différé surveillé (`d6eb442`) est abandonné au profit d'une règle simple :
« Nouvelle partie » ne touche à rien ; la sauvegarde suivante du bot (à
2 coups joués ou plus) écrase l'ancien emplacement par construction. Quitter
la nouvelle partie avant 2 coups conserve donc l'ancienne sauvegarde, sans
toast « partie sauvegardée » (correctif `78bc3ad`).

### Addendum du 2026-12-31 — pause : dialogue modal (feuille basse mobile, modale centrée desktop)

*Revues PR #338 (`deaa174`, `e2a6919`, `0e1cc34`, `19e5289`).* Le voile de
pause non-modal (en-tête accessible) est remplacé par un vrai dialogue :
`BottomSheetDialog` (mobile uniquement, packages/ui) branché par viewport,
modale centrée desktop via `ModalShell` ; le fond et Échap ne reprennent pas
la partie, l'en-tête est couvert pendant la pause (choix explicite). Le
registre d'empilement de `ModalShell` et les correctifs de la revue passe 2
(suspension différée au lancement effectif, Paramètres desktop vers les
réglages généraux, bouton Analyser verrouillé en pause) sont consignés dans
le corps de la PR #338.

**Format v2 des sauvegardes (même jour, décision utilisateur).** Le schéma
JSON v1 (mouvements + trait + FEN) est remplacé par un movetext PGN en
notation UCI (`version: 2`, champ `pgn`, terminaison `*`) : ~1,5 Ko pour
200 demi-coups contre ~10 Ko, plafond schéma ~7 Ko contre ~103 Ko. Règles :
décodage strict (rejeu complet avec contrôle de non-terminaison avant
chaque coup et en fin — le parseur seul ne voit pas la nulle par
répétition), tout PGN partiellement illisible est rejeté, plafond de
sérialisation `MAX_SUSPENDED_PLIES = 1024` demi-coups (borne de stockage
uniquement, jamais une règle de nulle : au-delà, la sauvegarde est
simplement ignorée au départ). Restent JSON : réglages fins du bot et
l'horloge. L'historique en mémoire reste un tableau dynamique sans borne
(le cœur n'indexe pas les plis pour la recherche, qui vit dans le moteur).
Aucune migration : le code de migration de l'ancien slot unique et les
anciens noms de moteurs (`hce`/`nnue`) ont été supprimés, le jeu n'ayant
jamais été publié.

**Correctifs de la revue passe 3 (même jour).** D1 : l'échec de sauvegarde
au « Quitter » depuis la pause s'affiche désormais dans le dialogue de
pause lui-même (l'alerte du plateau était inerte derrière le voile et
jamais montée sur desktop) ; le dialogue reçoit le focus initial sur
« Reprendre » (`ModalShell` ne vole plus le focus quand un contenu s'est
auto-focusé). D2 : l'avis « sera sauvegardée / remplacera » de l'écran de
configuration et le dialogue d'interruption ne sont annoncés que dans la
plage sauvegardable [2, 1024] demi-coups, et le saut du choix de reprise
pour le même bot est borné de même (en dessous de 2 demi-coups, rien
n'est écrit : l'ancienne sauvegarde reste proposée). Couverture ajoutée :
reprise d'un autre bot avec suspension de la partie en cours (et abandon
propre si l'écriture échoue, avec pré-vérification de la cible), avis
calculé sur le bot de la partie en cours (B1bis), porte D2 à 0 demi-coup,
blur clavier vs pointeur (M5), alerte d'échec dans la pause. Mineurs :
fermeture du toast « Partie sauvegardée » stabilisée (le minuteur de 5 s
ne se réinitialise plus à chaque rendu).

**Retrait du verrouillage du pied d’écran du setup (même jour, `997bb77`).**
Le blocage `pointer-events` de 150 ms et le floutage daté du focus qui
accompagnaient l’addendum (4) ci-dessus sont supprimés : la plateforme
délivre le clic d’un appui une seule fois, avant le montage des nouveaux
boutons, donc aucun double déclenchement n’est possible. La surbrillance
« appuyé » collée (signalée sur Galaxy S26) est traitée à la source : le
style d’appui des boutons « Continuer » / « Démarrer la partie » est borné
aux pointeurs fins (`pointer-fine:active:`), jamais appliqué sur tactile.
La vérification sur appareil réel du nouveau comportement reste à faire.

**Branche « Quitter désactivé en difficulté sur-mesure » retirée (revue passe 6).**
Présentée comme livrée en PMB-07, elle était inatteignable : la pause et
« Quitter » n'existent qu'en `humanVsBot`, où la difficulté est toujours un
bot prédéfini ; en `lab` ces commandes ne sont pas dessinées. La clé i18n,
les props du dialogue et de la barre mobile, et les phrases de doc
correspondantes (`board-commands.md`) sont supprimées ; les gardes internes
(jamais d'instantané en `custom`) restent, sans surface visible.
