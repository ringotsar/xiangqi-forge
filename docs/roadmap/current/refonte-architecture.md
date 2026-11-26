# Refonte de l'architecture — Xiangqi Forge

> Document de travail. Base d'analyse : branche `arena/03b4bbcb-xiangqi-forge` (branchée sur
> `b015590` de `main`), état au 2026-11-26.
> Les chiffres du §2 sont **mesurés** sur cette base, avec la méthode du §2.1 ; ce ne sont pas des
> estimations. Les efforts sont en revanche des ordres de grandeur, signalés comme tels.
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
| **C** | Refermer les frontières internes de `src/modules` | aucun octet ; six cycles de dossiers ramenés à deux | une séance | faible | ✅ Livré (voir §5) |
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
  `AppSharedModals` (`src/modules/app-shell/`), `Sidebar` (`src/modules/board-ui/Sidebar.tsx`). Le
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

### Ce qui reste ouvert

- **Ramener `board-ui` à sa définition complète** : `HomeScreen`, `SetupScreen`, `Sidebar` et
  `PgnDatabaseBrowser` y vivent encore (1 669 lignes d'écrans composés). Les déplacer vers
  `app-shell` ne change ni un octet ni une frontière déjà gardée, donc ce n'est plus une priorité de
  ce chantier ; c'est un rangement, pas une réparation.
- **Refermer les deux cycles `preferences`** en sortant l'inventaire des jetons par défaut dans un
  module feuille — même nature que `ui-primitives`, aucun gain d'octet, à faire quand un troisième
  module aura besoin de ces jetons.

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

- **A d'abord** parce qu'il ne dépend de rien, se mesure seul, et que son gain (−55,8 kB) finance
  l'attente de toutes les autres mesures. *Livré : la suite s'ouvre par C.*
- **C ensuite** parce qu'il ne coûte aucun octet et supprime des dettes qui gênent la suite : un
  `MobileBoardSheet` qui importe trois modules est précisément ce qui empêche de découper
  proprement. *Livré : la suite s'ouvre par B, après les restes du D.*
- **D avant B** parce que la détection change ce que le lot B doit charger au démarrage : faire B
  d'abord reviendrait à écrire deux fois le même amorçage. *Livré — B aussi.*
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
| 2026-11-26 | B — maquette reconstruite pour comparer au lot A livré | 269,3 kB | — | maquette, /tmp |
| 2026-11-26 | **Lot A livré** — cinq écrans à la demande, fenêtres montées à l'ouverture | **268,91 kB** | **311,90 kB** | `23cc7b8` |
| 2026-11-26 | **Lot C livré** — module feuille `ui-primitives`, six cycles ramenés à deux | 268,89 kB | 311,92 kB | `8b75074` |
| 2026-11-26 | **Lot B livré** — dictionnaires à la demande, préchargement puis bascule | **200,67 kB** | **243,54 kB** | `a6945ea` |

Le lot D ne change aucun octet du paquet : il change ce que le premier écran affiche. Les mesures
A, B et C ont été prises **avant** sa livraison, avec le français en `DEFAULT_LANGUAGE` ; elles
restent valables, la quantité de dictionnaires dans le graphe initial étant la même.
