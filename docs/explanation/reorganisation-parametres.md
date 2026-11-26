# Réorganiser les paramètres de Xiangqi Forge

*Analyse UX et proposition — 19 novembre 2026. Aucun changement d’interface livré dans ce document.*

[Plan d’implémentation détaillé et reprise du chantier responsive](../roadmap/current/refonte-parametres.md).

## Recommandation

**Un écran « Paramètres » pour les préférences générales, une préparation distincte avant le lancement et un menu `⋯` pour les actions de la session.** Pas de formulaire de préparation sur le plateau, ni de raccourci vers les réglages techniques du moteur.

## 1. État des lieux

| Famille | Dans l’application aujourd’hui | Ce qui prête à confusion |
| --- | --- | --- |
| Langue, thème clair/sombre, habillage du plateau et des pièces | Accès répartis entre l’accueil, la préparation et la vue de jeu ; préférences persistées dans le navigateur. | Plusieurs surfaces à explorer pour des réglages qui s’appliquent à toute l’application. |
| Son | Activation et volume persistés par le service audio ; les deux ont déjà un contrat dédié. | Le besoin urgent (« silence ») et le réglage fin (« volume ») n’ont pas la même fréquence d’usage. |
| Moteur d’analyse | Modale commune ouverte depuis l’accueil, la barre latérale et le laboratoire. Fournisseur, modèle/calcul, URL des services compatibles, variantes principales (MultiPV), profondeur, temps de recherche, threads et mémoire de hachage. Configuration persistée, avec limites de ressources selon l’appareil. | Deux confusions possibles : moteur d’analyse ≠ adversaire ; temps de recherche ≠ cadence de la partie. |
| Configuration d’une partie | Préparation dédiée pour humain contre IA, deux joueurs locaux et laboratoire. Bot prédéfini en solo, bot personnalisé au laboratoire ; côté humain en solo/laboratoire ; cadence pour les trois. Côté, cadence et profil de bot sont aujourd’hui gérés en mémoire par le contrôleur, dont certains choix sont partagés entre modes. | Un choix fait pour un mode peut se retrouver dans un autre ; il faut expliciter la portée et le moment d’application. |
| Aides, orientation et disposition | Les quatre aides du laboratoire (jauge, flèche, courbe, bandeau moteur) sont des interrupteurs de session, initialement éteints. L’analyse les affiche toutes ; IA contre IA affiche jauge, flèche et courbe ; aucune aide en partie classique. L’orientation est un état de vue ; la barre latérale repliée est mémorisée. | Les aides sont des réglages d’affichage *autorisés par le mode*, pas une préférence universelle. La rotation physique du téléphone n’est pas une rotation du plateau. |
| Outils et informations | Import PGN/FEN, catalogue, historique, export, revue et licences. | Ce sont des actions, des vues ou des informations. Les réunir dans « Préférences » brouillerait la navigation. |

Sources principales : [orchestration des écrans](../../src/App.tsx), [préparation](../../src/modules/app-shell/SetupScreen.tsx), [contrôleur de modes](../../src/modules/game-mode/useGameModeController.ts), [aides par mode](../../packages/core/src/game-mode/analysis-aids.ts), [son](../../src/modules/preferences/sound-settings.ts), [stockage moteur](../../src/modules/engine/settings-storage.ts) et [stratégie mobile](./mobile-web-ux-remediation-strategy.md). Inventaire établi à la lecture du code, sans test utilisateur.

## 2. Préférences générales et accueil

- **Accueil :** dans le groupe en haut à droite, ne garder que **Thème** (Clair / Sombre / Système), puis **Langue** à sa droite. Plus de raccourci vers l’habillage du plateau ou le moteur. L’entrée générale **Paramètres** reste dans la navigation, pas dans ce groupe.
- **Apparence :** thème de l’interface, habillage du plateau et des pièces. Le retournement manuel reste une commande de vue dans `⋯`, sans effet sur le trait ni sur la couleur du joueur.
- **Son :** marche/arrêt dans les paramètres généraux, avec raccourci « Couper / Rétablir » dans `⋯`, et, sur bureau, la touche `M` depuis n’importe quel écran (même préférence, aucun nouvel état) — les deux restent, la touche ne remplace pas le raccourci mobile. Pas de curseur sur mobile web : les boutons physiques règlent le volume multimédia de l’appareil. Partir d’un niveau d’application fixe et modéré, puis le valider à l’écoute sur haut-parleur et écouteurs (coups, captures et alertes) plutôt que fixer une valeur arbitraire. Un curseur desktop est hors du premier lot ; si on le conserve, sa valeur ne doit pas atténuer le son sur mobile.
- **Moteur d’analyse :** accessible **uniquement via les paramètres généraux**, sans raccourci vers une modale dédiée depuis l’accueil, le plateau ou le laboratoire. La section principale présente le fournisseur, le modèle et le calcul local/distant lorsqu’ils s’appliquent. Une sous-section **Réglages avancés du moteur** regroupe MultiPV, profondeur, temps de recherche, threads, mémoire et URL pertinentes. Expliquer les données envoyées lors du calcul distant et afficher les limites effectives de l’appareil. Ce moteur évalue une position ; il ne choisit pas les coups des adversaires.
- **Persistance :** le navigateur reste le stockage actuel et le repli hors ligne. Prévoir un modèle versionné indépendant du stockage pour rattacher plus tard les préférences à un profil utilisateur, sans introduire de compte aujourd’hui. Langue, thème et marche/arrêt du son sont des candidats à la synchronisation ; le volume, les limites matérielles, la disposition et les URL personnalisées restent propres à l’appareil par défaut — sur mobile, le volume se règle avec les boutons physiques. La reprise des parties est une donnée distincte des préférences.

## 3. Préparer, jouer et reprendre

| Mode | Configuration avant lancement | Pendant la session |
| --- | --- | --- |
| **Humain contre IA** | Persona/niveau, côté, cadence (dont Fischer), délai minimum de réponse du bot. | Aucun formulaire de nouvelle partie sur le plateau. Accès à **Nouvelle partie** et **Abandonner** dans `⋯`, sans modifier la configuration du match courant. |
| **Deux joueurs locaux** | Cadence ; rouge commence. | Aucun réglage d’adversaire ni aide d’analyse. |
| **Laboratoire** | Côté, cadence, délai minimum de réponse, profil d’adversaire personnalisé. | Panneau **Aides** pour les aides autorisées ; le bandeau moteur détaillé reste hors du périmètre initial. |
| **IA contre IA** | **Écran de préparation dédié** : carte Rouge et carte Noir, avec moteur de jeu, modèle compatible et paramètres de recherche indépendants par bot. Cadence Fischer ou sans horloge, et délai minimum entre les coups. | **Pause / Reprendre** pilote la simulation, pas un outil d’analyse. Historique consultable sans arrêter automatiquement la partie. Aucun formulaire de configuration sur le plateau. |
| **Analyse** | Importer ou choisir une partie si nécessaire ; aucune cadence ni configuration d’adversaire. | Navigation libre. Le bandeau informatif détaillé du moteur est désactivé par défaut, activable dans les paramètres d’affichage de l’Analyse et rendu uniquement sur desktop. Laboratoire et IA contre IA : à discuter séparément. |

**Valeurs par défaut en IA contre IA.** Proposer le même moteur de jeu local compatible et un budget de recherche modéré des deux côtés, sans horloge, avec un délai de présentation non nul à valider en test. Il doit être possible de lancer sans modifier ces valeurs. Déplier les réglages avancés par bot à la demande, n’afficher que les options prises en charge et prévoir « Copier vers l’autre camp ». La préparation configure deux **moteurs de jeu** ; les préférences générales configurent le **moteur d’analyse**. Vérifier quels fournisseurs savent réellement jouer des coups avant de les proposer.

**Cadence et délai minimum sont indépendants.** Le délai est un plancher, pas une attente ajoutée au calcul : en IA contre IA, si le calcul prend déjà plus longtemps que le délai, jouer dès que le coup est prêt. En humain contre IA, appliquer le plancher depuis le début du tour du bot, sans ralentir les coups humains. Avec une horloge Fischer, recommandation : l’attente devient écourtable si elle risque à elle seule de faire perdre au temps ; ne jamais jouer un coup arrivé après expiration. Prévoir « Aucun » et quelques valeurs simples, et vérifier le comportement sur les cadences rapides.

**Pause de la simulation IA contre IA.** Ne pas confondre pause et navigation historique. Une pause explicite fige la position, le trait et les horloges, et empêche tout coup asynchrone d’être publié. **Reprendre** repart de la dernière position effectivement jouée, même si le spectateur est revenu dans l’historique, sans remettre la pendule à zéro ; relancer une recherche si nécessaire. À tester : pause pendant le calcul ou le délai de présentation, puis reprise sans double coup. Ouvrir un menu ou consulter les coups n’est pas une pause.

**Sortie du solo.** « Nouvelle partie » ouvre une préparation séparée : revenir en arrière doit retrouver la partie intacte ; confirmer le lancement met l’ancienne partie de côté si la reprise est disponible. « Abandonner » confirme et termine la partie, sans reprise possible comme partie active. Pour la reprise, proposer d’abord une sauvegarde locale de la position et de l’historique, de la persona et de sa configuration effective, du trait et des horloges. Reprendre une partie mise de côté depuis son état sauvegardé, sans décompter son temps hors écran et sans restaurer une tâche moteur obsolète. Tant que la sauvegarde n’existe pas, annoncer la perte de la partie avant tout remplacement. Pas de réglages « Prochaine partie » éditables depuis le plateau d’un match actif.

## 4. Accès rapide par écran

| Mode | Desktop | Mobile web portrait | Mobile web paysage |
| --- | --- | --- | --- |
| **Analyse** | Historique et navigation dans le panneau existant ; bandeau moteur optionnel et masqué par défaut. | Frise horizontale des coups, défilable et sélectionnable ; précédent/suivant et `⋯` si la place le permet. | Rail compact : précédent/suivant et **Coups**, sans frise sous le plateau. |
| **Humain contre IA** | Horloges, historique, annulation si autorisée ; `⋯` pour nouvelle partie et abandon. | Frise des coups, annulation si autorisée et `⋯`. | Horloges et rail **Coups** / `⋯`, sans formulaire de configuration. |
| **Deux joueurs locaux** | Horloges et historique ; `⋯` pour les actions de partie. | Frise et `⋯` ; conserver la priorité aux horloges. | Horloges, **Coups** et `⋯`. |
| **Laboratoire** | **Aides**, historique et actions de partie. | **Aides**, frise et `⋯`. | **Aides**, **Coups** et `⋯` dans le rail. |
| **IA contre IA** | **Pause / Reprendre**, historique et `⋯`. | **Pause / Reprendre**, frise et `⋯`. | **Pause / Reprendre**, **Coups** et `⋯` dans le rail. |

En portrait, tester une **seule ligne de coups** inspirée de Xiangqi One et Xiangqi.com, pas une deuxième barre complète. Mettre en évidence le coup consulté, défiler jusqu’au dernier coup uniquement quand l’utilisateur suit le direct, et proposer un retour au direct quand il explore l’historique. Tester la coexistence du défilement horizontal et du geste de déplacement des pièces. Si la hauteur disponible ne suffit pas, la frise cède la place à un bouton **Coups** qui ouvre le tiroir. En paysage, privilégier le rail existant et un panneau temporaire. Sur les deux orientations : plateau entier, horloges lisibles, pas de défilement vertical de la page de jeu, cibles tactiles d’au moins 44 × 44 px.

## 5. Accessibilité et ordre de mise en œuvre

**« Réduire les animations »** ne signifie pas accélérer les bots ni retirer les repères de jeu. Cela vise les déplacements animés de pièces, les transitions de panneaux ou les effets décoratifs susceptibles de gêner les personnes sensibles au mouvement. Conserver les repères de dernier coup et d’échec ; vérifier d’abord que l’application respecte le réglage système `prefers-reduced-motion`. Pas besoin d’ajouter un interrupteur tant qu’un besoin de dérogation n’est pas identifié.

1. **Regrouper sans changer les règles :** simplifier l’accueil, centraliser le moteur d’analyse, retirer le volume mobile et masquer le bandeau moteur par défaut.
2. **Simplifier le plateau :** retirer la préparation solo pendant le jeu, distinguer Nouvelle partie et Abandonner, puis prototyper la frise en portrait et le rail en paysage.
3. **Étendre les sessions :** sauvegarde et reprise du solo, préparation IA contre IA avec deux configurations indépendantes, délai minimum et pause/reprise de la simulation.

**Validation proposée :** cinq modes sur desktop, portrait dès 320 px et paysage court (dont 844 × 390), puis Chrome Android et Safari iOS physiques. Vérifier notamment la visibilité des horloges, la restauration du match solo et de sa persona, l’absence de coup en pause ou après expiration, le retour au direct de la frise, et l’impossibilité d’afficher des aides d’analyse en partie classique.
