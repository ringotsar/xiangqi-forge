# Plan de test — Web Safari / iPhone et iPad

**Version du plan :** 1.2

**Révision :** 2026-11-18

**Produit :** Xiangqi Forge Web — phase 0 (`G0`) et non-régression `C-00`

**Statut de campagne (`G0-Safari`, décision `ADR-020`) :** BLOQUÉ / NON EXÉCUTÉ — aucun iPhone ni iPad physique disponible (aucun cas promu `OK` ni `N/A` ; WebKit Playwright ne s'y substitue pas)

> Ce plan concerne **Safari dans un onglet sur iPhone/iPad**, pas l’application iOS native.
> Le WebKit de Playwright et un autre navigateur iOS ne remplacent pas cette validation.
> Références : [protocole commun](./mobile-test-plan.md) et
> [roadmap multi-plateforme](../roadmap/current/multi-platform-roadmap.md).

## 1. Périmètre

Vérifier les comportements propres à Safari mobile : petit écran, encoche/Dynamic Island,
barre d’adresse dynamique, barre gestuelle, clavier et zoom au focus, scroll des fenêtres,
curseurs, interruptions audio, mémoire du moteur et retour au premier plan.

- Base supportée : **Safari iOS/iPadOS 16.4+** ; version à jour recommandée. Noter la version
  de l’OS et celle de Safari si disponible, et distinguer un essai à la borne basse.
- Inclus : interface, gestes, partie contre le bot, HCE/NNUE, préférences, horloges et licences.
- Exclus : Safari macOS, WebView/navigateurs intégrés, application iOS native et publication
  App Store, calibration Elo/NPS, promesse de PWA ou relance garantie hors-ligne.
- Le Web Safari reste une cible engagée même si l’application iOS native est reportée.
- Conservation pendant une rotation ou un retour d’arrière-plan **sans rechargement** ne veut
  pas dire restauration de partie après fermeture forcée ou rechargement par iOS.

## 2. Appareils et variantes

| Profil | Appareil à renseigner | Couverture requise |
|---|---|---|
| **D1 — P0** | iPhone SE, 3e génération, ou petit écran supporté équivalent | Petit viewport, clavier ouvert, fenêtres et paysage |
| **D2 — P0** | iPhone avec encoche, par exemple 14/15 ou équivalent | Safe areas, barre gestuelle, barres Safari, portrait/paysage |
| **D7 — P0 émulé** | Profil responsive, complété par les projets WebKit Playwright | 320 × 568 ; 360/375/390/430 px ; paysage 844 × 390 |
| **D5 — P1** | Grand iPhone, par exemple 14 Pro Max | 430 px environ, Dynamic Island si présente |
| **D6 — P1** | iPad | Portrait/paysage, multi-fenêtre et clavier physique si disponible |

Les viewports indicatifs sont dans le protocole commun ; mesurer les valeurs réelles avec les
barres et le clavier dans leurs différents états. Documenter toute substitution. L’iPhone SE
1re génération n’est pas un appareil Safari 16.4+ : le profil de 320 px est une preuve émulée.

Exécuter les P0 sur D1 et D2, sauf M-05 réservé à D7 ; répéter les visuels en clair et sombre.
Si un iPad ou un grand iPhone manque, reporter explicitement les P1 concernés avec motif,
plutôt que déclarer un succès. Un grand écran ne remplace pas le petit écran D1.

## 3. Fiche de campagne et prérequis

Dupliquer cette fiche pour chaque appareil/build, puis lier son rapport au journal §9.
La version de `package.json` (actuellement `1.0.0`) ne remplace pas le SHA déployé.

| Champ | À renseigner avant le test |
|---|---|
| Campagne / exécutant / date UTC | — |
| Version du plan | 1.2 |
| Version application / SHA exact / URL HTTPS | — |
| Run CI et identifiant du build/patch si non committé | — |
| Profil D1/D2/D5/D6/D7 / modèle / RAM si connue | — |
| iOS/iPadOS / Safari, versions exactes disponibles | — |
| Viewports portrait/paysage / zoom de page / taille de texte | — |
| Réseau / économie d’énergie / position des barres Safari | — |
| Langue / thème / moteur / ressources demandées | — |
| Son/mute / volume / sortie audio / clavier logiciel ou matériel | — |

- [ ] Vérifier que l’URL contient les changements à tester ; ouvrir directement **Safari en HTTPS**,
      pas seulement une iframe, un aperçu intégré à une autre application ou une ancienne production.
- [ ] Sauvegarder toute partie utile ; préparer les [PGN publics de test](./mobile-test-plan.md), §6.
- [ ] Commencer avec HCE, 2 threads, 64 Mio de hash ; autoriser la rotation du téléphone.
- [ ] Noter zoom de page, taille du texte, mode silencieux, volume et sortie audio ; ne pas
      attribuer un problème à l’application avant d’avoir essayé un volume audible hors mode silencieux.
- [ ] Préparer captures/vidéos ; pour les cas techniques, activer l’Inspecteur Web sur l’appareil
      et ouvrir la page depuis le menu Développement de Safari sur un Mac, si cet outillage est disponible.
- [ ] Relever les [diagnostics communs](./mobile-test-plan.md), §7. Pour le WASM threadé,
      `isSecureContext`, `crossOriginIsolated` et la disponibilité de `SharedArrayBuffer` sont requis.
- [ ] Désactiver la veille pendant les essais continus ; la réactiver pour les cas de verrouillage.

Sans inspecteur, exécuter la partie observable mais marquer `BLOQUÉ` le contrôle technique dont
la preuve manque. Ne pas présenter l’émulation ou un comportement de repli comme preuve de
bon fonctionnement du WASM sur l’iPhone.

**États :** `NE` non exécuté · `OK` avec preuve · `KO` avec défaut · `BLOQUÉ` si prérequis manquant ·
`N/A` seulement pour une condition réellement inapplicable et justifiée. Tous les cas partent à `NE`.

## 4. Première passe courte

À effectuer en priorité sur le petit iPhone, puis sur celui avec encoche.
**Un succès de cette première passe n’est pas une acceptation de la campagne complète.**

- [ ] Portrait/paysage avec barres Safari visibles puis rétractées : rien sous l’encoche ni la barre gestuelle (M-01/M-02/M-25).
- [ ] Menu : ouvrir, défiler, fermer, vérifier que le fond ne défile pas (M-06).
- [ ] Import PGN : clavier ouvert, pas de zoom automatique gênant, bouton de validation atteignable (M-16/M-20).
- [ ] Plateau : tap, drag, capture, appui long et second doigt (M-09 à M-13).
- [ ] Jouer, verrouiller/déverrouiller, revenir et rejouer avec le son activé (M-27/M-31).
- [ ] Licence propriétaire distincte du GPL et ZIP accessible dans le téléchargement Safari (M-44).

## 5. Cas P0 — campagne complète

### 5.1 Affichage, safe areas et barres Safari

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-01 | En portrait, observer header, menu et bas de page ; faire apparaître/rétracter les barres Safari. Sur D2, observer l’encoche/Dynamic Island. | Texte et actions dans la zone sûre ; fond du header étendu sous l’encoche sans y cacher les commandes ; contenu critique au-dessus de la barre gestuelle. | Captures barres ouvertes/rétractées | NE |
| M-02 | Tourner en paysage, ouvrir puis fermer le menu. Essayer les deux orientations latérales sur D2. | Pas de commande sous la découpe latérale ni de débordement horizontal ; menu et plateau restent accessibles. | Captures des deux paysages | NE |
| M-03 | Passer clair → sombre → système ; recharger entre les modes ; relever `theme-color`. | Préférence conservée ; métadonnée `#f8fafc` / `#020617` cohérente, pas de flash de thème incorrect durable. Relever séparément la teinte des barres Safari, dépendante du navigateur. | Captures + métadonnée | NE |
| M-04 | Pincer pour zoomer puis dézoomer, hors déplacement d’une pièce. | Zoom autorisé ; retour à une interface utilisable ; aucun calque ne piège le geste sur toute la page. | Vidéo | NE |
| M-05 | Sur **D7**, 320 × 568 puis 360/375/390/430 px : analyse avec plusieurs types de prises et noms longs, partie chronométrée avec prises, menu, PGN, réglages moteur. | Document et body sans débordement (`scrollWidth ≤ clientWidth + 1`) ; actions non coupées. Cette preuve reste émulée et ne valide pas le clavier iPhone. | Captures + mesures | NE |
| M-06 | Ouvrir le menu, faire défiler jusqu’à Licence, fermer par la croix puis le fond ; tester aux limites de défilement. | Menu entièrement parcourable ; page derrière immobile ; pas de scroll transmis au fond ni de calque restant après fermeture. | Vidéo | NE |

### 5.2 Plateau et gestes iOS

Utiliser une partie locale depuis la position initiale et le camp au trait. Une case vide ne
requiert pas un halo de pièce ; compléter le contrôle géométrique via l’inspecteur si nécessaire.

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-08 | Balayer les 90 zones d’intersection ; essayer pièces des quatre coins/bords et plusieurs rangées ; compléter à 320 px émulés. | Pas de zone morte ni de mauvaise intersection captant le geste ; cible de plateau ≥ 24 px CSS ; confirmation physique sur D1/D2. | Note de balayage + captures des coins | NE |
| M-09 | Toucher une pièce du camp au trait, une case vide non jouable puis une autre pièce de ce camp. | Sélection/désélection/changement corrects ; halo visible ; aucun coup involontaire. | Vidéo | NE |
| M-10 | Jouer légalement au tap, essayer une destination illégale puis une capture préparée. | Coup légal enregistré une fois ; coup illégal sans modification ; capture et historique cohérents. | Vidéo + historique | NE |
| M-11 | Glisser vers une destination légale puis capturer par drag. | Déclenchement après le seuil tactile ; pièce visible au-dessus du doigt (44 px CSS de compensation visés), accroche et dépôt corrects ; pas de scroll de page. | Vidéo | NE |
| M-12 | Maintenir une pièce environ 1,5 seconde sans bouger puis relâcher. | Pas de loupe, callout, sélection de texte ou menu contextuel du plateau ; pas de pièce coincée. | Vidéo | NE |
| M-13 | Ajouter puis retirer un second doigt pendant un drag. | Premier pointeur conservé ; pas de saut, dépôt parasite ou double coup. | Vidéo | NE |
| M-14 | Commencer un drag depuis une pièce près des bords gauche/droit du plateau. | Pas de navigation Safari ou de scroll parasite pour le geste parti dans le plateau ; les gestes OS démarrés hors page ne sont pas assimilés à un geste du jeu. | Vidéo | NE |
| M-15 | Capturer plusieurs pièces puis tourner. | Compartiments haut/bas visibles et lisibles ; aucune pièce capturée masquée par la barre gestuelle ou les contrôles. | Captures | NE |

### 5.3 Clavier iPhone, zoom au focus et fenêtres

**Exécuter intégralement sur D1 clavier ouvert**, puis confirmer sur D2. Fermer le clavier peut
être une action utilisateur normale, mais ne doit pas être le seul moyen de retrouver une
fenêtre autrement bloquée ou de sauver une saisie devenue inaccessible.

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-16 | Import PGN : focaliser, coller l’entrée invalide puis le PGN valide du protocole ; défiler et valider avec le clavier présent. | Erreur visible et corrigeable ; actions atteignables dans le viewport réduit ; défilement interne ; fond immobile ; quatre demi-coups après import réussi. | Vidéo D1 clavier visible + historique | NE |
| M-17 | Réglages moteur : déplacer les curseurs, notamment leurs poignées Safari ; changer les champs disponibles puis appliquer. | Curseurs visibles et utilisables au doigt, valeurs lisibles ; actions atteignables ; aucun comportement dépendant d’un survol. | Vidéo | NE |
| M-18 | Sélecteur de thème : ouvrir, défiler, appliquer et fermer, avec les barres Safari visibles. | Fenêtre contenue dans l’espace visible, scroll interne, thème appliqué, fermeture atteignable. | Capture + vidéo | NE |
| M-19 | Ouvrir/fermer fin de partie (abandon), interruption, difficulté personnalisée via Laboratoire, Licence et revue du PGN importé. | Chaque fenêtre reste utilisable, sans en-tête/bouton coupé ; fermeture par bouton et fond lorsque prévue ; pas de fenêtre coincée. | Captures par fenêtre | NE |
| M-20 | Focaliser chaque champ texte, numérique, `select` et zone PGN ; masquer/réafficher le clavier. | Police d’au moins 16 px CSS sous pointeur tactile ; pas de zoom automatique au focus rendant l’interface inutilisable ; zoom volontaire M-04 toujours autorisé. | Vidéo + mesure de police | NE |
| M-21 | Faire défiler la page ; ouvrir une fenêtre ; défiler son contenu ; toucher dedans puis son fond ; fermer/rouvrir. | Toucher interne sans fermeture ; fond ferme si prévu ; verrou du body sans rebond propagé au fond ; position de page restaurée après fermeture. | Vidéo | NE |

### 5.4 Rotation et viewport dynamique

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-22 | En partie, sélectionner une pièce et tourner portrait → paysage → portrait. | Partie, sélection et historique conservés ; recalcul de taille correct ; pas de coup ajouté ni de débordement. | Vidéo | NE |
| M-23 | Dans le PGN, saisir avec le clavier ouvert, tourner, rétracter/afficher les barres Safari puis revenir en portrait. | Saisie conservée ; hauteur de fenêtre adaptée au viewport visuel ; actions atteignables ; pas de grand espace vide ou contenu définitivement masqué. | Vidéo D1/D2 | NE |
| M-24 | Ouvrir le menu puis tourner et manipuler les barres Safari. | Menu accessible ou fermé proprement ; focus/navigation utilisables ; aucun fond bloquant invisible. | Vidéo | NE |
| M-25 | En paysage réel puis à 844 × 390 émulés, vérifier plateau, compartiments et barre de lecture. | Plateau et compartiments visibles sans scroll vertical nécessaire pour les voir ; commandes accessibles ; pas de débordement horizontal. | Captures réel + émulation | NE |

### 5.5 Audio Safari et interruptions

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-26 | Activer le son, volume audible, puis premier tap, coup, capture et échec sur une partie de test. | Sons après geste utilisateur ; pas de son imposé avant interaction ; événements cohérents. | Vidéo + volume/mute/sortie audio | NE |
| M-27 | Verrouiller/déverrouiller ; changer d’onglet/application ; si possible provoquer une interruption audio puis revenir ; jouer un nouveau coup ; tester mute/volume et rechargement après sauvegarde. | Reprise au prochain geste si Safari la demande ; réglages conservés ; pas d’exigence d’audio en arrière-plan. Noter séparément une interruption non réalisable, ne pas ignorer les autres étapes. | Vidéo + conditions d’interruption | NE |

En cas de silence, répéter avec mode silencieux désactivé, volume audible et sortie audio
connue avant de conclure. Si l’inspecteur est disponible, relever l’état audio et les erreurs ;
un refus de reprise avant geste peut être attendu, une absence persistante après geste doit
être signalée. Ne pas joindre d’appel ou de notification personnelle à la preuve.

### 5.6 Moteur, mémoire et réseau Safari

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-28 | Depuis les réglages initiaux, analyser avec HCE puis NNUE ; jouer contre facile/difficile, activer les aides d’analyse dans Laboratoire si nécessaire. | Chargement et calcul identifiés, coups légaux, interface réactive ; un repli est explicite et n’est pas présenté comme un succès du WASM threadé. | Captures moteur/capacités + vidéo | NE |
| M-29 | Après sauvegarde et relevé des capacités, demander threads maximum et 1024 Mio de hash si proposés ; relever les options UCI réellement envoyées ; courte analyse. | Bornage mobile effectif : au plus 4 threads, moins selon les cœurs, hash ≤ 256 Mio **par instance** ; aucun onglet tué. Vérifier aussi sur iPad s’il est disponible, sans supposer qu’une UA de type desktop est bien détectée. | UCI effectif + diagnostic + mémoire si disponible | NE |
| M-30 | Deux essais : ralentir/interrompre un chargement NNUE non en cache ; puis, dans une session chargée normalement, couper le réseau sans recharger et continuer de jouer/analyser. | Chargement puis erreur/repli maîtrisé, sans page blanche ; une fois chargé, calcul local utilisable hors réseau dans cet onglet. Pas de garantie de relance à froid hors-ligne. | Vidéos + cache/réseau/moteur notés | NE |
| M-31 | Pendant l’analyse puis une partie bot, passer environ 30 s dans une autre application et revenir ; refaire après verrouillage. | Retour utilisable, sans double coup ni résultat obsolète attribué à la position courante ; partie présente tant que la page n’a pas été rechargée. Tout rechargement spontané par Safari est un incident de stabilité à consigner avec contexte. | Vidéo + observations mémoire/console | NE |

Le hash n’est pas la RAM totale : WASM, NNUE et les deux rôles moteur allouent aussi de la
mémoire. Après un crash/rechargement, conserver la preuve, revenir à HCE/64 Mio et isoler la
cause ; ne pas enchaîner les allocations. Ne pas transformer un rechargement imposé par iOS
en promesse de restauration de partie, fonctionnalité hors périmètre de cette version Web.

### 5.7 Contrôles, contenu et changements `C-00`

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-32 | Mesurer menu, fermeture, lecture, outils, historique et annotations interactives. | Cibles ≥ 44 × 44 px CSS au doigt hors intersections ; pas d’action critique nécessitant une précision excessive. | Mesures + captures | NE |
| M-33 | À largeur étroite réelle et 320/360 px émulés, utiliser lecture et vitesse. | Retour sur plusieurs lignes plutôt que débordement ; commandes accessibles avec les barres Safari. | Captures | NE |
| M-34 | Charger le PGN, faire défiler l’historique, sélectionner un demi-coup, avancer/reculer puis lire/arrêter. | Position correspondant au demi-coup ; scroll interne sans saut de page ; analyse non mélangée entre positions. | Vidéo | NE |
| M-35 | Thèmes clair, sombre, personnalisé et différents styles de pièces. | Pièces et overlays lisibles, rendu complet ; pas de texte/élément coupé ni de filtre manquant qui empêche de jouer. Les pièces capturées reprennent les symboles, couleurs et disques du thème du plateau, notamment « icônes ». | Captures | NE |
| M-44 | Menu → Licence ; lire la notice ; activer le téléchargement des sources ; vérifier le fichier obtenu via Safari/Fichiers. | Code original annoncé propriétaire, tiers sous leurs propres licences, Fairy-Stockfish GPLv3 ; lien `/engine/fairy-stockfish-nnue-src.zip` aboutit à un ZIP non vide plutôt qu’une page d’erreur. | Capture + téléchargement observé | NE |
| M-45 | Laboratoire → Régler l’adversaire : vérifier le libellé, essayer 0/10/20 avec plusieurs candidats puis un seul ; jouer avec l’analyse activée et relever le trafic par rôle selon le protocole commun §7. | Niveau non présenté comme option UCI ; aucun `setoption name Skill Level` envoyé ; coups légaux, affichage d’analyse non remplacé par celui du bot. Les tests automatiques vérifient les invariants du sélecteur et l’isolation ; quelques coups manuels ne mesurent pas sa distribution et aucun Elo n’est calibré ici. | Réglages + trafic par rôle + observations de jeu | NE |
| M-46 | Modifier langue, thème, son/volume et réglages moteur ; sauvegarder tout PGN utile puis recharger. | Préférences documentées conservées dans une session normale ; ne pas exiger la restauration de la partie après rechargement. | Avant/après | NE |
| M-47 | Partie locale deux joueurs, horloge courte sans incrément : jouer, relever le temps, passer environ 10 s en arrière-plan, revenir et tourner. | Temps du camp au trait tient compte du temps réel écoulé, sans réinitialisation ni pause gratuite ; plateau/historique cohérents. | Captures horodatées ou vidéo | NE |

## 6. Cas P1 — grands écrans, accessibilité et compléments

| ID | Actions | Résultat attendu | Preuve minimale | État |
|---|---|---|---|---|
| M-07 | Si clavier physique disponible, sur iPad notamment : menu et fenêtre, Tab/Maj+Tab/Échap. | Focus contenu et restauré ; fermeture cohérente. Accessoire absent : `N/A` justifié pour cette variante. | Vidéo | NE |
| M-36 | FR/EN/ZH puis, pour les deux textes `C-00`, les huit langues. | Aucune action coupée par un libellé long ; textes traduits sans clé brute. | Captures | NE |
| M-37 | Activer Réduire les animations dans l’accessibilité du système. | Animations réduites si la préférence est exposée ; jeu toujours utilisable. | Réglage + vidéo | NE |
| M-38 | Augmenter taille de texte et zoom de page Safari, puis parcourir menu/fenêtres. | Actions critiques toujours accessibles ; pas de chevauchement bloquant ; valeur du réglage consignée. | Captures | NE |
| M-39 | Ajouter le site à l’écran d’accueil via Safari, puis ouvrir le raccourci. | Icône et titre Xiangqi Forge cohérents ; noter le mode d’ouverture observé. **Ne pas exiger un mode standalone/PWA ni une relance hors-ligne** (`ADR-012` reporté). | Capture icône + ouverture | NE |
| M-40 | Sur D6 : portrait/paysage, Split View ou multi-fenêtre disponible, clavier docké/flottant et matériel si accessibles. | Plateau, menu et fenêtres utilisables dans la largeur disponible ; contenu non masqué par le clavier ; variantes matériel/OS manquantes explicitées. | Captures et dimensions | NE |
| M-41 | Activer VoiceOver ; parcourir menu et fenêtres. | Noms accessibles annoncés, ordre de focus cohérent ; limitations du plateau documentées. Ce test exploratoire n’est pas une certification complète. | Notes/vidéo | NE |
| M-42 | Sur D5, rejouer la première passe et les contrôles de safe areas/clavier/paysage. | Résultats cohérents avec D2, notamment avec Dynamic Island et 430 px environ. | Captures + liste des cas rejoués | NE |
| M-43 | Analyse environ 10 min avec ressources et état énergétique notés. | Pas de crash/rechargement récurrent ou de dégradation bloquante ; chauffe/batterie/réactivité décrites sans seuil NPS inventé. | Observations début/fin | NE |

## 7. Automatisation et traçabilité roadmap

Depuis la racine, dépendances installées :

```bash
npx playwright install webkit
npx playwright test --project=mobile-safari
npx playwright test --project=mobile-safari-visual --update-snapshots=none
```

Neuf scénarios de layout/capacités et six captures sont couverts par les projets WebKit. Ils ne simulent
ni les safe areas réelles, ni le clavier iOS, ni les interruptions audio ou la pression mémoire
d’un iPhone. Ne pas remplacer un run physique par un WebKit vert.

Une baseline visuelle manquante doit être générée puis **relue** dans l’environnement Linux
retenu par la CI ; relancer ensuite sans mise à jour. Une création automatique de référence
n’est pas une comparaison validée. En CI, construire d’abord le bundle de production.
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
Voir [`playwright.config.ts`](../../playwright.config.ts) et les références du protocole commun.

| Tâches de la roadmap | Preuves de ce plan |
|---|---|
| W-01, W-03 | M-01 à M-06, M-24 ; M-39 en complément pour l’icône, pas une obligation PWA |
| W-02, W-08 | M-16 à M-21, M-23, avec preuve réelle D1 clavier ouvert |
| W-04 | M-02, M-22 à M-25 |
| W-05, W-06 | M-08 à M-15 |
| W-07 | M-20, M-32 à M-34 |
| W-09 | M-26/M-27 avec interruptions et reprise audio Safari réelles |
| W-10 | M-28 à M-31, capacités et UCI effectif sur appareil |
| W-11 | M-35, M-37/M-38 |
| W-12, W-13 | Runs et captures `mobile-safari*` ; volet Android distinct |
| W-14 | Présent plan et journal renseigné lors des campagnes |
| C-00 | M-44/M-45 ; statistiques et invariant UCI restent à vérifier automatiquement |
| Non-régression transversale | M-07, M-36 à M-43, M-46/M-47 |

## 8. Critères de sortie

- [ ] Tous les P0 applicables sont `OK` avec preuve sur D1, D2 et D7 dans leur périmètre.
- [ ] Fenêtres réellement validées clavier ouvert sur le petit iPhone, pas seulement émulées.
- [ ] Aucun P0 `NE`/`BLOQUÉ`, ni défaut bloquant/majeur ouvert ; `N/A` limité aux conditions justifiées.
- [ ] P1 exécutés ou reportés avec motif, notamment iPad/grand iPhone/accessoires si absents.
- [ ] Runs WebKit et références visuelles relues liés au même candidat identifié.
- [ ] Rapport, décision, réserves et exécutant consignés au §9.

Cela valide **le volet Web Safari seulement**, pas une application native iOS et pas `G0` seul.
Il reste le volet Android, la non-régression desktop et la CI/captures de la roadmap. M-44
vérifie une notice et un téléchargement, pas la conformité juridique de la distribution.

## 9. Résultats et journal par build

Aucune campagne physique n’est déclarée à la création de ce document. Dupliquer ce modèle
pour chaque appareil/build ; ne pas réutiliser le résultat d’un iPhone pour un autre profil.

```text
Campagne : WS-AAAAMMJJ-NN
Plan : Web Safari 1.2
Build / SHA / URL / CI :
Exécutant / date UTC :
Profil / modèle / iOS-iPadOS / Safari / viewport :
Moteur / ressources effectives / réseau / barres Safari / clavier / audio :
Cas | État NE/OK/KO/BLOQUÉ/N/A | Observations | Lien preuve | Défaut lié
M-… | …                      | …            | …          | …
Bilan : P0 OK / total applicable ; P0 bloqués/non exécutés ; P1 exécutés/reportés
Décision : non exécuté / à compléter / refusé / volet Safari accepté
Réserves et cas à rejouer après correctif :
```

| Campagne | Date | Build / SHA | Appareil / profil | Rapport / preuves | Décision / exécutant |
|---|---|---|---|---|---|
| — | — | — | — | Aucune campagne exécutée | Non exécuté |

### Défauts observés

| Défaut | Campagne / cas | Appareil | Sévérité | Étapes / attendu / observé | Preuve | Suivi / retest |
|---|---|---|---|---|---|---|
| — | — | — | — | Aucun défaut renseigné, pas une preuve d’absence de défaut | — | — |

## 10. Historique du plan

| Version | Date | Changement |
|---|---|---|
| 1.0 | 2026-11-18 | Extraction du plan combiné, procédures Safari iPhone/iPad, campagnes par build, cas hérités conservés et ajouts M-44 à M-47 ; aucune exécution déclarée |
| 1.1 | 2026-11-18 | Couverture automatisée actualisée (sept cas, compact et COI/SAB), procédure visuelle stricte et prévalidation séparée ; aucun résultat physique déclaré |
| 1.2 | 2026-11-18 | Régressions de prises : neuf scénarios mobiles par navigateur, thèmes partagés avec le plateau, contrôles de largeur et cas M-05/M-35 précisés ; retest physique requis |
