# Refonte de l'architecture — Xiangqi Forge

> **Chantier clos le 2026-11-26 — document archivé.** Les six lots sont livrés (A `23cc7b8`,
> C `8b75074`, D `0ade0c7`, B `a6945ea`, E `13de608`, F `7d7e79b` et `c458709`), et ce fichier n'est
> plus la référence d'exécution : il reste pour les mesures, les constats et les leçons. La suite du
> travail vit dans [`multi-platform-roadmap.md`](../current/multi-platform-roadmap.md).
>
> Base d'analyse : branche `arena/03b4bbcb-xiangqi-forge` (branchée sur `b015590` de `main`), état au
> 2026-11-26. Les chiffres du §2 sont **mesurés** sur cette base, avec la méthode du §2.1 ; ce ne
> sont pas des estimations. Les efforts sont en revanche des ordres de grandeur, signalés comme
> tels.
>
> Convention de statut : `⬜ Planifié` · `🔄 En cours` · `✅ Livré` · `🟨` code livré, validation
> attendue.

## Synthèse

Un seul chiffre commande ce chantier : **le premier écran coûtait 324,7 kB compressés de JavaScript ;
les lots A et B l'ont ramené à 200,67 kB, soit −38,2 %, sans toucher à React, au moteur, ni au
plateau.** Le reste du poids est celui des bibliothèques (100,6 kB) et du cœur applicatif : le
plancher du §2.3 est atteint.

| Lot | Objet | Gain mesuré | Effort (ordre de grandeur) | Risque | Statut |
|---|---|---:|---|---|---|
| **A** | Découper le paquet par écran (`React.lazy` + `Suspense`) | −55,8 kB sur l'accueil (268,91 kB) | une séance | faible-moyen (attente visible, E2E) | ✅ Livré (voir §3) |
| **B** | Charger les dictionnaires de langue à la demande | −68,2 kB de plus, −124,0 kB au total (200,67 kB) | une séance | moyen (écran de plantage, langue mémorisée) | ✅ Livré (voir §4) |
| **C** | Refermer les frontières internes de `src/modules` | aucun octet ; six cycles ramenés à zéro | une séance | faible | ✅ Livré (voir §5) |
| **D** | Détection de langue au premier démarrage | aucun octet ; correction produit | 0,5 jour-homme | faible | ✅ Livré (voir §6) |
| **E** | Câbler `App.tsx` sans mutation de référence pendant le rendu | aucun octet (+0,09 kB) | une séance | moyen (`game-mode`) | ✅ Livré (voir §7) |
| **F** | Sortir les captures d'écran du dépôt Git | 74 Mo hors du suivi, 7,7 Mo supprimés | une séance | faible | ✅ Livré (voir §8) |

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

**Statut : ✅ Livré · Gain mesuré : −55,8 kB sur l'accueil (324,7 → 268,9) · Effort : une séance
(l'estimation du plan était de 2–3 jours-homme)**

### Constat

`src/App.tsx` importait statiquement tout ce qu'il affiche. Le barrel `src/modules/app-shell/index.ts`
réexporte les cinq composants d'écran *et* les trois hooks, si bien qu'importer `useAppWindows`
depuis ce barrel ramenait aussi `BoardWorkspace`, `SetupRoute` et `MatchResultModals` dans le graphe
initial.

Le paquet de production était **un seul fichier de 1 181,75 kB minifiés** : le navigateur d'analyse,
la revue de partie, la base de parties historiques et le câblage du moteur arrivaient tous avant que
l'écran d'accueil ne s'affiche.

### Ce qui a été livré

Tout le découpage tient dans `src/App.tsx`, plus un composant de repli :

- **Les hooks et les types viennent de leurs fichiers**, plus du barrel : `useAppWindows`,
  `useBoardCommandModel`, `useSoloSuspense` (dossier `src/modules/app-shell/`) et `AppSessions`
  depuis `app-shell-types.ts`. C'est ce qui rend le découpage possible : tant que le barrel est
  importé, les cinq écrans reviennent dans le graphe initial.
- **Cinq écrans passent en `React.lazy`** : `BoardWorkspace`, `SetupRoute`, `MatchResultModals` et
  `AppSharedModals` (`src/modules/app-shell/`), `Sidebar` (`board-ui/Sidebar.tsx` à l'époque,
  `app-shell` depuis le §7). Le
  morceau n'est demandé qu'au moment où l'écran est affiché.
- **`ScreenFallback.tsx` (nouveau, `src/modules/app-shell/`)** est le repli de tout `Suspense`
  d'écran : il occupe la place de l'écran, porte `data-testid="screen-loading"` et `aria-busy`, et
  **n'affiche aucun texte** — un repli traduit devrait connaître la langue avant de savoir s'il peut
  la lire. Un seul `Suspense` couvre la barre latérale et le plateau, pour que l'attente ait une
  forme unique et non deux morceaux qui arrivent séparément.
- **`HomeScreen` reste importé statiquement**, contre le plan qui la listait parmi les sept écrans à
  différer. Mesure à l'appui (§ ci-dessous) : la différer ne retire aucun octet, puisque c'est
  l'écran qu'on affiche toujours, et ajoute un aller-retour. `MobileAppHeader` reste aussi statique
  1,70 kB compressé, pour ne pas décaler l'en-tête à l'arrivée du morceau.
- **Les fenêtres partagées ne sont montées qu'à l'ouverture.** `AppSharedModals` dessine cinq
  fenêtres (import de PGN, réglages généraux, réglages du moteur, licence, apparence) qui, fermées,
  ne dessinent rien — mais dont le code était téléchargé à l'accueil. Dans `src/App.tsx`, la valeur
  `sharedModals` n'est désormais construite que si l'une des cinq est ouverte
  (`windows.isImportModalOpen`, `isGeneralSettingsOpen`, `isSettingsModalOpen`,
  `isLicenseModalOpen`, `isAppearanceOpen`). C'est **la ligne la plus rentable du lot** : 17,21 kB
  compressés, téléchargés à l'accueil pour des fenêtres que personne n'avait ouvertes.
- **Les tests attendent l'arrivée du morceau.** `React.lazy` rend une navigation asynchrone :
  `src/tests/home-screen.test.tsx`, `setup-screen.test.tsx` et `app-wiring.test.tsx` cliquaient puis
  lisaient le document dans le même souffle. Leurs deux aides `clickTestId` et `click` sont devenues
  asynchrones et attendent la disparition du repli (`settleScreen`), sans qu'aucune assertion ne soit
  affaiblie. Le repli des fenêtres, invisible par nature, porte un marqueur `hidden`
  (`data-testid="windows-loading"`) pour que la même attente fonctionne.
- **Un garde-fou empêche le retour en arrière** : `src/tests/module-boundaries.test.ts` vérifie que
  `src/App.tsx` n'importe plus `./modules/app-shell` (le barrel), que les cinq écrans y sont
  déclarés par `lazy(() => …)`, et que `HomeScreen` y reste un import statique. Un test neuf dans
  `home-screen.test.tsx` vérifie au passage que les fenêtres partagées ne sont pas montées avant
  qu'on en ouvre une.

### Mesure après livraison

Même méthode qu'au §2.1 : build de production (`NODE_ENV=production npx vite build --manifest`),
puis fermeture du graphe statique relue dans `dist/.vite/manifest.json`, chaque fichier recompressé
avec `gzip -9`. Les noms de fichiers portent une empreinte et changent à chaque build.

| Écran atteint | Fichiers JS récupérés | Minifié | **Compressé** |
|---|---:|---:|---:|
| Accueil | 7 | 903,85 kB | **268,91 kB** |
| Plateau | 11 | 1 068,33 kB | **311,90 kB** |
| Mise en place (avant-partie) | 8 | 933,12 kB | **276,02 kB** |

Ce que chaque écran ajoute à l'accueil :

| Morceau | Minifié | Compressé | Demandé par |
|---|---:|---:|---|
| `BoardWorkspace` | 120,02 kB | 29,55 kB | le plateau |
| `PieceIcon` | 26,01 kB | 9,31 kB | le plateau |
| `Sidebar` | 16,53 kB | 3,29 kB | le plateau |
| `MatchResultModals` | 1,94 kB | 0,84 kB | le plateau |
| `SetupRoute` | 29,28 kB | 7,11 kB | la mise en place |
| `AppSharedModals` | 92,79 kB | 17,21 kB | la première fenêtre ouverte |

Comparaison avec la base et avec les maquettes du §2.2 :

| Configuration | Accueil | Plateau |
|---|---:|---:|
| **A** — base `b015590`, un seul fichier | 324,7 kB | 324,7 kB |
| **B** — maquette du §2.2 (sept écrans différés) | 269,8 kB | 331,8 kB |
| **B** — maquette reconstruite pour l'occasion | 269,3 kB | — |
| **Lot A livré** | **268,91 kB** | **311,90 kB** |

### Ce que la mesure a appris

1. **La prédiction du §2.2 était juste à 0,9 kB.** La maquette de mesure annonçait 269,8 kB pour
   l'accueil ; la livraison mesure 268,91 kB. Rebâtie le même jour pour comparaison, la maquette
   donne 269,3 kB réels : l'estimation initiale ne se trompait pas, et le découpage livré la tient.
2. **Le gain ne vient pas d'où on l'attendait.** Un découpage limité aux trois écrans du plateau et
   de la mise en place laissait l'accueil à **300,19 kB** — soit 24,5 kB de gagnés. Le reste du gain
   (31,3 kB) vient de deux choses que le plan ne chiffrait pas : la barre latérale, et surtout les
   **cinq fenêtres fermées** (17,21 kB) que l'accueil téléchargeait sans que personne ne les ouvre.
   Autrement dit : ce qui pesait le plus n'était pas un écran, mais du code monté pour ne rien
   dessiner.
3. **Différer l'écran qu'on affiche toujours ne rapporte rien.** `HomeScreen` en `React.lazy` a été
   construit et mesuré : l'entrée tombe à 261,80 kB, l'écran d'accueil revient avec son morceau de
   5,71 kB, et le total est de 267,51 kB — **0,6 kB de moins que sans le différer, pour un
   aller-retour de plus**. L'accueil n'a pas de premier écran à attendre : il *est* le premier écran.
4. **Le découpage ne fait plus payer le joueur.** Le §2.3 craignait que l'écran plateau grossisse de
   7,1 kB, comme dans la maquette. Il mesure 311,90 kB, soit **12,8 kB de moins que la base** : la
   frontière a été placée de telle sorte que le plateau récupère des morceaux déjà en cache, et les
   fenêtres partagées ne s'ajoutent qu'à l'ouverture.
5. **Le plancher du §2.3 se vérifie.** L'accueil tient dans deux gros morceaux qu'aucun découpage
   par écran ne peut scinder : `x`, 121,59 kB compressés (React, React DOM, `lucide-react`, `zod`,
   `xiangqi-core`, le moteur et **les huit dictionnaires**), et `solo-game`, 13,90 kB (règles de mode
   de jeu, sessions de partie locale, export PGN). C'est exactement le « reste » que le lot B
   attaque : sans toucher aux dictionnaires, l'accueil ne descendra pas sous ~200 kB.

### Critères d'acceptation

| Critère | Verdict |
|---|---|
| L'accueil charge moins de 280 kB compressés | ✅ **268,91 kB** |
| Aucun écran blanc : repli localisé, à la place de l'écran | ✅ `ScreenFallback` ; repli vide seulement pour des fenêtres qui ne dessinent rien |
| Tests de bout en bout verts sans affaiblissement | ⚠️ **non exécutés ici** : aucun navigateur installé, pas de réseau pour l'installer. Les specs concernées attendent le contenu (`toBeVisible`), sauf quatre attentes fixes (`e2e/home.spec.ts:60`, `e2e/mobile-layout.spec.ts:88`, `:291`, `:698`) qui méritent une exécution en CI |
| Aucune instance de moteur supplémentaire | ✅ les assertions existantes tiennent : zéro `init` sur l'accueil, un seul en entrant en analyse |
| Suite unitaire verte | ✅ 1 447 tests sur 1 449 ; les deux échecs sont `dev-service.test.ts`, qui lance `bun`, absent de cet environnement |

### Ce qui reste ouvert sur ce lot

- **Le plafond de CI** : le script qui relit `dist/.vite/manifest.json`, calcule la fermeture du
  graphe de l'entrée et compare à un seuil avertisseur (280 kB) n'est pas écrit. Sans lui, le gain
  peut se perdre à la première revue de code qui réimporte le barrel — le test de frontière le
  freine, la mesure le constaterait.
- **Le préchargement au survol** : différer un écran déplace l'attente au clic. Le préchargement au
  survol ou au focus du bouton qui mène à l'écran supprime cette attente ; il partage ses mécanismes
  avec le lot B et se fera avec lui.

---

## 4. Lot B — Charger les dictionnaires à la demande

**Statut : ✅ Livré · Gain mesuré : −68,2 kB sur l'accueil (268,9 → 200,7) · Effort : une séance**

### Constat

- `packages/core/src/i18n/translations.ts` réexportait statiquement les huit dictionnaires et les
  agrégeait dans `TRANSLATIONS` : **69,4 kB compressés** de traductions non lues dans le graphe
  initial, pour un visiteur qui en lit une.
- **L'écran de plantage lit un dictionnaire de façon synchrone, hors React.**
  `src/modules/board-ui/ErrorBoundary.tsx` s'affichait avec `TRANSLATIONS[resolveBootLanguage()]`.
  C'est le seul chemin qui doit fonctionner quand tout le reste a échoué : lui donner une nouvelle
  façon d'échouer était le vrai risque du lot.
- **Le paquet de domaine s'en servait aussi, sans que rien ne le signale** :
  `packages/core/src/game-review/accuracy.ts` composait ses explications localisées par
  `TRANSLATIONS[language].ui.review`. Tant que cette ligne existait, rendre les dictionnaires
  paresseux n'aurait rien économisé : `@xiangqi-forge/core/game-review` est importé par le plateau.
- **La langue mémorisée était lue de façon synchrone au démarrage**, et
  `src/modules/board-ui/LanguageSelector.tsx` affichait les libellés depuis
  `SUPPORTED_LANGUAGES_INFO`, une simple table de métadonnées — donc sans dictionnaire.
- **L'outil existait déjà et n'était branché nulle part** : `createLazySubcatalog`
  (`packages/core/src/i18n/subcatalog.ts`) mémoïse, déduplique et oublie une promesse rejetée ;
  ses seuls appelants étaient les tests.

### Ce qui a été livré

1. **Un seul dictionnaire part avec l'application.** `packages/core/src/i18n/dictionary-loaders.ts`
   (nouveau) porte `DEFAULT_DICTIONARY` (l'anglais) et `DICTIONARY_LOADERS`, huit thunks
   `() => import('./locales/…')` écrits un par un — un chemin calculé ne serait résolu ni par Vite
   ni par Metro. Le type `Record<SupportedLanguage, …>` fait échouer la compilation si une langue
   manque.
2. **L'agrégat sort du barrel.** `translations.ts` ne garde que les métadonnées
   (`SUPPORTED_LANGUAGES_INFO`) et `lookupTranslation` ; `TRANSLATIONS` vit dans
   `packages/core/src/i18n/dictionaries.ts`, accessible par le sous-chemin
   `@xiangqi-forge/core/i18n/dictionaries` — pour les tests, les vérifications de parité et un hôte
   sans découpage. Toute importation de cet agrégat depuis `src/` fait échouer un test.
3. **Le paquet de domaine ne choisit plus de langue.** `formatReviewExplanation` et
   `generateGameReview` reçoivent le dictionnaire que l'appelant affiche (`accuracy.ts`) ; le hook
   `src/modules/game-review/useGameReviewSession.ts` lui passe celui du contexte. C'est la seule
   façon d'empêcher `@xiangqi-forge/core/game-review` de ramener les huit dictionnaires.
4. **Le chargeur applicatif** : `src/modules/i18n/dictionary-loader.ts` (nouveau) enveloppe
   `createLazySubcatalog` et répond aux deux questions du reste du code — `dictionaryFor(language)`
   rend toujours un dictionnaire, jamais une promesse (le défaut si celui demandé n'est pas arrivé),
   et `prefetchDictionary(language)` amorce le téléchargement sans jamais lever.
5. **Bascule « précharger puis remplacer »** dans `src/modules/i18n/i18n-context.tsx` : l'état rendu
   est une paire `{ language, translations }`, jamais deux états séparés qui pourraient se
   contredire. Un choix dont le dictionnaire est déjà en mémoire s'applique dans le même rendu ; un
   choix dont il manque le dictionnaire **laisse la langue courante à l'écran**, télécharge, et ne
   bascule qu'à l'arrivée. Chaque demande prend un numéro : seule la plus récente peut changer
   l'écran, donc deux choix rapides se terminent sur le dernier quel que soit l'ordre des réponses.
   Un échec laisse la langue courante **et n'écrit rien en mémoire** — mieux vaut ne pas mémoriser
   un choix qu'on ne sait pas honorer.
6. **Le démarrage ne montre jamais la mauvaise langue.** `src/main.tsx` demande le dictionnaire de
   la langue de démarrage **avant** de monter l'application quand ce n'est pas l'anglais, avec un
   plafond de 1 200 ms : une requête qui pend ne doit pas laisser une page blanche. Passé ce délai,
   le fournisseur monte en anglais puis bascule à l'arrivée (champ `pendingLanguage`), toujours sous
   le contrôle du numéro de demande.
7. **Le préchargement au bon moment** : `LanguageSelector.tsx` déclenche `prefetchDictionary` dès
   qu'une langue est survolée ou atteinte au clavier dans le menu. Le clic trouve alors le
   dictionnaire en mémoire et la bascule est instantanée ; l'attente a été déplacée vers le moment
   où le visiteur regarde encore la liste.
8. **L'écran de plantage reste synchrone** : `ErrorBoundary.tsx` lit `dictionaryFor(...)`, qui
   répond toujours — la langue mémorisée si son dictionnaire est arrivé, l'anglais sinon. Aucune
   promesse, aucune suspension, aucun nouveau chemin d'échec.
9. **La suite de tests reste synchrone.** `src/tests/setup.ts` charge les huit dictionnaires une
   fois, avant les fichiers de test : le cache est chaud, `setLanguage` bascule sans attente et les
   assertions gardent leur forme. Le comportement de chargement lui-même est couvert par
   `src/tests/language-loading.test.tsx` (six cas : dictionnaire par défaut, bascule après arrivée,
   réponse obsolète ignorée, échec sans effet, bascule instantanée après préchargement, écran de
   plantage synchrone).

### Mesure après livraison

Même méthode qu'au §2.1 (`NODE_ENV=production npx vite build --manifest`, fermeture du graphe de
l'entrée, `gzip -9` par fichier).

| Configuration | Accueil | Plateau | Mise en place |
|---|---:|---:|---:|
| Avant le lot B (lot C livré) | 268,89 kB | 311,92 kB | 276,02 kB |
| **Lot B livré** | **200,67 kB** | **243,54 kB** | **207,81 kB** |
| Base `b015590`, pour mémoire | 324,7 kB | 324,7 kB | 324,7 kB |

Les sept dictionnaires non anglais sont désormais des morceaux séparés, téléchargés à la demande :
allemand 12,24 kB, espagnol 12,10, français 12,31, russe 14,15, vietnamien 12,43, chinois simplifié
12,52, chinois traditionnel 12,65 — **88,4 kB compressés** qui ne partent plus avec le premier écran.
Le morceau partagé `x` passe de 121,59 à 53,74 kB compressés : c'est là qu'ils se trouvaient.

Le gain total depuis la base est de **124,03 kB compressés, soit −38,2 %** — exactement les 38 % que
la synthèse annonçait, et la maquette **C** du §2.2 prévoyait 201,0 kB : la livraison mesure
200,67 kB, à 0,3 kB près.

### Ce que la mesure a appris

1. **La maquette disait vrai, la mécanique n'était pas là où on la cherchait.** Les 69,4 kB
   attendus y sont, mais ils ne sortaient pas du seul barrel : le paquet de domaine lisait
   `TRANSLATIONS` pour composer ses explications de revue. Sans cette correction, rendre les
   dictionnaires paresseux aurait laissé les huit dans le paquet, et la mesure l'aurait dit.
2. **Un tiers du gain est un effet de bord.** Le morceau partagé entre l'entrée et le plateau
   contenait aussi les dictionnaires ; en les sortant, il tombe de 121,59 à 53,74 kB. Le lot A
   avait déjà montré que la frontière compte plus que le contenu ; c'est la même leçon, mesurée
   deux fois.
3. **Le préchargement ne se démontre pas au paquet, il se démontre au test.** Aucun octet ne
   change entre un dictionnaire téléchargé au survol et un dictionnaire téléchargé au clic : seule
   la latence perçue diffère, et ce dépôt n'a pas de harnais de latence. Ce qui est prouvé, c'est
   que la bascule après préchargement ne fait aucune attente (test dédié) ; le reste est un
   raisonnement, pas une mesure, et le §2.4 s'applique toujours.

### Critères d'acceptation

| Critère | Verdict |
|---|---|
| L'accueil charge moins de 210 kB compressés | ✅ **200,67 kB** |
| Aucune chaîne manquante lors d'un changement de langue, même deux fois de suite | ✅ la paire langue/dictionnaire change d'un seul bloc ; la réponse obsolète est ignorée (test) |
| Échec de chargement simulé → langue précédente conservée, jamais d'écran vide | ✅ test dédié ; rien n'est écrit en mémoire |
| Écran de plantage : langue par défaut quand le dictionnaire de la langue mémorisée est absent | ✅ test dédié, et dans la langue mémorisée dès qu'elle est en cache |
| Les huit dictionnaires restent vérifiés à la compilation | ✅ le type de `DICTIONARY_LOADERS` et `TranslationDictionary` font échouer `tsc` |
| Aucun fichier ne franchit le plafond de 500 lignes | ✅ le plus gros reste `board-ui/GameControls.tsx` |

### Ce qui reste ouvert

- **Le coût d'un changement de langue non préchargé** n'est pas mesuré sur un vrai réseau (§2.4) :
  un aller-retour de 12 kB vers le même serveur de bord est invisible ou pas, et seul un relevé sur
  appareil le dira.
- **La parité des clés** reste tenue par le type, pas par un test de contenu : un dictionnaire peut
  toujours contenir une traduction fautive, le lot ne change rien à cela.

---

## 5. Lot C — Refermer les frontières internes de `src/modules`

**Statut : ✅ Livré · Gain : aucun octet · Effort : une séance**

### Constat

La règle « le paquet de domaine ne touche pas au DOM » est tenue par le compilateur
(`packages/core/tsconfig.json` fixe `lib: ["ES2022"]`, `types: []`) et par
`src/tests/module-boundaries.test.ts`. **La frontière interne de `src/modules`, elle, n'était tenue
par rien.** Le relevé fait avant ce lot a trouvé, dans le graphe des dossiers de `src/modules` :

- **six cycles**, et non deux comme le plan l'annonçait : `board-ui` ↔ `game-review`, `board-ui` ↔
  `game-mode`, `board-ui` → `game-mode` → `solo-game` → `board-ui`,
  `game-mode` → `solo-game` → `pgn-export` → `game-mode`, `audio` ↔ `preferences`, `preferences` ↔
  `theme` ;
- **soixante et onze imports qui traversent la frontière par un chemin interne** au lieu du barrel
  du module visé ;
- **quatre cycles de fichiers** à l'intérieur d'un même dossier, dont un vrai : celui de
  `game-mode` (`game-mode-controller-types.ts` ↔ `useGameModeController.ts` ↔ `index.ts`).

Les deux cycles que le plan avait vus étaient bien les plus gênants, et pour une raison précise :
`game-review`, `game-mode` et `solo-game` importaient `board-ui` pour deux broutilles — le jeton de
couleur `BLACK_PLAYER_COLOR` (`board-ui/constants.ts`) et la coquille de dialogue `ModalShell`
(`board-ui/ModalShell.tsx`) — et `board-ui` les importait en retour pour composer l'écran du plateau.
Les autres cycles viennent de fichiers de jetons feuilles (`audio/types.ts`, `theme/types.ts`) atteints
par `preferences/registry.ts`.

### Ce qui a été livré

1. **Un module feuille, `src/modules/ui-primitives/`** : `ModalShell.tsx` (déplacé, 240 lignes,
   inchangé) et `player-colors.ts` (les deux jetons `RED_PLAYER_COLOR` et `BLACK_PLAYER_COLOR`,
   extraits de `board-ui/constants.ts`). Son barrel `index.ts` les expose. Ce module n'importe que
   React : c'est ce qui casse les deux cycles, parce que ce sont exactement les deux seules arêtes de
   retour.
2. **`board-ui` ne composait plus l'écran du plateau** : `MobileBoardSheet.tsx` (la feuille mobile du
   plateau) rejoint `src/modules/app-shell/`, où vivent déjà les écrans composés, et y importe
   `board-ui` par ses fichiers de dessin (`EvaluationGraph`, `GameContextBar`, `MoveHistoryTable`,
   `MobileBoardActionBar`). C'est l'étape 2 du plan, faite au plus juste : un fichier déplacé.
3. **`GameControls.tsx` importe le type `GameMode` en `import type`** : le dessin ne dépend plus de
   la logique de jeu qu'à la compilation, ce qui ne crée aucune arête d'exécution.
4. **Deux faux cycles supprimés par le type du paquet de domaine** : `pgn-export/usePgnExport.ts`
   prend `GameResult` dans `@xiangqi-forge/core/solo-game` (au lieu de `../solo-game`) et `GameMode`
   dans `@xiangqi-forge/core/game-mode` (au lieu de `../game-mode`). Il ne reste entre `pgn-export`
   et les deux autres qu'une chaîne, plus de boucle.
5. **Quatre règles gardées par le test, pas par le commentaire.** `src/tests/module-boundaries.test.ts`
   lit désormais les imports par l'AST TypeScript (`collectRelativeImports`) et vérifie :
   `ui-primitives` n'importe aucun module de l'application ; `board-ui` n'importe aucun module de jeu
   à l'exécution ; `game-mode`, `game-review`, `solo-game` et `pgn-export` n'importent rien de
   `board-ui`, pas même un type ; **aucun cycle d'exécution ne traverse deux dossiers** (les imports
   `import type` sont ignorés, ils disparaissent à la compilation et ne peuvent pas bloquer
   l'initialisation). Le test a été éprouvé par mutation : remettre
   `GameReviewBanner.tsx → board-ui/EvaluationBar` et `theme/types.ts → preferences/registry` fait
   tomber les deux assertions concernées, et les annuler les rend vertes.
6. **Une règle du plan s'est révélée infaisable et a été remplacée.** « Aucun import d'un chemin
   interne d'un autre module » ne peut pas être activé aujourd'hui : 69 imports légitimes
   traversent ainsi, parce que `board-ui` et `app-shell` **n'ont pas de barrel** — le premier est une
   bibliothèque de dessin dont les fichiers sont l'interface, le second est la racine de composition.
   La règle écrite est donc celle qui tient : pas de cycle entre dossiers, et pas de dépendance de
   `board-ui` vers un module de jeu.

### Ce que la mesure a changé au plan

| Relevé | Avant | Après |
|---|---:|---:|
| Cycles entre dossiers de `src/modules` | 6 | **2** |
| dont causés par `board-ui` | 4 | **0** |
| Cycles de fichiers traversant deux dossiers | 0 | 0 |
| Cycles de fichiers à l'intérieur d'un dossier | 4 | 2 |
| Imports par un chemin interne | 71 | 69 |

Les deux cycles restants sont `audio` ↔ `preferences` et `preferences` ↔ `theme` : ils viennent de
`preferences/registry.ts`, qui lit les jetons par défaut dans `audio/types.ts` et `theme/types.ts`.
Aucun n'est un cycle de fichiers (le registre dépend des jetons, les jetons de rien), donc aucun ne
peut bloquer l'initialisation ; les refermer demanderait de déplacer l'inventaire des préférences
dans un module feuille, ce qui dépasse ce lot et ne rapporte aucun octet. Les deux cycles de fichiers
restants sont des barrels qui réexportent leur propre hook, dans un même dossier : un défaut de
lecture, pas de chargement.

Aucun octet ne bouge : reconstruction de production après le lot, l'accueil mesure **268,89 kB**
compressés et le plateau 311,92 kB, contre 268,91 kB et 311,90 kB au §3 — l'écart d'un ou deux
centièmes est le bruit de `gzip -9` sur des morceaux dont les frontières ont glissé d'une ligne.

### Critères d'acceptation

| Critère | Verdict |
|---|---|
| Le test échoue si une des deux arêtes fautives réapparaît | ✅ vérifié par mutation, deux fois, puis annulé |
| Aucun changement de comportement ni de texte | ✅ le diff ne touche que des chemins d'import, un fichier déplacé et des tests |
| Aucun fichier ne franchit le plafond de 500 lignes | ✅ le plus gros reste `board-ui/GameControls.tsx` |
| Les tests existants restent verts sans être modifiés | ⚠️ trois fichiers de test ont dû suivre un déplacement d'import (`modal-shell.test.tsx`, `evaluation-graph.test.tsx`, `mobile-board-sheet.test.tsx`) : même contenu, même assertions, seul le chemin change |

### Restes du lot C, livrés avec le lot E

Les deux points laissés ouverts ici ont été faits avec le lot E, parce qu'ils touchaient les mêmes
fichiers. Aucun n'a changé un octet du paquet (voir les mesures du §7).

1. **`board-ui` est redevenu un module de dessin.** Cinq fichiers sont passés dans `app-shell` :
   `HomeScreen.tsx` (428 lignes), `SetupScreen.tsx` (366), `Sidebar.tsx` (499),
   `PgnDatabaseBrowser.tsx` (376) et, avec lui, `PgnImportModal.tsx` — sans quoi la fenêtre d'import
   serait devenue une arête `board-ui` → `app-shell`, c'est-à-dire un cycle de plus. Ces fichiers
   sont déplacés, pas réécrits : seul le préfixe de leurs imports internes change, et les sept
   fichiers d'écran et de fenêtre que `App.tsx` compose vivent maintenant tous au même endroit.
2. **Les deux cycles `preferences` sont refermés.** Le contrat du son
   (`DEFAULT_SOUND_SETTINGS`, `SOUND_STORAGE_KEYS`, `soundSettingsSchema`, `SoundSettings`) et celui
   du mode de thème (`ThemeModeSchema`, `ThemeMode`) vivent désormais dans
   `preferences/sound-settings.ts` et `preferences/theme-mode.ts` ; `audio/types.ts` et
   `theme/types.ts` les réexportent, donc aucun autre fichier n'a bougé. La règle qui garde le
   résultat est plus stricte que l'ancienne : `preferences` n'importe que `zod`,
   `@xiangqi-forge/core/*` et ses propres fichiers — l'ancienne version autorisait `../audio/types`
   et `../theme/types`, ce qui laissait passer exactement les deux cycles.

| Relevé | Avant le lot C | Après le lot C | Après les restes |
|---|---:|---:|---:|
| Cycles de fichiers (tous dossiers confondus) | 6 | 2 | **0** |
| dont traversant deux dossiers | 4 | 0 | 0 |
| Fichiers d'écran dans `board-ui` | 5 | 5 | **0** |

Aucun cycle ne subsiste : le graphe de `src/modules` est maintenant un graphe orienté acyclique, et
`module-boundaries.test.ts` le vérifie sur l'AST, imports de type exclus.

### Ce qui reste ouvert

Rien sur ce lot. Le compte d'imports par un chemin interne (69 après le lot C) n'a pas été remesuré :
il n'entre dans aucun critère d'acceptation, et `board-ui` comme `app-shell` n'ont toujours pas de
barrel — c'est leur définition, pas un défaut.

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
  déjà le script de captures (aujourd'hui `scripts/screenshots/generate-screenshots.mjs`) : sans cela,
  Chromium annonçant `en-US`, tous les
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

**Statut : ✅ Livré le 2026-11-26 · Gain : aucun octet (+0,09 kB) · Effort réel : une séance**

### Constat

Trois choses, et une quatrième trouvée en chemin.

1. `App.tsx` déclarait **quatre** références de rappel croisé (`reviewResetRef`, `modeResetRef`,
   `evalClearRef`, `evalLookupRef`) remplies par un `useEffect` qui s'exécutait après **chaque**
   rendu. L'une des quatre, `evalLookupRef`, n'était lue nulle part : un reste du découpage du
   lot A, que le compilateur ne pouvait pas signaler puisqu'une référence écrite et jamais lue est
   du code mort silencieux.
2. Deux de ces quatre références n'avaient aucune raison d'exister : `modeResetRef` servait à
   appeler trois méthodes du contrôleur de modes **depuis** `useGameReviewSession`, déclaré après
   lui. C'est une dépendance qui va dans le bon sens — le déclaré vers le déclarant — donc un simple
   appel direct la remplace.
3. `git grep` sur les mutations de référence donnait **six** écritures pendant le rendu, pas deux :
   `modeRef` et `matchStatusRef` dans le contrôleur de modes (les deux du plan), plus
   `positionFensRef` et `heldEvaluationRef` dans `useEngineAnalysis`, `restartRef` dans
   `useEngineIdleRelease`, `onTimeoutRef` dans `useGameClock` et `latestPlyRef` /
   `soloResponsePaceRef` dans le contrôleur. Le plan n'en annonçait que deux parce qu'il n'avait
   regardé que `App.tsx` et le contrôleur.
4. Le contrat `GameModeController` (`game-mode-controller-types.ts`) est écrit à la main en regard de
   l'implémentation, sans rien qui garantisse leur accord dans le temps.

Côté React, le plan demandait de vérifier avant d'écrire, et la vérification a changé la réponse : la
version installée est **19.3.1** et elle **exporte bien `useEffectEvent`** (`typeof require('react')`
→ `function` ; présent aussi dans `cjs/react.production.js`, `cjs/react.development.js` et les
types). Mais un *effect event* ne s'appelle que depuis les effets du composant qui l'a créé : il ne
se transmet ni à un composant ni à un hook, alors que ce lien doit justement traverser
`useGameModeController`. Le plan prévoyait le cas — « ou dans le mécanisme prévu… si la version
installée l'expose » — sans prévoir que le mécanisme ne conviendrait pas.

### Ce qui a été livré

1. **Un support unique à la place des quatre références d'`App.tsx`** : `auxiliaryResetRef`, typé
   `{ clearEvaluations; resetReview } | null`, rempli par un `useEffect` dont la liste de dépendances
   nomme les deux rappels (`engineAnalysis.clearEvalCache`, `gameReviewSession.resetGameReview`).
   `evalLookupRef` (jamais lue) et `modeResetRef` (sens inverse) sont supprimées ; l'appel au
   contrôleur de modes devient direct.
2. **Les deux mutations de rendu du contrôleur passent dans un `useLayoutEffect`.** Un effet de mise
   en page, et non un effet simple : il s'exécute avant la peinture, donc aucun gestionnaire ni
   aucun minuteur ne peut observer une valeur périmée, tandis qu'un rendu abandonné ne laisse plus
   aucune trace. Les accesseurs du contrôleur continuent de lire la référence — un gestionnaire qui
   change de mode la remplit avant de demander le rendu, et la suite du même gestionnaire doit voir
   le nouveau mode sans attendre le commit.
3. **Les six autres mutations de rendu sont supprimées** : `positionFensRef`, `restartRef`,
   `onTimeoutRef`, `latestPlyRef` et `modeRef`/`matchStatusRef` par `useLayoutEffect` ;
   `soloResponsePaceRef` par un setter qui écrit la référence puis l'état, via un petit hook
   `useMirroredState` que l'offre de nulle réutilise désormais (elle avait exactement la même forme).
   **Une exception est assumée et documentée** : `heldEvaluationRef` dans `useEngineAnalysis` — un
   « rendu précédent » ne peut pas être rempli par un effet, puisque l'effet arrive après le rendu
   qui a besoin de la valeur.
4. **La règle est tenue par un test, pas par la relecture.** `module-boundaries.test.ts` parcourt
   l'AST de chaque composant et de chaque hook de `src/` (hors tests) : une affectation à
   `quelqueChose.current` dont la fonction englobante est un composant ou un hook — et non un
   gestionnaire, un effet ou un `useCallback` — fait échouer la suite. L'exception du point 3 est
   nommée dans le test, pas tolérée. Le test a été éprouvé par mutation : un
   `probeRef.current = 1` ajouté dans un composant le fait tomber, et le retirer le rend vert.
5. **Le contrat est vérifié, pas dérivé.** `src/tests/game-mode-controller-contract.test.ts` affirme
   par `expectTypeOf` que `ReturnType<typeof useGameModeController>` **et ses clés** sont identiques à
   `GameModeController`. Dériver l'interface du hook aurait été plus court, mais l'interface dit ce
   que les appelants ont le droit d'utiliser : la faire dépendre de la forme du hook rendrait toute
   refactorisation interne « conforme » par construction. La vérification est faite à la compilation
   (`tsc --noEmit`), donc elle tombe dans `npm run typecheck` même si les tests d'exécution restent
   verts. Éprouvée par mutation : une clé ajoutée à l'interface seule fait échouer `tsc`.
6. **Le plafond de 500 lignes a obligé à deux extractions**, toutes deux cohérentes :
   `useMirroredState` (état + miroir + setter, décrit au point 3) et `useBotPresentation` (réglages,
   personnage et nom traduit du bot, dérivés des deux mêmes entrées — les garder ensemble empêche
   d'afficher le nom d'une difficulté avec les réglages d'une autre). Le contrôleur redescend de
   504 à 497 lignes au décompte du plafond (lignes non vides, hors commentaires).

### Mesure après livraison

Méthode du §2.1, unités du §2.1 (**kB = 1 000 octets**, `gzip -9`, JavaScript seul) ; la coquille d'un
écran est la fermeture de ses imports statiques dans `dist/.vite/manifest.json`. Les trois mesures
ont été prises **dans la même session**, en reconstruisant aussi le commit précédent (`ddff05f`) pour
que la comparaison ne dépende pas de l'outillage du jour :

| Coquille | `ddff05f` (avant) | Après le lot E | Écart |
|---|---:|---:|---:|
| Accueil | 200,67 kB | **200,76 kB** | +0,09 kB (+0,04 %) |
| Accueil + plateau | 239,40 kB | **239,49 kB** | +0,09 kB |
| Accueil + setup | 207,81 kB | **207,90 kB** | +0,09 kB |

Les neuf centièmes de kilooctet sont le code ajouté (le hook `useMirroredState`, la présentation du
bot) : la refonte déplace des références, elle n'en supprime pas de poids. **La mesure confirme
surtout qu'aucun morceau n'a changé de camp** : les trois coquilles bougent du même montant, donc
aucune dépendance n'a été déplacée d'un écran à l'autre.

Une note de méthode, parce qu'elle a coûté une vérification : le journal du lot B indiquait un
plateau à 243,54 kB. Reconstruire `ddff05f` aujourd'hui, avec la règle de fermeture décrite ci-dessus,
donne 239,40 kB — et l'accueil, lui, redonne exactement 200,67 kB. L'écart de 4 kB vient donc de la
mesure d'alors, pas du code : c'est pourquoi un lot ne se compare qu'à une reconstruction faite dans
la même session.

### Ce que la mesure a appris

- **« Aucune référence écrite pendant le rendu » n'était pas un problème de deux lignes.** Sur les
  huit écritures trouvées, six étaient invisibles depuis `App.tsx`. Une règle d'architecture qui ne
  se vérifie qu'à la relecture ciblée laisse passer exactement ce qu'on ne regarde pas ; passée en
  test, elle a coûté une heure.
- **L'effet de mise en page est le bon outil, pas l'effet simple.** Un `useEffect` aurait laissé une
  fenêtre entre le commit et le remplissage de la référence : un minuteur de bot peut s'y glisser.
  `useLayoutEffect` s'exécute avant la peinture, donc avant toute interaction possible.
- **Le contrat ne se dérive pas sans perte.** `ReturnType<typeof useGameModeController>` aurait
  toujours été d'accord avec le hook. Vérifier l'égalité des deux types donne la même garantie
  mécanique tout en laissant l'interface dire ce qu'elle veut dire.
- **Le plafond de 500 lignes fait son travail.** Il a poussé deux extractions que la relecture
  aurait laissées passer, et les deux ont un nom qui explique le code (`useMirroredState`,
  `useBotPresentation`).

### Critères d'acceptation

| Critère | Verdict |
|---|---|
| Aucune référence n'est écrite pendant le rendu | ✅ vérifié par un test qui parcourt l'AST de `src/`, une exception nommée |
| `app-wiring`, `game-mode-controller`, `game-clock-integration` et `solo-game` restent verts sans affaiblissement | ✅ 135 tests sur ces quatre fichiers, aucun n'a été modifié ; la suite complète passe de 1 458 à **1 461** réussites (le test de frontières et les deux du contrat), 2 échecs environnementaux (`bun` absent) |
| Le câblage cyclique des sessions est impossible par construction | ⚠️ en grande partie : tout sauf le support unique est un argument, donc l'ordre est vu par le compilateur ; le support unique reste une référence remplie dans un effet, `useEffectEvent` ne pouvant pas traverser un hook |
| Aucun fichier ne franchit 500 lignes | ✅ le plus gros reste `Sidebar.tsx` (458 lignes au décompte du plafond, 499 avec les commentaires), déplacé tel quel |
| Aucun changement de comportement ni de texte | ✅ 1 461 tests verts, aucune assertion modifiée ; seuls les chemins d'import de quatre fichiers de test ont suivi leur écran |

### Ce qui reste ouvert

- **`useEffectEvent`** : il existe déjà, mais il ne se transmet pas à un hook. Sortir le reset du
  contrôleur — par un jeton que le moteur et la revue surveilleraient eux-mêmes — supprimerait le
  support ; cela déplacerait la remise à zéro après le commit, au risque qu'une évaluation démarre
  avant. Tant que ce risque n'est pas mesuré, le support reste.
- **`heldEvaluationRef`** : la seule exception du test de frontières. La faire disparaître demanderait
  un `useState` pour le rendu précédent, donc un rendu de plus par coup joué — à mesurer si le
  sujet revient.
- **Rien d'autre.** Le lot F reste, et il ne touche pas au code.

---

## 8. Lot F — Sortir les captures d'écran du dépôt Git

**Statut : ✅ Livré le 2026-11-26 · Gain : 74 Mo hors du suivi, 7,7 Mo supprimés · Effort : une séance**

### Constat

| Élément suivi | Poids | Nature |
|---|---:|---|
| `docs/mockups/` — 230 captures PNG | 80,3 Mo | **sortie** d'un script, régénérable |
| dont `old/` — 6 captures pré-Playwright | 7,7 Mo | archive d'une version abandonnée |
| `public/engine/` — moteur WebAssembly et sources GPLv3 | 18,9 Mo | **source** (offre GPLv3) |
| `public/images/home-backdrop/` — 7 PNG sources des fonds | 14,3 Mo | **preuve** (empreintes dans `PROVENANCE.md`) |
| Historique Git total | 105,5 Mo | |

Le vocabulaire cachait le problème : ce dossier s'appelait `mockups/`, donc « maquettes », alors que
rien n'y est dessiné — ce sont des captures de l'interface réelle, prises par Playwright sur le
paquet de production. Une maquette est une intention, une capture est un relevé : l'une se garde, et
l'autre se refait.

Trois familles d'images vivent dans le dépôt, et elles n'ont pas le même statut :

| Famille | Fichiers | Verdict |
|---|---|---|
| Images **servies** par l'application (`logo_circle.png`, favicons, 4 `.webp`) | 9 | restent dans Git, évidemment |
| **Sources** PNG des fonds | 7 | restent dans Git : ce sont des preuves, pas des sorties |
| **Captures** de l'interface | 230 → 0 | sortent du suivi |

**L'archive `public/engine/fairy-stockfish-nnue-src.zip` ne bouge pas** : c'est l'offre de sources de
la GPLv3, citée par le `README.md` et vérifiée par `e2e/license.spec.ts`. Tout le lot la met hors de
cause.

### Ce qui a été livré

1. **`docs/mockups/old/` supprimé** — six captures d'une version pré-Playwright, 7,7 Mo, que plus
   rien ne citait. Un dossier d'archive oublié coûte à chaque clone et n'apprend rien.
2. **Le dossier devient `docs/screenshots/`** et le mot juste suit partout : `scripts/screenshots/`,
   `generate-screenshots.mjs`, `bun run screenshots:generate`, `docs/README.md` (arbre et charte),
   `AGENTS.md` (§3 tableau des commandes, §4 carte des modules et des scripts), `scripts/README.md`,
   `playwright.config.ts`. Deux mentions de « mockup » restent, volontairement, dans `board-ui` :
   elles parlent des maquettes de design d'où viennent deux choix visuels, pas des captures.
3. **Les 224 captures sortent du suivi, pas du disque** : `git rm --cached` puis
   `docs/screenshots/.gitignore` (`*.png`). Elles restent générables à tout moment ; seuls le
   `README.md` du dossier et son `.gitignore` vivent dans Git.
4. **Le script est adapté, pas seulement renommé** : il écrit dans `docs/screenshots/`, ne mentionne
   plus `old/`, dit dans son en-tête ce que sont ces images (des captures, pas des maquettes) et
   pourquoi elles ne sont pas versionnées, et rappelle en fin d'exécution que la sortie est ignorée.
   Le `README.md` du dossier est réécrit dans les mêmes termes, avec l'inventaire des écrans conservé.
5. **Où retrouver l'ancien jeu** : les captures d'avant refonte restent lisibles dans l'historique,
   au commit `b015590` et avant. Aucun artefact de version n'a été créé — c'était une publication, et
   la décision ne se prend pas en passant.

### Ce que la mesure a changé au plan

| Relevé | Avant | Après |
|---|---:|---:|
| Fichiers PNG suivis sous `docs/` | 230 (80,3 Mo) | **0** |
| Dont archive `old/` supprimée | 6 (7,7 Mo) | **0** |
| Poids d'un clone (`.git`) | 105,5 Mo | 105,5 Mo |
| Poids d'un clone, si l'historique était réécrit | — | ≈ 25 Mo |

La dernière ligne est la seule qui compte pour un nouveau clone, et elle n'est **pas** gagnée : les
80 Mo restent dans l'historique, parce que la sortie du suivi empêche d'en ajouter sans retirer ce qui
y est déjà. Réécrire l'historique est une opération destructive (tous les SHA changent, les clones
existants divergent) : elle demande une décision explicite, et le lot F ne la prend pas. À noter que
`public/engine/` (18,9 Mo) et `public/images/` (14,3 Mo) resteraient de toute façon : le plancher
d'un clone réécrit est d'environ 25 Mo, pas zéro.

### Ce que la mesure a appris

- **Le nom décidait de la décision.** Tant que le dossier s'appelait « maquettes », il semblait
  contenir une intention de design, donc mériter sa place. Renommé « captures », il redevient ce
  qu'il est : un relevé reproductible.
- **`git rm --cached` suffit à arrêter l'hémorragie** : le disque garde les images pour la revue en
  cours, Git cesse de les suivre, et un `.gitignore` de dossier empêche de les rajouter par mégarde.
- **Un dossier absent du suivi casse les liens de documentation.** `docs-integrity.test.ts` a
  rattrapé trois chemins morts dans la charte et dans `scripts/README.md` : c'est exactement ce qu'il
  est là pour faire.

### Critères d'acceptation

| Critère | Verdict |
|---|---|
| Plus aucune capture dans le suivi | ✅ `git ls-files docs/screenshots` ne renvoie que `README.md` et `.gitignore` |
| `old/` supprimé complètement | ✅ 6 fichiers, 7,7 Mo, absents du disque et du suivi |
| Le mot « maquette » ne désigne plus une capture | ✅ renommé partout, sauf deux mentions dans `board-ui` qui parlent d'autre chose |
| Le script produit toujours les 224 captures | ⚠️ non exécuté ici : il faut Playwright, ses navigateurs et `bun`, absents de l'environnement. Vérifié : syntaxe (`node --check`), chemins de sortie, création des dossiers |
| Les tests, types, lint et format restent verts | ✅ 1 461 tests, `tsc`, `eslint --max-warnings=0`, `prettier --check` |

### Ce qui reste ouvert

- **Réécrire l'historique** pour rendre les 80 Mo aux clones futurs : destructif, à décider.
- ~~Les 7 PNG sources des fonds partent en production~~ — **fait**, voir ci-dessous.

### Les sources PNG sorties du paquet livré

Vite copie `public/` tel quel : les 7 PNG sources des fonds partaient donc en production alors
qu'aucune ligne de code ne les demande (l'application ne charge que les `.webp`). Ils sont passés
dans `assets-src/home-backdrop/`, avec leur `PROVENANCE.md` — la règle de provenance exige une fiche
**adjacente** à l'élément qu'elle couvre, et la fiche a suivi. Les quatre `.webp` servis restent
seuls dans `public/images/home-backdrop/`.

| Relevé | Avant | Après |
|---|---:|---:|
| Poids du paquet livré (`dist/`) | 35,6 Mo | **21,3 Mo** |
| dont PNG sources jamais demandés | 14,3 Mo (14 979 778 octets) | **0** |
| Fichiers servis sous `public/images/` | 11 (7 PNG + 4 WebP) | 4 (WebP) |

Deux choses ont été mises à jour en même temps, sans quoi le déplacement aurait cassé une preuve :
les sept lignes `asset:` de `PROVENANCE.md` et la règle citée par `docs/reference/provenance.md` §1.
L'empreinte SHA-256 de chaque fiche, elle, ne change pas — c'est elle qui fait preuve, pas le chemin.
La référence de design (`docs/reference/design-system.html`) pointe désormais vers les sources et
vers le dossier servi, séparément, et `AGENTS.md` gagne deux règles : `assets-src/` ne part jamais
dans `dist/`, et `public/` ne contient que ce que l'application demande.

---

## 9. Séquence, garde-fous, et ce qui ne change pas

Ordre conseillé : **A → C → D → B → E → F**.

- **A d'abord** parce qu'il ne dépend de rien, se mesure seul, et que son gain (−55,8 kB) finance
  l'attente de toutes les autres mesures. *Livré : la suite s'ouvre par C.*
- **C ensuite** parce qu'il ne coûte aucun octet et supprime des dettes qui gênent la suite : un
  `MobileBoardSheet` qui importe trois modules est précisément ce qui empêche de découper
  proprement. *Livré : la suite s'ouvre par B, après les restes du D.*
- **D avant B** parce que la détection change ce que le lot B doit charger au démarrage : faire B
  d'abord reviendrait à écrire deux fois le même amorçage. *Livré — B aussi.*
- **E en dernier** parce que c'est le seul lot qui touche au comportement de jeu, et qu'il doit se
  faire quand plus rien d'autre ne bouge dans le câblage. *Livré — il ne reste que F.*
- **F à tout moment**, sans dépendance. *Livré — le chantier est clos, sauf la réécriture d'historique, laissée en décision.*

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
| 2026-11-26 | B — maquette reconstruite pour comparer au lot A livré | 269,3 kB | — | maquette, /tmp |
| 2026-11-26 | **Lot A livré** — cinq écrans à la demande, fenêtres montées à l'ouverture | **268,91 kB** | **311,90 kB** | `23cc7b8` |
| 2026-11-26 | **Lot C livré** — module feuille `ui-primitives`, six cycles ramenés à deux | 268,89 kB | 311,92 kB | `8b75074` |
| 2026-11-26 | **Lot B livré** — dictionnaires à la demande, préchargement puis bascule | **200,67 kB** | **243,54 kB** | `a6945ea` |
| 2026-11-26 | **Lots C (restes) + E livrés** — écrans dans `app-shell`, préférences feuilles, aucune référence écrite au rendu | 200,76 kB | 239,49 kB | `13de608` |

Le lot F ne change aucun octet de *JavaScript* (il retire des images de la documentation, pas du
code) mais il change le paquet livré : 35,6 Mo → **21,3 Mo** après la sortie des 7 PNG sources de
`public/`, et 80,3 Mo de captures hors du suivi. Détail de la mesure :
il change ce qu'un clone transporte et ce que dit un dossier. Relevé : 230 fichiers PNG suivis
(80,3 Mo) deviennent 0, et l'archive `old/` (6 fichiers, 7,7 Mo) disparaît ; `.git` reste à 105,5 Mo
tant que l'historique n'est pas réécrit.

Les deux chiffres du plateau (243,54 puis 239,49) ne se comparent pas entre eux : la règle de
fermeture du §7, appliquée à `ddff05f`, redonne 239,40 kB — c'est la mesure du lot B qui était
étroite, pas le paquet qui a maigri. Seules les lignes mesurées dans une même session se comparent.

Le lot D ne change aucun octet du paquet : il change ce que le premier écran affiche. Les mesures
A, B et C ont été prises **avant** sa livraison, avec le français en `DEFAULT_LANGUAGE` ; elles
restent valables, la quantité de dictionnaires dans le graphe initial étant la même.
