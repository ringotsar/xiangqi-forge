# Pourquoi les correctifs du moteur Rust sont nécessaires

**Réponse :** oui, les 8 correctifs demandés dans la [feuille de route, §2.5.2](../roadmap/current/multi-platform-roadmap.md) sont très cohérents. Ils servent un même objectif : transformer un moteur conçu au départ pour jouer seul dans son coin en un moteur fiable, compatible avec l'interface et les règles de Xiangqi Forge, aussi bien pour jouer contre un bot que pour analyser une partie.

Une seule nuance : les points 1 à 6 et 8 corrigent de vrais défauts de compatibilité, de règles ou de solidité, tandis que le point 7 mêle un défaut de mémoire à des optimisations de vitesse (utiles sur téléphone et dans le navigateur, mais à tester avec soin pour ne pas affaiblir le jeu tactique).

Voici ce que fait chaque modification, en langage simple.

---

### 1. Coordonnées numérotées de 1 à 10 (`a1..i10`) — *Critique*

- **Le principe :** pour dialoguer avec un moteur, l'application utilise le protocole **UCI** (un langage texte standard qui permet d'envoyer une position et de recevoir un coup). Un plateau de xiangqi compte 9 colonnes (`a` à `i`) et 10 rangées.
- **Le problème :** le moteur d'origine numérote les rangées de `0` à `9`. Or notre application — dans le module `xiangqi-core` (règles et plateau), fichier [coordinates.ts](../../packages/core/src/xiangqi-core/coordinates.ts), fonction [posToUciSquare](../../packages/core/src/xiangqi-core/coordinates.ts#L28) qui convertit une case en texte UCI — et Fairy-Stockfish les numérotent de `1` à `10`.
- **Exemple concret :** si le moteur veut jouer sur la 4e rangée, il écrit `3` (en comptant depuis `0`). L'application comprendrait la 3e rangée (en comptant depuis `1`) : le coup serait décalé d'une case et rejeté.
- **Pourquoi c'est cohérent :** sans cette traduction, le moteur et l'application ne peuvent tout simplement pas jouer ensemble.

### 2. Coup légal unique — *Critique*

- **Le principe :** quand un joueur n'a qu'un seul coup autorisé (par exemple pour sortir d'un échec), un moteur de jeu pur joue ce coup tout de suite pour économiser du temps à la pendule.
- **Le problème :** le moteur d'origine coupe sa réflexion très tôt (6 demi-coups, soit 3 coups complets) même en mode analyse. En partie chronométrée, il écrase ensuite la note qu'il venait de calculer par une estimation bâclée à 1 demi-coup et n'envoie pas les informations d'affichage.
- **Ce que ça change pour toi :** en analyse, tu veux savoir si la position après ce coup forcé est gagnante ou perdante ; en partie, la barre d'évaluation afficherait une note fausse ou resterait figée.
- **Pourquoi c'est cohérent :** indispensable pour garder une analyse honnête et un affichage cohérent sur les positions forcées.

### 3. Affichage de la distance au mat — *Critique*

- **Le principe :** un **demi-coup** est le mouvement d'un seul camp (Rouge joue = 1 demi-coup ; Noir répond = 2 demi-coups). Un **coup complet** correspond à un aller-retour.
- **Le problème :** en interne, le moteur compte la distance jusqu'à l'échec et mat en **demi-coups**. Or notre module `engine` (dialogue avec les moteurs), dans le fichier [parser.ts](../../packages/core/src/engine/parser.ts) (qui lit les réponses texte UCI), fonction [formatEngineScore](../../packages/core/src/engine/parser.ts#L22), attend des **coups complets** comme le veut le protocole UCI.
- **Exemple concret :** si Rouge mate en 3 demi-coups (Rouge joue, Noir répond, Rouge mate), il s'agit d'un « mat en 2 coups » (`M2`). Sans conversion, l'interface afficherait `M3`. La formule demandée (`(3 + 1) / 2 = 2` en division entière) corrige cet écart.
- **Pourquoi c'est cohérent :** cela aligne exactement le moteur Rust sur ce que notre interface sait déjà afficher.

### 4. Plusieurs pistes (`MultiPV`) et budget de positions (`go nodes`) — *Moyen*

- **Le principe :** **`MultiPV`** consiste à demander au moteur non pas son seul meilleur coup, mais ses 2, 3 ou 5 meilleures pistes classées. **`go nodes`** consiste à limiter sa réflexion à un nombre exact de positions examinées (des « nœuds ») plutôt qu'à une durée en secondes.
- **Le problème :** Xiangqi Forge a besoin de plusieurs pistes à la fois pour l'écran d'analyse et pour les niveaux de bots (le module `engine`, fichier [opponent-level.ts](../../packages/core/src/engine/opponent-level.ts), choisit parmi les meilleures pistes pour rendre un bot facile plus humain). La fonction `rank_moves` du moteur d'origine est trop limitée : elle ne regarde qu'à 2 demi-coups et ignore le signal d'arrêt (`StopFlag`, qui permet d'annuler une réflexion en cours si tu changes de coup).
- **La correction :** chercher la meilleure piste, puis relancer la recherche en excluant ce premier coup pour obtenir la deuxième piste, et ainsi de suite, tout en respectant le budget de positions et le signal d'arrêt.
- **Pourquoi c'est cohérent :** c'est la brique qui permet au moteur Rust de s'intégrer aux bots et à l'analyse multi-lignes existants sans rien réinventer côté interface.

### 5. Retrait du hasard interne et du temps adaptatif — *Moyen*

- **Le principe :** le moteur d'origine ajoute un petit bruit aléatoire à ses notes (`randomness_cp`) pour varier ses parties, ajuste seul son temps de réflexion (`adaptive`), et s'arrête dès qu'il trouve un mat sans vérifier s'il en existe un plus court.
- **Le problème :**
  - Si le moteur injecte son propre hasard, les notes d'analyse fluctuent et la difficulté des bots devient imprévisible (alors que notre application gère déjà la variété dans [opponent-level.ts](../../packages/core/src/engine/opponent-level.ts)).
  - S'il raccourcit sa réflexion tout seul quand l'utilisateur a demandé une profondeur fixe (`go depth`), il désobéit aux réglages.
  - S'il s'arrête au premier mat trouvé, il peut proposer un mat en 5 coups alors qu'un mat en 2 existe.
- **Pourquoi c'est cohérent :** un moteur intégré à une application doit être discipliné et exécuter exactement ce qu'on lui demande.

### 6. Erreurs dans les règles internes d'attaque et de poursuite — *Moyen*

- **Le principe :** pour calculer ses coups, le moteur vérifie en permanence quelles pièces attaquent quelles cases.
- **Les trois erreurs repérées :**
  - Le moteur oubliait de vérifier qu'un Conseiller reste dans son palais (le carré de 3×3 cases) lors de certains tests d'attaque (`is_attacked`).
  - Il vérifiait le rayon du Roi à distance trop largement, alors que la règle du face-à-face ne concerne que les deux Rois sur la même colonne.
  - Pour détecter une pièce adverse non défendue (`profitable_targets`), il ne vérifiait pas si la capture était réellement légale (une pièce clouée devant son propre Roi ne peut pas bouger pour capturer).
- **Pourquoi c'est cohérent :** même si l'arbitrage officiel de la partie reste dans notre cœur TypeScript, un moteur qui calcule avec des règles légèrement fausses évalue mal les positions et peut suggérer des coups invalides.

### 7. Vitesse et mémoire de recherche — *Performance*

- **Le principe :** un moteur utilise deux outils majeurs pour aller vite :
  - la **table de transpositions (TT)**, sorte de carnet de notes en mémoire où il enregistre les positions déjà étudiées pour ne pas les recalculer si plusieurs ordres de coups mènent au même plateau ;
  - la **recherche de calme (`qsearch`)**, qui prolonge le calcul tant qu'il y a des captures en cours, pour éviter de croire qu'on a gagné un Char alors qu'il va être repris au coup suivant.
- **Les quatre changements :**
  1. Remplacer des allocations mémoire répétées dans la détection de répétitions (`clone_cycle`) par une zone mémoire fixe, plus rapide.
  2. Corriger une erreur dans le dimensionnement de la table de transpositions : quand on choisissait une taille classique (une puissance de 2, comme 16 Mo), le code la divisait par deux par erreur et gaspillait la moitié de la mémoire prévue.
  3. Ranger un numéro d'âge (`age`) dans un petit espace mémoire déjà inutilisé de chaque entrée du carnet de notes, pour effacer en priorité les vieux calculs des coups précédents sans consommer plus de mémoire.
  4. Écarter prudemment les captures manifestement perdantes pendant la recherche de calme (élagage delta et évaluation d'échange statique), pour gagner en profondeur de calcul.
- **Pourquoi c'est cohérent (avec réserve) :** le point 2 est un vrai défaut à corriger ; les autres sont des gains de vitesse pertinents pour le navigateur et le mobile. Le point 4 méritera une attention particulière lors des tests, car un élagage trop agressif peut faire rater un sacrifice tactique.

### 8. Garde-fous et robustesse — *Mineur*

- **Plafonner le compteur d'historique (`history`) :** le moteur tient un score interne des coups souvent efficaces pour les essayer en premier ; le plafonner évite qu'un nombre ne déborde sur une recherche très longue.
- **Horloge monotone (`Instant`) au lieu de l'horloge système (`SystemTime`) :** l'horloge du système peut reculer ou sauter (changement d'heure, synchronisation réseau), ce qui fausse un chronomètre de recherche ; une horloge monotone ne fait qu'avancer.
- **Durcir la lecture des positions FEN :** un **FEN** est la ligne de texte qui décrit un plateau. Vérifier qu'il contient bien 10 rangées, 9 colonnes par rangée et deux Rois dans leur palais évite qu'une position importée mal formée fasse planter le moteur.
- **Monter `MAX_MOVES` à 160 :** c'est la taille maximale de la liste des coups légaux d'une position. Dans une partie normale on reste en dessous de la limite actuelle, mais dans un éditeur de position très chargé, un plafond trop bas risquerait de tronquer des coups ou de planter.
- **Compléter le test `perft` :** **`perft`** est un test qui compte le nombre exact de suites de coups légaux possibles à partir d'une position, pour prouver que les règles de déplacement sont exactes. Ajouter 3 à 4 positions de milieu de jeu et de finale couvre des situations rares (clouages, écrans de canon) absentes de la position de départ.
- **Pourquoi c'est cohérent :** ce sont des protections classiques et peu coûteuses qui évitent des plantages difficiles à reproduire une fois le moteur en production.

---

**Actions :** aucune ; il s'agissait d'une question d'analyse et d'explication, aucun fichier n'a été modifié.
