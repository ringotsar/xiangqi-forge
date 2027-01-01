# Couper les effets sonores chez les concurrents — fonction de silence et raccourci clavier

**Analyse du 22 décembre 2026**, sur la branche de travail `arena/fb445a5f-xiangqi-forge`
(détachée de `main` au commit `f04e9812c`). Aucun changement de code livré par ce document.
Question posée : parmi Xiangqi One, xiangqi.com, Elephant Chess (et d'autres plateformes xiangqi),
lesquels permettent de couper les effets sonores, et lesquels le font via un raccourci clavier ?

## Réponse courte

| Plateforme | Couper les effets sonores | Forme du réglage | Raccourci clavier dédié |
|---|---|---|---|
| **Xiangqi One** | ✅ | Volume réglable **ou** silence, dans les réglages son (app iOS/Android, notes de version 1.6.x, juillet 2026) [1] | ❓ aucun documenté |
| **xiangqi.com** | ✅ (section « Sound » observée) | Section **Sound** de la page Settings web [2] ; nature exacte du contrôle non lisible publiquement | ❓ aucun documenté (ni touche, ni slash command son) [3] |
| **Elephant Chess** (elephantchess.io) | ✅ | Case « Play sounds » des réglages avancés, persistée en cookie, ajoutée le 24 mai 2026 [4][5] | ❌ aucun (audit du code source ouvert : flèches, Échap, Entrée seulement) [5] |
| **PyChess** (pychess-variants) | ✅ | Settings › Sound : curseur de volume 0–1 (0 = silence) + thème « Silent » [6] | ❌ aucun (`M` = énoncer les coups légaux, accessibilité) [6] |
| **天天象棋 (Tencent)** | ✅ | Interrupteurs « 下棋音效 » (effets de jeu) et musique dans les réglages (guides tiers 2022–2023) [7] | Sans objet (app mobile, pas de raccourci documenté) |
| **Sachess** | ❓ non documenté publiquement | Aucun réglage son de plateau trouvé dans l'aide/FAQ publiques ; seuls micro/caméra des appels de room ont des contrôles [8] | ❓ aucun documenté |
| **Xiangqiful** | ◐ (réglage « sound » listé) | Réglages stockés sur l'appareil : « sound and haptics » (politique de confidentialité) [9] | Sans objet (app mobile) |
| **Xiangqi Forge** (ce dépôt) | ✅ | Bouton sur le plateau + interrupteur dans les paramètres généraux + feuille mobile, préférence persistée | ✅ **`M`** (global, gardes anti-saisie/dialogue/modificateurs) |

Lecture des symboles : ✅ = observé/documenté ; ❌ = absent vérifié dans le code source ouvert ;
❓ = non trouvé dans les sources publiques à la date du relevé — **ce n'est pas une preuve d'absence**
dans un produit fermé ou derrière compte ; ◐ = existence établie, forme exacte non détaillée publiquement.

## 1. Méthode et limites

Trois niveaux de preuve, par ordre de solidité :

1. **Code source ouvert audité localement** — Elephant Chess (`github.com/benckx/elephantchess.io`)
   et PyChess (`github.com/pychess/pychess-variants`), clonés en lecture seule le 22 décembre 2026 :
   recherche des réglages son et de **tous** les gestionnaires `keydown`. Conclusion négative
   possible pour le raccourci clavier.
2. **Documentation et pages publiques renderisées** — pages d'aide, release notes, pages Settings
   et analyses publiques (xiangqi.com, Xiangqi One). Les contrôles sans texte (cases, curseurs)
   n'apparaissent pas dans l'extraction : la présence d'une section « Sound » est établie, pas
   toujours sa forme exacte.
3. **Notes de version de stores et guides tiers** — fiches App Store / Google Play (Xiangqi One),
   guides pas à pas (天天象棋). Datés et parfois anciens : à revalider avant d'en faire des promesses.

Hors champ : le mute système/OS et le « mute site » du navigateur coupent tout, pas seulement les
effets sonores du jeu ; ce ne sont pas des fonctions du produit. De même, chez xiangqi.com,
`/mute USER` et le mute de chat concernent les **joueurs**, pas les effets sonores [3].

## 2. Détail par concurrent

### 2.1 Xiangqi One (xiangqi.one, web + iOS/Android)

- **Silence : ✅, et plus complet que « on/off ».** Les notes de version des stores annoncent :
  « *Sound settings — Adjust the volume or mute game sounds, and your music keeps playing while
  you play* » (version 1.6.x, juillet 2026 ; la fiche courante est en 1.12.0 au 25 novembre 2026)
  [1]. Deux choses y sont notables : un **niveau de volume** en plus du silence, et un traitement
  de la **session audio mobile** qui laisse la musique de fond jouer (pas de ducking forcé).
- **Web : ◐.** Le produit se présente comme le même parcours web/iOS/Android avec compte synchronisé ;
  la parité exacte de l'écran « Sound settings » sur le web n'est pas documentée publiquement.
- **Clavier : ❓.** Aucune page d'aide ni note ne documente de raccourci ; produit d'abord mobile.
  À confirmer par un essai connecté sur le web (`M`, `?`, aide clavier) avant toute affirmation.

### 2.2 xiangqi.com (web + apps)

- **Silence : ✅ au sens « section dédiée ».** La page publique `play.xiangqi.com/settings` rendue le
  22 décembre 2026 comporte trois sections : « Select Language », « **Sound** », « Dark Mode » [2].
  La page d'aide « Sounds » catalogue les signaux (début/fin de partie, coup, capture, échec, échec
  et mat, nulle, coup invalide, minuteur ≤ 30 s, mention dans le chat) mais n'explique pas comment
  les couper [10]. Les release notes confirment une « New Settings Page » dédiée et un menu de
  partie sous le plateau regroupant contrôles et réglages [11].
- **Limite honnête :** le contrôle exact (interrupteur on/off, curseur, choix par son) n'est pas
  extractible du rendu public — les entrées de formulaire n'y ont pas de texte. Un relevé en compte
  connecté est nécessaire pour décrire la forme.
- **Clavier : ❓.** La page des slash commands liste `/dark`, `/flip`, `/pieces STYLE`… et un
  `/mute USER` qui est un **mute de chat** ; aucune commande son, aucune touche documentée [3].

### 2.3 Elephant Chess (elephantchess.io)

- **Silence : ✅, binaire.** Case « Play sounds » (« Play board sounds when opponent joined the
  game, play a move, etc. », default activé) dans le widget de réglages toujours visible à droite,
  section avancée [4]. Le code montre : cookie `setting.play.sounds`, application immédiate à tous
  les plateaux (`updatePlaySounds`) et aux sons de notification « à vous de jouer » et d'arrivée
  d'adversaire [5]. Le changelog date l'ajout au **24 mai 2026** : « *Add cookie-backed play-sounds
  toggle in advanced settings* » [5] — c'est récent ; avant, aucun réglage n'existait là non plus.
- **Pas de curseur de volume** : on/off seulement.
- **Clavier : ❌ (vérifié dans le code).** Les gestionnaires `keydown` du client couvrent la
  navigation au clavier par flèches (arbre de coups), Échap (modales, panneaux de réglages, saisie
  d'annotation), Entrée (puzzle suivant, confirmation de modale) et Entrée dans le chat. Aucune
  touche ne pilote le son [5].

### 2.4 PyChess (pychess.org, open source)

- **Silence : ✅, par le volume.** Settings (roue crantée) › **Sound** : curseur « Volume » 0–1
  (0 = silence effectif, appliqué via `sound.updateVolume()`) et thème sonore dont « Silent »,
  hérité du modèle Lichess [6]. La variante xiangqi y est bien supportée par Fairy-Stockfish [6].
- **Clavier : ❌.** Aucun raccourci de silence. Piège de lecture : la touche `M` y existe, mais sur
  le plateau ayant le focus, elle **énonce les coups légaux** (accessibilité : `legalMoves()` lu à
  voix haute) ; dans la saisie de coups au clavier, `M` sert à passer au champ suivant [6].
  Confondre ce `M` avec un mute serait une erreur d'analyse — utile à savoir avant d'imiter.

### 2.5 Autres plateformes

- **天天象棋 (Tencent, mobile/PC)** : ✅ interrupteurs séparés pour la musique et les effets de jeu
  (« 下棋音效 »), parcours « 我 › 设置 › 对局设置/游戏音乐 » décrit par des guides tiers datés
  (2022–2023, versions 8.0.1 mobile / 4.1.9.3 PC) [7]. Pas de clavier côté mobile ; aucun raccourci
  documenté côté PC. Preuve de niveau 3 : la forme actuelle peut avoir évolué.
- **Sachess (sachess.com)** : ❓ aucune mention d'un réglage son du plateau dans la FAQ et les pages
  publiques relevées ; les seuls contrôles audio documentés sont micro/caméra des appels intégrés
  aux rooms [8]. Ne pas conclure « absent » sans essai sur le plateau.
- **Xiangqiful (app mobile)** : ◐ sa politique de confidentialité liste parmi les réglages stockés
  sur l'appareil « sound and haptics », ce qui établit l'existence d'un réglage son, sans le détailler
  [9]. Clavier sans objet.

## 3. Cas Xiangqi Forge (ancrage dépôt)

Le dépôt couvre déjà les deux fonctions, et la seconde plus loin que les concurrents relevés :

- **Fonction de silence** : bouton `Volume2`/`VolumeX` sur le plateau (`BoardToolbar.tsx`, avec
  `aria-keyshortcuts="M"` et titre « … (M) »), interrupteur dans le dialogue de paramètres généraux,
  et interrupteur dans la feuille d'options mobile — tous alimentés par la même préférence persistée
  `xiangqi_sound_enabled` (défaut : activé) du registre de préférences. Les sons sont procéduraux
  (Web Audio, sans asset) : coup, capture, échec, victoire, défaite.
- **Raccourci clavier** : `M` monté une fois dans la coque (`useSoundShortcut` dans `App.tsx`),
  valable sur tous les écrans, avec les gardes partagées de `keyboard/shortcuts.ts` (jamais pendant
  une saisie texte, jamais derrière un dialogue ouvert, jamais avec Ctrl/Meta/Alt, insensible à la
  casse). Sur mobile, pas de clavier : la feuille `⋯` garde son interrupteur. Voir
  [`board-commands.md`](../reference/board-commands.md) §4 et `sound-shortcut.test.tsx`.
- **Nuance — volume** : la préférence `xiangqi_sound_volume` (défaut 0,75) et `setVolume` existent
  dans le service audio, mais **aucun curseur n'est exposé en UI** à ce jour ; sur tactile, le gain
  par défaut est joué et le volume système de l'appareil reste maître. C'est le seul point où
  Xiangqi One (volume + silence) et PyChess (curseur 0–1) dépassent Forge.

## 4. Synthèse et implications

1. **Le silence est devenu un attendu, pas un différenciateur.** Tous les concurrents structurés
   l'ont : Xiangqi One (volume ou silence), xiangqi.com (section Sound des Settings), Elephant
   Chess (depuis mai 2026 seulement), PyChess (volume à 0 ou thème Silent), 天天象棋 (interrupteurs).
   L'ajout tardif chez Elephant Chess montre une convergence récente du marché sur ce minimum.
2. **Le raccourci clavier est le différenciateur disponible.** Aucun des concurrents relevés ne
   documente de touche dédiée au silence (❌ vérifié dans le code pour Elephant Chess et PyChess ;
   ❓ non documenté pour Xiangqi One et xiangqi.com). Le `M` de Forge — global, gardé, annoncé dans
   le titre du bouton — est en avance ; la réserve est la découvrabilité : « (M) » n'apparaît qu'au
   survol du bouton, et aucune aide clavier ne le liste.
3. **La granularité « volume » est le manque relativé le plus concret.** Deux concurrents offrent un
   niveau, pas seulement un on/off. Forge a déjà le tuyau (`soundVolume` persistée) sans le curseur :
   exposer un slider dans les paramètres généraux comblerait l'écart sans toucher au service.
4. **Placement** : Elephant Chess planque le réglage dans les réglages *avancés* d'un widget latéral ;
   Forge l'a sur le plateau, dans les paramètres et en feuille mobile — trois surfaces synchronisées
   par une même préférence. C'est le bon modèle ; le raccourci vient en quatrième surface, pas en remplacement.
5. **Audio mobile** : la promesse de Xiangqi One (« your music keeps playing ») rappelle que sur
   mobile, couper les SFX ne suffit pas toujours — encore faut-il ne pas interrompre la session
   d'une autre app. Sur le web, ce sujet ne se pose pas de la même façon (contexte Web Audio propre).

**Points à confirmer par essai connecté** (pour transformer les ❓ en ✅/❌) : forme exacte du
réglage Sound de xiangqi.com ; existence d'un raccourci ou d'une aide clavier chez Xiangqi One (web)
et xiangqi.com ; existence d'un réglage son du plateau chez Sachess. Protocole suggéré : compte de
test, partie contre un bot, essai des touches `M`, `?`, flèches, et lecture de tout menu « ? » ou
« Keyboard » — sans créer de contenu public.

## Sources

- [1] Xiangqi One — fiche App Store (notes de version « Sound settings », 1.6.x ; fiche courante 1.12.0, 25 nov. 2026) : <https://apps.apple.com/tw/app/xiangqi-one-chinese-chess/id6759614712?l=en-GB>
- [2] xiangqi.com — page Settings (sections Select Language / Sound / Dark Mode, relevées le 22 déc. 2026) : <https://play.xiangqi.com/settings>
- [3] xiangqi.com — Slash Commands (`/mute USER` = mute de chat ; aucune commande son) : <https://www.xiangqi.com/help/slash>
- [4] elephantchess.io — page d'accueil, widget de réglages (« Play sounds », case Enabled) : <https://elephantchess.io/>
- [5] Elephant Chess — code source ouvert (cookie `setting.play.sounds`, `isPlaySoundsEnabled`, changelog du 24 mai 2026 ; gestionnaires clavier) : <https://github.com/benckx/elephantchess.io>
- [6] PyChess — code source ouvert (`client/sound.ts` : curseur volume 0–1, thème « Silent » ; `chessgroundKeyboard.ts` : `M` = coups légaux) : <https://github.com/pychess/pychess-variants>
- [7] 天天象棋 — guides de désactivation des effets (« 我 › 设置 › 对局设置 › 下棋音效 », 2022–2023) : <https://jingyan.baidu.com/article/f54ae2fc539f335f93b8493a.html>
- [8] Sachess — rooms deux joueurs (appels voix/vidéo intégrés) : <https://sachess.com/play-friends/>
- [9] Xiangqiful — politique de confidentialité (réglages « sound and haptics » sur l'appareil) : <https://lagerland.app/apps/xiangqiful/privacy/>
- [10] xiangqi.com — Chinese Chess Sounds (catalogue des signaux sonores) : <https://www.xiangqi.com/help/sounds>
- [11] xiangqi.com — Release Notes (« New Settings Page », menu sous le plateau) : <https://www.xiangqi.com/releases>
- [12] Lichess — Blind Mode Tutorial (`m` = énoncer les coups légaux possibles sur la pièce sélectionnée, pas un mute) : <https://lichess.org/page/blind-mode-tutorial>
- [13] Lichess Feedback — « Sound mute by one button » (bascule rapide pendant un appel Zoom/Skype ; réponse : Settings › Sound › Silent ou mute de l'onglet) : <https://lichess.org/forum/lichess-feedback/sound-mute-by-one-button>
- [14] Chess.com Help Center — « How do I turn off sound? » (réglage persistant Board & Pieces › Sound) : <https://support.chess.com/en/articles/8704531-how-do-i-turn-off-sound>

**Références dépôt**

- `src/modules/audio/useSoundShortcut.ts` (supprimé depuis par le commit `6aeabec` avec le raccourci `M`), [`src/modules/keyboard/shortcuts.ts`](../../src/modules/keyboard/shortcuts.ts), [`src/modules/preferences/sound-settings.ts`](../../src/modules/preferences/sound-settings.ts)
- [`docs/reference/board-commands.md`](../reference/board-commands.md) §3–4 (gardes des raccourcis, liaison `M`)
- [`docs/explanation/revue-post-partie-moteur.md`](./revue-post-partie-moteur.md) (relevé concurrentiel précédent, même périmètre de plateformes)
