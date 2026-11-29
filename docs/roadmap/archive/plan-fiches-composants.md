# Plan d'action — composants et états manquants de la charte graphique

**Statut :** clos le 2026-11-28 — lots `DS-01` à `DS-10` implémentés sur la branche `arena/f03f63ad-xiangqi-forge` (commit `7582a81` pour `DS-01` à `DS-09` + commit de clôture `DS-10` ; exécution `test:e2e:chromium-ui` à confirmer en CI sur la PR unique). Plan issu de la revue de la charte graphique du 28 novembre 2026 : composants de l'application sans fiche d'usage dans la section 6.5, et états de commande absents du tableau commun. Les identifiants `DS-xx` nomment les lots de ce chantier (préfixe libre, aucun enregistrement existant).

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

### `DS-01` — États transverses du tableau des commandes — 🟡 implémenté (E2E Chromium à lancer en CI)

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

**Décisions tranchées dans le lot.**

- **Succès transitoire** : ajouté au tableau §6.5 et à `#etats` (libellé « Proposition », prolongeant le bandeau de réinitialisation de `src/modules/board-ui/EngineSettingsModal.tsx` et la paire « Confirmation, sur surface » de §3.5) ;
- **Lecture seule** : ajouté dès `DS-01` au tableau §6.5 et à `#etats` avec le libellé « Proposition » (aucun champ `readOnly` dans le code actuel), en conservant la variante dédiée prévue dans `DS-07` ;
- **Indéterminé** : non ajouté dans `DS-01` ; reste conditionné à `DS-08` (barre de progression).

- [x] Code — lignes du tableau, puces et CSS de la démo, note tactile
- [x] Tests — parité, pilotage de chaque puce, stabilité géométrique
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

### `DS-02` — Fiche « Tableau et liste de lignes » — 🟡 implémenté (E2E Chromium à lancer en CI)

**Ce qui change pour l'utilisateur.** Une fiche d'usage pour les deux composants denses de l'application : l'historique des coups et la liste de parties de la base PGN. Elle décrit la structure de ligne, les états de ligne (**repos, survol, courant, sélectionné** — états propres au composant, pas au tableau commun), la notation monospace des coups, le comportement en 390 px (liste empilée, pas de table large), et la sémantique à adopter (voir décision ci-dessous).

**Lot qui doit venir avant.** `DS-01` — la fiche réutilise le vocabulaire d'états étendu (occupé pour le chargement d'une liste, sélectionné pour la ligne active).

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-tableau` + `.comp-mini-demo`), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Comptes de fiches : les deux `toHaveCount(18)` deviennent `19` ;
- démo : sélection d'une ligne visible sans redimensionner les lignes voisines, atteignable au clavier ;
- pas de correctif code dans ce lot (option b retenue).

**Tests à réécrire.** Les deux assertions de comptes de fiches ; le test « chaque fiche a sa mini-démo avant la description » continue de passer sans changement (contrainte de structure rappelée dans la fiche).

**Écart doc/code tranché.** Option **(b)** retenue : la fiche `#comp-tableau` documente la cible sémantique (`<table>` / `role="table"` pour une grille tabulaire stricte, ou `role="list"` / `role="listitem"` pour des lignes avec commentaires ou contrôles multiples, avec `aria-current`) et signale explicitement l'écart actuel de `MoveHistoryTable.tsx` et `PgnDatabaseBrowser.tsx` sans modifier le code applicatif dans ce lot.

- [x] Code — fiche `#comp-tableau`, mini-démo interactive, styles clair/sombre et note d'écart
- [x] Tests — comptes `18 → 19`, interaction clavier/clic, stabilité géométrique à 1280 px et 390 px, lecture sans JavaScript
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

### `DS-03` — Fiche « Barre d'outils d'icônes » — 🟡 implémenté (E2E Chromium à lancer en CI)

**Ce qui change pour l'utilisateur.** Une fiche pour les groupes d'actions en icônes : transport de la relecture (bureau) et barre d'actions du plateau (mobile). Elle décrit le regroupement, le **bornage désactivé** (premier/dernier inactifs aux limites de l'historique, avec explication), la bascule lecture/pause (`aria-pressed`), la distance entre cibles (≥ 44 px sur mobile), et l'infobulle.

**Lot qui doit venir avant.** Aucune — lot indépendant, positionné par priorité P1 après `DS-02`.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-barre-outils` + démo), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Comptes de fiches : `19` → `20` ;
- démo : aux bornes, la première/la dernière action est inactivée sans que la barre change de largeur ; la bascule lecture/pause ne déplace pas ses voisines ;
- infobulle de la démo visible au focus clavier et refermable par `Échap`.

**Tests à réécrire.** Les deux assertions de comptes de fiches.

**Écart doc/code tranché.** Option **(b)** retenue : la fiche `#comp-barre-outils` documente la cible complète (`role="toolbar"`, cibles ≥ `44 × 44 px`, bornage désactivé avec explication, `aria-pressed` sur lecture/pause et infobulles accessibles de `#comp-infobulle`) et signale explicitement les limites actuelles des `12` attributs `title=` natifs de `GameControls.tsx` (pas d'accès clavier ni tactile) ainsi que l'absence d'`aria-pressed` dans `GameControls.tsx` et `MobileBoardActionBar.tsx`, sans modifier le code applicatif dans ce lot.

- [x] Code — fiche `#comp-barre-outils`, mini-démo interactive (`role="toolbar"`, bornage, `aria-pressed`, infobulles clavier), styles clair/sombre et note d'écart
- [x] Tests — comptes `19 → 20`, bornage, bascule lecture/pause, infobulle au clavier + `Échap`, stabilité géométrique à 1280 px et 390 px, lecture sans JavaScript
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

### `DS-04` — Fiche « Bandeau d'état persistant » — 🟡 implémenté (E2E Chromium à lancer en CI)

**Ce qui change pour l'utilisateur.** Une fiche qui distingue le bandeau d'état (moteur : chargement, prêt, analyse en cours, hors-ligne, erreur — état **persistant**, mis à jour sur place) du bandeau d'alerte et du toast (notification **temporaire**) déjà décrits dans `comp-alerte`. Elle fixe la règle « pas de couleur seule », l'annonce aux technologies d'assistance, et le fait qu'un état dégradé n'est pas bloquant si une action reste possible.

**Lot qui doit venir avant.** `DS-01` — cite les états occupé et hors-ligne ajoutés au tableau commun.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-bandeau` + démo ; renvois depuis `comp-alerte`), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Comptes de fiches : `20` → `21` ;
- démo : parcours des 5 états du bandeau sans déplacement de mise en page, action « Réglages » non bloquée en mode hors-ligne/erreur, `aria-busy` sur chargement/analyse, arrêt de l'animation sous `prefers-reduced-motion` ;
- mention explicite de cible non implémentée pour le toast dans `#comp-alerte`.

**Tests à réécrire.** Les deux assertions de comptes de fiches.

**Écart doc/code tranché.** Option **(b)** retenue (charte seule) : `#comp-alerte` marque explicitement le toast comme « cible non implémentée dans l'application » et renvoie vers `#comp-bandeau`, tandis que `#comp-bandeau` documente la cible `role="status"` / `aria-live="polite"` et signale explicitement l'absence actuelle de région annonciatrice dans `EngineBanner.tsx` et `CompactEvalStrip.tsx`.

- [x] Code — fiche `#comp-bandeau`, mini-démo interactive à 5 états, mise à jour de `#comp-alerte` et notes d'écarts
- [x] Tests — comptes `20 → 21`, parcours des 5 états, stabilité géométrique à 1280 px et 390 px, réduction des animations, lecture sans JavaScript
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

### `DS-05` — Fiche « Zone de dépôt de fichier » — 🟡 implémenté (E2E Chromium à lancer en CI)

**Ce qui change pour l'utilisateur.** Une fiche pour l'import PGN par glisser-déposer : états de la cible (**repos, survol avec un fichier valide, survol refusé, lecture en cours, succès, erreur de type ou de taille**), message de refus visible, et règle non négociable — le dépôt n'est jamais le seul chemin : le bouton de parcours et le collage de texte restent accessibles au clavier.

**Lot qui doit venir avant.** `DS-01` — cite les états occupé, succès et erreur du tableau commun.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-depot` + démo), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Comptes de fiches : `21` → `22` ;
- démo : simulation `dragover`/`drop` (événements joués) alternant cible acceptée et refusée, sans déplacement de mise en page ;
- atteinte clavier de l'alternative au dépôt dans la démo.

**Tests à réécrire.** Les deux assertions de comptes de fiches.

**Écart doc/code tranché.** Option charte seule retenue (`Existant` vs `Proposition`) : `src/modules/board-ui/PgnImportTab.tsx` n'est pas modifié dans ce lot ; `#comp-depot` documente les chemins actuels (dépôt simple, parcours de fichier, collage de texte) comme « Existant », les états supplémentaires (survol accepté/refusé, lecture en cours, succès, rejet type/taille) comme « Proposition » et signale explicitement l'écart actuel du code.

- [x] Code — fiche `#comp-depot`, mini-démo interactive à 6 états gérant `dragover`/`dragleave`/`drop` et alternatives clavier
- [x] Tests — comptes `21 → 22`, simulation `dragover`/`drop` accepté/refusé/trop volumineux, stabilité géométrique à 1280 px et 390 px, atteinte clavier des alternatives, réduction des animations, lecture sans JavaScript
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

### `DS-06` — Fiche « Élément de navigation » — 🟡 implémenté (E2E Chromium à lancer en CI)

**Ce qui change pour l'utilisateur.** Une fiche pour la navigation latérale : élément **actif** (marqueur visible + sémantique d'état courant, pas la couleur seule), groupement des modes de jeu vs actions secondaires, état replié, et tiroir en 390 px. Elle donne la règle d'annonce de la page ou du mode courant aux technologies d'assistance.

**Lot qui doit venir avant.** Aucune — lot indépendant, positionné par priorité P2.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `comp-navigation` + démo), `e2e/design-system.spec.ts`, et côté code si l'écart est tranché : `src/modules/app-shell/Sidebar.tsx`.

**Tests à écrire.**

- Comptes de fiches : `22` → `23` ;
- démo : changement d'élément actif visible sans redimensionnement ;
- si correctif code : l'élément courant expose `aria-current` (ou l'équivalent retenu) sur la barre réelle.

**Tests à réécrire.** Les deux assertions de comptes de fiches.

**Écart doc/code tranché.** Option **(b)** retenue (charte seule) : `src/modules/app-shell/Sidebar.tsx` n'est pas modifié dans ce lot ; `#comp-navigation` documente la cible (`<nav aria-label>`, `aria-current="page"`, marqueur géométrique + filet latéral sans couleur seule, groupement modes/outils, repli `68 px` avec cibles `44 px` et infobulles clavier, tiroir mobile `390 px`) et signale explicitement les écarts actuels de `Sidebar.tsx`.

- [x] Code — fiche `#comp-navigation`, mini-démo interactive étendue/repliée avec `aria-current="page"` et notes d'écarts
- [x] Tests — comptes `22 → 23`, bascule d'élément actif, séparation modes/outils, mode replié + infobulle clavier + `Échap`, stabilité géométrique à 1280 px et 390 px, lecture sans JavaScript
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

### `DS-07` — Variantes de champ : recherche, zone de texte, lecture seule — 🟡 implémenté (E2E Chromium à lancer en CI)

**Ce qui change pour l'utilisateur.** La fiche `comp-champ` existante s'étend aux trois formes réelles de saisie de l'application : champ de **recherche** (avec bouton d'effacement et liaison à l'état vide), **zone de texte** (PGN collé, hauteur minimale, redimensionnement) et **lecture seule** (si `DS-01` l'a tranchée). Pas de nouvelle fiche : les variantes restent sous le même titre de composant.

**Lot qui doit venir avant.** `DS-01` — la variante lecture seule reprend la ligne d'état qu'il ajoute (à défaut, elle est retirée du lot).

**Fichiers.** `docs/reference/design-system.html` (fiche `comp-champ`, démo existante étendue), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Démo : le bouton d'effacement restaure la valeur initiale sans déplacer le champ ; la zone de texte accepte une saisie multi-lignes ;
- comptes de fiches inchangés (extension d'une fiche existante).

**Tests à réécrire.** Aucun — ni les comptes, ni la structure démo/ description (toujours une `.comp-mini-demo` par fiche).

**Écart doc/code tranché.** Aucune démo de zone de texte dans la charte alors que l'import PGN en contient une : le présent lot la fournit, avec les variantes recherche (lien `#comp-vide`) et lecture seule (Proposition retenue en `DS-01`), tout en notant les écarts d'ergonomie du champ de recherche actuel dans `PgnDatabaseBrowser.tsx`.

- [x] Code — variantes recherche, zone de texte et lecture seule intégrées dans `#comp-champ` et sa `.comp-mini-demo` unique
- [x] Tests — effacement sans décalage à 1280 px et 390 px, lien état vide, saisie multi-lignes + `resize: vertical`, attributs `readonly` / `aria-readonly`, comptes inchangés (`23`), lecture sans JavaScript
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

### `DS-08` — Écran de chargement plein écran + état indéterminé — 🟡 implémenté (E2E Chromium à lancer en CI)

**Ce qui change pour l'utilisateur.** La fiche `comp-progression` s'étend à l'**attente de durée inconnue** : écran de chargement plein écran, message si utile, aucun faux pourcentage. La ligne « Indéterminé » (libellée « Proposition ») rejoint le tableau commun §6.5 (`12 → 13`) ainsi que la démo `#etats` avec barre indéterminée sans `aria-valuenow`.

**Lot qui doit venir avant.** `DS-01` — l'état occupé du tableau commun porte la sémantique documentée ici.

**Fichiers.** `docs/reference/design-system.html` (extension de `comp-progression` + 13e ligne « Indéterminé » dans `#command-states-table` et `#etats`), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Démo : bascule entre progression déterminée (`aria-valuenow`) et indéterminée (plein écran `aria-busy="true"`, `role="progressbar"` sans `aria-valuenow`), géométrie stable à 1280 px et 390 px ;
- comportement `prefers-reduced-motion` vérifié sur le spinner plein écran et les barres indéterminées (aucune animation obligatoire pour comprendre l'attente) ;
- parité `#command-states-table` / `#etats` étendue à 13 états (`indeterminate` inclus).

**Tests à réécrire.** Comptage de parité `#command-states-table` / `#etats` (`12` → `13`) ; comptes de fiches inchangés (`23`).

**Écart doc/code tranché.** Option **(b)** retenue (charte seule) + ajout de la ligne « Indéterminé » (Proposition) au tableau §6.5 et à `#etats` : `ScreenFallback.tsx` et `EngineEloEstimationCard.tsx` ne sont pas modifiés dans ce lot ; `#comp-progression` documente `role="progressbar"` (avec ou sans `aria-valuenow`) comme cible et signale explicitement son absence actuelle dans `src/`.

- [x] Code — extension `#comp-progression` (bascule déterminé / indéterminé plein écran), 13e ligne « Indéterminé » dans `#command-states-table` et `#etats`, harmonisation du bloc `@media (prefers-reduced-motion: reduce)` en fin de feuille de style
- [x] Tests — bascule déterminé/indéterminé + `aria-valuenow` absent + `aria-busy="true"`, stabilité géométrique à 1280 px et 390 px, `prefers-reduced-motion`, parité `12 → 13`, lecture sans JavaScript
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

### `DS-09` — Fiche « Feuille mobile à onglets » — 🟡 implémenté (E2E Chromium à lancer en CI)

**Ce qui change pour l'utilisateur.** Nouvelle fiche dédiée `#comp-feuille-mobile` (`23 → 24`) pour la feuille du plateau en 390 px : composée sur `ModalShell`, elle documente l'en-tête à **onglets** (`tablist`/`tab`/`tabpanel`), le panneau actif, la fermeture (`Échap`, bouton `×`, voile, et poignée en Proposition), la restitution du focus et la neutralisation des raccourcis clavier du plateau.

**Lot qui doit venir avant.** Aucune — lot indépendant, positionné par priorité P2.

**Fichiers.** `docs/reference/design-system.html` (nouvelle fiche `#comp-feuille-mobile` + démo `<dialog>` à onglets), `e2e/design-system.spec.ts`.

**Tests à écrire.**

- Comptes de fiches : `23` → `24` ;
- démo : ouverture, changement d'onglet au clavier (`ArrowRight`/`End`/`Home`), fermeture (`Échap`, poignée, bouton `×`) restituant le focus au déclencheur ;
- passage à `390 × 844` sans débordement horizontal et cibles `≥ 44 px`.

**Tests à réécrire.** Les deux assertions de comptes de fiches (`23 → 24`).

**Décisions consignées.** Nouvelle fiche dédiée `#comp-feuille-mobile` (`23 → 24`) et portée charte seule retenues : `src/modules/app-shell/MobileBoardSheet.tsx` n'est pas modifié dans ce lot ; le socle vérifié (`ModalShell`, `78dvh`, `tablist`/`tab`/`tabpanel`, `aria-selected`, neutralisation des raccourcis plateau via `[role="dialog"]`, restitution du focus) est documenté comme « Existant », la poignée visuelle de fermeture comme « Proposition », et la navigation par flèches `Gauche`/`Droite`/`Début`/`Fin` sur le `tablist` comme cible clavier recommandée.

- [x] Code — 24e fiche `#comp-feuille-mobile` et mini-démo interactive (`<dialog>` ancré en bas, `tablist`/`tab`/`tabpanel` clavier + souris, fermeture `Échap`/poignée/bouton/voile, restitution du focus)
- [x] Tests — comptes `23 → 24`, navigation clavier entre onglets, restitution du focus, `390 × 844` sans débordement horizontal, cibles `≥ 44 px`, lecture sans JavaScript
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

### `DS-10` — Variantes spécialisées (P3) — 🟡 implémenté (E2E Chromium à lancer en CI)

**Ce qui change pour l'utilisateur.** Deux familles restantes livrées : le **sélecteur de thème avec vignette d'aperçu** (extension de `#comp-carte` sans nouvelle ligne de compte, basé sur `ThemeSelector.tsx` + `ThemePreviewMini.tsx`) et la 25e fiche **`#comp-evaluation`** (*Visualisations d'évaluation* : barre latérale `EvaluationBar.tsx`, bande compacte `CompactEvalStrip.tsx` et graphe `EvaluationGraph.tsx`, `24 → 25`). Elles ferment l'inventaire des composants de l'application.

**Lot qui doit venir avant.** Aucune — priorité P3, exécutable en dernier ou reporté sans effet sur les lots précédents.

**Fichiers.** `docs/reference/design-system.html` (extension `#comp-carte` + nouvelle 25e fiche `#comp-evaluation`), `e2e/design-system.spec.ts`, archivage du plan (`docs/roadmap/archive/plan-fiches-composants.md`, `docs/roadmap/archive/README.md`, `docs/README.md`).

**Tests à écrire.**

- Sélecteur de thème : changement d'aperçu visible au clic et au clavier (`ArrowRight`/`ArrowLeft`), cibles `≥ 44 px`, géométrie stable à `1280 px` et `390 px` ;
- évaluation : comptes `24` → `25` ; synchronisation barre / bande compacte / graphe sur Rouge (`+2.4`), Égalité (`0.0`) et Noir (`-2.8`), géométrie stable à `1280 px` et `390 px`, contraste AA clair/sombre et échantillons `.hex-swatch` sur tous les hexadécimaux affichés.

**Tests à réécrire.** Les deux assertions de comptes de fiches (`24 → 25`).

**Décisions consignées.** Accord propriétaire confirmé pour inclure la 25e fiche `#comp-evaluation` (`24 → 25`) et archiver ce plan dès la clôture de `DS-10` dans la PR unique couvrant `DS-01` à `DS-10`. Note de contraste vérifiée : `#56799C` (`BLACK_PLAYER_COLOR`) plafonne à `4,48:1` sur clair et est donc réservé aux courbes/bordures (`≥ 3:1`), tandis que les pastilles chiffrées utilisent `#1E3A5F` sur `#EEF4FA` (`10,38:1`) en clair et `#DBEAFE` sur `#172554` (`12,04:1`) en sombre.

- [x] Code — variante sélecteur de thème dans `#comp-carte` et 25e fiche `#comp-evaluation` avec mini-démos interactives et `.hex-swatch`
- [x] Tests — comptes `24 → 25`, interactions clavier/souris, stabilité géométrique à `1280 px` et `390 px`, lecture sans JavaScript
- [ ] Validation — `docs-integrity.test.ts` vert localement ; `test:e2e:chromium-ui` à exécuter en CI ou dans un environnement disposant de Chromium

## Écarts doc/code — récapitulatif

| Écart | Porté par | Décision consignée |
|---|---|---|
| Lignes d'historique sans rôles de liste/tableau | `DS-02` | Option (b) — charte seule : cible `role="list"` / `listitem` / `aria-current="step"` documentée, écart de `MoveHistoryTable.tsx` signalé dans `#comp-tableau` |
| Infobulles en `title=` natif uniquement | `DS-03` | Option (b) — charte seule : cible `role="tooltip"` + cibles `44 px` documentées, limites de `GameControls.tsx` / `MobileBoardActionBar.tsx` signalées dans `#comp-barre-outils` |
| Toast décrit par `comp-alerte`, non implémenté | `DS-04` | Option (b) — charte seule : `#comp-bandeau` ajouté, toast marqué « cible non implémentée » dans `#comp-alerte`, manque `aria-live` de `EngineBanner.tsx` / `CompactEvalStrip.tsx` signalé |
| Sidebar sans `<nav>` ni état courant annoncé | `DS-06` | Option (b) — charte seule : `#comp-navigation` documente `<nav>` + `aria-current="page"`, écarts de `Sidebar.tsx` signalés |
| Aucune démo de zone de texte | `DS-07` | Livrée dans `#comp-champ` (avec recherche + lecture seule) |
| Aucun `role="progressbar"` dans le code | `DS-08` | Option (b) — charte seule : cible `role="progressbar"` (avec/sans `aria-valuenow`) + 13e état « Indéterminé » livrés, absence actuelle dans `ScreenFallback.tsx` / `EngineEloEstimationCard.tsx` signalée |

Chaque option tranchée est consignée dans le lot avant sa case « Validation ».

## Validation du chantier

Après chaque lot : `bun run test docs-integrity.test.ts` puis `bun run test:e2e:chromium-ui`.

À la clôture (`DS-01` … `DS-10`) :

- [x] `lint` (`--max-warnings=0`), `format:check` et `tsc --noEmit` (racine + `packages/core`) verts
- [x] `docs-integrity.test.ts` et `design-system-rules.test.ts` verts (tests unitaires `dev-service.test.ts` dépendants de `bun` non exécutables dans ce bac à sable)
- [ ] `bun run test:e2e:chromium-ui` à exécuter en CI sur la PR (binaire Chromium indisponible dans le bac à sable ; 21 tests compilés via `--list`, vérifications DOM/JS `happy-dom` et contrastes WCAG 2.1 AA clair/sombre verts localement)
- [x] chaque écart du récapitulatif tranché et consigné dans son lot
- [x] aucune règle nouvelle laissée sans libellé (« Existant » vérifié dans le fichier cité, sinon « Proposition » soumise)
- [x] plan archivé dans `docs/roadmap/archive/plan-fiches-composants.md`, `docs/roadmap/archive/README.md` et `docs/README.md` mis à jour dans le changement de clôture `DS-10`
