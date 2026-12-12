# Plan de test — Web Android / Chrome

**Version du plan :** 1.3

**Révision :** 2026-11-18

**Produit :** Xiangqi Forge Web — phase 0 (`G0`) et non-régression `C-00`

**Statut de campagne :** NON EXÉCUTÉ sur Android réel

> Ce plan teste **le site dans Chrome Android**, pas une APK. Il complète le
> [protocole commun](./mobile-test-plan.md) et la
> [roadmap multi-plateforme](../roadmap/current/multi-platform-roadmap.md).
> Aucun résultat Android n’est déduit des tests desktop ou de l’émulation Pixel 7.

## 1. Périmètre

Vérifier l’affichage, les gestes physiques, le clavier virtuel, les fenêtres, le moteur local,
la partie contre le bot, les horloges, les préférences et l’offre de sources sur Android.

- Navigateur : **Chrome Android 111+**, version à jour recommandée ; onglet complet en HTTPS.
- Inclus : portrait/paysage, barres Chrome et barre gestuelle Android, HCE puis NNUE.
- Exclus : navigateurs intégrés aux autres applications, Samsung Internet/Firefox Android,
  APK native, benchmark Elo/NPS, installation PWA et relance garantie hors-ligne.
- Préserver la partie pendant une rotation n’implique **pas** sa restauration après rechargement
  ou fermeture forcée : cette dernière n’est pas une garantie de la version Web actuelle.

## 2. Appareils et variantes

| Profil | Appareil à renseigner | Couverture requise |
|---|---|---|
| **D3 — P0** | Pixel 7 ou téléphone récent comparable | Taille courante, portrait/paysage, Chrome récent |
| **D4 — P0** | Petit Android / milieu de gamme, environ 360 px CSS de large | Écran étroit, clavier, mémoire et réactivité |
| **D7 — P0 émulé** | Chrome responsive, complété par les projets Playwright | 320 × 568 ; 360/375/390/430 px ; paysage 844 × 390 |

Mesurer les viewports réels ; noter toute substitution de modèle. Les deux profils physiques
D3/D4 doivent être couverts pour la campagne complète. Un seul appareil disponible permet une
première passe utile, pas une couverture automatique de toute la matrice.

Exécuter les P0 sur D3 et D4, sauf M-05 réservé à D7. Répéter les cas visuels en clair et sombre,
et les cas de rotation dans les deux orientations. Le mode navigation gestuelle Android doit
être noté ; essayer aussi la navigation à trois boutons si elle est disponible (complément).

## 3. Fiche de campagne et prérequis

Dupliquer cette fiche pour chaque appareil/build, puis lier son rapport au journal §9.
La version de `package.json` (actuellement `1.0.0`) ne remplace pas le SHA déployé.

| Champ | À renseigner avant le test |
|---|---|
| Campagne / exécutant / date UTC | — |
| Version du plan | 1.2 |
| Version application / SHA exact / URL HTTPS | — |
| Run CI et identifiant du build/patch si non committé | — |
| Profil D3/D4/D7 / modèle / RAM si connue | — |
| Android / Chrome, versions exactes | — |
| Viewport CSS portrait/paysage / zoom / taille de texte | — |
| Réseau / économie d’énergie / navigation gestuelle ou boutons | — |
| Langue / thème / moteur / threads et hash demandés | — |

- [ ] Le candidat inclut les changements à valider ; ce n’est pas une ancienne production.
- [ ] Ouvrir l’URL HTTPS directement dans Chrome, hors iframe et navigateur intégré.
- [ ] Sauvegarder tout PGN utile avant les imports/rechargements ; utiliser les
      [données de test communes](./mobile-test-plan.md), §6.
- [ ] Commencer avec HCE, 2 threads, 64 Mio de hash ; noter les options réellement appliquées.
- [ ] Autoriser la rotation ; noter le volume, la sortie audio et l’économie d’énergie.
- [ ] Préparer captures/vidéos et, pour les cas techniques, débogage USB + `chrome://inspect`.
- [ ] Relever les diagnostics en lecture seule du [protocole commun](./mobile-test-plan.md), §7.
      Pour le moteur threadé : contexte sécurisé, isolation et `SharedArrayBuffer` disponibles.

**États :** `NE` non exécuté · `OK` avec preuve · `KO` avec défaut · `BLOQUÉ` si prérequis manquant ·
`N/A` uniquement pour un cas conditionnel justifié. Tous les états ci-dessous démarrent à `NE`.

## 4. Première passe courte

À faire sur le téléphone disponible pour trouver rapidement les défauts les plus gênants.
**Elle ne suffit pas à accepter la campagne complète.**

- [ ] Portrait puis paysage : aucun débordement ; commandes accessibles (M-01/M-02/M-25).
- [ ] Menu : ouvrir, faire défiler, fermer par croix et fond (M-06).
- [ ] Plateau : tap, coup légal/illégal, drag et capture près des bords (M-09 à M-14).
- [ ] Import PGN avec clavier ouvert, puis rotation (M-16/M-23).
- [ ] Partie facile puis difficile ; revenir après passage en arrière-plan (M-28/M-31).
- [ ] Licence propriétaire distincte du GPL et ZIP téléchargeable (M-44).

Reporter les observations avec les IDs ci-dessous, pas seulement « tout fonctionne ».

## 5. Cas P0 — campagne complète

### 5.1 Affichage et navigation

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-01 | Ouvrir en portrait ; observer haut de page, menu et bas avec les barres Chrome visibles puis rétractées. | Aucun contenu critique sous la caméra/découpe ou la barre gestuelle ; aucun texte ni bouton coupé ; pas de défilement horizontal. | Captures des deux états | NE |
| M-02 | Tourner en paysage ; ouvrir/fermer le menu avec les barres du navigateur visibles. | Mise en page contenue dans la zone visible ; commandes atteignables ; aucune collision avec découpe latérale ou navigation Android. | Capture paysage + vidéo | NE |
| M-03 | Passer clair → sombre → système ; recharger à chaque étape ; relever `theme-color`. | Préférence conservée ; métadonnée `#f8fafc` / `#020617` cohérente ; pas de flash de thème incorrect durable. Relever séparément la couleur des barres Chrome. | Captures + valeur console | NE |
| M-04 | Pincer pour zoomer puis dézoomer, hors drag d’une pièce. | Zoom utilisateur possible ; retour à une page utilisable ; aucun calque transparent ne bloque tout le geste. | Vidéo courte | NE |
| M-05 | Sur **D7**, à 320 × 568 puis 360/375/390/430 px : analyse avec plusieurs types de prises et noms longs, partie chronométrée avec prises, menu ouvert, PGN et réglages moteur. | `scrollWidth` du document et du body ≤ `clientWidth + 1` ; aucun contenu coupé à droite. Cette preuve est notée émulée. | Captures + mesures par état | NE |
| M-06 | Ouvrir le menu ; faire défiler jusqu’à Licence ; fermer par la croix puis par le fond. | Menu fluide et entièrement parcourable ; les deux fermetures fonctionnent ; le contenu derrière ne défile pas. | Vidéo | NE |

### 5.2 Plateau et gestes Android

En partie locale depuis la position initiale, observer le camp au trait. Une intersection vide
n’a pas à afficher une sélection de pièce ; pour le balayage géométrique, utiliser l’inspecteur
si nécessaire plutôt qu’inventer une réponse visuelle sur chaque case vide.

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-08 | Balayer les 90 zones d’intersection ; tester pièces des bords/coins et différentes rangées ; compléter à 320 px sur D7. | Aucune zone morte ni interception par un voisin ; cibles du plateau ≥ 24 px CSS. Les taps physiques sont confirmés sur D3/D4. | Note de balayage + captures des coins | NE |
| M-09 | Toucher une pièce du camp au trait, une case vide non jouable, puis une autre pièce de ce camp. | Sélection/désélection/changement cohérents ; halo lisible ; aucun coup joué par erreur. | Vidéo | NE |
| M-10 | Jouer un coup légal au tap ; essayer un coup illégal ; réaliser une capture préparée. | Seuls les coups légaux modifient plateau et historique ; une capture ne joue qu’un coup. | Vidéo + historique | NE |
| M-11 | Glisser une pièce vers une destination légale puis faire une capture par drag. | Drag après le seuil tactile, pièce compensée au-dessus du doigt (44 px CSS visés), accroche et dépôt corrects ; pas de scroll de page. | Vidéo du geste | NE |
| M-12 | Maintenir une pièce pendant environ 1,5 seconde sans déplacement. | Pas de menu contextuel ni sélection de texte sur le plateau ; relâchement propre. | Vidéo | NE |
| M-13 | Pendant un drag, poser puis retirer un second doigt. | Le premier doigt garde le geste ; aucun saut, dépôt ou coup parasite. | Vidéo | NE |
| M-14 | Commencer un drag depuis une pièce près du bord gauche puis droit du plateau. | Un geste parti dans la zone interactive du plateau ne déclenche pas de navigation arrière ni de défilement parasite. Les gestes système démarrés hors page sont hors test. | Vidéo + mode de navigation Android | NE |
| M-15 | Capturer plusieurs pièces et changer d’orientation. | Compartiments haut/bas lisibles, sans chevauchement ni débordement ; captures cohérentes avec la partie. | Captures | NE |

### 5.3 Clavier virtuel et fenêtres

Exécuter particulièrement sur D4 ; confirmer sur D3. Un accès au bouton obtenu uniquement en
fermant la fenêtre ou en perdant la saisie n’est pas une réussite.

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-16 | Ouvrir l’import PGN ; saisir/coller l’entrée invalide, puis le PGN valide du protocole ; faire défiler et valider avec le clavier ouvert. | Erreur corrigeable ; clavier ne masque pas définitivement les actions ; défilement interne ; import valide ferme la fenêtre et montre quatre demi-coups. | Vidéo clavier + historique final | NE |
| M-17 | Réglages moteur : manipuler les curseurs, modifier les champs disponibles, appliquer. | Poignées et actions utilisables au doigt ; valeurs lisibles ; validation possible avec le clavier ouvert si un champ le déclenche. | Vidéo | NE |
| M-18 | Ouvrir le thème du plateau ; parcourir, choisir, appliquer et fermer. | Contenu dans le viewport, défilement interne, rendu immédiat, fermeture accessible. | Capture + vidéo | NE |
| M-19 | Ouvrir/fermer fin de partie (abandon), interruption, difficulté personnalisée via Laboratoire, Licence et revue d’une partie importée. | Chaque fenêtre reste utilisable ; bouton de fermeture et fond fonctionnent lorsque prévus ; aucune fenêtre coincée ou coupée. | Captures nommées par fenêtre | NE |
| M-20 | Focaliser les champs texte, numériques, `select` et zone PGN ; masquer/réafficher le clavier. | Texte lisible (16 px CSS minimum sur pointeur tactile) ; clavier adapté lorsque prévu ; pas de mise à l’échelle ou déplacement rendant une action inaccessible. | Vidéo + mesure de police | NE |
| M-21 | Faire défiler la page ; ouvrir une fenêtre ; toucher son contenu puis son fond ; rouvrir. | Toucher interne ne ferme pas ; fond ferme si prévu ; pas de scroll derrière ; position de page restaurée après fermeture. | Vidéo | NE |

### 5.4 Rotation, barres et reprise dans l’onglet

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-22 | Pendant une partie, avec sélection et historique, tourner portrait → paysage → portrait. | Partie, sélection et historique conservés ; plateau recalculé ; aucun coup supplémentaire ni débordement. | Vidéo | NE |
| M-23 | Dans l’import PGN, ouvrir le clavier, saisir, puis tourner dans les deux sens. | Saisie conservée ; fenêtre toujours utilisable ; valider/fermer reste possible. | Vidéo | NE |
| M-24 | Ouvrir le menu puis tourner. | Menu accessible ou fermé proprement ; pas de fond bloquant invisible ; navigation encore utilisable. | Vidéo | NE |
| M-25 | En paysage réel puis sur D7 à 844 × 390, observer plateau, pièces capturées et lecture. | Plateau et compartiments visibles sans scroll vertical nécessaire pour les voir ; contrôles accessibles ; pas de débordement horizontal. | Captures réel + émulation | NE |

### 5.5 Audio, moteur et réseau

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-26 | Avec son activé et volume audible, premier tap, puis coup, capture et échec sur une partie de test. | Audio après interaction utilisateur, pas de lecture imposée avant le geste ; événements sonores cohérents. | Vidéo + réglages audio | NE |
| M-27 | Verrouiller/déverrouiller ; changer d’application puis revenir ; jouer un coup ; tester mute/volume et recharger après sauvegarde. | Son reprend au prochain geste si nécessaire ; préférences conservées ; aucune obligation de son en arrière-plan. | Vidéo + notes | NE |
| M-28 | En analyse, charger HCE puis NNUE ; jouer contre un bot facile puis difficile, avec aides d’analyse activées dans Laboratoire si nécessaire. | Chargement abouti, coups légaux, analyse lisible et interface réactive ; le repli éventuel est identifié, pas pris pour une validation du WASM. | Captures du moteur actif + vidéo | NE |
| M-29 | Après sauvegarde et contrôle des capacités, demander le maximum de threads et 1024 Mio de hash si proposés ; relever les options UCI effectives ; lancer une courte analyse. | Bornage effectif selon le protocole : au plus 4 threads (moins selon les cœurs) et 256 Mio de hash **par instance** ; pas de crash. Un curseur seul n’est pas une preuve de bornage ; la RAM totale n’est pas bornée à 256 Mio. | Commandes UCI + diagnostics + état de l’onglet | NE |
| M-30 | Deux essais distincts : ralentir/interrompre un chargement NNUE non en cache ; puis recharger normalement, attendre le moteur prêt, couper le réseau **sans recharger la page** et jouer. | Premier essai : chargement explicite puis erreur/repli maîtrisé, pas de page blanche. Second : calcul local et jeu continuent après chargement ; aucune promesse de redémarrage hors-ligne. | Vidéos + réseau/cache/moteur notés | NE |
| M-31 | Pendant une analyse puis pendant une partie bot, passer environ 30 s dans une autre application et revenir. | Interface reprend proprement ; partie encore présente si l’onglet n’a pas été rechargé ; pas de coup doublé ni résultat d’une autre position. Tout rechargement spontané est signalé avec son contexte mémoire. | Vidéo + erreurs/avertissements pertinents | NE |

Arrêter le test de charge après un crash, sauvegarder les preuves et revenir aux réglages
initiaux ; ne pas multiplier les allocations sur un téléphone déjà en difficulté. Les erreurs
réseau injectées peuvent produire des avertissements attendus, pas des exceptions non gérées.

### 5.6 Contenu, `C-00`, préférences et horloges

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-32 | Mesurer les commandes visibles : menu, fermeture, lecture, outils, historique et annotations interactives. | Zones tactiles ≥ 44 × 44 px CSS hors exception des intersections ; actions utilisables sans précision excessive. | Mesures + captures | NE |
| M-33 | À largeur réelle étroite et D7 320/360 px, utiliser la barre de lecture et le choix de vitesse. | Retour sur plusieurs lignes plutôt que débordement ; toutes les actions restent atteignables sans zoom forcé. | Captures | NE |
| M-34 | Charger le PGN de test ; faire défiler l’historique, sélectionner un demi-coup, avancer/reculer et lancer/arrêter la lecture. | Bonne position affichée ; défilement interne ; pas de saut de page ni d’ancien résultat attribué à la nouvelle position. | Vidéo | NE |
| M-35 | Tester plateau clair, sombre et personnalisé ; changer de style de pièces. | Pièces, sélection, captures et indications d’échec lisibles ; aucun élément manquant ou débordant. Les pièces capturées reprennent les symboles, couleurs et disques du thème du plateau, notamment « icônes ». | Captures | NE |
| M-44 | Menu → Licence ; lire la notice puis télécharger les sources du moteur. | Code applicatif original annoncé propriétaire ; composants tiers gardent leurs licences ; Fairy-Stockfish reste GPLv3 ; lien `/engine/fairy-stockfish-nnue-src.zip` télécharge un ZIP non vide, pas une page d’erreur. | Capture + téléchargement observé | NE |
| M-45 | Laboratoire → Régler l’adversaire : vérifier le libellé ; essayer niveaux 0/10/20 avec plusieurs candidats, puis un seul ; jouer avec l’analyse activée et relever le trafic par rôle selon le protocole commun §7. | Le niveau n’est pas présenté comme une option UCI ; aucun `setoption name Skill Level` envoyé ; réponses légales, affichage d’analyse non remplacé par le calcul du bot. Les tests automatiques vérifient les invariants du sélecteur et l’isolation ; quelques coups manuels ne mesurent pas sa distribution et aucun Elo n’est calibré ici. | Réglages + trafic par rôle + observations de jeu | NE |
| M-46 | Modifier langue, thème, activation/volume du son et réglages moteur ; sauvegarder la partie utile puis recharger. | Préférences documentées retrouvées ; aucune exigence de restauration de la partie après ce rechargement. | Avant/après | NE |
| M-47 | Partie locale à deux joueurs avec horloge courte sans incrément : jouer, noter le temps, changer d’application environ 10 s, revenir puis tourner. | Temps du camp au trait reflète le temps réellement écoulé, sans remise à zéro ni pause gratuite ; coups et historique restent cohérents. | Vidéo ou captures horodatées | NE |

## 6. Cas P1 et non-applicables

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-07 | Si clavier physique disponible : menu et fenêtre PGN, Tab/Maj+Tab/Échap. | Focus contenu dans le panneau, fermeture et restauration du focus cohérentes. Sinon `N/A` justifié pour cet accessoire. | Vidéo | NE |
| M-36 | Parcourir FR/EN/ZH ; en complément les huit langues pour les deux libellés `C-00`. | Textes longs sans coupure d’action ; licence et niveau traduits ; aucune clé brute affichée. | Captures | NE |
| M-37 | Activer la réduction des animations dans le système ou l’option d’accessibilité disponible. | Animations réduites si le navigateur expose la préférence ; jeu toujours utilisable. | Réglage + vidéo | NE |
| M-38 | Augmenter taille de police/affichage Android et zoom de texte Chrome. | Actions critiques accessibles ; pas de chevauchement bloquant ; noter la taille testée. | Captures | NE |
| M-41 | Activer TalkBack ; parcourir menu et fenêtres. | Noms annoncés et ordre de focus cohérents ; limitations du plateau documentées, pas assimilées à un audit complet d’accessibilité. | Notes/vidéo | NE |
| M-43 | Analyse pendant environ 10 min avec réglages effectifs notés ; observer chauffe, batterie, réactivité. | Pas de crash ni de dégradation bloquante ; mesures descriptives, sans seuil NPS inventé. | Conditions + observations début/fin | NE |

**M-39, M-40, M-42** sont réservés dans l’ancien protocole à l’écran d’accueil iOS, à l’iPad et
au grand iPhone : ils ne font pas partie de cette campagne Android. Leur couverture est dans
le [plan Safari](./web-safari-test-plan.md), pas déduite d’un résultat Android.

## 7. Automatisation et traçabilité roadmap

Depuis la racine du dépôt, après installation des dépendances :

```bash
npx playwright install chromium
npx playwright test --project=mobile-chrome
npx playwright test --project=mobile-chrome-visual --update-snapshots=none
```

`mobile-chrome` couvre neuf scénarios de mise en page/capacités émulées. Le projet visuel compare six
captures clair/sombre. **Une baseline manquante n’est pas une comparaison réussie** : faire
générer et relire les références dans l’environnement Linux retenu par la CI, puis relancer
sans mise à jour. Ne pas accepter automatiquement des images pour faire verdir un run.
En CI, construire le bundle avant Playwright ; le serveur de test utilise le build de production.
Le cas compact couvre menu, PGN et actions moteur à 320 × 568 ; le balayage des cinq
largeurs utilise une hauteur de 844 px. Compléter M-05 dans les autres états, notamment analyse ;
un clavier logiciel reste à vérifier sur appareil réel.
Deux régressions couvrent aussi les prises en partie chronométrée (icônes identiques au plateau)
et les six groupes avec compteurs/noms longs, en portrait puis après retournement/paysage
en analyse. Elles vérifient les limites des compartiments, sans masquer un débordement.

Pour produire les références Linux puis les faire relire avant comparaison stricte, suivre le
[protocole commun](./mobile-test-plan.md), §8.1 (`propose` → revue → `compare`). Aucun run de
proposition ne vaut comparaison réussie. Résultats locaux et limites sont consignés dans le
[relevé de prévalidation](./g0-prevalidation-report.md), sans remplir les résultats physiques.
Voir [`playwright.config.ts`](../../playwright.config.ts) et le protocole commun pour les limites.

| Tâches de la roadmap | Preuves de ce plan |
|---|---|
| W-01, W-03 | M-01 à M-06, M-24 |
| W-02, W-08 | M-16 à M-21, M-23 |
| W-04 | M-02, M-22 à M-25 |
| W-05, W-06 | M-08 à M-15 |
| W-07 | M-20, M-32 à M-34 |
| W-09 | M-26/M-27, non-régression audio Android ; ne valide pas la reprise audio iOS |
| W-10 | M-28 à M-31 avec preuves du moteur et des ressources effectives |
| W-11 | M-35, M-37/M-38 |
| W-12, W-13 | Runs et captures des projets `mobile-chrome*` ; volet Safari séparé |
| W-14 | Présent plan et journal renseigné lors des campagnes |
| C-00 | M-44/M-45 ; automatisation du sélecteur et invariant UCI restent nécessaires |
| Non-régression transversale | M-36, M-41, M-43, M-46/M-47 |

## 8. Critères de sortie

- [ ] Tous les P0 applicables sont `OK` avec preuve pour D3, D4 et D7 dans leur périmètre.
- [ ] Aucun P0 `NE`, `BLOQUÉ`, ni défaut bloquant/majeur ouvert ; `N/A` limité aux conditions justifiées.
- [ ] P1 exécutés ou reportés explicitement avec motif ; preuve de chaque résultat disponible.
- [ ] Run automatisé Android et comparaisons visuelles liés au même candidat identifié.
- [ ] Rapport, réserves, exécutant et décision renseignés au §9.

Cette sortie valide **le volet Web Android seulement**. `G0` demande aussi le volet Safari réel,
la non-régression desktop et les preuves CI/captures prévues par la roadmap. M-44 ne certifie
pas la conformité juridique de toute la distribution GPL ; il vérifie la présentation et le lien.

## 9. Résultats et journal par build

Aucune exécution physique n’est renseignée à la création du plan. Dupliquer le bloc suivant
pour chaque appareil/build ; les exemples d’identifiants sont des modèles, pas des runs réels.

```text
Campagne : WA-AAAAMMJJ-NN
Plan : Web Android 1.2
Build / SHA / URL / CI :
Exécutant / date UTC :
Profil / modèle / Android / Chrome / viewport :
Moteur / ressources effectives / réseau / navigation système :
Cas | État NE/OK/KO/BLOQUÉ/N/A | Observations | Lien preuve | Défaut lié
M-… | …                      | …            | …          | …
Bilan : P0 OK / total applicable ; P0 bloqués/non exécutés ; P1 exécutés/reportés
Décision : non exécuté / à compléter / refusé / volet Android accepté
Réserves et cas à rejouer après correctif :
```

| Campagne | Date | Build / SHA | Appareil / profil | Rapport / preuves | Décision / exécutant |
|---|---|---|---|---|---|
| — | — | — | — | Aucune campagne exécutée | Non exécuté |

### Défauts observés

| Défaut | Campagne / cas | Appareil | Sévérité | Étapes / attendu / observé | Preuve | Suivi / retest |
|---|---|---|---|---|---|---|
| WA-UI-001 | Signalement utilisateur du 2026-11-18, hors campagne ; M-01/M-05/M-25 | Chrome Android ; modèle, versions et SHA non relevés | Majeure | Après plusieurs prises en partie chronométrée, les compartiments débordent à droite et le plateau est décalé/coupé ; attendu : prises et horloges contenues | `Screenshot_20261118_143611_Chrome.jpg`, fourni dans la conversation, hors dépôt | Correctif préparé et régression émulée ajoutée ; retest physique du candidat attendu |
| WA-UI-002 | Même signalement ; M-35 | Même appareil non identifié | Mineure | Le plateau utilise les pictogrammes « icônes », les prises affichent des lettres ; attendu : même thème | Même capture utilisateur, hors dépôt | Rendu SVG partagé préparé ; retest physique attendu |
| WA-UX-003 | Signalement utilisateur du 2026-11-18, hors campagne (mobile + desktop) | Samsung Galaxy S26, Chrome Android (base `main` `5c225a3`) | Majeure | L’application s’ouvre directement sur l’échiquier en mode Analyse ; attendu : page d’accueil dédiée et sans scroll (3 actions principales + menu « Plus » + préférences rapides) | Retour utilisateur en conversation | Planifié en `W-15` (`ADR-011`), retest `W-18` |
| WA-UX-004 | Même signalement (mobile + desktop, tous modes) | Samsung Galaxy S26, Chrome Android | Majeure | La page défile verticalement pendant une partie contre le bot et dans les autres modes ; attendu : shell verrouillé `100dvh` sans scroll de page dans les 5 modes (modèle *Xiangqi One*), panneaux secondaires en tiroirs superposés + mini-éval 1 ligne si active | Retour utilisateur en conversation | Planifié en `W-17` (`ADR-011`), retest `W-18` |
| WA-UX-005 | Même signalement (mobile + desktop, `humanVsBot` étendu à `humanVsHumanLocal` et `lab`) | Samsung Galaxy S26, Chrome Android | Majeure | En sélectionnant « Jouer contre un robot », l’échiquier reste affiché au-dessus du choix du bot et oblige à scroller ; attendu : échiquier masqué pendant `configuring` (choix sans scroll), puis affiché uniquement au démarrage | Retour utilisateur en conversation | Planifié en `W-16` (`ADR-011`), retest `W-18` |

**Prévalidation locale du correctif, 2026-11-18 — hors campagne physique :** candidat non
committé, base `afdb6f7f0582e63ad523d425ecfb96f15b003527` **plus le correctif de branche**, pas
le SHA seul. Installation Bun 1.4.4 figée, lockfile inchangé ; types/lint/format/build verts.
Les nouveaux tests reproduisaient le défaut avant correction (largeurs de document 334 et
538 px pour un viewport de 320 px). Après correction : **1008 tests Vitest / 67 fichiers**,
dont 23 tests ajoutés (parité des six types capturables, neuf thèmes, deux camps et modes de
repli ; ressources SVG distinctes), et **37 E2E sur bundle de production** : 28 UI dont axe,
9 mobiles dont prises chronométrées locales/contre bot, six groupes, compteurs et noms longs.
Le rendu statique de l’échiquier conserve ses trois empreintes de non-régression existantes.
Navigateur local : **Chromium 153 de substitution**, API Playwright 1.65.1, vidéo désactivée
car ffmpeg indisponible. Ce résultat n’est ni un run CI avec les navigateurs épinglés, ni un
test WebKit, ni une référence visuelle approuvée, ni le retest Android réel. Aucun résultat
M-* n’est passé à `OK` ; rejouer les défauts sur le candidat effectivement déployé.

## 10. Historique du plan

| Version | Date | Changement |
|---|---|---|
| 1.0 | 2026-11-18 | Extraction du plan combiné, procédures Chrome Android, campagnes par build, cas hérités conservés et ajouts M-44 à M-47 ; aucune exécution déclarée |
| 1.1 | 2026-11-18 | Couverture automatisée actualisée (sept cas, compact et COI/SAB), procédure visuelle stricte et prévalidation séparée ; aucun résultat physique déclaré |
| 1.2 | 2026-11-18 | Régressions de prises : neuf scénarios mobiles par navigateur, thèmes partagés avec le plateau, contrôles de largeur et cas M-05/M-35 précisés ; retest physique requis |
| 1.3 | 2026-11-18 | Consignation des retours Chrome Android sur Galaxy S26 (`WA-UX-003`–`WA-UX-005`) et rattachement à `ADR-011` / `W-15`–`W-18` ; aucun cas `M-*` promu |
