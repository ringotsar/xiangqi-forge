# Validation Web mobile — point d’entrée commun

**Version du protocole :** 2.2

**Révision :** 2026-11-18

**Périmètre :** phase 0 « Web responsive » et non-régression `C-00`

**État :** plans préparés ; sous-portes `ADR-020` : `G0-Auto` E2E verts sur `main` (références visuelles `W-13` en attente), `G0-Android` `NON EXÉCUTÉ`, `G0-Safari` `BLOQUÉ` / `NON EXÉCUTÉ` (aucun iPhone disponible) ; `G0` global ouvert

> La [roadmap multi-plateforme](../roadmap/current/multi-platform-roadmap.md) reste la
> référence du backlog et des jalons pour le chantier web mobile et natif. Ce document coordonne
> les preuves de test ; il ne valide ni `G0` ni `C-00` par sa seule existence.

## 1. Choisir le plan de la version Web

| Version / cible | Plan à exécuter | Environnement réel |
|---|---|---|
| **Web Android** | [Plan Web Android / Chrome](./web-android-test-plan.md) | Chrome dans un onglet sur un téléphone Android |
| **Web Safari** | [Plan Web Safari / iPhone et iPad](./web-safari-test-plan.md) | Safari dans un onglet sur iOS/iPadOS |

Chaque plan contient ses prérequis, une première passe courte, les cas P0/P1 avec résultats
attendus, les commandes automatisées, les critères de sortie et son propre journal de campagne.
Safari désigne ici **Safari mobile** ; Safari macOS relève de la non-régression desktop.
Aucune APK, application iOS native, WebView ou installation PWA n’est nécessaire.

Les identifiants historiques **M-01 à M-43 sont conservés**. Un résultat est identifié par
**plateforme + campagne + appareil + cas** : un `M-11` réussi sur Android ne valide pas le
`M-11` Safari. Les cas M-44/M-45 couvrent `C-00` ; M-46/M-47 complètent préférences et horloges.
Les cas communs sont adaptés à chaque navigateur dans son plan, pas exécutés une troisième
fois depuis ce point d’entrée.

## 2. Version du plan ≠ version de l’application

- **Version du plan** : révision du protocole (2.2 ici, 1.2 pour chaque plan cible).
- **Version de l’application** : version de `package.json` ; `1.0.0` seule n’identifie pas un build.
- **Build testé** : URL HTTPS et SHA exact déployé, avec lien vers le run CI correspondant.
- **Campagne** : nouvelle fiche pour chaque build testé et chaque appareil ; conserver les
  résultats précédents au lieu de les écraser. Si le plan change en cours de campagne, noter
  la nouvelle révision et les cas à rejouer.

Le code en préparation comprend les changements de `C-00`, mais ce document n’atteste pas leur
déploiement. Une ancienne production ne valide pas `C-00`. Pour une prévisualisation non
committée, noter le SHA de base **et** l’identifiant du patch/artefact ; ne pas la présenter comme
une validation reproductible du SHA de base. Pour décider `G0`, utiliser un candidat identifié
et les preuves CI de ce candidat.

**Hors périmètre :** publication native, relance garantie hors-ligne, restauration d’une partie
après rechargement/fermeture forcée, calibration Elo et certification juridique des licences.
Le calcul local après chargement n’est pas une promesse de PWA hors-ligne (`ADR-012` reporté).

## 3. Matrice de référence

Les dimensions sont des **viewports CSS indicatifs**, pas des résolutions physiques. Mesurer
la taille effective ; la barre d’adresse, le zoom et les réglages système peuvent la modifier.
Noter les versions exactes de l’OS et du navigateur, pas seulement le modèle.

| ID hérité | Appareil / profil | Viewport indicatif | Plan | Priorité |
|---|---|---|---|---|
| D1 | iPhone SE, 3e génération | 375 × 667 | Web Safari | P0, petit écran |
| D2 | iPhone 14/15 ou modèle équivalent avec encoche | 390/393 × 844/852 | Web Safari | P0, encoche et barre gestuelle |
| D3 | Pixel 7 ou Android comparable | 412 × 915 | Web Android | P0, téléphone récent |
| D4 | Petit Android / milieu de gamme | Environ 360 × 800 | Web Android | P0, largeur et ressources contraintes |
| D5 | Grand iPhone, par exemple 14 Pro Max | 430 × 932 | Web Safari | P1 |
| D6 | iPad | Par exemple 768 × 1024 | Web Safari | P1, tablette et multi-fenêtre |
| D7 | Profil responsive / émulation | 320 × 568 ; autres largeurs 360/375/390/430 et paysage 844 × 390 | Les deux plans, preuve émulée distincte | P0 |

Base supportée du projet : **Chrome Android 111+**, **Safari iOS/iPadOS 16.4+**. Tester en
priorité une version à jour ; noter séparément tout essai de la borne basse. Une substitution
de modèle doit être explicitée ; un seul téléphone ne couvre pas automatiquement les deux
profils P0 de sa plateforme. Un profil desktop de 320 px ne remplace pas un petit téléphone
réel. L’iPhone SE de 1re génération ne constitue pas une cible Safari 16.4+.

## 4. Préparer l’exécution

1. Ouvrir le candidat **en HTTPS, dans un onglet complet** du navigateur cible, pas uniquement
   dans une iframe Arena ou dans le navigateur intégré à une autre application.
2. Noter l’URL, le SHA/build, l’appareil, l’OS, le navigateur, la langue, le thème et le réseau.
3. Exporter toute partie utile avant un import, un rechargement ou un nettoyage de stockage.
   Utiliser les données publiques de test du §6 ; ne jamais joindre de PGN privé à une preuve.
4. Commencer avec HCE, 2 threads et 64 Mio de hash. Désactiver temporairement la veille pour
   les essais continus, la réactiver pour les cas de verrouillage. Noter économie d’énergie,
   volume, mode silencieux et périphérique audio.
5. Prévoir des captures et de courtes vidéos. Si possible, connecter l’inspecteur distant :
   - Android : débogage USB, puis `chrome://inspect` sur l’ordinateur ;
   - Safari : Inspecteur Web sur iPhone/iPad, puis menu Développement de Safari sur un Mac.
   L’absence d’inspecteur ne doit pas être remplacée par une affirmation de réussite d’un
   contrôle technique : marquer ce contrôle `BLOQUÉ` s’il manque sa preuve.
6. Pour un nettoyage, préférer un profil de test ou un nettoyage du cache HTTP ciblé. Ne pas
   exécuter `localStorage.clear()` sur une session personnelle sans sauvegarde et consentement.

Un serveur accessible via une IP LAN en HTTP ne suffit pas à valider le moteur threadé. Les
commandes de lancement du projet et les preuves CI restent documentées dans `package.json`,
[`AGENTS.md`](../../AGENTS.md) et le [document CI/CD](../reference/ci-cd-architecture.md).

## 5. Remplir les résultats

Les états de **cas de test** sont distincts des statuts de livraison de la roadmap :

| État | Signification |
|---|---|
| `NE` | Non exécuté ; état initial de toutes les cases |
| `OK` | Actions exécutées, résultat attendu observé, preuve liée |
| `KO` | Écart observé, avec preuve et défaut associé |
| `BLOQUÉ` | Prérequis, matériel ou outil manquant ; pas une réussite |
| `N/A` | Cas conditionnel réellement non applicable, avec justification écrite |

**P0** : nécessaire à la validation de la cible sur les profils obligatoires. **P1** : à exécuter
ou à reporter explicitement avec justification. Un manque d’appareil P0 n’est pas un `N/A`.
Une première passe courte réussie ne remplace pas la campagne complète.

Les tableaux des plans servent de checklist de la campagne courante. Pour chaque cas, consigner
le profil, l’état, les observations et la preuve dans la fiche de résultats du plan. Avant une
nouvelle campagne, conserver un rapport daté/lien vers les résultats précédents, puis repartir
de `NE`. Ne jamais préremplir `OK` à partir d’un test unitaire ou d’une émulation.

### Sévérités des défauts

| Sévérité | Définition | Exemple |
|---|---|---|
| Bloquant | Impossible de jouer ou de poursuivre une action critique | Bouton de validation inaccessible avec le clavier |
| Majeur | Fonction importante dégradée sans contournement raisonnable | Drag qui fait défiler la page, onglet tué systématiquement par l’analyse |
| Mineur | Gêne visuelle ou ergonomique non bloquante | Espacement ou animation imparfaite |

Les contrôles visent **44 × 44 px CSS**, sauf les intersections du plateau : exception documentée
à **24 px minimum**, environ 27 px à 320 px de viewport. Ne pas exiger 44 px par intersection
au prix de zones superposées ; toute zone morte ou cible sous la limite doit être signalée.

## 6. Données reproductibles

### PGN valide, quatre demi-coups

Extrait du scénario existant [`e2e/pgn-database.spec.ts`](../../e2e/pgn-database.spec.ts), avec
métadonnées de test. Après import : deux coups rouges et deux coups noirs dans l’historique.

```pgn
[Event "Validation Web mobile"]
[Site "Xiangqi Forge"]
[Date "2026.11.18"]
[Red "Test Rouge"]
[Black "Test Noir"]
[Result "*"]

1. C2.5 H8+7 2. H2+3 R9+1 *
```

### Entrée volontairement invalide

```pgn
[FEN "INVALID_CORRUPTED_FEN_123"]
```

Attendu : erreur visible, fenêtre encore utilisable, aucune partie remplacée silencieusement.
Réutiliser ensuite le PGN valide pour vérifier la correction de l’erreur.

Pour les gestes, démarrer une partie locale depuis la position initiale. Pour les fenêtres de
fin de partie, abandonner une partie de test ; pour la difficulté personnalisée, passer par
**Laboratoire → Régler l’adversaire**. La bibliothèque intégrée fournit aussi des positions de
test sans données personnelles.

## 7. Diagnostics en lecture seule

Dans la console de la **page cible** de l’inspecteur distant :

```js
({
  secure: window.isSecureContext,
  isolated: window.crossOriginIsolated,
  sharedMemory: typeof SharedArrayBuffer !== 'undefined',
  viewport: [window.innerWidth, window.innerHeight],
  visualViewport: window.visualViewport
    ? [window.visualViewport.width, window.visualViewport.height]
    : null,
  documentWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
  bodyWidth: document.body.scrollWidth,
  themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
  cores: navigator.hardwareConcurrency,
})
```

- Pour valider le moteur threadé : `secure`, `isolated` et `sharedMemory` doivent être `true`.
  Sinon, consigner le contexte et le repli ; ne pas faire passer une exécution en repli pour un
  test réussi du WASM threadé.
- Débordement : `documentWidth` et `bodyWidth` ≤ `clientWidth + 1`, dans chaque état testé.
- `theme-color` attendu : `#f8fafc` en clair, `#020617` en sombre. Distinguer cette métadonnée de
  la couleur réellement choisie par l’interface du navigateur, qui peut varier selon sa version.
- Ressources **effectives**, à confirmer dans les commandes UCI, pas seulement dans les
  curseurs : `Threads ≤ max(1, min(4, (hardwareConcurrency || 4) − 1))`, `Hash ≤ 256` Mio sur
  mobile. Ce sont des limites **par instance**, pas un plafond de RAM totale. Deux instances,
  le WASM et NNUE ont d’autres allocations. Source :
  [`settings.ts`](../../packages/core/src/engine/settings.ts).

### Relever les options UCI effectives (M-29/M-45)

Avec l’inspecteur distant, ouvrir le contexte du worker `/engine/engine-worker.js` ; son URL
indique `engine=hce|nnue` et `role=analysis|opponent`. Dans Sources/Débogueur, placer un point
d’arrêt conditionnel ou un logpoint dans `self.onmessage` pour les messages dont
`event.data.command` commence par `setoption`. Appliquer les réglages depuis l’interface,
lire les commandes `Threads` et `Hash`, puis reprendre immédiatement. Pour le rôle opponent,
démarrer un tour du bot. Consigner rôle, moteur et valeurs ; vérifier également l’absence de
`setoption name Skill Level` lors des changements de niveau.

Ne modifier ni le script du worker ni les options à la main. Retirer les points d’arrêt avant
les essais d’horloge, de réactivité ou d’arrière-plan : une pause du débogueur en fausserait le
résultat. Si le navigateur/outillage n’expose pas ces messages, le contrôle technique reste
`BLOQUÉ`. `?debugUci=1` n’est pas un visualiseur de trafic de production : ce mécanisme est
réservé au développement et ne publie pas un flux continu.

Une erreur injectée volontairement dans un test réseau peut produire un avertissement attendu.
Consigner la cause et la récupération ; une exception non gérée, un blocage ou une page blanche
reste un défaut. Ne pas exiger de score, coup exact ou profondeur identique entre appareils.

## 8. Automatisation et traçabilité

Les commandes exactes par cible figurent dans chaque plan. Les sources communes sont :

| Couverture existante | Référence | Limite |
|---|---|---|
| Neuf scénarios de mise en page/capacités par navigateur émulé | [`mobile-layout.spec.ts`](../../e2e/mobile-layout.spec.ts), [`playwright.config.ts`](../../playwright.config.ts) | Débordement, menu, PGN, tap non forcé, compact 320 × 568, prises avec horloges/thèmes/noms longs/compteurs, retournement, COI/SAB, paysage ; pas de clavier virtuel ni de gestes physiques |
| Six captures par projet visuel | [`mobile-visual.spec.ts`](../../e2e/mobile-visual.spec.ts) | 375 × 667, 390 × 844, 844 × 390, clair/sombre ; zones dynamiques masquées, seuil 1 % |
| Moteur réel et isolation analyse/bot | [`engine-analysis.spec.ts`](../../e2e/engine-analysis.spec.ts) | Projet desktop Chromium, pas preuve de mémoire ou stabilité mobile |
| Offre de sources et notice applicative | [`license.spec.ts`](../../e2e/license.spec.ts) | Projet desktop Chromium ; téléchargement mobile à vérifier réellement |
| Drag et cibles | [`board-drag-interaction.test.tsx`](../../src/tests/board-drag-interaction.test.tsx), [`board-drag-drop.test.ts`](../../src/tests/board-drag-drop.test.ts) | Tests d’intégration, pas un doigt réel |
| Clavier, focus, menu, audio, ressources | [`modal-shell.test.tsx`](../../src/tests/modal-shell.test.tsx), [`sidebar-drawer.test.tsx`](../../src/tests/sidebar-drawer.test.tsx), [`audio-visibility.test.ts`](../../src/tests/audio-visibility.test.ts), [`engine-resources.test.ts`](../../src/tests/engine-resources.test.ts) | Frontières navigateur simulées |
| Sélection des coups `C-00` | [`opponent-level.test.ts`](../../src/tests/opponent-level.test.ts), [`opponent-engine.test.ts`](../../src/tests/opponent-engine.test.ts) | Distribution, mats, invariants UCI ; pas un calibrage Elo |

Un projet Playwright présent n’est pas une preuve de run vert. Le WebKit de Playwright ne
remplace pas Safari sur iPhone. L’émulation « Pixel 7 » n’est pas un Android physique. Consigner
le lien du run CI et la révision testée. Le balayage des cinq largeurs utilise une hauteur de
**844 px**. Un cas distinct couvre maintenant menu, PGN et actions moteur à **320 × 568** ;
compléter M-05 pour le mode analyse et les autres états/largeurs. Aucun de ces cas ne simule
un clavier virtuel réel. Les captures de référence ne sont pas produites par le navigateur de
substitution local ; voir le [relevé de prévalidation](./g0-prevalidation-report.md).

Les anciennes références « W-13 non livré » sont remplacées : le code visuel existe, mais
baselines et comparaisons restent à valider (`🟨`).

Les identifiants `W-*` et `C-*` restent exclusivement suivis dans la roadmap ; les tables de
traçabilité des plans indiquent quelle preuve les alimente, sans dupliquer leurs statuts.

### 8.1 Références visuelles Linux : proposer, relire, comparer

Le workflow manuel [Web visual validation](../../.github/workflows/visual-validation.yml)
prépare une preuve reproductible sur Ubuntu 24.04, avec Bun 1.4.4, dépendances figées et
navigateurs Playwright correspondant au lockfile. Il n’est pas lancé par les quatre jobs de
CI habituels et ne déploie rien. Il devra être disponible sur la branche par défaut avant
qu’un lancement manuel puisse être demandé ; aucun run distant n’est déclaré ici.

1. Publier un candidat committé et identifiable, puis sélectionner sa référence dans le
   workflow. Ne pas comparer une production plus ancienne aux changements du worktree.
2. Choisir **`propose`** pour produire les **12 images candidates** (deux navigateurs × trois
   viewports × deux thèmes), plus les deux contrôles de dimensions. Le workflow publie les
   images, le rapport et un manifeste : SHA, empreinte du lockfile, versions Node/Bun/Playwright,
   versions des navigateurs, image runner et liste des polices système.
3. Télécharger l’artefact `web-visual-propose-…` et relire chaque image : plateau entier,
   commandes, thèmes, typographie et absence de débordement. Une image manquante ou incorrecte
   n’est pas approuvée. Les fontes web et le runner peuvent évoluer : conserver le manifeste.
4. Ne copier dans `e2e/mobile-visual.spec.ts-snapshots/` que les références approuvées, sans
   rapports/vidéos ; les soumettre en revue avec le SHA et le lien du run de proposition.
5. Relancer en **`compare`** sur la révision contenant ces références et lier le résultat à G0.
   La configuration utilise **`updateSnapshots: 'none'`** : une référence absente ou différente
   fait échouer une comparaison. Une nouvelle proposition ne vaut jamais comparaison réussie.

En local, `npm run test:e2e:visual` compare strictement ;
`npm run test:e2e:visual:update` utilise explicitement `--update-snapshots=all` et ne doit servir
qu’à une mise à jour intentionnelle relue. Ne pas accepter aveuglément une nouvelle série pour
faire passer un test. Le workflow est en lecture seule, n’écrit aucun commit et ne ferme pas G0.

## 9. Sortie d’une campagne et preuves

Une cible peut être proposée à validation quand tous ses P0 applicables ont une preuve `OK`
sur sa matrice requise, sans défaut bloquant/majeur ouvert ; les P1 sont exécutés ou reportés
avec justification. Aucun `NE` ou `BLOQUÉ` P0 ne vaut validation. Les décisions et réserves sont
consignées avec l’exécutant et la date dans le journal de la cible.

**`G0` demande les deux cibles réelles**, D7, les contrôles desktop, les runs CI desktop/mobile
et les captures validées, selon la roadmap. Un plan Android accepté seul ne ferme pas `G0`.
Les E2E locaux consignés dans le [relevé de prévalidation](./g0-prevalidation-report.md) ne
ferment aucune campagne physique.

Nommer les preuves, par exemple : `WA_<campagne>_D4_M-11_portrait.mp4` ou
`WS_<campagne>_D1_M-16_clavier.png`. Pour une vidéo, isoler le geste en environ 15 secondes ;
pour une erreur, conserver aussi le message et l’heure. Stocker les preuves volumineuses dans
les artefacts CI ou un stockage de revue avec liens pérennes, pas dans Git par défaut.
Aucun PGN privé, URL contenant un secret, notification personnelle ou visage non nécessaire.

## 10. Journal commun historique

Les nouvelles campagnes sont consignées **dans le journal du plan cible**. Cette table garde
l’historique du document combiné, pas un troisième journal d’exécution.

| Version du plan | Date | Référence | Événement | Résultat sur appareil |
|---|---|---|---|---|
| 1.0 | 2026-11-17 | `2caf3a9`, fusion PR #39 | Création du plan combiné | Non exécuté |
| 2.0 | 2026-11-18 | Plans Web Android / Web Safari 1.0 | Séparation documentaire, IDs hérités conservés | Aucune exécution déclarée |
| 2.1 | 2026-11-18 | Plans cibles 1.1 | Couverture compacte et préparation du workflow visuel, résultats automatisés séparés | Aucune exécution physique déclarée |
| 2.2 | 2026-11-18 | Plans cibles 1.2 | Deux régressions automatisées de prises ; signalement Chrome Android dans le journal des défauts | Aucune campagne physique ni retest du correctif déclaré |

Les anciennes tables de défauts ne contenaient aucun défaut renseigné. Cela ne prouve pas
l’absence de défaut. Le plan Android consigne maintenant un signalement utilisateur sur les
prises (`WA-UI-001`/`WA-UI-002`), hors campagne et sans validation du correctif sur appareil réel.

## 11. Historique du protocole

| Version | Date | Changement |
|---|---|---|
| 1.0 | 2026-11-17 | Plan commun après PR #39, M-01 à M-43 |
| 2.0 | 2026-11-18 | Deux plans exécutables par plateforme, versionnement plan/build/campagne distinct, M-44 à M-47, diagnostics et références sans numéros de ligne, aucune promotion de statut `G0`/`C-00` |
| 2.1 | 2026-11-18 | Sept scénarios mobiles émulés, limites de couverture actualisées, procédure visuelle propose/revue/compare et lien vers la prévalidation ; aucun résultat manuel prérempli |
| 2.2 | 2026-11-18 | Neuf scénarios mobiles émulés ; contrôles après prises et parité de thème ; signalement utilisateur distinct d’une campagne et retest physique restant |
