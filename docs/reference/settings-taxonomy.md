# Où se règle quoi — les réglages par type

Ce document répond à une question que le code seul ne rend pas évidente : **pour chaque réglage de
Xiangqi Forge, qui le possède, quand il s'applique, et ce qu'il devient quand on change d'écran ou
qu'on recharge la page.**

Il ne recopie **aucune valeur par défaut, aucune liste de clés, aucun nombre de presets** : ces faits
ont un propriétaire unique, nommé en §6, et `src/tests/docs-integrity.test.ts` échoue si ce document
se remet à les recopier. Ce qui est décrit ici, c'est la **nature** d'un réglage — sa portée, son
moment d'application, ce qu'il n'est pas — parce que c'est exactement ce qui manquait.

---

## 1. Trois catégories, et une seule question pour les distinguer

La question n'est pas « où est le bouton ? » mais **« à quel moment cette valeur est-elle lue ? »**.

| Catégorie | Lue quand | Conséquence |
|---|---|---|
| **Préférence** | À la lecture, et appliquée immédiatement | Persistée dans `localStorage`, retrouvée au rechargement |
| **Paramétrage de début de partie** | Une seule fois, au lancement de la partie | Un brouillon tant que la partie n'est pas lancée ; ensuite la valeur est **gelée** dans la partie |
| **État de session** | Pendant la partie, jamais relu au démarrage | Perdu au rechargement ; ne voyage ni ne s'exporte jamais |

La frontière entre les trois n'est pas cosmétique. Un réglage mal classé produit un défaut visible :
un paramètre de début de partie traité comme une préférence change une partie en cours sous les
pieds du joueur ; une préférence traitée comme un état de session disparaît au rechargement.

## 2. Préférences — ce que l'application retient

Une préférence est **durable** et **relue à l'ouverture**. Elle se décline selon sa portée, qui
répond à la question « ce réglage appartient-il à la personne ou à cette machine ? » :

- **Portable** — la valeur suit la personne : elle décrit un choix, pas un matériel. Une future
  synchronisation de profil pourrait la transporter. Concrètement : langue, mode clair/sombre,
  apparence du plateau et des pièces, affichage des coordonnées, marche/arrêt du son.
- **Appareil** — la valeur décrit la machine en face de l'utilisateur, et ne doit **jamais**
  voyager : le volume de sortie (propriété des haut-parleurs, et le tactile lit à gain fixe), la
  configuration du moteur (URL personnalisées, ressources machine), l'état de la barre latérale
  desktop (une forme d'écran), la bannière d'analyse (une indication d'interface locale).

Le registre `src/modules/preferences/registry.ts` porte cette distinction champ `scope` par champ
`scope`, et expose `portablePreferenceEntries()` : la frontière portable/appareil est donc vérifiable
par programme, pas seulement par cette prose.

### Ce qu'une préférence n'est pas

- **Ce n'est pas une valeur par défaut recopiée.** Le document décrit le réglage, pas sa valeur ;
  une valeur qui apparaît dans deux endroits finit toujours par diverger.
- **Ce n'est pas une propriété de la partie en cours.** Changer le thème ou la langue en cours de
  match est attendu et sans effet sur la partie ; changer le camp, non (§3).

### Le cas du son : deux réglages, une seule intention

Le son est **deux** préférences, pas une : la marche/arrêt, qui est portable, et le volume, qui est
propre à l'appareil. Les séparer n'est pas une coquetterie : un volume invalide ne doit pas
réactiver le son, et un profil ne doit pas emporter le volume d'un autre poste. Un seul réglage
visible (« son coupé ») peut masquer les deux.

## 3. Paramétrage de début de partie — ce qui est gelé au lancement

Ces valeurs se choisissent sur l'écran de préparation, sont **lues une fois** au démarrage de la
partie, puis **ne changent plus** : pour les changer, il faut relancer une partie. Elles sont de
trois natures :

| Paramètre | Nature | Gelé à |
|---|---|---|
| Mode de jeu (partie libre, contre un bot, laboratoire, bot contre bot) | Choix de parcours | L'entrée dans le mode |
| Camp du joueur (rouge, noir, aléatoire) | Choix de partie | Le premier coup |
| Difficulté du bot, ou profil personnalisé | Choix d'adversaire | Le lancement ; les ressources du bot sont figées pour toute la partie |
| Cadence | Choix de partie | Le lancement |
| Preset d'apparence (plateau + pièces) | Choix de partie | Immédiat, mais la valeur reste une préférence (§2) |
| Délai de simulation (partie bot contre bot) | Choix de simulation | Le lancement de la simulation |

Trois règles en découlent, et chacune a déjà été enfreinte quelque part dans ce dépôt :

1. **Un brouillon n'est pas une configuration de match.** Tant que la partie n'a pas démarré,
   modifier la cadence ou le camp n'a aucun effet : c'est une intention, pas un état.
2. **Un formulaire de « prochaine partie » ne vit pas sur le plateau.** L'écran de jeu ne propose
   pas de changer la cadence de la partie suivante : on revient à la préparation. Une valeur
   modifiable en cours de route est une source de confusion, pas une souplesse.
3. **Une valeur gelée ne se dégèle pas par un réglage global.** Modifier les threads ou le hash du
   moteur pendant une partie ne reconfigure ni la recherche en cours ni le bot actif ; la valeur
   nouvelle s'applique à la partie **suivante**. Une reprise de partie regèle les ressources en
   vigueur au moment de la reprise.

Le corollaire le plus subtil : **l'apparence est une préférence, la cadence est un paramètre de
partie.** Les regrouper dans un même écran de réglages ne les rend pas de même nature, et le code
doit continuer à les traiter différemment.

## 4. État de session — ce que l'application n'essaie pas de retenir

Ces valeurs vivent le temps d'un onglet. Elles ne sont **pas** persistées et ne doivent pas l'être :

- l'orientation du plateau et la bascule de perspective ;
- le tiroir et l'onglet mobile ouverts ;
- les interrupteurs d'aides du laboratoire (barre d'évaluation, flèche du meilleur coup, graphe
  d'évaluation, bandeau du moteur) — leur interruption est une intention de session, pas une
  préférence, et leur visibilité est **règle de mode** : le mode décide quelles aides existent, le
  laboratoire décide lesquelles sont allumées ;
- la position consultée dans l'historique.

Une exception volontaire : **la partie suspendue**. Une partie `humanVsBot` peut sauvegarder une partie et une
horloge figées pour la reprendre ; c'est un instantané de match, pas une préférence, et il a son
propre emplacement de stockage, versionné. Une reprise restaure la partie telle qu'elle était, y
compris les ressources du bot de l'instant de la sauvegarde.

## 5. Le tableau de décision

Pour classer un nouveau réglage, poser les questions dans cet ordre :

| Question | Si oui | Si non |
|---|---|---|
| Est-ce que la valeur doit survivre au rechargement ? | Continuer | État de session (§4) |
| Est-ce que la valeur décrit un choix de la personne ? | Préférence **portable** (§2) | Continuer |
| Est-ce que la valeur décrit cet appareil-ci ? | Préférence **appareil** (§2) | Continuer |
| Est-ce que la valeur change ce qui se passe **après** le lancement d'une partie ? | Paramètre de début de partie (§3), à geler au lancement | Reconsidérer : c'est peut-être un état de session |

Un réglage qui ne tombe dans aucune ligne n'a pas encore de propriétaire : il ne faut pas
l'ajouter « en attendant », mais décider d'abord à quelle catégorie il appartient.

## 6. Qui possède quel fait

Ce tableau dit **où aller lire**, jamais **ce qu'il faut y lire**.

| Fait | Propriétaire unique |
|---|---|
| Inventaire des préférences, portée `portable`/`device`, clés de stockage, défauts, migrations | [`src/modules/preferences/registry.ts`](../../src/modules/preferences/registry.ts) |
| Contrats de codec, validation et repli en cas de stockage indisponible | [`src/modules/preferences/contract.ts`](../../src/modules/preferences/contract.ts) |
| Catalogue des thèmes de plateau, de pièces et des presets | [`src/modules/board-ui/themes.ts`](../../src/modules/board-ui/themes.ts) |
| Réglages du moteur : schéma, bornes, défauts, migration | [`packages/core/src/engine/settings.ts`](../../packages/core/src/engine/settings.ts) |
| Cadences intégrées et horloge | [`packages/core/src/time-control/clock.ts`](../../packages/core/src/time-control/clock.ts) |
| Aides d'analyse : registre, état initial, visibilité par mode | [`packages/core/src/game-mode/analysis-aids.ts`](../../packages/core/src/game-mode/analysis-aids.ts) |
| Difficultés des bots et profils | [`packages/core/src/solo-game/constants.ts`](../../packages/core/src/solo-game/constants.ts) |
| Clés et garde-fous du son | [`src/modules/preferences/sound-settings.ts`](../../src/modules/preferences/sound-settings.ts) |
| Instantané de partie suspendue | [`src/modules/solo-game/human-vs-bot-match-storage.ts`](../../src/modules/solo-game/human-vs-bot-match-storage.ts) |
| Écran de préparation et ses contrôles | [`src/modules/app-shell/SetupScreen.tsx`](../../src/modules/app-shell/SetupScreen.tsx) |
| Pourquoi ces frontières existent (portée, non-synchronisation du moteur) | [`roadmap/current/refonte-parametres.md`](../roadmap/current/refonte-parametres.md) §`PREF-01`, et l'inventaire qu'il contient |
| Proposition UX qui a motivé le découpage | [`analyses/reorganisation-parametres.md`](../explanation/reorganisation-parametres.md) |

## 7. Ce qui reste ouvert

- **Le volume sur tactile** : le gain fixe à la lecture attend une écoute réelle sur haut-parleur
  puis au casque avant d'être définitif (`PREF-02`).
- **Le profil synchronisé** : la distinction portable/appareil est en place, mais aucun transport
  n'existe. Elle prépare une décision sans l'anticiper.
- **Le retour arrière du navigateur** sort de l'application au lieu de fermer un panneau (constat
  `PREF-07`, à arbitrer) : c'est un comportement de navigation, pas un réglage, mais il touche
  l'état de session décrit en §4.

Ces trois points sont des renvois, pas des engagements : ils appartiennent à
[la roadmap des paramètres](../roadmap/current/refonte-parametres.md) et à
[la roadmap multi-plateforme](../roadmap/current/multi-platform-roadmap.md).
