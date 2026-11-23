# Surfaces du plateau et raccourcis clavier

Ce document décrit la **liste de commandes unique** qui pilote les trois surfaces du plateau, les
règles qu'elle porte, et les gardes partagés des raccourcis clavier. Les consignes restent dans
[`AGENTS.md` §5.12](../../AGENTS.md).

**Origine.** Extrait de `AGENTS.md` §5.12, comme [`engine-boundary.md`](./engine-boundary.md).

---

## 1. Une seule liste de commandes, trois dispositions

Le plateau est piloté par trois surfaces :

| Surface | Composant |
|---|---|
| Barre d'outils desktop | `BoardToolbar` |
| Bandeau de relecture desktop | `PlaybackControls` |
| Barre d'action mobile | `MobileBoardActionBar`, `layout="bar" \| "rail"` |

Leurs **dispositions** diffèrent à dessein — le desktop répartit ses commandes sur deux bandes, la
barre mobile les entasse sur une. Leurs **règles** ne le peuvent pas.

`board-ui/board-commands.ts` possède à la fois les trois prédicats de mode
(`isSpectatorBoardMode`, `canAutoplayInMode`, `canFlipBoardInMode`) et la liste unique,
`boardCommandsFor(state)`, qui renvoie chaque commande existante dans un mode et un état, son groupe
(`navigation` / `match` / `session` / `board`) et son activation. Une surface lit cette liste via
`hasBoardCommand` et `isBoardCommandEnabled` ; elle ne redérive jamais une condition du genre « est-ce
une partie en cours » ou « la partie est-elle terminée ».

Ajouter une commande, ou changer le moment où elle est proposée, se fait dans `boardCommandsFor`.
`board-commands.test.tsx` vérifie, mode par mode et statut par statut, que chaque surface montre
exactement ce que la liste propose.

Les faits dont la liste a besoin (disponibilité de `undo`, de la nulle, de la revendication, de
l'abandon, chargement de la revue) viennent du contrôleur qui les possède : c'est pourquoi `App.tsx`
construit la liste une fois et la remet aux trois surfaces.

## 2. Deux conséquences assumées

- Le bandeau de relecture desktop **ne propose pas lecture/pause pendant une partie humaine en
  cours** : une relecture y montrerait au joueur une position antérieure pendant que son horloge
  tourne.
- Il n'y a **pas de sélecteur de vitesse pendant une simulation en cours**, où lecture/pause pilote
  la partie elle-même.

`undo`, la nulle et l'abandon n'existent que pendant une partie humaine : une partie terminée
n'affiche donc pas d'`undo` définitivement désactivé, le panneau propose une relecture à la place.

## 3. Les gardes partagés des raccourcis

`keyboard/shortcuts.ts` possède :

| Garde | Ce qu'elle refuse |
|---|---|
| `isTextEntryTarget` | `input`, `textarea`, `select`, `contentEditable` |
| `hasOpenDialog` | la présence d'un `[role="dialog"]` |
| `isShortcutUnavailable` | l'un des deux précédents, ou un événement qu'un autre écouteur a déjà traité |
| `isPlainKey` | `Ctrl` / `Meta` / `Alt` tenus ; insensible à la casse |

Un raccourci qui se déclenche pendant que l'utilisateur tape, ou derrière une fenêtre, est un défaut.

## 4. Les liaisons actuelles

| Touche | Effet | Portée |
|---|---|---|
| `M` | coupe / rétablit le son via `useSoundShortcut` | monté une fois dans la coque, donc valable sur tous les écrans (affordance desktop ; la feuille `⋯` mobile garde son interrupteur) |
| `F` | retourne le plateau | là où le retournement est autorisé |
| `Espace` | démarre une relecture | là où la lecture automatique est autorisée |

Le raccourci de silence pilote `audioService.toggleEnabled()`, la même préférence persistée que la
barre d'outils et l'interrupteur des paramètres : les trois restent donc synchronisés.

Couvert par `sound-shortcut.test.tsx` et `app-wiring.test.tsx` (montés dans la vraie application).
