# Refonte de l'architecture — Xiangqi Forge

> Document de travail. Base d'analyse : branche `arena/03b4bbcb-xiangqi-forge` (branchée sur
> `b015590` de `main`), état au 2026-11-26.
> Les chiffres du §2 sont **mesurés** sur cette base, avec la méthode du §2.1 ; ce ne sont pas des
> estimations. Les efforts sont en revanche des ordres de grandeur, signalés comme tels.
>
> Convention de statut : `⬜ Planifié` · `🔄 En cours` · `✅ Livré` · `🟨` code livré, validation
> attendue.

## Synthèse

Un seul chiffre commande ce chantier : **le premier écran coûte aujourd'hui 324,7 kB compressés de
JavaScript, et 38 % de ce poids est supprimable sans toucher à React, au moteur, ni au plateau.**

| Lot | Objet | Gain mesuré | Effort (ordre de grandeur) | Risque | Statut |
|---|---|---:|---|---|---|
| **A** | Découper le paquet par écran (`React.lazy` + `Suspense`) | −54,9 kB sur l'accueil | 2–3 jours-homme | faible-moyen (attente visible, E2E) | ⬜ Planifié |
| **B** | Charger les dictionnaires de langue à la demande | −69,4 kB de plus, soit −123,7 kB au total | 1–2 jours-homme | moyen (écran de plantage, langue mémorisée) | ⬜ Planifié |
| **C** | Refermer les frontières internes de `src/modules` | aucun octet ; supprime deux cycles | 1–2 jours-homme | faible | ⬜ Planifié |
| **D** | Détection de langue au premier démarrage | aucun octet ; correction produit | 0,5 jour-homme | faible | ✅ Livré (voir §6) |
| **E** | Câbler `App.tsx` sans mutation de référence pendant le rendu | aucun octet | 1–2 jours-homme | moyen (`game-mode`) | ⬜ Planifié |
| **F** | Sortir les captures d'écran du dépôt Git | aucun octet de paquet ; 81 Mo d'historique | 0,5 jour-homme + une décision | faible | ⬜ Planifié |

Ordre conseillé : **A → C → D → B → E → F**. La raison de cet ordre est au §9.

---

## 1. Périmètre, et rapport aux chantiers déjà écrits

Ce document **ne remplace** aucune fiche existante. Trois règles de la charte
([`docs/README.md`](../../README.md)) l'obligent à s'articuler avec elles plutôt qu'à les recopier :

- **le découpage du chargement a déjà un propriétaire** : le point 11 « Charger à la demande les
  ressources non critiques » de
  [`../deferred/architecture-improvement-plans.md`](../deferred/architecture-improvement-plans.md).
  Le plan détaillé y reste ; le §4 ci-dessous lui apporte ce qui lui manquait — la mesure chiffrée
  qu'il refusait explicitement de supposer (« ces tailles de sources ne représentent pas le poids
  compressé réellement transféré ») — et les deux contraintes que la lecture du code a révélées ;
- **les « god objects » ont aussi un propriétaire** : le point 2 du même fichier, dont les
  sous-chantiers `2a` (`App.tsx`) et `2c` (`useGameModeController`) recouvrent le §7 ci-dessous. Le
  §7 n'ajoute que ce que ces fiches ne décrivent pas encore ;
- **un plan ne possède jamais un fait.** Les chiffres du §2 sont une **mesure datée** : ils servent
  à décider, pas à décrire le produit. Si l'un doit être cité hors de ce document, il appartient à un
  document daté et clos de `docs/explanation/`, pas à une ligne de roadmap.

Ce que ce chantier ajoute réellement au backlog existant : la mesure (§2), les frontières internes
de `src/modules` (§5), la détection de langue (§6) et le poids du dépôt (§8).

---

## 2. Mesure de référence

### 2.1 Méthode, reproductible

```bash
npm install --ignore-scripts --no-audit --no-fund   # la CI installe avec `bun install --frozen-lockfile`
NODE_ENV=production npx vite build --manifest       # vite 8.3.8, 2 469 modules transformés
```

Trois configurations ont été construites, chacune sur la même base, puis mesurées **fichier par
fichier** en recompressant chaque JavaScript produit avec `gzip -9` :

| Nom | Ce qui change |
|---|---|
| **A** | rien : la base `b015590` telle quelle |
| **B** | `App.tsx` passe les sept écrans composés en `React.lazy`, et importe les hooks depuis leurs fichiers au lieu du barrel `app-shell` (sinon le barrel réintroduit tous les écrans) |
| **C** | **B** plus les sept dictionnaires non affichés, remplacés par le dictionnaire français : les octets mesurés sont alors exactement ceux des chaînes retirées |

Les scénarios **B** et **C** sont des **maquettes de mesure**, pas des correctifs : elles ont été
appliquées, construites, mesurées, puis annulées (`git checkout`), et l'arbre de travail est resté
propre. Elles disent ce qu'un découpage rendrait, pas comment l'écrire.

Deux mesures complémentaires : le paquet séparé en « bibliothèques npm » d'un côté, code applicatif
de l'autre (`manualChunks` sur les seuls `node_modules`) ; et le **coût marginal** de chaque session,
obtenu en retirant du graphe un hook à la fois et en reconstruisant.

### 2.2 Résultats

Unités : **kB = 1 000 octets**, compression `gzip -9`, sur le JavaScript seul (le CSS de 169,33 kB,
soit 24,1 kB compressés, n'est pas compté : il ne bouge pas dans ces scénarios).

| Configuration | Premier écran (accueil) | Écran plateau | JavaScript de l'entrée seule |
|---|---:|---:|---:|
| **A** — aujourd'hui | **324,7 kB** | 324,7 kB | 324,7 kB (1 181,75 kB minifiés) |
| **B** — écrans à la demande | **269,8 kB** (−54,9) | 331,8 kB (+7,1) | 260,2 kB |
| **C** — B + dictionnaires à la demande | **201,0 kB** (−123,7, soit −38 %) | 263,1 kB (−61,6) | 191,5 kB |

Aujourd'hui le paquet tient en **un seul fichier JavaScript** ; après découpage, la vingtaine de
fichiers produits ne sont pas tous téléchargés : chaque ligne du tableau est la somme des morceaux
qu'un visiteur a réellement récupérés pour atteindre cet écran.

Répartition du paquet actuel :

| Poste mesuré | Minifié | Compressé | Part du paquet |
|---|---:|---:|---:|
| Bibliothèques npm (React, React DOM, lucide-react, zod) | 327,83 kB | 100,6 kB | 31 % |
| Code applicatif, dont : | 854,13 kB | 224,1 kB | 69 % |
| — les sept dictionnaires non affichés | — | 69,4 kB | 21 % |
| — le reste (plateau, moteur, règles, sessions, thèmes) | — | 154,7 kB | 48 % |

Coût marginal d'une session retirée du graphe initial, mesuré sur la configuration **A** :

| Session retirée de `App.tsx` | Gain sur le paquet |
|---|---:|
| Moteur d'analyse (`useEngineAnalysis` + `useEngineIdleRelease`) | 1,4 kB |
| Revue de partie (`useGameReviewSession`) | 2,1 kB |
| Session de partie (`useXiangqiGameSession`) | 1,1 kB |
| Export PGN (`usePgnExport`) | 1,0 kB |
| Audio (`useXiangqiAudio`, raccourci clavier) | 0,2 kB |

### 2.3 Ce que la mesure dit

1. **Les langues sont le premier poste récupérable, et de loin.** 69,4 kB compressés, soit 21,4 % de
   ce que le navigateur télécharge avant le premier écran, pour sept langues qu'un visiteur ne
   lira pas. Ce n'est pas « quelques ko » : c'est un cinquième du démarrage.
2. **Un hook n'est pas un poste de coût.** Retirer une session entière du graphe rend entre 0,2 et
   2,1 kB, parce que les modules qu'elle importe sont déjà tirés par ailleurs — `board-ui`, `i18n`,
   `game-mode` sont atteints depuis plusieurs chemins à la fois. **Le découpage doit donc se faire
   par écran, pas par session.** C'est l'enseignement décisif de la mesure, et il contredit
   l'intuition que « le câblage de `App.tsx` coûte cher ».
3. **Le plancher est connu.** React et ses dépendances pèsent 100,6 kB compressés. Même un découpage
   parfait laisse un premier écran à six chiffres : viser 150 kB au total serait une illusion, viser
   200 kB (configuration **C**) est atteignable.
4. **Découper n'est pas gratuit en octets.** L'écran plateau de la configuration **B** est 7,1 kB
   *plus lourd* qu'aujourd'hui, à cause des frontières entre morceaux. Le découpage ne fait gagner
   que sur les écrans qu'un visiteur ne visite pas : il paie pour l'accueil de celui qui reste à
   l'accueil, et ne paie rien pour celui qui descend jouer.
5. **Regrouper par dossier ne sert à rien.** Une tentative de découpage par module
   (`manualChunks` rendant un morceau par dossier de `src/modules`) a produit un morceau de 920 kB
   contenant presque tout : le bundler fusionne les petits morceaux dans leur importateur. La
   ventilation par module utile est celle du §2.2, obtenue en retirant les chemins un à un.

### 2.4 Ce que la mesure ne dit pas

- **Aucun temps.** Aucune mesure de premier rendu utile ni d'interactivité, aucune limitation de
  réseau, aucun appareil réel. 324,7 kB sur fibre et 324,7 kB sur un forfait mobile ne coûtent pas
  la même chose à l'utilisateur ; seul un relevé sur appareil le dira.
- **Aucune compression brotli.** Cloudflare sert de préférence du brotli ; les chiffres ci-dessus
  sont du `gzip -9` local. Le poids réellement téléchargé est vraisemblablement inférieur de 10 à
  15 % — c'est une estimation, pas une mesure.
- **Une seule machine, une seule exécution.** Les octets sont stables d'une construction à l'autre ;
  les temps ne le seraient pas.
- **Rien sur la mémoire.** Le §2 parle de réseau. La mémoire d'un onglet avec le moteur chargé
  (réserve de 128 Mio par instance Linux) reste décrite par
  [`memoire-moteurs-wasm.md`](../../explanation/memoire-moteurs-wasm.md), qui fait foi.

---

## 3. Lot A — Découper le paquet par écran

**Statut : ⬜ Planifié · Gain mesuré : −54,9 kB sur l'accueil · Effort : 2–3 jours-homme**

### Constat

`src/App.tsx` importe statiquement tout ce qu'il affiche. Le barrel `src/modules/app-shell/index.ts`
réexporte les cinq composants d'écran *et* les trois hooks, si bien qu'importer `useAppWindows`
depuis ce barrel ramène aussi `BoardWorkspace`, `SetupRoute` et `MatchResultModals` dans le graphe
initial.

Le paquet de production est **un seul fichier de 1 181,75 kB minifiés** : le navigateur d'analyse, la
revue de partie, la base de parties historiques et le câblage du moteur arrivent tous avant que
l'écran d'accueil ne s'affiche.

### Plan

1. **Importer les hooks depuis leurs fichiers**, pas depuis le barrel
   (`./modules/app-shell/useAppWindows`, `./modules/app-shell/useBoardCommandModel`,
   `./modules/app-shell/useSoloSuspense`), et les types depuis
   `./modules/app-shell/app-shell-types`. Sans cette étape, tout découpage est annulé par le barrel —
   c'est exactement ce que la configuration **B** a dû faire pour mesurer quoi que ce soit.
2. **Passer les écrans en `React.lazy` + `Suspense`** : `HomeScreen`, `Sidebar`, `BoardWorkspace`,
   `SetupRoute`, `MatchResultModals`, `AppSharedModals`, `MobileAppHeader`.
3. **Donner un repli visible et localisé** au `Suspense`. Un `fallback={null}` fait clignoter un écran
   blanc à la première visite ; la maquette de mesure s'en contentait, la livraison non.
4. **Mesurer ce qui reste après le lot** : le graphe initial contient encore `board-theme-context`
   (et ses données de thème), `useBoardViewport`, `game-mode` et les deux fournisseurs de contexte.
   Une troisième étape ne s'ouvre que si la mesure la justifie.
5. **Poser un plafond dans la CI** : un script de relevé qui relit `dist/.vite/manifest.json`,
   calcule la fermeture du graphe statique de l'entrée et compare à un seuil. Seuil d'abord
   **avertisseur** (comme `lint:size`), bloquant ensuite une fois la valeur stabilisée.

### Critères d'acceptation

- L'accueil charge moins de 280 kB compressés (mesure au §2.1), consignée dans ce document.
- Aucun écran ne s'affiche blanc : le repli est localisé, occupe la place de l'écran et ne provoque
  aucun décalage de mise en page perceptible.
- Les tests de bout en bout concernés (`board-shell-desktop`, `mobile-layout`, `home`) restent verts
  sans affaiblissement : les attentes d'apparition se font sur le contenu, jamais sur un délai.
- **Aucune instance de moteur supplémentaire** : le découpage ne doit pas réveiller le worker sur
  l'accueil. Le garde-fou existant (`shouldRunEngineOnScreen`) reste la seule autorité, et
  `engine-idle-release` reste vert.

### Risques et parades

- **Clignotement à la première visite** → repli de la bonne forme, et préchargement du morceau de
  l'écran suivant au survol ou au focus du bouton qui y mène. Ce sont les mêmes mécanismes que le
  lot B ; les écrire une fois pour les deux.
- **Focus perdu dans une fenêtre modale** au moment où son morceau arrive → l'ouverture passe en
  attente tant que la fenêtre n'est pas montée ; le test de focus existant doit rester vert.
- **Le barrel revient par la bande** → une assertion de test sur les imports de `App.tsx`
  (interdire `./modules/app-shell` sans chemin de fichier) verrouille l'étape 1.

---

## 4. Lot B — Charger les dictionnaires à la demande

**Statut : ⬜ Planifié · Gain mesuré : −69,4 kB supplémentaires (total −123,7 kB) · Effort : 1–2 jours-homme**

Le **plan détaillé reste le point 11** de
[`../deferred/architecture-improvement-plans.md`](../deferred/architecture-improvement-plans.md)
(étapes 3, 4 et 6). Ce paragraphe n'ajoute que ce qui a été découvert depuis, et qui change la
difficulté réelle du lot.

### Constat

- `packages/core/src/i18n/locales/index.ts` réexporte statiquement les huit dictionnaires, et
  `packages/core/src/i18n/translations.ts` les agrège : **69,4 kB compressés** de traductions non
  lues dans le graphe initial.
- **L'écran de plantage lit le dictionnaire de façon synchrone, hors React.**
  `src/modules/board-ui/ErrorBoundary.tsx:74` appelle `TRANSLATIONS[loadStoredLanguage()]` pour
  s'afficher quand l'application est déjà cassée. C'est le seul chemin qui doit fonctionner quand
  tout le reste a échoué : lui donner une nouvelle façon d'échouer est le vrai risque du lot.
- **La langue mémorisée est lue de façon synchrone au démarrage.**
  `src/modules/i18n/i18n-context.tsx:97` initialise l'état avec `getInitialLanguage()`, qui rend
  `loadPreference(LANGUAGE_PREFERENCE)` : un utilisateur germanophone de longue date afficherait un
  premier rendu en français, puis basculerait.
- **Le sélecteur de langue s'ouvre sans dictionnaire** :
  `src/modules/board-ui/LanguageSelector.tsx:205` affiche `lang.label`, tiré de
  `SUPPORTED_LANGUAGES_INFO`, une table de métadonnées. C'est ce qui rend le préchargement possible
  au bon moment.
- **L'outil existe déjà et n'est branché nulle part** :
  `packages/core/src/i18n/subcatalog.ts` fournit `createLazySubcatalog` (mémoïsation,
  déduplication, reprise après échec), dont les seuls appelants sont les tests. La conception et le
  câblage ont divergé ; le lot les réunit.

### Plan

1. Garder **la langue de repli dans le paquet principal** — c'est `DEFAULT_LANGUAGE`, l'anglais
   depuis le lot D, donc celle de l'écran de plantage et celle de `index.html` (`lang="en"`). La
   langue française suit le sort des six autres : chargée à la demande pour qui la lit.
2. **Charger au bon moment, pas au clic.** Déclencher le chargement à l'ouverture du menu des
   langues (survol, focus, ouverture), soit une fraction de seconde avant le choix. Un aller-retour
   de 12,4 kB compressés vers le même serveur de bord est alors invisible ; le mesurer, ne pas le
   supposer.
3. **Traiter la langue mémorisée avant le premier rendu** pour les non-francophones : charger le
   morceau de la langue stockée avant de monter l'application, ou monter un repli neutre. Le choix
   entre les deux se fait à la mesure (le premier retarde le rendu d'un aller-retour, le second
   affiche brièvement une langue qui n'est pas celle de l'utilisateur).
4. **Garantir le repli synchrone de l'écran de plantage** : si la langue mémorisée n'est pas
   disponible, l'écran s'affiche en français. Un test doit le prouver, pas le commentaire.
5. **Ignorer une réponse obsolète** quand deux langues sont choisies coup sur coup, et **ne jamais
   laisser un écran vide** en cas d'échec de chargement.

### Critères d'acceptation

- L'accueil charge moins de 210 kB compressés (configuration **C** mesurée : 201,0 kB).
- Aucune chaîne manquante lors d'un changement de langue, y compris en changeant deux fois de suite
  avant la fin du chargement.
- Échec de chargement simulé → l'interface reste dans la langue précédente, avec un message ; jamais
  d'écran vide ni de clé brute affichée.
- Écran de plantage : rendu en français quand le dictionnaire de la langue stockée est absent.
- Les huit dictionnaires restent vérifiés à la compilation (parité des clés) : le découpage ne doit
  pas relâcher le typage.

---

## 5. Lot C — Refermer les frontières internes de `src/modules`

**Statut : ⬜ Planifié · Gain : aucun octet, mais deux cycles supprimés · Effort : 1–2 jours-homme**

### Constat

La règle « le paquet de domaine ne touche pas au DOM » est tenue par le compilateur
(`packages/core/tsconfig.json` fixe `lib: ["ES2022"]`, `types: []`) et par
`src/tests/module-boundaries.test.ts`. **La frontière interne de `src/modules`, elle, n'est tenue par
rien.**

- **Deux cycles au niveau des dossiers, tous deux par des broutilles :**
  - `src/modules/game-review/GameReviewBanner.tsx:23` et `GameReviewModal.tsx:26` importent
    `BLACK_PLAYER_COLOR` depuis `../board-ui/constants` ; en retour
    `src/modules/board-ui/MobileBoardSheet.tsx:41` importe `GameReviewBanner` depuis `../game-review` ;
  - `src/modules/game-mode/InterruptGameModal.tsx:24` et `ResignConfirmModal.tsx:17` importent
    `ModalShell` depuis `../board-ui/ModalShell` ; en retour
    `src/modules/board-ui/MobileBoardSheet.tsx:40` importe `LabAnalysisPanel` depuis
    `../game-mode/LabAnalysisPanel`.
- **Un troisième cas est un faux cycle** : `src/modules/pgn-export/usePgnExport.ts:15` importe
  `GameResult` depuis `../solo-game` en `import type`, et
  `src/modules/solo-game/GameOverModal.tsx:13` importe `downloadPgnFile` depuis `../pgn-export`. Le
  premier disparaît à la compilation ; il reste déroutant à la lecture.
- **`board-ui` est devenu le tiroir de tout** : 72 fichiers TypeScript mêlant le rendu SVG du
  plateau, les jetons de thème, les écrans (`HomeScreen`, `SetupScreen`, `Sidebar`,
  `PgnDatabaseBrowser`) et une dizaine de fenêtres modales.
- **Les internes d'un module traversent la frontière** :
  `src/modules/board-ui/EngineSettingsModal.tsx:20` et `EngineSwitchWaitingWindow.tsx:13` importent
  `EngineSwitchState` depuis `../engine/engine-service`, chemin interne, au lieu du barrel public.

### Plan

1. **Extraire les primitives partagées** dans un module qui n'importe aucun module de jeu :
   `ModalShell`, `BLACK_PLAYER_COLOR` et les constantes de couleur qui l'accompagnent. C'est ce qui
   casse les deux cycles, parce que ce sont précisément les seules arêtes de retour.
2. **Redéfinir `board-ui`** : plateau (SVG, pièces, thème, géométrie), rien d'autre. Les écrans
   composés rejoignent `app-shell` ; `MobileBoardSheet` n'est plus un carrefour de modules.
3. **Étendre `src/tests/module-boundaries.test.ts`** plutôt qu'ajouter un outil : il sait déjà
   analyser les imports avec l'AST TypeScript. Trois assertions nouvelles — aucun import de
   `board-ui` depuis `game-review`, `game-mode`, `solo-game` ni `pgn-export` hors du module de
   primitives ; aucun import d'un chemin interne d'un autre module (le barrel est l'interface) ;
   aucun cycle au niveau des dossiers.

### Critères d'acceptation

- Le test échoue si l'une des deux arêtes fautives réapparaît — vérifié par une mutation volontaire,
  comme le prévoit le point 1 du backlog pour son propre garde-fou.
- Aucun changement de comportement : `git diff` ne touche ni les rendus ni les textes.
- Aucun fichier n'augmente au point de franchir le plafond de 500 lignes de code
  (`eslint.config.mjs`), et les tests existants restent verts sans être modifiés.

---

## 6. Lot D — Détection de langue au premier démarrage

**Statut : ✅ Livré le 2026-11-26 · Effort réel : une demi-journée**

### Constat, au 2026-11-26 avant livraison : il n'y en avait pas

Vérifié trois fois :

- `src/modules/i18n/i18n-context.tsx:91` — `getInitialLanguage()` se réduit à
  `loadStoredLanguage()`, c'est-à-dire `loadPreference(LANGUAGE_PREFERENCE)`, dont la valeur de repli
  est `DEFAULT_LANGUAGE = 'fr'` (`packages/core/src/i18n/translations.ts:80`) ;
- aucune lecture de `navigator.languages` ni d'`Accept-Language` dans `src/` ni dans `packages/` : le
  seul appel à `navigator` du code applicatif concerne `hardwareConcurrency`, pour les ressources du
  moteur ;
- `index.html` déclare `lang="fr"` en dur, et l'attribut n'est corrigé qu'après le montage de React.

Les tests confirment l'état actuel plutôt qu'un autre : `src/tests/i18n.test.ts` vérifie que
`loadStoredLanguage()` rend `'fr'` quand le stockage est vide ou invalide.

**Ce qui a probablement créé l'impression du contraire : le thème, lui, détecte bien une préférence
au premier affichage.** Le script en tête de `index.html` lit `prefers-color-scheme` avant le
franchissement de la première peinture. Le même mécanisme n'existe pas pour la langue.

### Décision prise, et ce qui a été livré

Décision du propriétaire du dépôt, le 2026-11-26 : **la langue choisie, sinon la détection, sinon
l'anglais.** Elle remplace le « français par défaut » et se lit en trois étapes, dans cet ordre.

| Étape | Ce qui décide | Où |
|---|---|---|
| 1 | La langue enregistrée par une visite précédente | `src/modules/i18n/boot-language.ts` |
| 2 | La première langue déclarée par le navigateur qui nomme l'une des huit | `packages/core/src/i18n/language-detection.ts` |
| 3 | L'anglais | `DEFAULT_LANGUAGE`, `packages/core/src/i18n/types.ts` |

Ce qui a changé, et pourquoi :

- **`DEFAULT_LANGUAGE` vaut `en`** et a quitté `translations.ts` pour `types.ts` : un visiteur dont
  le navigateur n'annonce aucune des huit langues ne reçoit plus du français qu'il ne lit peut-être
  pas. Le constant ne dépend plus des dictionnaires, ce dont le lot B a besoin — résoudre une
  langue ne doit pas tirer les huit dictionnaires dans le graphe.
- **`loadStoredLanguage()` rend `null` au lieu d'un défaut.** C'est ce qui permet de distinguer
  « n'a jamais choisi » de « a choisi le repli » : sans cette distinction, la détection ne
  s'exécuterait jamais. La lecture passe par `loadOptionalPreference`, ajouté à
  `src/modules/preferences/preference-storage.ts`, seul module qui touche au stockage.
- **La langue détectée n'est pas enregistrée.** La mémoriser transformerait un indice du navigateur
  en choix ; un visiteur qui change la langue de son système doit être suivi, sauf s'il a choisi.
- **L'écran de plantage suit la même résolution** (`ErrorBoundary.tsx`), pour ne pas afficher une
  langue que l'application n'utilise pas.
- **Les codes chinois sont normalisés** : `zh`, `zh-Hans`, `zh-SG` → `zh-CN` ; `zh-Hant`, `zh-TW`,
  `zh-HK`, `zh-MO` → `zh-TW` ; un sous-étiquette d'écriture l'emporte sur une région contradictoire
  (`zh-Hant-CN` est traditionnel).
- **La suite de bout en bout déclare `locale: 'fr-FR'`** (`playwright.config.ts`), comme le fait
  déjà `scripts/mockups/generate-mockups.mjs` : sans cela, Chromium annonçant `en-US`, tous les
  libellés français lus par les specs et toutes les captures de référence basculeraient en anglais.
- `README.md` et `AGENTS.md` §5.3 portent la nouvelle règle ; `index.html` annonce `lang="en"`
  avant que le fournisseur ne le corrige au montage.

Couverture ajoutée : `src/tests/language-detection.test.ts` (matching des codes, ordre de
résolution, collecte des indices du navigateur, langue réellement affichée par le fournisseur pour
une visite neuve, une langue enregistrée, une langue non prise en charge et une valeur corrompue).

Reste ouvert, hors de ce lot : le sélecteur ne propose pas la langue détectée comme un choix
enregistré ; c'est voulu, et c'est ce que vérifie le test « does not persist the detected language ».

---

## 7. Lot E — Câbler `App.tsx` sans mutation de référence pendant le rendu

**Statut : ⬜ Planifié · Effort : 1–2 jours-homme · À coordonner avec le point 2 (`2a`, `2c`)**

### Constat

`App.tsx` déclare quatre références de rappel croisés (`reviewResetRef`, `modeResetRef`,
`evalClearRef`, `evalLookupRef`) qu'un `useEffect` remplit **après chaque rendu**. L'ordre de
dépendance entre sessions n'existe alors que dans un commentaire
(`gameSession → gameModeController → engineAnalysis → gameReviewSession → usePgnExport`) : le
compilateur ne peut pas le voir, donc une régression se découvre par un test.

`src/modules/game-mode/useGameModeController.ts` renvoie en outre des accesseurs qui lisent des
références (`get gameMode() { return modeRef.current ?? gameMode; }`), et **deux de ces références
sont réécrites pendant le rendu** (`modeRef.current = gameMode` ligne 106,
`matchStatusRef.current = matchStatus` ligne 116). React 19 le tolère ; sa documentation le
déconseille, et un rendu abandonné laisse la référence à jour sur un état qui n'a jamais été affiché.

S'y ajoute une duplication : le contrat `GameModeController`
(`game-mode-controller-types.ts`, 132 lignes) est écrit à la main en regard de l'implémentation, sans
rien qui garantisse leur accord dans le temps.

### Plan

1. Remplacer les quatre références par un objet de sessions construit une seule fois, après tous les
   hooks (`AppSessions` existe déjà), et passé explicitement aux écrans qui en ont besoin : les
   rappels croisés deviennent des champs de cet objet, et l'ordre de dépendance devient visible à la
   compilation.
2. Déplacer les mutations de référence pendant le rendu dans un effet dédié (ou dans le mécanisme de
   React 19 prévu pour lire la dernière valeur dans un rappel, si la version installée l'expose —
   à vérifier avant d'écrire).
3. Dériver le contrat `GameModeController` de l'implémentation (`ReturnType<typeof …>`) ou le
   vérifier par un test de conformité, plutôt que de le maintenir à la main.

### Critères d'acceptation

- Aucune référence n'est écrite pendant le rendu (vérifiable par relecture ciblée et par le
  commentaire supprimé, qui devient faux).
- `app-wiring`, `game-mode-controller`, `game-clock-integration` et `solo-game` restent verts sans
  affaiblissement.
- Le câblage cyclique des sessions est impossible par construction : un appel dans le mauvais ordre
  ne compile pas.

---

## 8. Lot F — Sortir les captures d'écran du dépôt Git

**Statut : ⬜ Planifié · Effort : 0,5 jour-homme + une décision**

### Constat

| Élément versionné | Poids |
|---|---:|
| `docs/mockups/` (230 captures PNG, régénérables par `bun run mockups:generate`) | 81 Mo |
| `public/engine/` (moteur WebAssembly et archive de sources) | 19 Mo |
| Historique Git total | 106 Mo |

Les captures sont des **artefacts de construction**, pas des sources : elles sont produites par
`scripts/mockups/generate-mockups.mjs` à partir du paquet de production. Git les conservera pour
toujours, y compris dans chaque clone et chaque copie de sauvegarde.

**L'archive `public/engine/fairy-stockfish-nnue-src.zip` ne bouge pas** : c'est l'offre de sources de
la GPLv3, citée par le `README.md` et vérifiée par `e2e/license.spec.ts`. Tout le lot la met hors de
cause.

### Plan et décision à prendre

Trois voies, à trancher par écrit : stockage externe (captures publiées ailleurs, index versionné) ;
Git LFS (simple, mais ne réduit pas le poids d'un clone qui récupère les fichiers) ; ou génération à
la demande, avec seulement l'index et le script versionnés. La dernière est la plus cohérente avec le
fait que ces images sont régénérables, mais elle suppose que la revue visuelle puisse les obtenir
sans Git.

---

## 9. Séquence, garde-fous, et ce qui ne change pas

Ordre conseillé : **A → C → D → B → E → F**.

- **A d'abord** parce qu'il ne dépend de rien, se mesure seul, et que son gain (−54,9 kB) finance
  l'attente de toutes les autres mesures.
- **C ensuite** parce qu'il ne coûte aucun octet et supprime des dettes qui gênent la suite : un
  `MobileBoardSheet` qui importe trois modules est précisément ce qui empêche de découper
  proprement.
- **D avant B** parce que la détection change ce que le lot B doit charger au démarrage : faire B
  d'abord reviendrait à écrire deux fois le même amorçage.
- **E en dernier** parce que c'est le seul lot qui touche au comportement de jeu, et qu'il doit se
  faire quand plus rien d'autre ne bouge dans le câblage.
- **F à tout moment**, sans dépendance.

Invariants à ne pas franchir, déjà écrits dans `AGENTS.md` : pas de bibliothèque d'état, pas de
routeur, pas de rendu côté serveur, aucune dépendance nouvelle pour mesurer (le relevé relit
`dist/.vite/manifest.json`, il n'ajoute pas d'outil d'analyse de paquet).

Chaque lot se termine par : types, lint, tests unitaires et de bout en bout verts ; mesure
reproduite au §2.1 et consignée ici ; `AGENTS.md` mis à jour si une règle change.

---

## 10. Journal des mesures

| Date | Configuration | Accueil (compressé) | Plateau | Commit |
|---|---:|---:|---:|---|
| 2026-11-26 | A — base, 1 fichier de 1 181,75 kB minifiés | 324,7 kB | 324,7 kB | `b015590` |
| 2026-11-26 | B — maquette, écrans en `React.lazy` | 269,8 kB | 331,8 kB | maquette, annulée |
| 2026-11-26 | C — maquette, écrans + dictionnaires à la demande | 201,0 kB | 263,1 kB | maquette, annulée |

Le lot D ne change aucun octet du paquet : il change ce que le premier écran affiche. Les mesures
A, B et C ont été prises **avant** sa livraison, avec le français en `DEFAULT_LANGUAGE` ; elles
restent valables, la quantité de dictionnaires dans le graphe initial étant la même.
