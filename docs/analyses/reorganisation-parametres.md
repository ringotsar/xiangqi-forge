# Réorganiser les paramètres de Xiangqi Forge

*Analyse UX et proposition — 19 novembre 2026. Aucun changement d’interface livré dans ce document.*

## Recommandation

**Un seul écran « Préférences » pour ce qui me suit partout, un écran « Configurer la partie » pour ce qui engage la prochaine partie, et un menu « ⋯ » pour ce que je peux changer maintenant sans quitter le plateau.** Les options ne doivent pas toutes occuper le même espace, même si elles sont toutes modifiables. Par exemple, couper le son et changer son volume modifient la même préférence globale, mais seul le premier geste mérite un raccourci en partie. À l’inverse, retourner le plateau ne change ni la couleur du joueur ni sa préférence globale.

## 1. État des lieux

| Famille | Dans l’application aujourd’hui | Ce qui prête à confusion |
| --- | --- | --- |
| Langue, thème clair/sombre, habillage du plateau et des pièces | Accès répartis entre l’accueil, la préparation et la vue de jeu ; préférences persistées dans le navigateur. | Plusieurs surfaces à explorer pour des réglages qui s’appliquent à toute l’application. |
| Son | Activation et volume persistés par le service audio ; les deux ont déjà un contrat dédié. | Le besoin urgent (« silence ») et le réglage fin (« volume ») n’ont pas la même fréquence d’usage. |
| Moteur d’analyse | Modale commune ouverte depuis l’accueil, la barre latérale et le laboratoire. Fournisseur, modèle/calcul, URL des services compatibles, variantes principales (MultiPV), profondeur, temps de recherche, threads et mémoire de hachage. Configuration persistée, avec limites de ressources selon l’appareil. | Deux confusions possibles : moteur d’analyse ≠ adversaire ; temps de recherche ≠ cadence de la partie. |
| Configuration d’une partie | Préparation dédiée pour humain contre IA, deux joueurs locaux et laboratoire. Bot prédéfini en solo, bot personnalisé au laboratoire ; côté humain en solo/laboratoire ; cadence pour les trois. Côté, cadence et profil de bot sont aujourd’hui gérés en mémoire par le contrôleur, dont certains choix sont partagés entre modes. | Un choix fait pour un mode peut se retrouver dans un autre ; il faut expliciter la portée et le moment d’application. |
| Aides, orientation et disposition | Les quatre aides du laboratoire (jauge, flèche, courbe, bandeau moteur) sont des interrupteurs de session, initialement éteints. L’analyse les affiche toutes ; IA contre IA affiche jauge, flèche et courbe ; aucune aide en partie classique. L’orientation est un état de vue ; la barre latérale repliée est mémorisée. | Les aides sont des réglages d’affichage *autorisés par le mode*, pas une préférence universelle. La rotation physique du téléphone n’est pas une rotation du plateau. |
| Outils et informations | Import PGN/FEN, catalogue, historique, export, revue et licences. | Ce sont des actions, des vues ou des informations. Les réunir dans « Préférences » brouillerait la navigation. |

Sources principales : [orchestration des écrans](../../src/App.tsx), [préparation](../../src/modules/board-ui/SetupScreen.tsx), [contrôleur de modes](../../src/modules/game-mode/useGameModeController.ts), [aides par mode](../../packages/core/src/game-mode/analysis-aids.ts), [son](../../src/modules/audio/types.ts), [stockage moteur](../../src/modules/engine/settings-storage.ts) et [stratégie mobile](./mobile-web-ux-remediation-strategy.md). Inventaire établi à la lecture du code, sans test utilisateur.

## 2. Où ranger chaque réglage ?

### Préférences globales : la même valeur dans tous les modes

| Rubrique | Contenu | Comportement proposé |
| --- | --- | --- |
| **Général** | Langue. | Accès canonique dans Préférences ; garder le sélecteur de langue à l’accueil, notamment pour quelqu’un qui arrive dans une langue qu’il ne lit pas. |
| **Apparence et accessibilité** | Thème de l’interface, habillage du plateau et des pièces ; plus tard, animation et contraste. | Aperçu hors partie. Ne pas ajouter de bouton permanent de thème sur le plateau. Le repli de la barre latérale reste une préférence implicite de disposition desktop, pas un champ à gérer. |
| **Son** | Activation et volume. | Application immédiate ; raccourci « Couper / Rétablir le son » dans `⋯`, qui préserve le niveau choisi. |
| **Moteur d’analyse** | Fournisseur, modèle, local/distant ; budget de recherche et nombre de variantes. Sous « Avancé » : threads, mémoire et URL pertinentes pour le fournisseur sélectionné. | Un seul formulaire, accessible aussi par lien depuis Analyse et Laboratoire. Afficher « S’applique à l’analyse, pas au niveau de l’adversaire ». Pour un service distant, expliquer avant activation quelles données de position lui sont transmises. Pas de modification de la recherche de l’adversaire depuis cet écran. |

Les préférences restent locales au navigateur. Un raccourci ne crée jamais une seconde valeur persistée. Les changements visuels ou sonores peuvent être immédiats ; les réglages moteur avancés passent par « Appliquer », avec indication si le moteur redémarre ou si une recherche est relancée. Conserver les valeurs existantes, la validation et les limites de ressources.

### Réglages propres à un mode, à une partie ou à la vue

| Mode | Avant de jouer / menu dédié | Pendant la session |
| --- | --- | --- |
| **Humain contre IA** | Niveau/persona, côté rouge/noir/aléatoire, cadence. | Paramètres de partie en lecture seule ; retournement manuel et son dans `⋯`. Aucune aide moteur. |
| **Deux joueurs locaux** | Cadence. Rouge commence ; ne pas proposer le choix de côté du solo, ni les réglages bot. | Cadence visible via les horloges quand elles sont actives. Retournement manuel dans `⋯` ; aucune aide moteur. |
| **Laboratoire** | Côté, cadence, profil d’adversaire personnalisé (recherche et force), réglages initiaux des aides ; lien vers le moteur d’analyse commun. | Les quatre aides accessibles dans un seul panneau **Aides** ; effet immédiat sur l’affichage. Les réglages de l’adversaire, du côté ou de la cadence ne changent pas en cours de partie. |
| **IA contre IA** | Pas de nouvel écran de préparation obligatoire. Si on ajoute deux profils rouge/noir, les proposer avant le lancement ou au redémarrage. | Lecture/pause en accès direct. Vitesse de lecture éventuelle dans `⋯` : elle espace les coups, sans modifier le budget de recherche ni ajouter une horloge. |
| **Analyse** | Pas de cadence ni de difficulté d’adversaire. Importer une position/partie ou choisir un exemple est une action. | Navigation des coups en direct ; affichage des aides et réglages rapides de recherche via **Analyse**. Les champs avancés restent dans Préférences. |

**Règles de portée :** mémoriser, si introduit, le dernier choix *par mode* pour préremplir la prochaine partie ; ne pas transformer cette mémoire en modification rétroactive. Figer côté, cadence et profil d’adversaire au démarrage ; « Reconfigurer » ouvre la préparation de la prochaine partie, avec avertissement si la partie en cours doit être interrompue. « Rejouer » réutilise la configuration du match terminé. Retourner le plateau est un réglage de vue, sans effet sur le trait, les couleurs ou la cadence. Les aides du laboratoire restent d’abord propres à la session, éteintes au démarrage de l’application ; une éventuelle mémorisation ultérieure doit être explicite. En partie classique, aucun réglage global ni raccourci ne doit pouvoir afficher les aides ; la revue après partie est un parcours distinct.

## 3. Accès rapide sur desktop et web mobile

Dans le tableau, **direct** signifie visible sans ouvrir de menu ; `⋯` est un menu contextuel à une ouverture, pas un tiroir de préférences complet. Ce sont des **cibles de conception**, pas un relevé des boutons actuels. Les actions non destructives et fréquentes passent d’abord ; abandon, nulle et redémarrage restent accessibles, avec confirmation pour les actions qui interrompent une partie lorsque nécessaire. À la fin d’une partie, réutiliser les emplacements libérés pour **Rejouer** et **Revue** (ou **Configurer** selon le mode), plutôt que d’ajouter une ligne.

| Mode | Desktop : commandes près du plateau ou dans le panneau latéral existant | Web mobile portrait : barre basse sur une ligne | Web mobile paysage : rail latéral compact |
| --- | --- | --- | --- |
| **Analyse** | Premier/précédent/suivant/dernier, historique et panneau **Analyse** ; retourner si la place le permet. | Précédent, suivant, **Coups**, `⋯` ; premier/dernier dans **Coups**, **Analyse** via `⋯`. | Précédent, suivant, **Coups**, `⋯` ; **Analyse** dans le panneau latéral temporaire, jamais sous le plateau. |
| **Humain contre IA** | Annuler si autorisé, **Coups** et `⋯` ; nulle et abandon regroupés dans les actions de partie. | Annuler si autorisé, **Coups**, `⋯` ; nulle et abandon dans `⋯`. | Même priorité que portrait ; laisser la place aux horloges dans le rail. |
| **Deux joueurs locaux** | **Coups**, annulation selon les règles actuelles et `⋯` ; nulle/abandon séparés de l’annulation. | **Coups**, annulation si proposée et `⋯` ; nulle/abandon dans `⋯`. | Même priorité ; horloges lisibles sans masquer le plateau ni déplacer les actions au changement de trait. |
| **Laboratoire** | **Aides** dans le panneau latéral, annuler, **Coups** et `⋯`. | **Aides**, annuler, **Coups**, `⋯`. Pas de bouton distinct par aide. | **Aides**, annuler, **Coups**, `⋯` ; ouvrir les aides dans un panneau temporaire. |
| **IA contre IA** | Lecture/pause, navigation et historique ; redémarrage dans `⋯`. | Lecture/pause, **Coups**, `⋯` ; navigation détaillée dans **Coups**. | Lecture/pause, **Coups**, `⋯` ; précédent/suivant dans le panneau **Coups**, pas dans une deuxième barre. |

- **Desktop** : conserver un accès « Préférences » dans la navigation, repliée ou non. N’ajouter ni deuxième barre latérale permanente ni formulaire technique à côté du plateau.
- **Portrait** : viser quatre cibles visibles au maximum dans la barre, dont `⋯`, avec des cibles d’au moins 44 × 44 px et les zones sûres. **Coups** et **Aides** s’ouvrent en tiroir bas défilable si nécessaire. En Analyse, faire de **Coups / Analyse** deux onglets du même tiroir, avec une entrée `⋯ → Analyse` qui arrive sur le bon onglet.
- **Paysage** : la hauteur est plus rare que la largeur. Garder le plateau entier et un rail compact, sans barre basse supplémentaire. Réutiliser le tiroir existant au premier lot ; tester un panneau latéral superposé si le tiroir masque trop du plateau lorsque l’on compare une ligne. Un panneau ouvert peut recouvrir temporairement le plateau, mais ne doit pas le redimensionner à chaque ouverture.
- **Dans les trois formats** : `⋯` propose son et retournement, puis les actions propres au mode et un lien « Préférences ». Ne pas ouvrir deux modales empilées. Préserver la position, le trait et l’horloge comme si le menu n’avait pas été ouvert : **ouvrir un réglage ne met pas une partie à cadence en pause**. Focus restitué à la fermeture ; libellés accessibles pour les icônes, pas de dépendance au survol ou à la couleur.
- **Menus uniquement** : langue (hors raccourci d’accueil), thèmes, apparence des pièces, volume détaillé, accessibilité, fournisseur/modèle, URL, threads/mémoire, réinitialisation. Cadence, côté et force de l’adversaire appartiennent à **Configurer**, jamais à la barre de jeu. Dans Analyse, les variantes affichées et un préréglage de recherche peuvent être rapides *dans le panneau*, pas en boutons permanents sur le plateau.

## 4. Paramètres à ajouter — par ordre de valeur

| Priorité | Proposition | Pourquoi et où |
| --- | --- | --- |
| **P1** | Réduire les animations : « Suivre le système / Toujours réduire ». | Accessibilité et confort. Dans Apparence ; respecter `prefers-reduced-motion` par défaut, sans rendre les changements d’état illisibles. Vérifier d’abord ce qui est déjà couvert par le CSS avant d’exposer un réglage supplémentaire. |
| **P1** | Préremplir la dernière configuration **par mode**, avec résumé et réinitialisation par rubrique. | Évite de ressaisir une cadence ou de découvrir que le choix du labo a modifié le solo. Afficher le résumé juste avant de lancer ; réinitialiser les préférences ne modifie pas une partie en cours ni les parties importées. |
| **P1** | Profils de recherche « Économe / Équilibré / Approfondi ». | Plus compréhensibles que threads et mémoire sur mobile. Dans Moteur d’analyse, avec accès rapide dans le panneau Analyse si utile ; montrer les limites réellement appliquées et « Personnalisé » si les valeurs diffèrent. Ne jamais basculer vers le cloud pour appliquer un profil. |
| **P2** | Contraste renforcé des indicateurs, coordonnées optionnelles, repères visuels qui ne reposent pas sur la seule couleur. | Réglages globaux dans Apparence. Séparer les repères d’interface des suggestions du moteur : ce sont des besoins différents. |
| **P2** | Vitesse de défilement IA contre IA et profils d’affichage Analyse « Essentiel / Détaillé ». | Deux réglages de mode utiles sans nouveau bouton permanent. Tester d’abord si les contrôles actuels couvrent l’usage réel ; le mode compact doit rester réversible. |
| **À valider** | Rotation automatique à chaque tour en local, désactivée par défaut. | Utile si le téléphone passe de main en main, gênante si les deux personnes regardent du même côté. Tester avant ajout, notamment le risque de désorientation ou de touche accidentelle. |

Je n’ajouterais pas d’emblée de personnalisation de la barre d’actions, de préférence différente entre portrait et paysage, ni de catalogue de réglages « experts » hors moteur. Cela multiplie les états à tester pour un bénéfice incertain. La rotation de l’appareil change la présentation, pas les valeurs.

## 5. Ordre de mise en œuvre et critères de validation

1. **Regrouper sans changer les règles.** Introduire Préférences en réutilisant les composants et stockages existants. Conserver les anciennes valeurs et les raccourcis utiles ; étiqueter clairement « Maintenant » et « Prochaine partie ». Ne pas déplacer les outils PGN, la revue ou les licences dans les réglages.
2. **Élaguer les commandes du plateau.** Partager le modèle d’actions entre desktop, barre portrait et rail paysage ; réutiliser les tiroirs et la politique d’aides par mode. Tester particulièrement la découvrabilité de nulle/abandon dans `⋯` et le compromis entre navigation directe et place gagnée.
3. **Ajouter les nouveaux choix progressivement.** Mettre d’abord la mémoire séparée par mode et les réglages d’accessibilité ; ajouter les profils moteur sans changer silencieusement les valeurs personnalisées déjà stockées.

**Critères de sortie :** vérifier les cinq modes sur desktop (dont une fenêtre peu haute), portrait dès 320 px de large et paysage court (dont 844 × 390). Plateau entier, horloges visibles en partie à cadence, aucun défilement de la page de jeu au repos, pas de débordement dans les langues longues ; défilement interne autorisé dans les menus. Tester rotation et retour navigateur avec un tiroir ouvert, clavier et lecteur d’écran, continuité du son/volume et du chrono, et absence d’aides moteur en mode classique. Vérifier aussi qu’un changement de cadence ou de bot n’affecte que la prochaine partie. Compléter les vérifications automatisées par Chrome Android et Safari iOS sur appareils physiques avant de conclure sur l’ergonomie tactile.
