# Plan d'action — composants et états manquants de la charte graphique

**Statut :** lots `DS-01` à `DS-10` non démarrés. Plan issu de la revue de la charte graphique du 28 novembre 2026 : composants de l'application sans fiche d'usage dans la section 6.5, et états de commande absents du tableau commun. Les identifiants `DS-xx` nomment les lots de ce chantier (préfixe libre, aucun enregistrement existant).

**Méthode.** Conformément à `AGENTS.md` §0.13 : les lots s'exécutent dans l'ordre 1 → 10, chaque lot porte une seule raison de livraison, déclare le lot qui doit venir avant lui (ou « aucune »), et nomme ce qui change pour l'utilisateur, les fichiers touchés, les tests à écrire et ceux à réécrire. Un lot indépendant est positionné par priorité, pas par hasard.

**Périmètre.**

- Dans le périmètre : décrire les composants et états manquants dans [`docs/reference/design-system.html`](../../reference/design-system.html) (fiches §6.5, tableau des états, démos interactives associées), mettre à jour les tests de l'`e2e/design-system.spec.ts` qui verrouillent la charte, et trancher les écarts doc/code listés plus bas (corriger le code **ou** préciser la charte — décision explicite dans chaque lot).
- Hors périmètre : refonte de sections existantes de la charte, évolutions de tokens ou de direction visuelle (exigent une décision ADR distincte, `ADR-026` §3), tout chantier applicatif qui ne serait pas un écart listé dans ce plan.
- Les règles nouvelles qui ne décrivent rien d'existant entrent dans la charte avec le libellé « Proposition » et sont soumises au propriétaire avant validation (gouvernance `ADR-025`, lecture des libellés §6.5).

**Prérequis de validation.** `bun install` (les `node_modules` ne sont pas installés), puis pour chaque lot : `bun run test docs-integrity.test.ts` et `bun run test:e2e:chromium-ui`. Prettier ignore `*.md` et `docs/` : aucun formatage n'est requis pour ce fichier ni pour la charte ; `e2e/design-system.spec.ts`, lui, reste soumis à `bun run format:check`.

**Verrous de test à respecter à chaque lot** (valeurs actuelles, à recalculer à l'exécution) :

- `e2e/design-system.spec.ts` : deux assertions `toHaveCount(18)` sur les fiches `comp-sheet` et leurs `.comp-mini-demo` (lignes 511–513) — toute fiche ajoutée porte ces comptes à 19, 20, … ;
- `toHaveCount(12)` sur `#reference .example` (ligne 422) et le libellé de sommaire « Exemples interactifs (13) » — toute **section** d'exemple ajoutée doit mettre à jour les deux (le libellé n'est pas asserté, mais reste une contrainte de cohérence) ;
- une seule `.comp-mini-demo` par fiche, **précédant** la description (`examplesPrecedeDescriptions`) ;
- axe `wcag2a/2aa/21a/21aa` en clair **et** sombre : zéro violation ; un échantillon `.hex-swatch` par hexadécimal affiché ; comportement en `prefers-reduced-motion` ; cibles ≥ 44 px ; démonstrations stables en géométrie à 1280 px et 390 px ;
- le test sans JavaScript doit rester vert : les règles des nouvelles fiches sont du texte lisible, les démos sont un bonus.

## Vue d'ensemble

| Lot | Priorité | Livraison | Dépend de | Comptes fiches e2e |
|---|---|---|---|---|
| `DS-01` | P1 | États transverses ajoutés au tableau commun + démo paritaire | — | 18 → 18 |
| `DS-02` | P1 | Fiche « Tableau et liste de lignes » | `DS-01` | 18 → 19 |
| `DS-03` | P1 | Fiche « Barre d'outils d'icônes » | — | 19 → 20 |
| `DS-04` | P1 | Fiche « Bandeau d'état persistant » + frontière avec alerte/toast | `DS-01` | 20 → 21 |
| `DS-05` | P2 | Fiche « Zone de dépôt de fichier » | `DS-01` | 21 → 22 |
| `DS-06` | P2 | Fiche « Élément de navigation » | — | 22 → 23 |
| `DS-07` | P2 | Variantes de champ : recherche, zone de texte, lecture seule | `DS-01` | 23 → 23 |
| `DS-08` | P2 | Écran de chargement plein écran + état indéterminé (conditionné) | `DS-01` | 23 → 23 |
| `DS-09` | P2 | Fiche « Feuille mobile à onglets » | — | 23 → 24 |
| `DS-10` | P3 | Variantes spécialisées : aperçu de thème, échelle d'évaluation | — | 24 → 25 |

Les compteurs supposent que tous les lots livrent tels quels ; si un lot est amputé, on recalcule à l'exécution. Les lots `DS-07` et `DS-08` **étendent** des fiches existantes (`comp-champ`, `comp-progression`) et ne changent donc pas les comptes.

## Lots

### `DS-01` — États transverses du tableau des commandes — ⬜ à faire

**Ce qui change pour l'utilisateur.** Le tableau « Règles communes des commandes » (§6.5) couvre les états qui reviennent partout dans l'application et qui n'y figurent pas : **occupé** (traitement en cours, `aria-busy`, pas de relance automatique), **succès transitoire** (retour positif bref, jamais porté par la couleur seule), **lecture seule** (valeur affichée, non éditable, raison visible), **hors-ligne / dégradé réseau**. La démo interactive `#etats` devient paritaire avec le tableau : une puce par ligne, dont la puce **« Ouvert »** aujourd'hui absente (7 puces pour 8 lignes), plus une note explicite : le survol n'existe pas au doigt, aucune information ne doit y être enfermée.

**Lot qui doit venir avant.** Aucun — premier lot, toutes les fiches suivantes citent ce tableau.

**Fichiers.** `docs/reference/design-system.html` (tableau §6.5, démo `#etats`, puces `data-state`, CSS des nouveaux états), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Parité puces ↔ lignes : le nombre de `.state-chip` de `#etats` égale le nombre de lignes du tableau des états (ce test attrape aujourd'hui la puce « Ouvert » manquante et tout futur décalage) ;
- chaque nouvelle puce pilote la démo (`data-state` visible, `aria-pressed` correct) ;
- la géométrie de `#state-demo` ne bouge pas quel que soit l'état sélectionné, sur **toutes** les puces.

**Tests à réécrire.**

- La boucle de stabilité géométrique `['selected', 'error', 'rest']` (ligne 697) s'étend à la liste complète des états, dont les nouveaux ;
- aucun changement de compte de fiches.

**Décisions à trancher dans le lot.**

- « Lecture seule » et « succès transitoire » n'ont aucun cas d'usage confirmé dans le code actuel : ne les ajouter que si un cas d'usage est identifié, sinon laisser le besoin ouvert ici-même ;
- l'état **indéterminé** n'est pas ajouté ici : il porte sur la progression et est conditionné à `DS-08`.

- [ ] Code — lignes du tableau, puces et CSS de la démo, note tactile
- [ ] Tests — parité, pilotage de chaque puce, stabilité géométrique
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

### `DS-02` — Fiche « Tableau et liste de lignes » — ⬜ à faire

**Ce qui change pour l'utilisateur.** Une fiche d'usage pour les deux composants denses de l'application : l'historique des coups et la liste de parties de la base PGN. Elle décrit la structure de ligne, les états de ligne (**repos, survol, courant, sélectionné** — états propres au composant, pas au tableau commun), la notation monospace des coups, le comportement en 390 px (liste empilée, pas de table large), et la sémantique à adopter (voir écart ci-dessous).

**Lot qui doit venir avant.** `DS-01` — la fiche réutilise le vocabulaire d'états étendu (occupe pour le chargement d'une liste, sélectionné pour la ligne active).

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-tableau` + `.comp-mini-demo`), `e2e/design-system.spec.ts`, et côté code si l'écart est tranché vers le correctif : `src/modules/board-ui/MoveHistoryTable.tsx`, `src/modules/app-shell/PgnDatabaseBrowser.tsx` (attention `max-lines` 500, eslint).

**Tests à écrire.**

- Comptes de fiches : les deux `toHaveCount(18)` deviennent `19` ;
- démo : sélection d'une ligne visible sans redimensionner les lignes voisines, atteignable au clavier ;
- si correctif code : un test de rôles (`getByRole('row')` ou `'list'`/`'listitem'` selon la sémantique retenue) sur l'historique.

**Tests à réécrire.** Les deux assertions de comptes de fiches ; le test « chaque fiche a sa mini-démo avant la description » continue de passer sans changement (contrainte de structure rappelée dans la fiche).

**Écart doc/code à trancher.** Les lignes de l'historique sont des `div`/`button` sans rôles de tableau ou de liste. Options : (a) ajouter la sémantique correcte dans le code, (b) décrire dans la charte la cible sémantique en signalant l'écart. Décision consignée dans le lot avant livraison.

- [ ] Code — fiche, démo, éventuellement rôles des lignes
- [ ] Tests — comptes, interaction de démo, rôles si correctif
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

### `DS-03` — Fiche « Barre d'outils d'icônes » — ⬜ à faire

**Ce qui change pour l'utilisateur.** Une fiche pour les groupes d'actions en icônes : transport de la relecture (bureau) et barre d'actions du plateau (mobile). Elle décrit le regroupement, le **bornage désactivé** (premier/dernier inactifs aux limites de l'historique, avec explication), la bascule lecture/pause (`aria-pressed`), la distance entre cibles (≥ 44 px sur mobile), et l'infobulle.

**Lot qui doit venir avant.** Aucune — lot indépendant, positionné par priorité P1 après `DS-02`.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-barre-outils` + démo), `e2e/design-system.spec.ts`, et côté code si l'écart est tranché vers le correctif : `src/modules/board-ui/GameControls.tsx`, `src/modules/board-ui/MobileBoardActionBar.tsx`.

**Tests à écrire.**

- Comptes de fiches : `19` → `20` ;
- démo : aux bornes, la première/la dernière action est inactivée sans que la barre change de largeur ; la bascule lecture/pause ne déplace pas ses voisines ;
- si passage à la fiche `comp-infobulle` : la devient visible au focus, pas seulement au survol.

**Tests à réécrire.** Les deux assertions de comptes de fiches.

**Écart doc/code à trancher.** Les infobulles du transport sont des `title=` natifs uniquement (12 dans `GameControls`). Options : (a) adopter le composant infobulle de la charte, (b) documenter `title=` comme solution actuelle avec ses limites (pas de clavier, pas de tactile). Décision consignée dans le lot.

- [ ] Code — fiche, démo, éventuellement infobulles
- [ ] Tests — comptes, stabilité de la barre aux bornes
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

### `DS-04` — Fiche « Bandeau d'état persistant » — ⬜ à faire

**Ce qui change pour l'utilisateur.** Une fiche qui distingue le bandeau d'état (moteur : chargement, prêt, analyse en cours, hors-ligne, erreur — état **persistant**, mis à jour sur place) du bandeau d'alerte et du toast (notification **temporaire**) déjà décrits dans `comp-alerte`. Elle fixe la règle « pas de couleur seule », l'annonce aux technologies d'assistance, et le fait qu'un état dégradé n'est pas bloquant si une action reste possible.

**Lot qui doit venir avant.** `DS-01` — cite les états occupé et hors-ligne ajoutés au tableau commun.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-bandeau` + démo ; renvois depuis `comp-alerte`), `e2e/design-system.spec.ts`, et côté code si l'écart est tranché : `src/modules/board-ui/EngineBanner.tsx`.

**Tests à écrire.**

- Comptes de fiches : `20` → `21` ;
- démo : parcours des états du bandeau sans déplacement de mise en page ;
- si correctif code : présence d'une région annonciatrice (`aria-live`) pour les changements d'état du moteur.

**Tests à réécrire.** Les deux assertions de comptes de fiches.

**Écart doc/code à trancher.** Le toast décrit par `comp-alerte` n'est pas implémenté dans l'application. Options : (a) l'implémenter, (b) marquer explicitement la démo comme cible non implémentée (la charte décrit déjà une cible, mais la limite doit être lisible). Décision consignée dans le lot.

- [ ] Code — fiche, démo, éventuellement `aria-live` / statut du toast
- [ ] Tests — comptes, parcours d'états, annonce si correctif
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

### `DS-05` — Fiche « Zone de dépôt de fichier » — ⬜ à faire

**Ce qui change pour l'utilisateur.** Une fiche pour l'import PGN par glisser-déposer : états de la cible (**repos, survol avec un fichier valide, survol refusé, lecture en cours, succès, erreur de type ou de taille**), message de refus visible, et règle non négociable — le dépôt n'est jamais le seul chemin : le bouton de parcours et le collage de texte restent accessibles au clavier.

**Lot qui doit venir avant.** `DS-01` — cite les états occupé, succès et erreur du tableau commun.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-depot` + démo), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Comptes de fiches : `21` → `22` ;
- démo : simulation `dragover`/`drop` (événements joués) alternant cible acceptée et refusée, sans déplacement de mise en page ;
- atteinte clavier de l'alternative au dépôt dans la démo.

**Tests à réécrire.** Les deux assertions de comptes de fiches.

**Écart doc/code à trancher.** `src/modules/board-ui/PgnImportTab.tsx` fournit le dépôt, le parcours de fichier et le collage de texte, mais ne distingue pas les survols accepté/refusé, ne vérifie ni le type ni la taille des fichiers déposés et n'affiche pas d'état de lecture. Décrire les chemins actuels comme « Existant » et les états supplémentaires comme « Proposition » soumise au propriétaire ; tout correctif applicatif doit faire l'objet d'une décision explicite dans ce lot, avec ses fichiers et tests, avant livraison.

- [ ] Code — fiche, démo d'événements de dépôt
- [ ] Tests — comptes, alternance accepté/refusé, chemin clavier
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

### `DS-06` — Fiche « Élément de navigation » — ⬜ à faire

**Ce qui change pour l'utilisateur.** Une fiche pour la navigation latérale : élément **actif** (marqueur visible + sémantique d'état courant, pas la couleur seule), groupement des modes de jeu vs actions secondaires, état replié, et tiroir en 390 px. Elle donne la règle d'annonce de la page ou du mode courant aux technologies d'assistance.

**Lot qui doit venir avant.** Aucune — lot indépendant, positionné par priorité P2.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-navigation` + démo), `e2e/design-system.spec.ts`, et côté code si l'écart est tranché : `src/modules/app-shell/Sidebar.tsx`.

**Tests à écrire.**

- Comptes de fiches : `22` → `23` ;
- démo : changement d'élément actif visible sans redimensionnement ;
- si correctif code : l'élément courant expose `aria-current` (ou l'équivalent retenu) sur la barre réelle.

**Tests à réécrire.** Les deux assertions de comptes de fiches.

**Écart doc/code à trancher.** La barre ne contient ni `<nav>` ni `aria-current` (des `button` avec état visuel seul). Options : (a) ajouter la sémantique dans le code, (b) décrire la cible en signalant l'écart. Décision consignée dans le lot.

- [ ] Code — fiche, démo, éventuellement sémantique de navigation
- [ ] Tests — comptes, état actif, sémantique si correctif
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

### `DS-07` — Variantes de champ : recherche, zone de texte, lecture seule — ⬜ à faire

**Ce qui change pour l'utilisateur.** La fiche `comp-champ` existante s'étend aux trois formes réelles de saisie de l'application : champ de **recherche** (avec bouton d'effacement et liaison à l'état vide), **zone de texte** (PGN collé, hauteur minimale, redimensionnement) et **lecture seule** (si `DS-01` l'a tranchée). Pas de nouvelle fiche : les variantes restent sous le même titre de composant.

**Lot qui doit venir avant.** `DS-01` — la variante lecture seule reprend la ligne d'état qu'il ajoute (à défaut, elle est retirée du lot).

**Fichiers.** `docs/reference/design-system.html` (fiche `comp-champ`, démo existante étendue), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Démo : le bouton d'effacement restaure la valeur initiale sans déplacer le champ ; la zone de texte accepte une saisie multi-lignes ;
- comptes de fiches inchangés (extension d'une fiche existante).

**Tests à réécrire.** Aucun — ni les comptes, ni la structure démo/ description (toujours une `.comp-mini-demo` par fiche).

**Écart doc/code à trancher.** Aucune démo de zone de texte dans la charte alors que l'import PGN en contient une : le présent lot la fournit.

- [ ] Code — variantes dans la fiche et la démo
- [ ] Tests — interaction des nouvelles variantes
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

### `DS-08` — Écran de chargement plein écran + état indéterminé — ⬜ à faire

**Ce qui change pour l'utilisateur.** La fiche `comp-progression` s'étend à l'**attente de durée inconnue** : écran de chargement plein écran, message si utile, aucune fausse pourcentage. C'est le seul cas d'usage confirmé de l'état **indéterminé** — il n'est donc ajouté au tableau commun que dans ce lot, et seulement si la démo ci-dessous est livrée ; sinon il reste ouvert.

**Lot qui doit venir avant.** `DS-01` — l'état occupé du tableau commun porte la sémantique documentée ici.

**Fichiers.** `docs/reference/design-system.html` (fiche `comp-progression`, éventuellement ligne « indéterminé » du tableau §6.5), `e2e/design-system.spec.ts`, et côté code si l'écart est tranché : `src/modules/app-shell/ScreenFallback.tsx` et le composant de progression concerné.

**Tests à écrire.**

- Démo : bascule entre progression déterminée et indéterminée, géométrie stable ;
- si correctif code : `role="progressbar"` avec `aria-valuenow` (déterminé) ou sans (indéterminé) sur les barres réelles ;
- le comportement `prefers-reduced-motion` reste respecté (aucune animation obligatoire pour comprendre l'attente).

**Tests à réécrire.** Aucun compte de fiche (extension de `comp-progression`) ; si la ligne « indéterminé » rejoint le tableau, le test de parité de `DS-01` l'inclut automatiquement.

**Écart doc/code à trancher.** Aucun `role="progressbar"` dans `src/` malgré la fiche progression. Options : (a) corriger le code, (b) préciser dans la charte que la barre décrite est une cible. Décision consignée dans le lot.

- [ ] Code — variante plein écran, ligne indéterminée si retenue, éventuellement rôles ARIA
- [ ] Tests — bascule déterminé/indéterminé, annonce si correctif
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

### `DS-09` — Fiche « Feuille mobile à onglets » — ⬜ à faire

**Ce qui change pour l'utilisateur.** Une fiche pour la feuille du plateau en 390 px : composée sur la boîte de dialogue existante, elle ajoute un en-tête à **onglets** (`tablist`/`tab`/`tabpanel`), le panneau actif, la fermeture (Échap, poignée, bouton) et la restitution du focus. Elle rappelle que les raccourcis du plateau sont neutralisés derrière la feuille.

**Lot qui doit venir avant.** Aucune — lot indépendant, positioné par priorité P2.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-feuille-mobile` ou extension de `comp-dialogue` — à trancher au début du lot, l'extension évite une ligne de compte), `e2e/design-system.spec.ts`, et côté code si l'écart est tranché : `src/modules/app-shell/MobileBoardSheet.tsx`.

**Tests à écrire.**

- Si nouvelle fiche : comptes `23` → `24` ; sinon aucun ;
- démo : ouverture, changement d'onglet au clavier, fermeture restitue le focus ;
- passage à 390 × 844 sans débordement horizontal.

**Tests à réécrire.** Les deux assertions de comptes **si** le lot choisit une nouvelle fiche.

**Écart doc/code à trancher.** Aucun — le composant expose déjà `tablist`/`tab`/`aria-selected` ; la fiche le décrit comme « Existant ».

- [ ] Code — fiche (nouvelle ou extension), démo
- [ ] Tests — comptes si nouvelle fiche, onglets et focus
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

### `DS-10` — Variantes spécialisées (P3) — ⬜ à faire

**Ce qui change pour l'utilisateur.** Deux familles restantes : le **sélecteur de thème avec vignette d'aperçu** (variante de la fiche carte/choix, sans nouvelle ligne de compte) et les **visualisations d'évaluation** (barre latérale, bande compacte, graphe — nouvelle fiche si le propriétaire retient le lot). Elles ferment l'inventaire des composants de l'application.

**Lot qui doit venir avant.** Aucune — priorité P3, exécutable en dernier ou reporté sans effet sur les lots précédents.

**Fichiers.** `docs/reference/design-system.html` (fiche carte étendue, éventuellement nouvelle fiche `comp-evaluation`), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Sélecteur de thème : changement d'aperçu visible, géométrie stable ;
- évaluation : comptes `24` → `25` si la fiche est créée ; contraste des états d'avantage en clair et en sombre (axe + `.hex-swatch` pour tout hexadécimal nouveau).

**Tests à réécrire.** Les deux assertions de comptes **si** la fiche d'évaluation est créée.

**Décision préalable.** Le lot est conditionné à l'accord du propriétaire sur la fiche d'évaluation ; sans accord, il se limite à la variante d'aperçu de thème.

- [ ] Code — variantes, fiche d'évaluation si retenue
- [ ] Tests — comptes si fiche, contraste, interaction
- [ ] Validation — `bun run test docs-integrity.test.ts`, `bun run test:e2e:chromium-ui`

## Écarts doc/code — récapitulatif

| Écart | Porté par | Options |
|---|---|---|
| Lignes d'historique sans rôles de liste/tableau | `DS-02` | corriger le code / préciser la charte |
| Infobulles en `title=` natif uniquement | `DS-03` | adopter `comp-infobulle` / documenter la limite |
| Toast décrit par `comp-alerte`, non implémenté | `DS-04` | implémenter / marquer cible non implémentée |
| Sidebar sans `<nav>` ni état courant annoncé | `DS-06` | corriger le code / préciser la charte |
| Aucune démo de zone de texte | `DS-07` | livrée par le lot |
| Aucun `role="progressbar"` dans le code | `DS-08` | corriger le code / préciser la charte |

Chaque option tranchée est consignée dans le lot avant sa case « Validation ».

## Validation du chantier

Après chaque lot : `bun run test docs-integrity.test.ts` puis `bun run test:e2e:chromium-ui`.

À la clôture (`DS-01` … `DS-10`) :

- [ ] `bun run lint` et `bun run format:check` verts (règles `max-lines` comprises sur tout fichier `src/` touché)
- [ ] `bun run test` complet vert (unitaires + intégrité des documents)
- [ ] `bun run test:e2e:chromium-ui` vert, comptes de fiches et d'exemples à jour, axe vert en clair et en sombre
- [ ] chaque écart du récapitulatif tranché et consigné dans son lot
- [ ] aucune règle nouvelle laissée sans libellé (« Existant » vérifié dans le fichier cité, sinon « Proposition » soumise)
- [ ] dans le changement qui livre le dernier lot retenu : déplacer ce plan vers `docs/roadmap/archive/`, ajouter sa ligne dans `docs/roadmap/archive/README.md`, mettre à jour l'arbre et les trois tableaux de feuille de route de `docs/README.md`, puis indiquer la clôture et les commits de livraison dans l'en-tête du plan
