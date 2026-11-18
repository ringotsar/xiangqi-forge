# Plan de test mobile — Xiangqi Forge

**Version :** 1.0
**Date :** 2026-11-17
**Périmètre :** phase 0 « Web responsive » (W-01 → W-14)
**Référence :** `main` au commit `e79c2ec` (fusion de la PR #39)
**Statut :** plan créé, première exécution à planifier

> Ce document est la référence pour toute validation manuelle sur téléphone et tablette.
> Les résultats se consignent dans le journal §10 ; une case ne se coche jamais sans preuve
> (capture, vidéo ou journal console).

---

## 1. Objectif

Vérifier sur appareils réels ce que l'émulation Playwright ne peut pas prouver : encoche,
barre gestuelle, clavier virtuel, gestes tactiles, audio iOS, mémoire du moteur et rotation.
La CI garantit déjà l'absence de régression structurelle ; ce plan couvre les comportements
physiques et les navigateurs réellement utilisés.

### Dans le périmètre

- Application web sur Safari iOS et Chrome Android.
- Plateau, navigation, modales, contrôles, audio, moteur local et thèmes.
- Portraits 320 → 430 px, paysage 844 × 390 et tablette.

### Hors périmètre

- Applications natives (phases 2 et suivantes de [`docs/roadmap/current/multi-platform-roadmap.md`](../roadmap/current/multi-platform-roadmap.md)).
- Performance moteur fine et benchmark multi-appareils (phase ultérieure).
- Synchronisation de comptes, backend, PWA hors installation simple.

---

## 2. Matrice appareils

| ID | Appareil | Viewport CSS | Navigateur | Priorité | Justification |
|---|---|---|---|---|---|
| D1 | iPhone SE (3ᵉ gén.) | 375 × 667 | Safari iOS 16.4+ | P0 | Plus petit iPhone supporté, sans encoche |
| D2 | iPhone 14 (390 × 844) / 15 (393 × 852) | 390/393 × 844/852 | Safari iOS 17/18 | P0 | Encoche, barre gestuelle, WebKit réel |
| D3 | Pixel 7 | 412 × 915 | Chrome Android 111+ | P0 | Référence Android et projet CI `mobile-chrome` |
| D4 | Petit Android (Galaxy A13/A54) | 360 × 800 | Chrome Android | P0 | Largeur Android la plus courante |
| D5 | iPhone 14 Pro Max | 430 × 932 | Safari iOS | P1 | Grande largeur et Dynamic Island |
| D6 | iPad 9/10 | 768 × 1024 | Safari iPadOS | P1 | Tablette, multi-fenêtre, clavier physique |
| D7 | Mode responsive navigateur | 320 × 568 | Chrome/Safari desktop | P0 | Seule façon de tester 320 px : aucun appareil Safari 16.4+ ne fait 320 px |

**Base navigateurs :** Safari iOS 16.4+, Chrome Android 111+, Firefox 128+ sur desktop.
Les versions antérieures ne sont pas supportées (Tailwind CSS 4).

> 320 px est une **largeur de viewport cible**, pas un appareil physique : iPhone SE 1ʳᵉ génération
> ne reçoit pas iOS 16.4. Utiliser le mode responsive ou Chrome DevTools, puis confirmer sur D1.

---

## 3. Prérequis d'exécution

1. Déployer le commit testé sur une URL **HTTPS** (préversion Cloudflare de la PR ou production).
   - Le moteur threadé exige `crossOriginIsolated` + `SharedArrayBuffer` ; une IP LAN en HTTP
     n'est pas un contexte sécurisé et fait tomber le moteur sur le fallback.
2. Désactiver la veille automatique pour les tests audio et moteur.
3. Activer le débogage distant :
   - iPhone : Réglages → Safari → Avancé → Inspecteur web, puis Safari macOS → Développement.
   - Android : `chrome://inspect` avec le câble USB.
4. Réinitialiser l'état si nécessaire : `localStorage.clear()` dans la console, puis recharger.
5. Noter la **version du build**, le SHA du commit, l'appareil, l'OS et le navigateur avant de commencer.
6. Pour les tests à 320 px : Chrome DevTools → mode appareil → 320 × 568, ou Safari → mode responsive.

Commandes locales utiles :

```bash
npm run build
npm run preview -- --host 0.0.0.0 --port 4173
```

> Pour le moteur, préférer l'URL de préversion HTTPS : `preview` en HTTP sur une IP de réseau
> local ne fournit pas un contexte sécurisé.

---

## 4. Couverture automatisée existante

### 4.1 E2E mobiles (Pixel 7 et iPhone 14 émulés)

| Projet Playwright | Configuration | Fichier |
|---|---|---|
| `mobile-chrome` | `devices['Pixel 7']` | `playwright.config.ts:60-63` |
| `mobile-safari` | `devices['iPhone 14']` (WebKit) | `playwright.config.ts:65-68` |

```bash
npx playwright install chromium webkit
npm run test:e2e:mobile
```

| Cas automatisé | Référence |
|---|---|
| Aucun débordement horizontal à 320/360/375/390/430 px | `e2e/mobile-layout.spec.ts:38-44` |
| Drawer : ouverture, cible 44 px, backdrop, fermeture | `e2e/mobile-layout.spec.ts:46-67` |
| Modale PGN contenue dans le viewport, fermeture Échap | `e2e/mobile-layout.spec.ts:69-87` |
| Sélection/désélection d'une pièce au tap | `e2e/mobile-layout.spec.ts:89-97` |
| Paysage 844 × 390 sans débordement | `e2e/mobile-layout.spec.ts:99-111` |
| Job CI dédié Chromium + WebKit | `.github/workflows/ci.yml:249-303` |

### 4.2 Tests unitaires et d'intégration

| Comportement | Référence |
|---|---|
| Cibles du plateau : `r = cellSize / 2` (28) | `src/tests/board-drag-drop.test.ts:224-226` |
| Compensation du doigt de 44 px au drag | `src/tests/board-drag-interaction.test.tsx:121-132` |
| Drawer : focus, piège à focus, Échap, restauration | `src/tests/sidebar-drawer.test.tsx:59-104` |
| Modales : Échap, backdrop, focus, verrou de scroll, clavier | `src/tests/modal-shell.test.tsx:49-210` |
| Audio : reprise après `interrupted` et retour au premier plan | `src/tests/audio-visibility.test.ts:23-41` |
| Bornage threads/hash moteur | `src/tests/engine-resources.test.ts:11-81` |
| `theme-color` clair/sombre | `src/tests/theme-color.test.tsx:20-83` |
| Hauteur `dvh` du drawer | `src/tests/sidebar.test.tsx:133` |

### 4.3 Ce que l'automatisation ne couvre pas

- Encoche, Dynamic Island, barre gestuelle : Playwright ne simule pas les `safe-area-inset-*`.
- Clavier virtuel et `visualViewport` : aucun clavier réel dans WebKit headless.
- Toucher réel : `tap()` n'est pas un doigt, pas de tremor, pas d'appui long, pas de multi-touch.
- Audio : iOS `interrupted`, verrouillage, appel entrant.
- Moteur : mémoire réelle, COI/SAB, lenteur réseau et thermique.
- Captures de référence (W-13) : suite `e2e/mobile-visual.spec.ts` livrée (375×667, 390×844, 844×390 en clair/sombre, seuil 1 %, zones dynamiques masquées) ; baselines Linux à consolider en CI.
- Accessibilité mobile : les scans axe de `main` sont desktop Chromium uniquement.

---

## 5. Tests manuels P0

Sauf mention contraire, chaque cas s'exécute sur **D1, D2, D3 et D4**. Les cas 320 px
s'exécutent sur **D7**.

### 5.1 Affichage, encoche et barre d'état

| ID | Actions | Résultat attendu | Preuve |
|---|---|---|---|
| M-01 | Ouvrir l'app en portrait sur D2/D5. Observer le header, le drawer, le bas de page. | Le contenu du header commence sous l'encoche (son fond couvre la zone) ; le drawer respecte le bord gauche ; le dernier contenu reste au-dessus de la barre gestuelle ; aucun texte coupé. | Capture portrait |
| M-02 | Passer en paysage. Ouvrir puis fermer le drawer. | Aucun contenu sous l'encoche latérale ; header visible ; pas de débordement horizontal ; fermeture correcte. | Capture paysage |
| M-03 | Thème clair → sombre → système, recharger entre chaque. | La barre d'état suit `#f8fafc` / `#020617` ; aucun flash blanc au chargement ; le thème persiste. | Capture + `document.querySelector('meta[name="theme-color"]').content` |
| M-04 | Pincer pour zoomer, puis dézoomer. | Le zoom reste possible ; la mise en page ne se casse pas ; aucun overlay ne bloque le geste. | Vidéo courte |
| M-05 | À 320 × 568 : mode analyse, drawer ouvert, modale PGN, réglages moteur. | `document.documentElement.scrollWidth <= clientWidth + 1` dans chaque état ; aucun élément coupé à droite. | Capture + valeur console |

### 5.2 Navigation

| ID | Actions | Résultat attendu | Preuve |
|---|---|---|---|
| M-06 | Ouvrir le drawer, faire défiler son contenu, fermer par la croix puis par le backdrop. | Ouverture fluide ; contenu défilable ; fermeture par les deux voies ; la page derrière ne défile pas. | Vidéo |
| M-07 | Si disponible, sur D6 avec clavier physique : ouvrir le drawer, tabuler, Échap. | Le focus reste dans le drawer ; Échap ferme ; le focus revient au bouton menu. | Vidéo + Inspecteur |

### 5.3 Plateau et gestes

| ID | Actions | Résultat attendu | Preuve |
|---|---|---|---|
| M-08 | À 320 px puis 390 px, toucher les 90 intersections (balayage méthodique). | Chaque case répond ; aucune zone morte ; les bords et coins fonctionnent. | Capture des 4 coins + note de balayage |
| M-09 | Toucher une pièce Rouge, une case vide, une pièce adverse. | Sélection, désélection et changement de sélection corrects ; halo visible. | Vidéo |
| M-10 | Jouer un coup légal au tap, puis un coup illégal. | Le coup légal est joué et l'historique s'actualise ; le coup illégal ne change rien. | Vidéo |
| M-11 | Glisser une pièce vers une destination légale, puis une capture. | Seuil ~10 px ; la pièce reste 44 px au-dessus du doigt ; accroche et drop corrects ; la page ne scrolle pas. | Vidéo |
| M-12 | Maintenir une pièce 1,5 s sans bouger. | Aucun menu contextuel, aucune loupe iOS, aucune sélection de texte. | Vidéo |
| M-13 | Poser un second doigt pendant un drag. | Le premier doigt garde le geste ; aucun saut ni drop parasite. | Vidéo |
| M-14 | Commencer un drag près du bord gauche, puis près du bord droit. | Pas de navigation arrière ni de geste système déclenché par le plateau. | Vidéo |
| M-15 | Capturer plusieurs pièces. | Les compartiments haut/bas restent lisibles et visibles, sans déborder. | Capture |

### 5.4 Clavier virtuel et modales

Exécuter sur **D1 et D7**, puis vérifier sur D2/D3.

| ID | Actions | Résultat attendu | Preuve |
|---|---|---|---|
| M-16 | Modale PGN : focus dans la zone de texte, saisir un PGN, faire défiler, valider. | Aucun zoom automatique ; clavier ouvert, les boutons restent accessibles ; le contenu scrolle dans la modale ; le fond ne bouge pas ; validation possible. | Vidéo |
| M-17 | Réglages moteur : déplacer les curseurs, changer les valeurs, appliquer. | Curseurs utilisables au doigt (≥ 44 px), valeurs lisibles, bouton Appliquer atteignable clavier ouvert. | Vidéo |
| M-18 | Sélecteur de thème : ouvrir, faire défiler, appliquer, fermer. | Panneau contenu dans le viewport, scroll interne, application immédiate. | Capture |
| M-19 | Ouvrir puis fermer : fin de partie, interruption, difficulté personnalisée, licence, revue. | Aucune modale clippée ; fermeture par bouton et backdrop ; Échap si clavier physique. | Captures |
| M-20 | Focus successif dans chaque champ texte, `select` et zone de texte. | Police ≥ 16 px, aucun zoom iOS au focus. | Vidéo |
| M-21 | Cliquer dans la modale, puis sur le backdrop. | Un clic interne ne ferme pas ; un clic sur le fond ferme ; la position de scroll de la page est restaurée. | Vidéo |

### 5.5 Rotation et reprise d'état

| ID | Actions | Résultat attendu | Preuve |
|---|---|---|---|
| M-22 | En cours de partie, tourner portrait → paysage → portrait. | Partie, sélection et historique conservés ; plateau recalculé ; aucun débordement. | Vidéo |
| M-23 | Ouvrir une modale, ouvrir le clavier, tourner. | Modale toujours utilisable ; pas de contenu coupé ; clavier géré. | Vidéo |
| M-24 | Ouvrir le drawer, tourner. | Drawer accessible ou refermé proprement ; aucun layout cassé ; focus cohérent. | Vidéo |
| M-25 | En 844 × 390, vérifier plateau, compartiments et barre de lecture. | Plateau et compartiments visibles sans scroll vertical ; contrôles atteignables. | Capture paysage |

### 5.6 Audio iOS

| ID | Actions | Résultat attendu | Preuve |
|---|---|---|---|
| M-26 | Premier tap dans l'app, puis jouer un coup, une capture, un échec. | Sons émis après le premier geste ; pas de son avant interaction. | Vidéo |
| M-27 | Verrouiller/déverrouiller, passer en arrière-plan puis revenir, simuler un appel, revenir. | Le son repart au coup suivant ; le mute et le volume persistent après rechargement. | Vidéo + note |

> Si le commutateur silencieux iOS est actif, l'absence de son est normale : le noter.

### 5.7 Moteur mobile

| ID | Actions | Résultat attendu | Preuve |
|---|---|---|---|
| M-28 | Lancer une analyse en mode analyse et en partie contre le bot. | Évaluation et meilleur coup s'affichent ; interface fluide ; aucune erreur console. | Capture + console |
| M-29 | Régler Threads au maximum et Hash à 1024 Mo, lancer une analyse. | Aucun crash d'onglet ; l'interface reste réactive ; les ressources effectives sont bornées à ≤ 4 threads et ≤ 256 Mo (`src/modules/engine/settings.ts:228-253`). | Vidéo + mémoire Inspecteur |
| M-30 | Charger le moteur NNUE sur réseau lent, puis couper le réseau après chargement. | État de chargement explicite ; fallback si échec ; aucune page blanche ni erreur console. | Capture |
| M-31 | Passer en arrière-plan pendant une analyse, puis revenir. | Pas de double moteur, pas de résultats mélangés ; l'analyse reprend ou se relance proprement. | Vidéo |

### 5.8 Contrôles et contenu

| ID | Actions | Résultat attendu | Preuve |
|---|---|---|---|
| M-32 | Mesurer les boutons visibles : menu, fermeture, lecture, outils, historique, nag. | Hauteur et largeur ≥ 44 px au doigt, hors intersections. | Captures outil de mesure |
| M-33 | À 320/360 px, vérifier la barre de lecture et le sélecteur de vitesse. | La barre passe sur deux lignes au lieu de déborder ; le sélecteur reste utilisable sans zoom. | Capture |
| M-34 | Faire défiler l'historique et sélectionner un demi-coup. | Défilement interne ; la page ne saute pas ; le plateau se met à jour. | Vidéo |
| M-35 | Tester les thèmes de plateau clair, sombre et personnalisé. | Rendu correct sur mobile ; contraste lisible ; aucun débordement. | Captures |

---

## 6. Tests manuels P1

| ID | Sujet | Résultat attendu |
|---|---|---|
| M-36 | Locales FR / EN / ZH | Libellés longs sans débordement ; navigation et modales intactes |
| M-37 | `prefers-reduced-motion` (Réglages iOS/Android) | Animations réduites ou supprimées ; le jeu reste utilisable |
| M-38 | Taille de texte système agrandie | Contenu lisible ; actions critiques non coupées |
| M-39 | Ajout à l'écran d'accueil iOS | Icône 180 px, titre « Xiangqi Forge », thème correct, ouverture standalone |
| M-40 | Tablette D6, portrait/paysage, multi-fenêtre | Mise en page stable ; drawer et plateau utilisables |
| M-41 | VoiceOver / TalkBack (exploratoire) | Drawer et modales annoncés avec un nom ; focus logique ; exceptions du plateau documentées |
| M-42 | iPhone 14 Pro Max D5 | Même résultat que D2 à 430 px |
| M-43 | Batterie/thermique après 10 min d'analyse | Pas de chute brutale ni de throttling bloquant |

---

## 7. Critères de sortie

Une exécution est **acceptée** si :

1. tous les cas **P0** applicables passent, et la matrice D1, D2, D3, D4 et D7 est entièrement couverte ;
2. aucun défaut **bloquant** ni **majeur** n'est ouvert ;
3. les cas P1 sont exécutés ou explicitement reportés avec justification ;
4. chaque résultat possède une preuve et une entrée dans le journal §10 ;
5. la gate **G0** de [`docs/roadmap/current/multi-platform-roadmap.md`](../roadmap/current/multi-platform-roadmap.md) reste vérifiée.

### Sévérités

| Niveau | Définition | Exemple |
|---|---|---|
| Bloquant | Impossible de jouer ou de valider | Modale dont le bouton d'action est inatteignable clavier ouvert |
| Majeur | Fonction dégradée sans contournement | Drag qui fait défiler la page, audio absent après verrouillage |
| Mineur | Gêne visuelle ou ergonomique | Espacement perfectible, animation saccadée |

> Les intersections du plateau restent l'exception documentée : ≥ 24 px garanti, ~27 px à 320 px.
> Un défaut sur cette limite n'est pas bloquant, mais toute zone morte est majeure.

---

## 8. Traçabilité avec la phase 0

| Tâche | Cas de test |
|---|---|
| W-01 viewport, safe areas, icône | M-01, M-02, M-03, M-39 |
| W-02 `dvh`, modales, clavier | M-16 → M-21, M-23 |
| W-03 shell, drawer, focus, paysage | M-06, M-07, M-24, M-25 |
| W-04 hauteur du plateau, paysage | M-22 → M-25 |
| W-05 cibles du plateau | M-08 → M-11 |
| W-06 compensation, callout, second doigt | M-11 → M-14 |
| W-07 barres, historique, formulaires | M-32 → M-34 |
| W-08 modales PGN, moteur, thème, fin de partie | M-16 → M-19 |
| W-09 audio iOS | M-26, M-27 |
| W-10 capacités moteur | M-28 → M-31 |
| W-11 polices, mouvement réduit | M-37, M-38 |
| W-12 projets Playwright mobiles | §4.1 (automatisé) |
| W-13 captures de référence | Non livré — à planifier |
| W-14 documentation | Ce document |

---

## 9. Preuves et nommage

- Captures : `M-08_D2_iOS18_portrait.png`.
- Vidéos : `M-11_D3_Android14_drag.mp4` (max 15 s, geste isolé).
- Console : export texte ou copie des erreurs, avec l'heure.
- Mesures : noter `innerWidth`, `document.documentElement.scrollWidth`, `visualViewport.height`
  et la valeur de `meta[name="theme-color"]`.
- Ne jamais joindre de données personnelles ou de PGN privé dans une preuve.

---

## 10. Journal des exécutions

| Version | Date | Commit | Appareils | Résultat | Exécutant | Notes |
|---|---|---|---|---|---|---|
| 1.0 | 2026-11-17 | `e79c2ec` | — | Plan créé, non exécuté | — | En attente d'une exécution sur appareils réels |

### Défauts ouverts

| ID | Cas | Appareil | Sévérité | Description | Statut |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

---

## 11. Historique du document

| Version | Date | Changement |
|---|---|---|
| 1.0 | 2026-11-17 | Création après la fusion de la PR #39 (phase 0 responsive) |
