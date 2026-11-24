# Design System & Charte Graphique — Xiangqi Forge

> **Référence visuelle** : ce document formalise l'identité visuelle, les tokens, la typographie et les principes d'interface de **Xiangqi Forge**, à partir de la maquette de référence de l'écran d'accueil (*parchemin chaud, lavis Shan Shui, encre de Chine et rouge cinabre*) et de l'architecture technique en place.

---

## 1. Direction artistique & Positionnement

Xiangqi Forge marie l'**esthétique traditionnelle du Xiangqi (象棋)** — papier de riz, encre de Chine, sceau rouge cinabre, gravure sur bois — à la **clarté fonctionnelle d'un outil d'analyse moderne** :

- **Chaleur éditoriale** : surfaces ivoire/parchemin plutôt qu'un blanc clinique, ponctuées d'accents rouge cinabre.
- **Lisible d'un coup d'œil** : hiérarchie stricte à trois niveaux sur l'accueil (1 action vedette, 2 actions primaires secondaires, 1 accès groupé `Plus`).
- **Zéro distraction en jeu** : les ornements calligraphiques et paysagers (*Shan Shui*) restent cantonnés à l'identité d'accueil ; l'échiquier et la réflexion tactique conservent la priorité absolue dès l'entrée dans une partie.
- **Multi-surface** : conçu nativement pour Desktop, Mobile Web (Chrome Android, Safari iOS) et futures déclinaisons natives, sans défilement sur les écrans principaux (`100dvh`).

---

## 2. Identité de marque & Logotype

### 2.1 Nom et signature

- **Nom officiel** : `Xiangqi Forge` (associé au caractère `象棋` dans les titres documentaires et métadonnées `<title>`).
- **Accroche d'accueil** : *« Jouez, étudiez et progressez au Xiangqi »* (localisée via `src/modules/i18n`).

### 2.2 Symbole officiel (Médaillon du Cavalier)

Le logotype principal est un **médaillon circulaire** inspiré d'une pièce de Xiangqi en ivoire/bois clair :

- **Disque** : cercle crème/ivoire (`#FBF4E1`) doté d'une ombre ambiante douce.
- **Emblème central** : silhouette de Cavalier (*Mǎ*) en encre noire profonde (`#0F0D0E`), orientée vers la gauche.
- **Trait cinabre** : arc de cercle calligraphique rouge cinabre (`#C6020B`) épousant le flanc droit à l'intérieur du disque.

### 2.3 Fichiers et déclinaisons (`public/`)

| Asset | Rôle |
|---|---|
| `public/logo_circle.svg` | Source vectorielle principale du médaillon |
| `public/logo_circle.png` | Déclinaison raster haute définition |
| `public/apple-touch-icon.png` | Icône d'écran d'accueil iOS (`180×180 px`) |
| `public/favicon.png` / `public/favicon.ico` | Icônes d'onglet navigateur (`32×32 px` et multi-tailles) |

### 2.4 Règles d'utilisation du logo

- **Zone d'exclusion** : conserver une marge libre autour du disque au moins égale à **15 % du diamètre**.
- **Tailles minimales** : `64–80 px` sur l'écran d'accueil desktop/mobile standard, `48 px` en mode paysage/compact, `16–32 px` uniquement pour les favicons.
- **Interdits** : ne pas étirer, rogner le cercle, modifier la couleur du croissant cinabre hors déclinaison monochrome, ni apposer le disque sans contraste sur un fond crème identique sans ombre/bordure de séparation.

---

## 3. Palette de couleurs & Tokens

### 3.1 Couleurs de marque & d'accentuation

| Token sémantique | Valeur Hex | Usage |
|---|---|---|
| `brand.cinnabar` | `#C81D24` / `#C6020B` | Accent principal, coups de pinceau, losange séparateur, indicateur d'état actif |
| `brand.cinnabar.light` | `#DC2626` | Début de dégradé du CTA principal (`Jouer vs Robot`) |
| `brand.cinnabar.dark` | `#B80D14` / `#991B1B` | Fin de dégradé du CTA principal, état survol/actif, sélection de texte |
| `brand.ink` | `#0F172A` / `#0F0D0E` | Titre principal, icônes sombres, vague décorative basse |

### 3.2 Surfaces & Neutres — Mode Clair (Référence maquette)

| Token sémantique | Valeur Hex | Usage |
|---|---|---|
| `surface.paper` | `#FAF6EE` → `#F4EDE0` | Fond général parchemin / papier de riz (dégradé subtil) |
| `surface.card` | `#FFFDF9` / `#FFFFFF` | Cartes d'actions secondaires, pilule langue, barre utilitaire |
| `surface.card.muted` | `#EDE6DA` | Bouton tertiaire (`••• Plus`) |
| `surface.badge.warm` | `#FDF0DA` | Pastille circulaire des icônes des cartes secondaires |
| `border.warm` | `#E8DFD1` | Bordures fines des cartes et pilules (`1px`) |
| `border.warm.muted` | `#E0D7C8` | Bordure du bouton `Plus` et séparateurs verticaux fins |
| `text.primary` | `#0F172A` | Titres de cartes, nom de l'application |
| `text.secondary` | `#475569` / `#525866` | Sous-titre d'accueil, descriptions courtes des cartes |
| `scenery.wash.light` | `#D7D1C7` | Brume et plans lointains du lavis *Shan Shui* |
| `scenery.wash.mid` | `#8D887E` | Silhouettes de montagnes et pagode en arrière-plan |

> **Note d'implémentation** : le socle CSS actuel utilise `bg-slate-50` (`#F8FAFC`) comme base neutre et `red-800` pour les accents ; la convergence vers la palette parchemin (`#FAF6EE` / `#FFFDF9` / `#FDF0DA`) s'effectue sans casser le contraste existant ni les thèmes du plateau.

### 3.3 Mode Sombre (Dark Mode)

Activé par la classe `.dark` sur `<html>` et reflété dans `<meta name="theme-color">` (`#020617`) :

| Token sémantique | Valeur Hex | Usage |
|---|---|---|
| `dark.surface.base` | `#020617` (`slate-950`) | Fond principal de l'application |
| `dark.surface.card` | `#0F172A` (`slate-900`) | Cartes d'actions, modales, tiroirs |
| `dark.surface.elevated` | `#1E293B` (`slate-800`) | Contrôles utilitaires, bouton `Plus`, états survolés |
| `dark.border` | `#334155` (`slate-700`) | Bordures des cartes et boutons |
| `dark.text.primary` | `#F8FAFC` (`slate-50`) | Titres et libellés principaux |
| `dark.text.secondary` | `#94A3B8` (`slate-400`) | Descriptions et textes auxiliaires |
| `dark.brand.cinnabar` | `#DC2626` → `#991B1B` | Conservé pour le CTA principal et les repères de marque |

En mode sombre, les ornements *Shan Shui* et traits de pinceau doivent être fortement atténués (`opacity <= 0.12`) afin de préserver la profondeur et le contraste.

### 3.4 Palette du plateau par défaut (`src/index.css` `@theme`)

| Variable CSS | Valeur Hex | Élément |
|---|---|---|
| `--color-xiangqi-board` | `#E8C287` | Fond bois classique du plateau |
| `--color-xiangqi-board-border` | `#8C501E` | Bordure du plateau |
| `--color-xiangqi-board-line` | `#6B3A11` | Lignes de la grille et rivière |
| `--color-xiangqi-palace` | `#7E4215` | Diagonales des palais |
| `--color-xiangqi-red-piece` | `#C0262D` | Pièces rouges |
| `--color-xiangqi-black-piece` | `#1E293B` | Pièces noires |
| `--color-xiangqi-wood-light` | `#F4EDE2` | Reflet bois clair |
| `--color-xiangqi-wood-dark` | `#2A1A0F` | Ombre bois foncé |

### 3.5 Accessibilité & Contraste

- Respecter un ratio minimum **WCAG AA** (`>= 4.5:1` pour les textes courants et descriptions, `>= 3:1` pour les grands titres, icônes fonctionnelles et bordures de focus).
- Toujours conserver un anneau de focus visible (`focus-visible:ring-2 focus-visible:ring-red-500/60`) pour la navigation clavier.

---

## 4. Typographie

### 4.1 Polices et usages dans l'application

L'interface utilise `Outfit` pour le texte courant (`font-sans`) et `JetBrains Mono` pour le
texte à chasse fixe (`font-mono`), dont les caractères ont la même largeur. Le navigateur choisit
la première police disponible dans chaque liste ; le résultat peut donc varier selon l'appareil
et les caractères affichés.

| Police ou famille | Où elle est utilisée | Si elle n'est pas disponible |
|---|---|---|
| `Outfit` (`font-sans`) | Textes courants de l'accueil, de la préparation et du plateau : titres, boutons, descriptions et fenêtres de dialogue. | Polices système sans empattement, puis `sans-serif`. |
| `JetBrains Mono` (`font-mono`) | Horloges, évaluations, historique des coups, réglages et champs de partie : emplacements détaillés ci-dessous. | Polices système à chasse fixe, puis `monospace`. |
| `Noto Serif SC` | Inscriptions de la rivière, notation traditionnelle des coups, titres chinois de parties et caractères de certains thèmes de pièces. | Pour `font-chinese` : `PingFang SC`, `Microsoft YaHei`, puis `serif`. Pour les pièces : `serif`. |
| `Cinzel` | Lettres de certains thèmes de pièces et rendu occidental des pièces lorsqu'aucun thème ne fournit sa police. | `Inter`, puis `sans-serif`. |
| `Inter` | Lettres de certains thèmes de pièces ou remplacement de `Cinzel`. | Selon le thème : `-apple-system` puis `sans-serif`, ou directement `sans-serif`. |
| `Comic Sans MS` et `Chalkboard SE` | Chiffres des coordonnées du plateau dessiné à la main. | `sans-serif`. |

Les listes de remplacement définies dans l'application sont :

- `font-sans` : `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `Roboto`, `Helvetica Neue`,
  `Noto Sans`, `Arial`, `sans-serif`, puis `Apple Color Emoji`, `Segoe UI Emoji`,
  `Segoe UI Symbol` et `Noto Color Emoji` pour les symboles et émojis.
- `font-mono` : `ui-monospace`, `SFMono-Regular`, `Menlo`, `Monaco`, `Consolas`,
  `Liberation Mono`, `Courier New`, puis `monospace`.

`Outfit`, `Inter`, `JetBrains Mono`, `Cinzel` et `Noto Serif SC` sont demandées à Google Fonts par
[`index.html`](../../index.html) ; les autres familles nommées ci-dessus dépendent de l'appareil.
Si le téléchargement échoue ou n'est pas encore terminé, le navigateur utilise les polices de
remplacement.
Leurs listes et leurs usages sont définis dans [`src/index.css`](../../src/index.css),
[`themes.ts`](../../src/modules/board-ui/themes.ts),
[`PieceArtwork.tsx`](../../src/modules/board-ui/PieceArtwork.tsx) et
[`BoardCoordinates.tsx`](../../src/modules/board-ui/BoardCoordinates.tsx). Les inscriptions
traditionnelles de la rivière forment `楚河漢界` (Chu River, Han Border / rivière Chu, frontière
Han) ; dans le thème dessiné à la main, le mot « RIVIÈRE » est tracé et n'utilise pas de police.

Le nom **Xiangqi Forge** sur l'accueil est lui aussi dessiné en contours vectoriels à partir de
`Noto Sans ExtraBold 800` : la police n'est ni fournie ni chargée à l'exécution pour ce nom.
La source et sa licence figurent dans
[`HomeWordmark.tsx`](../../src/modules/board-ui/HomeWordmark.tsx).

#### Où apparaît `Outfit` ?

`Outfit` est la police du texte ordinaire : elle s'applique à tous les textes des écrans et
fenêtres ci-dessous, sauf aux éléments explicitement attribués à une autre police dans les
sections suivantes. Si elle ne contient pas un caractère, le navigateur le dessine avec une
police de remplacement.

| Écran ou fenêtre | Éléments concernés |
|---|---|
| Accueil | Accroche, titres et descriptions des actions, choix de langue et de thème, contenu et commandes du menu « Plus ». Le nom dessiné **Xiangqi Forge** fait exception. |
| Préparation des quatre modes | Titres des modes, choix de l'adversaire et de la couleur, libellés, descriptions, choix de cadence, aides d'analyse et boutons de démarrage ou de retour. La fenêtre de cadence personnalisée utilise aussi `Outfit` pour ses titres, libellés, messages et boutons. |
| Plateau, tous modes | Nom des joueurs, indications de tour et infobulles ; intitulés et boutons des panneaux de partie, de la barre latérale et des commandes du plateau ; coordonnées ordinaires autour de la grille ; événement, lieu et ronde au-dessus du plateau. |
| Analyse et revue | Titres et libellés de la barre et du graphique d'évaluation, du bandeau du moteur et de la revue ; commentaires des coups, textes explicatifs, noms de joueurs et boutons de la revue. Dans les réglages du moteur, le libellé `ELO` à côté de l'estimation utilise explicitement `Outfit`. |
| Mobile | Titres et boutons de l'en-tête, de la barre d'actions et des panneaux des coups, de l'analyse, des aides et des options. |
| Fenêtres communes | Titres, descriptions, libellés et boutons des réglages généraux, de l'apparence du plateau et des pièces, du moteur et de l'adversaire personnalisé ; bibliothèque, importation, licence, confirmation d'abandon ou de changement de mode, fin de partie et revue. Le message d'erreur général utilise aussi la police par défaut. |
| Pièces occidentales | Le petit caractère chinois au-dessus de la lettre hérite de la police de l'interface : un caractère absent d'`Outfit` est dessiné par une police de remplacement. La lettre principale utilise la police du thème de pièces. |

#### Où apparaît `JetBrains Mono` ?

| Écran ou fenêtre | Éléments concernés |
|---|---|
| Préparation et panneaux de partie | Résumé de la cadence, champs numériques de la cadence personnalisée, estimation de la force et niveau de l'adversaire ; dans le laboratoire, valeurs de ses réglages. |
| Plateau, au-dessus et au-dessous du jeu | Temps restant de chaque joueur et estimation de son classement ; date et résultat de la partie lorsqu'ils sont affichés. Dans le panneau des pendules, le temps restant utilise aussi cette police. |
| Plateau, historique des coups | Numéros des coups, repère de position initiale, notation occidentale et symboles d'annotation, y compris les boutons qui les ajoutent. La notation chinoise traditionnelle conserve `Noto Serif SC`. |
| Plateau d'analyse et laboratoire | Nombre sous la barre d'évaluation et numéro du coup dans le graphique ; dans le bandeau du moteur, indicateur du moteur, état, profondeur, vitesse de recherche, évaluations et suites de coups proposées. Sur mobile, la barre compacte affiche aussi l'évaluation et la profondeur. Le nombre inscrit dans la barre verticale elle-même utilise `Outfit`. |
| Revue et fin de partie | Résultat, raison et nombre de coups dans la fenêtre de fin ; dans le bandeau de revue, noms et pourcentages de précision ainsi que numéro et camp du coup courant ; dans la revue complète, pourcentages de précision, nombres de coups et symboles d'annotation. |
| Bibliothèque et importation de partie | Année et résultat dans la liste des parties, aperçu du texte PGN et champ où coller une partie. |
| Réglages du moteur et adversaire personnalisé | Indicateurs des moteurs, adresse du service distant, estimation de force et valeurs des réglages du moteur ; estimation de force, valeurs des curseurs et seuil d'acceptation de nulle de l'adversaire personnalisé. |
| Autres éléments | Raccourci du son dans les réglages ; compteurs des coups et des aides sur mobile et numéro du coup dans le panneau mobile ; indication de licence et taille du téléchargement dans la fenêtre de licence ; informations de version dans la barre latérale en développement. |

#### Où apparaissent les autres polices ?

| Police | Emplacements précis |
|---|---|
| `Noto Serif SC` | Inscriptions de la rivière sur le plateau, sauf pour le plateau dessiné à la main ; notation traditionnelle dans l'historique des coups ; titre chinois dans la liste et la fiche d'une partie de la bibliothèque ; sous-titre `象棋分析器` (xiangqi analyser / analyseur de xiangqi) sous le nom de l'application dans la barre latérale développée ; caractères des thèmes de pièces qui la choisissent, sur le plateau, dans les pièces capturées et dans les aperçus. |
| `Inter` | Lettres principales des thèmes de pièces qui la choisissent, sur le plateau, dans les pièces capturées et dans les aperçus du sélecteur d'apparence ; remplacement de `Cinzel` pour les lettres des pièces occidentales. |
| `Cinzel` | Lettre principale des thèmes de pièces qui la choisissent, sur le plateau, dans les pièces capturées et dans les aperçus. Elle sert aussi au rendu occidental d'une pièce sans police de thème. |
| `Comic Sans MS`, puis `Chalkboard SE` | Numéros des lignes et colonnes autour du plateau dessiné à la main. Les pièces de ce thème sont des dessins, pas des lettres : leur affichage n'utilise donc pas ces polices. |
| `sans-serif` | Les points ou le poisson représentant la rivière dans les miniatures du sélecteur d'apparence utilisent directement la famille générique `sans-serif`. |
| `Noto Sans ExtraBold 800` | Origine des contours du nom de marque sur l'accueil uniquement ; ce dessin ne charge pas la police. |

Les familles choisies par les thèmes de pièces sont déclarées dans
[`themes.ts`](../../src/modules/board-ui/themes.ts). Une police de remplacement ne s'affiche que
si la police précédente manque ou ne contient pas le caractère demandé ; elle n'a pas d'autre
emplacement réservé dans l'interface. La configuration des pièces dessinées à la main prévoit
également `Inter` après `Comic Sans MS` et `Chalkboard SE`, mais les pièces de ce thème étant des
dessins, cette liste n'est pas utilisée pour les afficher.

### 4.2 Échelle typographique de référence (Accueil)

| Élément | Taille | Graisse | Interlignage / Approche |
|---|---|---|---|
| Nom de marque (`Xiangqi Forge`) | Hauteur `28 px`, puis `30 px` à partir de `sm` | Contours de `Noto Sans ExtraBold 800` | Dessin vectoriel, couleur `text.primary` |
| Sous-titre d'accroche | `14–15 px` | `400`–`500` | Fluide, couleur `text.secondary` |
| Titre de carte d'action | `16–17 px` | `600`–`700` | Net, 1 ligne sur mobile |
| Description de carte | `13 px` | `400` | `1.35`, masquée uniquement sur très faible hauteur paysage (`<= 520 px`) |
| Bouton `Plus` | `15 px` | `600` | Centré avec icône `Ellipsis` |
| Champs de saisie tactiles | `>= 16 px` | `400` | Obligatoire sous `@media (pointer: coarse)` pour empêcher le zoom automatique sur Safari iOS |

---

## 5. Éléments décoratifs & Motifs graphiques

La maquette introduit un habillage identitaire léger qui encadre la composition sans alourdir le rendu :

1. **Coup de pinceau supérieur gauche** : trace calligraphique rouge cinabre à bordure texturée entrant depuis l'angle haut-gauche derrière la pilule de langue.
2. **Paysage *Shan Shui* en lavis** : chaînes de montagnes brumeuses et silhouette de pagode sur le flanc droit, centrées derrière le médaillon et le bloc titre, avec un fondu doux vers le fond parchemin.
3. **Séparateur au losange rouge (`◆`)** : deux filets horizontaux très fins s'estompant vers l'extérieur encadrent un petit losange cinabre (`6–8 px`) entre l'accroche et les cartes d'action.
4. **Vague inférieure** : double ruban en pied d'écran associant encre sombre (`#0F172A`) et filet cinabre (`#C81D24`) pour ancrer visuellement le bas du viewport.

> **Contrainte de performance** : tous ces ornements doivent rester en SVG léger, dégradés CSS ou images statiques optimisées — **aucun filtre SVG (`feGaussianBlur`, `feTurbulence`)** coûteux sur les écrans mobiles.

---

## 6. Composants & Hiérarchie d'interface

### 6.1 Barre d'en-tête utilitaire

- **Alignement** : une ligne horizontale en haut de l'écran, respectant `--safe-top` et tenant dans `320 px` de largeur minimale.
- **À gauche — Sélecteur de langue** : pilule autonome (`rounded-full` ou `rounded-xl` très arrondi), fond `surface.card`, bordure `border.warm`, ombre légère, affichant l'indicateur de langue + chevron.
- **À droite — Barre utilitaire groupée (4 actions)** : capsule unifiée (`surface.card`, bordure `border.warm`, séparateurs verticaux `1 px` entre boutons) regroupant :
  1. Bascule Clair / Sombre (état actif souligné d'un court trait rouge cinabre `#C81D24`).
  2. Sélecteur de thème du plateau (`Palette`).
  3. Réglages du moteur (`Sliders`).
  4. Licence & mentions (`Scale`).
- Chaque zone cliquable garantit une cible tactile de **`44×44 px` minimum**.

### 6.2 Pile de cartes d'action (Accueil)

1. **Niveau 1 — Carte CTA principale (`Jouer vs Robot`)**
   - Fond : dégradé rouge cinabre (`#DC2626` → `#B80D14`) avec texture diagonale subtile de coup de pinceau et ombre teintée rouge (`0 10px 24px -6px rgba(185, 28, 28, 0.32)`).
   - Badge icône : cercle translucide sombre (`rgba(0, 0, 0, 0.16)`) avec icône `Bot` blanche, suivi d'un **séparateur vertical fin** (`rgba(255, 255, 255, 0.28)`) avant le bloc texte.
   - Textes blancs (titre gras + sous-titre légèrement adouci `rgba(255, 255, 255, 0.88)`), chevron droit blanc.
2. **Niveau 2 — Cartes d'action secondaires (`Laboratoire`, `Analyse`)**
   - Fond `surface.card` (`#FFFDF9`), bordure `border.warm`, rayon `16–20 px` (`rounded-2xl`), ombre douce (`0 4px 14px rgba(15, 23, 42, 0.05)`).
   - Badge icône : cercle plein crème abricot (`#FDF0DA`) avec icône linéaire en encre sombre (`FlaskConical`, `Sparkles`).
   - Titre sombre, description en `text.secondary`, chevron droit sombre.
3. **Niveau 3 — Pilule d'accès étendu (`••• Plus`)**
   - Fond sable neutre (`#EDE6DA`), bordure `border.warm.muted`, texte centré, ouvrant une modale / *bottom-sheet* (`ModalShell`) contenant : *Deux joueurs local*, *Bot vs Bot*, *Parties mémorables* et *Importer PGN / FEN*.

### 6.3 Iconographie

- **Jeu d'icônes UI** : `lucide-react` exclusivement, trait linéaire homogène (`strokeWidth={1.75}` à `2`), taille `20 px` (`w-5 h-5`) dans les cartes et `16–18 px` dans la barre d'en-tête.
- **Pièces du plateau** : restent indépendantes de `lucide-react` (rendu SVG dédié dans `PieceArtwork.tsx` / `PieceIcon.tsx`), soumises aux thèmes `chinese`, `western` et `fantasy`.

### 6.4 Rayons, bordures & élévation

| Élément | Rayon | Bordure | Ombre |
|---|---|---|---|
| Cartes d'action (`Jouer`, `Laboratoire`, `Analyse`) | `18 px` (`rounded-2xl`) | `1 px` (`border.warm`) | Douce, diffusion verticale |
| Bouton `Plus` | `16 px` | `1 px` (`border.warm.muted`) | Très légère ou nulle |
| Pilules d'en-tête | `9999px` (capsule) | `1 px` (`border.warm`) | Légère (`shadow-sm`) |
| Modales / Bottom-sheets (`ModalShell`) | `20–24 px` | `1 px` adaptée au thème | Prononcée avec voile d'arrière-plan |

---

## 7. Ergonomie, Responsive & Motion Design

### 7.1 Contraintes de mise en page (`src/index.css`)

- **Zéro scroll obligatoire** : `.home-screen`, `.setup-screen` et `.app-shell` utilisent `height: 100dvh; overflow: hidden; overscroll-behavior: none;`.
- **Portrait compact (`max-height: 600 px`, ex. `320×568`)** : réduction de la taille du médaillon (`3rem`), resserrement des espacements verticaux et hauteur minimale des cartes ramenée à `50 px`.
- **Paysage mobile (`orientation: landscape` et `max-height: 520 px`, ex. `844×390`)** : bascule automatique en **2 colonnes** (identité à gauche, grille d'actions `2×2` à droite, descriptions masquées).
- **Zones sûres (`env(safe-area-inset-*)`)** : appliquées sur les 4 bords via `--safe-top`, `--safe-right`, `--safe-bottom`, `--safe-left`.
- **Cibles tactiles** : minimum `44×44 px` sur tout contrôle interactif sous `@media (pointer: coarse)`.

### 7.2 Animations & Mouvement

| Interaction | Durée & Courbe | Règle |
|---|---|---|
| Survol / transition de thème | `150 ms ease` | Fluide sur bordures, fonds et ombres |
| Glissement standard d'une pièce | `280 ms cubic-bezier(0.35, 0, 0.15, 1)` | `.xiangqi-piece` |
| Mouvement en L du Cavalier | `310 ms cubic-bezier(0.35, 0, 0.15, 1)` | Décomposition orthogonale puis diagonale |
| Retournement du plateau | `660 ms` (`--flip-duration`) | `.xiangqi-piece-flipping` |
| Préférence système réduite | `<= 1 ms` | Respect strict de `@media (prefers-reduced-motion: reduce)` |

---

## 8. Gouvernance & Correspondance avec le code

| Domaine de la charte | Fichier(s) source(s) |
|---|---|
| Polices, `<title>`, `theme-color`, script anti-flash | `index.html` |
| Tokens `@theme`, safe areas, règles zéro-scroll, animations | `src/index.css` |
| Logo et favicons | `public/logo_circle.svg`, `public/logo_circle.png`, `public/favicon.*`, `public/apple-touch-icon.png` |
| Écran d'accueil de référence | `src/modules/board-ui/HomeScreen.tsx` |
| Contexte Clair / Sombre | `src/modules/theme/theme-context.tsx` |
| Thèmes plateau & pièces | `src/modules/board-ui/themes.ts` |
| Validation visuelle mobile | `e2e/mobile-visual.spec.ts`, `e2e/mobile-layout.spec.ts` |

### Règle de mise à jour

1. Toute évolution de couleur de marque, typographie ou hiérarchie d'écran doit mettre à jour **ce document** et les tokens correspondants dans `src/index.css` / `HomeScreen.tsx`.
2. Tout ajout de thème de plateau dans `src/modules/board-ui/themes.ts` doit garantir la lisibilité des sinogrammes à petite taille (mobile `320 px`) et passer les contrôles `lint`, `format:check`, `test` et `test:e2e:mobile`.
