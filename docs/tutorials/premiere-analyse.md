# Analyser sa première partie

Ce tutoriel vous fait faire, de bout en bout, le parcours que l'application propose pour étudier une
partie : charger une partie de la bibliothèque, la parcourir, demander sa revue, lire le bilan, puis
lire sur le plateau ce que le moteur aurait joué.

**Ce qu'il faut** : un navigateur récent, quinze minutes, et l'anglais n'est pas nécessaire —
l'interface est traduite en huit langues, dont le français. Pour changer de langue, ouvrez les
réglages généraux depuis l'écran d'accueil (bouton « Plus », puis « Réglages généraux »).

**Ce que vous saurez faire à la fin** : lire une revue de partie, savoir ce que valent ses chiffres,
et reconnaître le cas où elle se trompe.

Vous n'avez besoin de rien installer : c'est une application web, et tous les calculs tournent dans
votre navigateur.

---

## 1. Charger une partie

Au premier lancement, l'application affiche son écran d'accueil et **ne lance aucun moteur** : c'est
volontaire, pour ne pas réserver la mémoire d'un calcul dont vous ne voulez pas encore.

1. Descendez jusqu'à **« Plus »**, puis **« Bibliothèque de parties »**.
2. Une fenêtre s'ouvre sur l'onglet **« Bibliothèque »**. Le catalogue contient **13 parties**. Les
   filtres, de gauche à droite, sont : *★ 10 parties mémorables*, *Toutes (13)*, *Études*,
   *Championnats*, *Élite moderne*. La première sélection en affiche dix ; trois entrées hors
   sélection — un duel historique, une partie de maîtres contemporains et un problème tactique —
   n'apparaissent qu'en vue *Toutes*.
3. Cliquez sur **« 1. 《七星聚会》 — Le Rassemblement des sept étoiles (1808) »**, la première entrée.
   Son panneau de droite affiche son *contexte historique*, sa *configuration* et sa *portée
   historique*.
4. Cliquez sur **« Charger cette partie »**.

L'application quitte l'accueil et passe en **mode Analyse** : le plateau, l'historique des coups et
la barre latérale sont là.

> **Les textes des parties sont en français.** Les titres, les commentaires et les analyses du
> catalogue sont de la prose éditoriale, pas des chaînes d'interface : ils ne suivent pas la langue
> choisie. C'est un choix assumé et non un défaut d'affichage — voir
> [`ADR-024`](../decisions/ADR-024-editorial-catalogue-localisation.md), qui décrit le chantier de
> traduction et pourquoi il est bloqué.

## 2. Se déplacer dans la partie

Un coup joué par un camp s'appelle un **demi-coup**. Une partie complète en compte deux fois plus
que de « coups » au sens courant, et l'application compte toujours en demi-coups : la durée d'une
revue est donc annoncée ainsi.

Les commandes de déplacement, sur ordinateur :

| Geste | Effet |
|---|---|
| `Flèche gauche` / `Flèche droite` | demi-coup précédent / suivant |
| `Flèche haut` / `Flèche bas` | premier / dernier demi-coup |
| `Espace` | lecture automatique, puis pause |
| `F` | retourner le plateau |
| `M` | couper ou rétablir le son |

Deux réserves, qui surprennent en pratique. Les flèches et `Espace` sont **ignorés quand le focus est
sur un bouton**, dans un champ de saisie ou derrière une fenêtre ouverte : c'est voulu, pour qu'un
raccourci ne vole jamais une touche à ce que vous êtes en train de faire. Et `Espace` **ne démarre
une lecture que là où elle est permise** — en mode Analyse et dans un duel d'ordinateurs, pas pendant
une partie où un humain joue.

Faites ceci, dans cet ordre :

1. Allez au **dernier** demi-coup (`Flèche bas`). La position finale s'affiche.
2. Revenez au **premier** (`Flèche haut`), puis avancez de quelques demi-coups.
3. Appuyez sur `Espace` et laissez la partie se dérouler. Le sélecteur de vitesse propose quatre
   cadences : 0,6 s, 1,2 s, 2 s et 3 s par demi-coup. Choisissez **3 s** pour lire au passage.

Arrêtez-vous là. Vous savez maintenant parcourir une partie ; c'est la compétence dont la revue a
besoin, et **pour une raison précise** que le chapitre suivant explique.

## 3. Comprendre ce que le moteur a réellement vu

C'est le point du tutoriel que presque personne ne devine, et il décide de la qualité de tout ce qui
suit.

Le moteur d'analyse **n'évalue qu'une position à la fois : celle qui est affichée**. Chaque fois que
vous changez de demi-coup, il arrête le calcul en cours et en relance un sur la nouvelle position,
après un court délai de 120 ms qui évite de lancer un calcul pour chaque position traversée en
 maintenant une flèche. Une position quittée avant ce délai n'est **jamais** évaluée.

Conséquence directe : **une partie que vous n'avez pas parcourue n'a presque pas d'évaluations**. La
revue du chapitre suivant travaillera alors sur des positions non évaluées, et pour celles-là elle
retombe sur un évaluateur de matériel bien plus grossier. Ce repli a un comportement documenté :

- il ne voit pas une pièce encore sur l'échiquier, donc **laisser un cavalier en prise est classé
  « meilleur coup », précision 100 %** ;
- il félicite le camp qui vient de perdre une pièce ;
- il prend un sacrifice réel — un cavalier donné pour un mat forcé — pour une **gaffe** à 28 % de
  précision.

Le détail des trois cas, avec les seuils et les formules, est dans
[`revue-evaluations-en-direct.md`](../explanation/revue-evaluations-en-direct.md). Retenez la
conclusion pratique : **parcourez la partie avant de demander sa revue**. C'est la seule façon
d'obtenir des chiffres qui parlent de votre jeu et non du matériel capturé.

Pour la partie de l'étape 1, vous avez déjà fait le travail : vous êtes passé au dernier demi-coup,
revenu au premier, et vous avez laissé la lecture automatique traverser la partie. Chaque position
affichée a reçu son évaluation. Laissez le moteur quelques secondes sur la position finale — le
premier rapport utile arrive vers la profondeur 10, et 18 par défaut.

## 4. Demander la revue

1. Repérez l'en-tête **« Tableau des coups »**, au-dessus de la liste des demi-coups, dans la
   colonne de droite d'un écran large. Sur téléphone, le même bouton est en bas de l'onglet
   **« Coups »** du panneau de partie.
2. Cliquez sur le bouton **« Revue de partie »** (icône d'étincelles) qui s'y trouve. Il n'apparaît
   qu'une fois la partie chargée, c'est-à-dire quand il y a au moins un demi-coup.
3. La revue se calcule **immédiatement** : elle ne relance aucun calcul, elle lit les évaluations
   déjà collectées. Aucune barre de progression n'est donc attendue ici.
4. Deux choses s'ouvrent en même temps : une **bannière**, qui résume la partie demi-coup par
   demi-coup, et le **bilan complet** dans une fenêtre.
5. Sur un écran large, la bannière est au-dessus du plateau. Sur téléphone, elle vit dans l'onglet
   **« Coups »**, avec l'historique — donc invisible si vous restez sur un autre onglet.

Le déclencheur fait aussi autre chose : il **bascule l'application en mode Analyse** s'il n'y était
pas. C'est pourquoi une revue lancée depuis une partie contre le robot ne vous laisse pas dans la
partie.

## 5. Lire le bilan

La fenêtre affiche, de haut en bas :

**La précision, par camp.** Un pourcentage pour les Rouges et un pour les Noirs, calculé sur tous les
demi-coups. Sa formule est `100 × exp(-0,0032 × perte)`, où la perte est mesurée en **centipions**
— un centième de pion. Une perte de 100 centipions donne environ 75 %, une perte de 300 environ
40 %.

**La qualité du coup**, en six catégories, avec les glyphes de la notation échiquéenne :

| Catégorie | Glyphe | Quand |
|---|---|---|
| Meilleur coup | `!` | perte ≤ 10 centipions, avec un écart net sur le deuxième meilleur coup |
| Coup brillant | `!!` | coup quasi optimal **et** sacrifice matériel réel, qui garde le gain ou sauve une nulle compromise |
| Excellent / bon | — | perte ≤ 10 centipions sans écart mesuré sur le deuxième coup |
| Imprécision | `?!` | perte de 30 à 90 centipions |
| Erreur | `?` | perte de 90 à 200 centipions |
| Gaffe | `??` | perte de plus de 200 centipions |

**Le guide des glyphes**, qui redit ces seuils en clair dans la fenêtre : c'est là que vous lirez
« perte de plus de 200 à 300 centipions (chute de 2 à 3 pions) » pour une gaffe.

**L'examen de la première erreur.** Un bouton propose « Examiner la première erreur (coup N) » : il
place le plateau sur ce demi-coup, ce qui est le geste le plus utile de toute la fenêtre. Une revue
qui ne sert qu'à lire un pourcentage n'apprend rien ; celle qui vous emmène sur votre premier tournant,
si.

**La bannière**, enfin, reste au-dessus du plateau : elle montre la précision des deux camps, les
compteurs par catégorie et le demi-coup courant. Cliquez sur un demi-coup pour y sauter. La croix
ferme la bannière sans effacer la revue.

## 6. Voir ce que le moteur aurait joué

La revue dit *ce qui* a été mal joué ; le mode Analyse montre *quoi* jouer à la place. Bonne
nouvelle : vous y êtes déjà, et **toutes les aides y sont actives** par défaut.

1. Restez en mode Analyse et revenez sur le demi-coup qui vous intéresse dans la partie étudiée —
   celui de la première erreur, par exemple, que le bilan sait vous montrer.
2. Regardez à gauche du plateau : la **barre d'évaluation** y est, sans rien activer. Elle indique
   quel camp a l'avantage, à la position affichée.
3. Une **flèche** est tracée sur le plateau : c'est le premier coup de la suite que le moteur juge la
   meilleure.
4. Le **graphique d'évaluation** retrace l'avantage, demi-coup après demi-coup, sous le plateau. Il se
   remplit au fur et à mesure que des positions ont été évaluées — d'où l'intérêt du parcours de
   l'étape 2.
5. Le **bandeau du moteur**, lui, ne s'affiche que sur un écran large et seulement si un réglage
   l'autorise : il est rangé dans les **réglages généraux**, et son état par défaut est *désactivé*.
   Cherchez-y la mention du bandeau d'analyse et activez-la si vous voulez le score chiffré, la
   profondeur atteinte et les suites envisagées.

Sur téléphone, la barre d'évaluation est toujours à côté du plateau — sauf sous 360 px de large, où
elle est masquée pour ne pas écraser une case du plateau, et en orientation paysage sur un écran
très bas. Le graphique, lui, vit dans l'onglet **« Analyse »** du panneau de partie.

**Pourquoi ces aides ne s'affichent pas partout** — et c'est la règle la plus importante de tout ce
tutoriel :

| Mode | Aides affichées |
|---|---|
| Analyse | toutes |
| Duel d'ordinateurs | celles compatibles avec le rôle de spectateur : barre, flèche, graphique — **pas** le bandeau |
| Jouer vs Robot, Deux joueurs local | **aucune** |
| Laboratoire | celles que vous avez allumées, une par une |

Dans le laboratoire, les aides sont réglables — trois interrupteurs dans la carte « Aides à
l'écran » du plateau : barre, flèche, graphique — et **toutes éteintes au départ**. C'est le seul
endroit où vous les allumez à la main. Le quatrième, *Bandeau du moteur*, figure dans la liste des
aides mais n'y a pas d'interrupteur : dans le laboratoire, il n'est jamais affiché.

Le motif est la loyauté de la partie : dans une partie où un humain joue, montrer l'avis du moteur
équivaudrait à jouer à sa place. La règle est écrite en un seul endroit du code,
`aidsShownInMode` (`packages/core/src/game-mode/analysis-aids.ts`), et toutes les surfaces la lisent
au lieu de la redécider — le détail est dans
[`engine-boundary.md`](../reference/engine-boundary.md).

## 7. Le piège à connaître

Une revue calculée sur une partie peu parcourue n'est pas moins précise : elle est **systématiquement
flatteuse**. Presque tous les coups y sont « meilleurs », les précisions approchent 100 %, et la
liste des moments critiques est vide. C'est plus trompeur qu'une mesure approximative, parce que rien
dans l'écran ne signale que le moteur n'a pas vu ces positions.

Le remède tient en deux gestes : **parcourir la partie** avant de demander la revue (§3), et
**naviguer jusqu'au dernier demi-coup** pour que la position finale soit évaluée. Le reste — décider
si une analyse unique après la partie, avec un plus gros moteur, vaudrait mieux que cette analyse en
direct — est une question ouverte, instruite par
[`ADR-022`](../decisions/ADR-022-live-analysis-for-review.md).

## Pour aller plus loin

- Le vocabulaire (demi-coup, centipion, gaffe, nulle) : [`glossary.md`](../reference/glossary.md).
- Ce que fait exactement le moteur, et ce qu'il ne fait jamais :
  [`engine-boundary.md`](../reference/engine-boundary.md).
- Les cinq modes et qui joue quoi : [`game-modes.md`](../reference/game-modes.md).
- Les raccourcis clavier et les gardes qui les empêchent de se déclencher au mauvais moment :
  [`board-commands.md`](../reference/board-commands.md).
