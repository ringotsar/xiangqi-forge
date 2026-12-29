# Pourquoi les correctifs du moteur Rust sont nécessaires

Les huit correctifs prévus dans la [feuille de route, §2.5.2](../roadmap/current/multi-platform-roadmap.md) visent à intégrer à Xiangqi Forge un moteur conçu à l'origine pour jouer des parties. Ils concernent aussi bien la communication avec l'application que la qualité des analyses, les règles internes et la robustesse. Ils sont **prévus lors de l'intégration du moteur**, et non présentés ici comme déjà réalisés.

---

## 1. Coordonnées numérotées de 1 à 10 (`a1..i10`) — Explication détaillée

### A. Le contexte : comment désigner une case ?

Le plateau de xiangqi comporte neuf colonnes, désignées par les lettres `a` à `i`, et dix rangées. Pour communiquer un coup, l'application et le moteur doivent utiliser les mêmes noms de cases. Le protocole UCI leur permet d'échanger ces indications sous forme de texte : un coup indique une case de départ et une case d'arrivée, par exemple `h3e3`.

Dans Xiangqi Forge, la fonction [posToUciSquare](../../packages/core/src/xiangqi-core/coordinates.ts) numérote les rangées de `1` à `10`, comme Fairy-Stockfish. Ainsi, la première rangée porte le numéro `1` et la dernière le numéro `10`.

### B. Le comportement du moteur d'origine (le problème)

Le moteur d'origine utilise une autre convention dans ses coordonnées ICCS : il numérote les rangées de `0` à `9`. Une même case n'a donc pas le même nom dans les deux systèmes.

Par exemple, la quatrième rangée est notée `3` par le moteur d'origine, mais `4` par l'application. Si le texte est transmis sans conversion, l'application interprète le coup avec un décalage d'une rangée. Le coup peut alors être rejeté ou désigner d'autres cases que celles voulues.

### C. Les deux conséquences concrètes (selon le mode)

1. **En mode Analyse :** la position envoyée au moteur et les coups des variantes retournées doivent être compris de la même façon des deux côtés. Sinon, une flèche peut viser une mauvaise case et une variante peut être inexploitable.
2. **En mode Humain contre Bot ou Bot contre Bot :** un coup envoyé au moteur ou reçu de lui peut être interprété sur la mauvaise rangée et refusé, ce qui empêche la partie de se poursuivre correctement.

### D. La correction et pourquoi elle est critique

La façade UCI prévue dans `uci.rs` doit convertir les coups dans les deux sens en utilisant `a1..i10` : elle traduit les cases internes lorsqu'elle écrit un coup et effectue la traduction inverse lorsqu'elle le lit. Elle doit aussi gérer le numéro à deux chiffres `10`, par exemple dans `b10c8`.

Cette conversion est indispensable : même un moteur qui calcule parfaitement ne peut pas aider l'application si les deux ne parlent pas des mêmes cases.

---

## 2. Coup légal unique (positions forcées) — Explication détaillée

### A. Le contexte : qu'est-ce qu'un « coup légal unique » ?

Au Xiangqi (comme aux échecs), il arrive qu'un joueur n'ait qu'un seul coup possible pour continuer la partie.

Exemple typique : le Roi est en échec (menacé). Le joueur doit absolument déplacer le Roi, ou bloquer l'attaque, ou capturer l'attaquant. S'il n'y a qu'une seule case ou une seule pièce qui peut le faire, c'est un « coup légal unique ».

### B. Le comportement du moteur d'origine (le problème)

Le moteur Rust d'origine a été conçu pour le jeu pur (contre un autre moteur). Pour gagner du temps sur l'horloge, il utilise une astuce :

Il s'arrête très tôt : dès qu'il voit qu'il n'y a qu'un seul coup possible, il coupe sa réflexion après 3 coups complets (soit 6 demi-coups, c'est-à-dire Rouge joue, Noir répond, Rouge joue, Noir répond, Rouge joue, Noir répond).

Il remplace la note : en partie chronométrée, il écrase ensuite la note qu'il venait de calculer par une estimation très rapide (calculée sur seulement 1 demi-coup, soit juste le coup unique) et il n'envoie plus les informations d'affichage (les données pour la barre d'évaluation, les variantes, etc.).

### C. Les deux conséquences concrètes (selon le mode)

#### 1. En mode Analyse (l'écran qui calcule les coups pour vous aider)

Ce qui se passait avant : vous demandez au moteur de calculer 10 coups à l'avance (profondeur 10). Mais comme il n'y a qu'un seul coup possible, le moteur s'arrête à 3 coups (profondeur 3) et s'arrête là.

Le résultat : il ne peut pas vous dire si la position après ce coup forcé est vraiment gagnante ou perdante au bout des 10 coups demandés. L'analyse est incomplète.

La correction : le moteur doit maintenant continuer la réflexion jusqu'à la profondeur demandée (10 coups), même s'il n'y a qu'un seul coup possible à chaque étape. Il envoie ensuite la note complète (gagnant/perdant) et les variantes.

#### 2. En mode Humain contre Bot (ou Bot contre Bot) — la partie en cours

Ce qui se passait avant : le bot joue son coup unique. Mais au lieu d'envoyer la note calculée sur les 3 coups (profondeur 3), il la remplace par l'estimation rapide (1 demi-coup) et n'envoie plus les données d'affichage.

Le résultat : la barre d'évaluation sur l'interface se bloque (elle ne bouge plus) ou affiche un chiffre faux (l'estimation rapide au lieu de la vraie note).

La correction : le moteur doit envoyer les données complètes (la note sur les 3 coups, ou la profondeur demandée) et ne pas écraser l'affichage par l'estimation rapide. La barre d'évaluation reste fluide et affiche la vraie valeur.

### D. Pourquoi c'est critique ?

En Analyse : sans cette correction, vous ne pouvez pas faire confiance aux résultats de l'analyse sur les positions forcées (échecs, mats, etc.).

En Partie : sans cette correction, l'interface utilisateur (la barre d'évaluation) devient inutilisable ou trompeuse dès qu'un bot se retrouve dans une position forcée.

---

## 3. Affichage de la distance au mat — Explication détaillée

### A. Le contexte : compter les coups jusqu'au mat

Un **demi-coup** est le mouvement d'un seul camp. Un **coup complet** comprend le mouvement de Rouge et la réponse de Noir. Lorsqu'un moteur annonce un mat, l'interface doit savoir quelle unité il utilise pour afficher correctement la distance.

Par exemple, si Rouge joue, Noir répond, puis Rouge mate, le mat arrive après trois demi-coups : on l'annonce comme un mat en deux coups (`M2`).

### B. Le comportement du moteur d'origine (le problème)

Le moteur compte en interne la distance au mat en demi-coups. Or le protocole UCI et le [formateur de score de l'application](../../packages/core/src/engine/parser.ts) attendent une distance en coups. Si le moteur envoie directement `3` pour l'exemple précédent, l'interface affiche `M3` au lieu de `M2`.

### C. Les conséquences concrètes et la correction

**En Analyse :** une distance incorrecte donne une mauvaise idée du temps nécessaire pour mater et peut rendre trompeuse la comparaison de deux variantes.

**En Partie :** la barre ou le score affiché peut annoncer un mat à une distance erronée, même si le coup choisi par le bot est bon.

La correction consiste à convertir la distance avant de l'envoyer : pour un mat favorable, `(demi-coups + 1) / 2` ; pour un mat défavorable, `-(demi-coups / 2)`, avec une division entière, conformément aux conventions de la feuille de route. Le signe indique quel camp est en situation de mater ou de subir le mat.

### D. Pourquoi c'est critique ?

La distance affichée doit correspondre à la convention comprise par l'interface. Sans conversion, une information tactique importante paraît précise mais peut être fausse.

---

## 4. Plusieurs pistes (`MultiPV`) et budget de positions (`go nodes`) — Explication détaillée

### A. Le contexte : comparer plusieurs coups et limiter le calcul

Une **variante** est une suite de coups envisagée par le moteur. Avec `MultiPV`, l'application peut demander plusieurs variantes classées, chacune commençant par un coup différent, au lieu de ne recevoir que la meilleure.

Un **nœud** est une position examinée pendant la recherche. La commande `go nodes` fixe un budget de nœuds : elle limite la quantité de travail demandée plutôt que de fixer uniquement une durée ou une profondeur.

### B. Le comportement du moteur d'origine (le problème)

La fonction `rank_moves` existante ne constitue pas une recherche MultiPV complète : elle ne regarde qu'à deux demi-coups et ne vérifie pas le signal d'arrêt entre les coups. Les pistes alternatives risquent donc d'être trop superficielles, et le calcul peut continuer après une demande d'annulation.

L'intégration doit également permettre de respecter une limite de nœuds, afin que les commandes de l'application aient le sens attendu.

### C. Les deux conséquences concrètes (selon le mode)

1. **En mode Analyse :** l'utilisateur peut comparer les meilleures idées, et non seulement le premier choix. Des pistes très superficielles ou qui continuent après un changement de position rendent cette comparaison peu fiable ou peu réactive.
2. **En mode Humain contre Bot ou Bot contre Bot :** [opponent-level.ts](../../packages/core/src/engine/opponent-level.ts) peut choisir parmi plusieurs pistes pour adapter le comportement du bot. Des pistes mal calculées ou un budget ignoré rendent son niveau et son temps de réponse moins maîtrisables.

La correction prévue ajoute une limite `max_nodes` et recherche progressivement les pistes : après avoir trouvé la première, le moteur exclut son coup initial à la racine pour chercher la suivante, puis exclut les coups déjà retenus pour les autres. Il doit respecter le budget et le signal d'arrêt pendant ces recherches.

### D. Pourquoi c'est important ?

Cette correction donne à l'analyse des alternatives comparables et permet aux bots de s'appuyer sur les mécanismes existants de l'application. Elle permet aussi d'interrompre une recherche devenue inutile et de maîtriser son coût.

---

## 5. Retrait du hasard interne et du temps adaptatif — Explication détaillée

### A. Le contexte : qui décide de la variété et du temps de réflexion ?

Un moteur peut ajouter un peu de hasard à ses évaluations pour varier ses coups. Il peut aussi ajuster automatiquement le temps consacré à une position. Ces choix peuvent être utiles dans un moteur autonome, mais Xiangqi Forge possède déjà ses propres réglages et sa propre logique de variété des bots.

### B. Le comportement du moteur d'origine (le problème)

Le moteur d'origine peut ajouter un bruit aléatoire aux notes (`randomness_cp`), adapter lui-même sa recherche (`adaptive`) et interrompre la recherche dès qu'il trouve un mat.

Ces raccourcis ont trois effets possibles : les notes changent sans raison visible, une recherche s'arrête avant la profondeur ou le budget demandé, et le premier mat trouvé n'est pas forcément le plus court.

### C. Les deux conséquences concrètes (selon le mode)

1. **En mode Analyse :** une même position peut recevoir des notes fluctuantes, ou l'analyse peut s'arrêter plus tôt que demandé. Un mat en cinq coups peut être annoncé alors qu'une recherche plus poussée trouverait un mat plus court.
2. **En mode Humain contre Bot ou Bot contre Bot :** le hasard interne s'ajoute à celui que l'application utilise déjà pour choisir parmi les variantes. Le niveau du bot devient alors plus difficile à contrôler.

La correction prévue force `randomness_cp` à zéro. Elle désactive le temps adaptatif en analyse et pour les demandes `go depth` ou `go nodes`. Enfin, elle évite de s'arrêter sur un premier mat non optimal avant la condition `mate_plies <= depth` prévue dans la feuille de route. La variété des bots reste pilotée par l'application à partir de `MultiPV`.

### D. Pourquoi c'est important ?

L'utilisateur doit pouvoir comprendre les résultats et se fier aux limites qu'il a choisies. La séparation des responsabilités permet au moteur de calculer et à l'application de décider comment utiliser ses propositions.

---

## 6. Erreurs dans les règles internes d'attaque et de poursuite — Explication détaillée

### A. Le contexte : reconnaître les menaces

Pour évaluer une position et chercher des coups, le moteur doit savoir quelles pièces attaquent quelles cases et quelles captures sont réellement possibles. Au xiangqi, certaines règles particulières compliquent cette vérification : les Conseillers restent dans leur palais et les deux Rois ne peuvent pas se faire face sur une colonne sans pièce entre eux.

Une pièce **clouée** ne peut pas toujours bouger : si elle quitte sa place et expose son propre Roi, le déplacement est illégal, même si la pièce semble attaquer une cible.

### B. Le comportement du moteur d'origine (le problème)

Trois vérifications internes doivent être corrigées :

- Dans certains tests d'attaque (`is_attacked`), la limite du palais n'est pas vérifiée pour un Conseiller.
- Le rayon du Roi est considéré trop largement à distance, alors que la règle du face-à-face concerne les deux Rois sur une même colonne.
- Dans `profitable_targets`, une cible adverse non défendue peut être considérée comme capturable sans vérifier que la capture est légale, notamment lorsque la pièce attaquante est clouée.

### C. Les deux conséquences concrètes (selon le mode)

1. **En mode Analyse :** le moteur peut voir une menace qui n'existe pas ou mal apprécier une capture. Sa note et les variantes proposées peuvent alors être trompeuses.
2. **En mode Humain contre Bot ou Bot contre Bot :** le bot peut mal choisir son coup ou proposer un coup que l'application refuse. Le cœur TypeScript reste l'arbitre officiel de la partie, mais il ne peut pas rendre juste un calcul effectué avec de mauvaises hypothèses.

La correction prévue vérifie le palais du Conseiller, limite le rayon distant du Roi au face-à-face des Rois, et teste la légalité des captures concernées en jouant puis en annulant le coup (`make_move` / `undo_move`).

### D. Pourquoi c'est important ?

Un moteur doit raisonner sur les mêmes règles que l'application. Sinon, même une recherche profonde peut approfondir une mauvaise compréhension de la position.

---

## 7. Vitesse et mémoire de recherche — Explication détaillée

### A. Le contexte : calculer vite sans perdre les tactiques

La **table de transpositions** (TT) est un carnet de notes en mémoire : le moteur y conserve des résultats pour éviter de recalculer une position atteinte par plusieurs ordres de coups.

La **recherche de calme** (`qsearch`) prolonge quant à elle l'examen des positions tactiques, notamment lorsqu'il reste des captures à considérer. Elle évite par exemple d'évaluer trop tôt un gain de pièce qui serait immédiatement suivi d'une reprise.

### B. Le comportement du moteur d'origine (le problème)

La détection de répétitions (`clone_cycle`) effectue des allocations mémoire répétées. La TT est dimensionnée trop petite pour certaines tailles demandées : une taille puissance de deux peut être divisée par deux par erreur. En outre, le moteur peut mieux distinguer les entrées anciennes et éviter d'examiner certaines captures manifestement mauvaises en recherche de calme.

### C. Les corrections et leurs conséquences concrètes

1. **Répétitions :** remplacer les allocations répétées par un espace fixe sur la pile réduit le travail de gestion mémoire pendant la recherche.
2. **Taille de la TT :** corriger le calcul permet d'utiliser la capacité prévue. Par exemple, demander 16 Mo ne doit pas aboutir à une table dimensionnée pour environ 8 Mo.
3. **Âge des entrées :** conserver un numéro d'âge (`age`) dans l'espace déjà inutilisé de chaque entrée aide à remplacer en priorité les informations les plus anciennes, sans augmenter la taille de l'entrée.
4. **Recherche de calme :** l'élagage delta et l'évaluation statique des échanges (`SEE`) permettent d'écarter prudemment certaines captures jugées peu prometteuses. Le temps ainsi gagné peut servir à examiner d'autres suites.

**En Analyse comme en Partie :** ces changements visent à mieux utiliser la mémoire et à examiner davantage de positions dans un temps donné, notamment sur mobile et dans le navigateur. Ils ne garantissent pas à eux seuls une meilleure force de jeu.

### D. Pourquoi faut-il rester prudent ?

La taille de la TT est un défaut à corriger ; les autres points sont des optimisations à mesurer. Un élagage trop agressif peut écarter un sacrifice qui paraît perdre du matériel mais conduit en réalité à une tactique gagnante. Des tests tactiques et des mesures de performance sont donc nécessaires.

---

## 8. Garde-fous et robustesse — Explication détaillée

### A. Le contexte : protéger le moteur dans les cas limites

Un moteur intégré doit fonctionner pendant de longues recherches, accepter des positions importées et rester fiable même sur des positions inhabituelles créées dans un éditeur. Il doit aussi être testé sur davantage que la seule position de départ.

### B. Le comportement du moteur d'origine (le problème)

Plusieurs limites ou hypothèses peuvent poser problème : un compteur interne peut devenir trop grand, l'horloge système peut sauter, une description de position mal formée peut être acceptée, et une liste de coups trop petite peut ne pas suffire pour une position d'éditeur chargée. Des tests limités à la position initiale peuvent également manquer des erreurs propres au milieu ou à la fin de partie.

### C. Les corrections et leurs conséquences concrètes

1. **Compteur d'historique :** le moteur classe les coups prometteurs à l'aide d'un score `history`. Le plafonner à `±400 000` évite un débordement lors de recherches longues.
2. **Chronomètre :** sur les plateformes natives, utiliser une horloge monotone basée sur `Instant`, plutôt que `SystemTime`, évite qu'un changement de l'horloge système fausse la durée mesurée. En WASM, la feuille de route prévoit une horloge injectée.
3. **Lecture FEN :** un FEN décrit une position sous forme de texte. Vérifier notamment dix rangées exactes, neuf colonnes par rangée et les Rois dans leur palais permet de rejeter des données mal formées au lieu de risquer un plantage.
4. **Liste de coups :** porter `MAX_MOVES` à 160 donne davantage de place aux coups possibles dans les positions d'éditeur très chargées et réduit le risque de troncature ou de plantage lié à une limite trop basse.
5. **Tests `perft` :** ces tests comptent les suites de coups légaux à une profondeur donnée et comparent le résultat à un nombre de référence. Ajouter trois ou quatre positions de milieu de jeu et de finale aide à couvrir des situations comme les clouages ou les écrans de canon, peu représentées au départ.

### D. Pourquoi c'est important ?

**En Analyse :** une position importée ou créée dans l'éditeur doit être vérifiée et analysée sans faire planter le moteur. **En Partie :** un chronométrage fiable et des compteurs protégés limitent les comportements inattendus. Les tests `perft` renforcent la confiance dans la génération des coups, sans remplacer tous les autres tests du moteur.

## À noter côté affichage : le moteur Rust s'affiche en orange

Quand le moteur Rust calcule réellement un coup (en mode choisi directement, ou en secours automatique quand le moteur habituel ne démarre pas), l'application l'indiquera en **orange** : le badge « réflexion » (en partie sans horloge), l'icône animée et le contour de l'horloge du bot (en partie chronométrée) passeront à l'orange. C'est un code couleur simple pour savoir qui calcule : **vert** = moteur habituel, **rouge** = moteur de secours simplifié, **orange** = moteur Rust. Le détail de cette exigence est dans la feuille de route multiplateforme (§2.5.1 et tâche `C-17`).
