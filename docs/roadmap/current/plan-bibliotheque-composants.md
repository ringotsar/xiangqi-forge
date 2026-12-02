# Plan d'action — Bibliothèque de composants de l'application (`ui-primitives`)

**Statut :** ouvert le 2026-12-01 — aucun lot exécuté. Issue de la question du propriétaire du 2026-12-01 (« passer du design actuel à une bibliothèque de composants réutilisables ») et de l'inventaire mesuré le même jour (annexes A et B). Décision de cadrage (option A) consignée ici ; l'ADR `BC-01` la formalisera avant toute exécution.

**Méthode.** Conformément à `AGENTS.md` §0.13 : les lots s'exécutent dans l'ordre `BC-01` → `BC-11`, chaque lot porte une seule raison de livraison, déclare le lot qui doit venir avant lui (ou « aucun »), et nomme ce qui change pour l'utilisateur, les fichiers touchés, les tests à écrire et ceux à réécrire. Un lot indépendant est positionné par priorité, pas par hasard. Un lot marqué « validation propriétaire » ne se livre pas sans accord explicite.

**Périmètre.**

- Dans le périmètre : extraction de primitives React dans `src/modules/ui-primitives/` (module feuille, consommable par tout module, n'important aucun module applicatif — `src/tests/module-boundaries.test.ts`), consommation des jetons de `@xiangqi-forge/design` et des classes Tailwind existantes, migration des sites dupliqués mesurés en annexes A/B, test anti-régression, mise à jour des documents de gouvernance (`AGENTS.md`, `module-responsibilities.md`, `docs/README.md`).
- Hors périmètre : nouveau paquet `@xiangqi-forge/ui` (option B — rouverture décrite au §1.2), Storybook ou tout autre catalogue externe (écarté, voir §1.2), direction visuelle (figée par `ADR-026` — toute évolution validée exige un nouvel ADR), constructions neuves sans contrepartie dans le code (`ProgressBar`, `Pagination`, `Toast`, `EmptyState`) — consignées au §5 comme décisions ultérieures, aucune n'est planifiée ici.
- Aucune nouvelle dépendance d'exécution (`AGENTS.md` §2) : pas de `clsx`, `tailwind-merge`, `shadcn/ui` ; les classes se composent par gabarits de chaînes comme aujourd'hui. Pas d'alias de chemin (imports relatifs). Exports nommés, bar'rel `ui-primitives/index.ts`.

**Prérequis de validation.** `bun install`, puis pour chaque lot : `bun run typecheck`, les suites Vitest ciblées (`bunx vitest run <fichier>`) et, si un lot touche le rendu : `bunx vitest run src/tests/modal-shell.test.tsx` ou l'équivalent du composant, ainsi que `e2e/design-system.spec.ts` quand la charte est concernée. Avant toute PR : la séquence complète de `AGENTS.md` §3.1 (typecheck, prettier, lint, test).

**Verrous à respecter à chaque lot** (valeurs mesurées le 2026-12-01, à recalculer à l'exécution) :

- **501 `data-testid`** dans `src/**/*.tsx` — contrat E2E massif : toute extraction préserve les `data-testid`, rôles et noms accessibles existants ; `e2e/pages/XiangqiPage.ts` est la référence (`AGENTS.md` §5.4) ;
- `src/modules/ui-primitives` n'importe aucun module applicatif et reste un module feuille (`module-boundaries.test.ts`) ;
- `packages/design` reste pur (aucun React/DOM) — la bibliothèque **consomme ses jetons**, elle ne les y déplace pas ;
- synchro mécanique `src/index.css` ↔ `packages/design/src/ui-tokens.ts` maintenue par `src/tests/design-tokens.test.ts` — tout jeton ajouté entre dans les deux fichiers et dans le test dans le même changement ;
- fichiers ≤ 500 lignes de code (ESLint `max-lines`) ; aucun plafond de cliquet relevé ;
- toute occurrence utilisateur ajoutée passe par `t()` et existe dans les **8 dictionnaires** (`AGENTS.md` §5.3) — aucun nouveau texte visible n'est prévu hors `BC-04`, et `BC-04` réutilise des libellés existants ;
- `focus-visible` systématique sur tout composant interactif extrait (voir `BC-02`) ;
- aucune couleur littérale hors jetons dans les primitives (règle déjà verrouillée pour `BoardHighlights.tsx` par `design-tokens.test.ts`, étendue au lot `BC-10`) ;
- la charte [`docs/reference/design-system.html`](../../reference/design-system.html) est la spécification des fiches citées (`comp-*`) : une primitive reproduit la fiche, elle ne la réinterprète pas ; les écarts doc/code se tranchent dans le lot concerné, jamais par divergence silencieuse.

## 1. Contexte et décision de cadrage

### 1.1 Question et réponse courte

La question posée le 2026-12-01 — « comment passer du design actuel à une bibliothèque de composants réutilisables ? » — appelle une réponse en deux temps : l'application possède déjà les fondations (jetons sémantiques testés, charte interactive à 25 fiches, primitives de dialogue), mais **aucun composant React partagé au-delà de `ModalShell`** ; le chemin n'est donc pas une refonte mais une **factorisation gouvernée**, du plus dupliqué au moins dupliqué, sous verrous de tests.

### 1.2 Options examinées

| Option | Contenu | Pour | Contre | Décision |
|---|---|---|---|---|
| A — Étendre `src/modules/ui-primitives` | La bibliothèque vit dans l'app, à côté de `ModalShell` et `player-colors.ts` | Frontières déjà testées ; zéro cérémonie de packaging ; livrable par lots ; évolution vers un paquet = déplacement de fichiers | Pas publiable ni versionnée ; reste privée à l'app | **Retenue** (2026-12-01, décision du propriétaire) |
| B — Nouveau paquet `@xiangqi-forge/ui` | Paquet workspace React consommant `@xiangqi-forge/design` | Vraie bibliothèque réutilisable, frontière renforcée | `AGENTS.md` §4 limite `packages/*` au TypeScript pur sans React/DOM → amendement de règle ; configuration lourde (tsconfig, exports, cliquet lint, gate) | **Ajournée** — réouverture si et seulement si un second consommateur apparaît (site vitrine, playground, coquille native) ; passage A → B = `git mv` + barrel, sans réécriture |
| C — Storybook / shadcn / lib externe | Catalogue externe + composants générés | Catalogue clé en main | Contraire à `AGENTS.md` §2 (aucune dépendance ajoutée sans nécessité démontrée) ; double la charte interactive existante qui joue déjà ce rôle | **Écartée** |

### 1.3 Inventaire en une ligne

25 fiches de la charte ; **1 réalisée de bout en bout** (`ModalShell`, 12 fichiers importateurs), ~90 % du reste dupliqué ou ad hoc ; 202 `<button>` dans ~48 fichiers pour **83 chaînes `className` distinctes** ; 99 chaînes littérales dupliquées en ≥ 2 usages → **305 occurrences** ; `focus-visible` sur **10 fichiers seulement** ; 4 boîtes de dialogue maison contournant `ModalShell` ; 7 `role="switch"` à deux visuels différents ; **501 `data-testid`**. Détail : annexes A et B.

## 2. Vue d'ensemble

| Lot | Priorité | Livraison | Dépend de | Effort indicatif |
|---|---|---|---|---|
| `BC-01` | P1 | ADR-027 — décision « bibliothèque de composants dans `ui-primitives` » | aucune | ~0,5 j |
| `BC-02` | P1 | Jeton de focus unique (`--color-focus-ring`, clair/sombre) + synchro tests | `BC-01` | ~0,5–1 j |
| `BC-03` | P1 | Primitives `Button` + `IconButton` ; migration des CTA et boutons icône des fichiers les plus denses | `BC-01`, `BC-02` | ~2–3 j |
| `BC-04` | P2 | Primitive `Tooltip` accessible ; migration des `title=` des barres d'outils et icônes | `BC-03` | ~1,5–2,5 j |
| `BC-05` | P1 | Consolidation des 4 dialogues maison sur `ModalShell` | `BC-01` | ~1–2 j |
| `BC-06` | P2 | Primitive `Switch` (`role="switch"`) ; migration des 7 sites ; unification du visuel (**validation propriétaire**) | `BC-01`, `BC-02` | ~1 j |
| `BC-07` | P2 | Primitives `Field` / `Input` / `Select` / `Textarea` ; migration des 29 sites champ | `BC-01`, `BC-02` | ~2–3 j |
| `BC-08` | P2 | Primitive `Alert` (`role="alert"`) ; migration des 9 sites | `BC-01` | ~0,5–1 j |
| `BC-09` | P3 | Primitive `Badge` / `Chip` ; migration des pilules candidates (triage listé en `BC-09`) | `BC-01` | ~1 j |
| `BC-10` | P2 | Tests anti-régression (`component-library-rules.test.ts`) ; doc : `module-responsibilities.md`, `AGENTS.md` §4/§6, structure du README | `BC-03`…`BC-09` | ~1 j |
| `BC-11` | P3 | Clôture du chantier : archive, tables et arbre de `docs/README.md`, commit de clôture | `BC-10` | ~0,5 j |

La migration longue traîne (les ~150 `<button>` restants, les pilules éparses) ne fait l'objet d'**aucun lot dédié** : après `BC-10`, tout fichier touché pour une autre raison migre ses occurrences vers les primitives dans le même changement, et tout nouvel écran utilise la bibliothèque. Total indicatif : **~11–16 j-homme**.

## 3. Lots

### `BC-01` — ADR-027 : décision d'hébergement et conventions de la bibliothèque

**Ce qui change pour l'utilisateur.** Rien de visible ; ce qui change pour le dépôt : une décision datée, immuable, qui fixe où vit la bibliothèque (`ui-primitives`, option A), ses conventions et le critère de réouverture de l'option B.

**Lot qui doit venir avant.** Aucun.

**Fichiers.** `docs/decisions/ADR-027-component-library-home.md` (anglais — la série `decisions/` est en anglais), `docs/decisions/README.md` (registre : nombre de décisions et identifiant). Contenu attendu : option A retenue avec le tableau §1.2 ; conventions (module feuille ; jetons consommés via classes sémantiques ou `@xiangqi-forge/design` ; aucune couleur littérale hors jetons ; `focus-visible` systématique ; pas d'état applicatif ni de fetch dans une primitive ; API explicites, `interface`s exportées ; TSDoc ; exports nommés via le bar'rel) ; critère de réouverture option B (second consommateur) ; renvois `ADR-026` (gouvernance visuelle), `AGENTS.md` §2/§4/§8.

**Tests à écrire.** Aucun.

**Tests à vérifier.** `bunx vitest run src/tests/docs-integrity.test.ts` (arbre et index de `docs/README.md` — l'ADR s'y déclare aussi) ; `bunx vitest run src/tests/docs-site.test.ts`.

### `BC-02` — Jeton de focus unique

**Ce qui change pour l'utilisateur.** L'indicateur de focus clavier devient identique partout (même teinte, même offset, clair et sombre) au lieu des dérives constatées (`ring-red-600` majoritaire, mais `ring-teal-600` ×2 et `ring-emerald-500` ×1, `ring-inset`, offsets variables).

**Lot qui doit venir avant.** `BC-01`.

**Fichiers.** `packages/design/src/data/ui-tokens.json`, `packages/design/src/ui-tokens.ts` (si la table TS le requiert), `src/index.css` (`@theme` + `.dark`), `src/tests/design-tokens.test.ts` (miroir du nouveau jeton), et les sites `focus-visible` existants listés à l'annexe B (~30 occurrences dans 10 fichiers).

**Décision tranchée dans le lot.** Nom et valeur : suivre la convention `--color-*` sémantique (proposition : `--color-focus-ring`, valeur = rouge de marque en clair comme l'existant majoritaire, élévation en sombre). **Tout site dont le rendu change — y compris un site minoritaire aligné sur la valeur majoritaire — requiert l'accord du propriétaire avant fusion** (`ADR-026` §3 ; verrou §4) : l'alignement sur la teinte majoritaire n'est pas une autorisation, seulement une préférence de valeur.

**Limites d'un offset uniforme à vérifier à l'exécution.**
- *Conteneurs à défilement horizontal (`overflow-x-auto`)* : un anneau externe avec `ring-offset-2` (4 px) risque d'être rogné en haut et en bas dans les bandeaux serrés comme `MobileMoveStrip.tsx` ; prévoir une marge intérieure verticale suffisante sur le conteneur (ex. `py-1.5`) ou conserver `ring-inset` comme exception documentée.
- *Boutons pleins rouges* : si `--color-focus-ring` reste rouge, `ring-offset-2` est indispensable sur les surfaces déjà rouges (`SetupScreen.tsx`, `SetupSidePicker.tsx`, pastille active de `MobileMoveStrip.tsx`) pour préserver un liseré de séparation net ; sans offset (ou en `ring-inset`), l'anneau rouge devient quasi invisible.

**Tests à écrire.** Étendre `design-tokens.test.ts` au nouveau jeton (clair/sombre, présence dans `@theme` et `.dark`).

**Tests à réécrire.** Aucun ; les suites des composants migrés en `BC-03`+ vérifieront le ring via classes.

### `BC-03` — Primitives `Button` et `IconButton` ; migration des sites denses

**Ce qui change pour l'utilisateur.** Rien visuellement si la migration reproduit l'existant à l'identique ; ce qui change : comportements homogènes (focus visible systématique, `disabled:opacity` uniforme, `active:scale` uniforme, libellés à l'infinitif — fiche `comp-bouton`), 44 × 44 px minimum sur mobile.

**Lot qui doit venir avant.** `BC-01`, `BC-02`.

**Fichiers.** `src/modules/ui-primitives/Button.tsx`, `src/modules/ui-primitives/IconButton.tsx` (cibles ≥ 44 × 44 px, `aria-label` requis), `src/modules/ui-primitives/index.ts` (barrel), puis migration des sites les plus dupliqués, dans l'ordre de l'annexe B : `MobileBoardActionBar.tsx` (18 `<button>`, constantes locales `ACTION_BTN_NEUTRAL`/`ICON_BTN_NEUTRAL` à absorber), `GameControls.tsx` (11), `Sidebar.tsx` (14), `MobileBoardSheet.tsx` (12), `SoloGameLobby.tsx` (11) — ainsi que les ~7 sites CTA ambrés et ~8 CTA rouges relevés. La spécification fonctionnelle est la fiche `comp-bouton` de la charte (principal, secondaire, discret, icône).

**Décisions tranchées dans le lot.**

- Lecture visuelle **reproduisant l'existant** (variantes `primary` rouge existant, `accent` ambré, `danger`, `ghost`) : aucune n'introduit de direction visuelle nouvelle ;
- le « principal dégradé rouge » de la charte reste disponible via la variante choisie, mais **basculer les CTA ambrées vers le dégradé est une évolution visuelle → validation propriétaire requise** et n'est pas inclus ;
- `data-testid` et rôles existants inchangés ; les constantes locales absorbées sont supprimées, jamais dupliquées.

**Tests à écrire.** `src/tests/button.test.tsx`, `src/tests/icon-button.test.tsx` : rendu, variantes, `disabled`, focus visible (classe `focus-visible:` présente), cibles ≥ 44 px (classe `min-h-11`/`size-11`), activation clavier, `aria-label` requis sur `IconButton`.

**Tests à réécrire.** Aucun affaibli ; les suites des fichiers migrés (`game-controls.test.tsx`, `mobile-board-action-bar.test.tsx`, `sidebar.test.tsx`, `mobile-board-sheet.test.tsx`…) doivent rester vertes **sans modification de leurs assertions de comportement**.

### `BC-04` — Primitive `Tooltip` accessible ; migration des `title=`

**Ce qui change pour l'utilisateur.** Les infobulles deviennent visibles au survol **et au focus clavier**, restables au doigt (appui long ou bouton dédié), refermables par `Échap` ; elles cessent d'être invisibles au focus.

**Lot qui doit venir avant.** `BC-03` (`IconButton` porte les infobulles des barres).

**Fichiers.** `src/modules/ui-primitives/Tooltip.tsx` (affichage temporisé, `role="tooltip"`, `aria-describedby`, `Échap`, masquage au scroll/blur, `prefers-reduced-motion`), `ui-primitives/index.ts`, puis migration par ordre de concentration : `MobileBoardActionBar.tsx` (18 `title=`), `GameControls.tsx` (12), `MoveHistoryTable.tsx` (8), `Sidebar.tsx` (7), `CapturedPiecesCompartment.tsx` (6), `SoloGamePanel.tsx` (5), `GameReviewBanner.tsx` (5), `GameOverModal.tsx` (4), `EngineBanner.tsx` (3), `MobileAppHeader.tsx` (3). Pour la seule infobulle CSS existante (`Sidebar`, motif `group-hover` ×5–6, desktop uniquement) : supprimée au profit de la primitive. Aucun nouveau libellé : l'infobulle reprend le `title=` existant, qui dans ces fichiers provient de `t()` (sinon, l'assertion « 8 dictionnaires » s'applique).

**Tests à écrire.** `tooltip.test.tsx` : apparition au focus, contenu, `Échap`, `aria-describedby`, pas de piège de focus, masquage au blur.

**Tests à réécrire.** Suites des fichiers migrés (sélecteurs inchangés ; `title=` natifs supprimés des boutons icônes migrés). Aucun E2E `design-system.spec.ts` concerné (la fiche `comp-infobulle` elle-même n'est pas modifiée).

### `BC-05` — Consolidation des 4 dialogues maison sur `ModalShell`

**Ce qui change pour l'utilisateur.** `PgnImportModal`, `LicenseModal`, `GameReviewModal` et le sélecteur de thème gagnent ce que les 12 dialogues sur `ModalShell` ont déjà : focus trap strict, verrouillage du défilement, inset clavier (`visualViewport`), hauteur `dvh`, retour de focus à l'élément déclencheur. Aucune régression visuelle attendue (fonds, rayons et largeurs existants conservés via `panelClassName`/`backdropClassName`).

**Lot qui doit venir avant.** `BC-01`.

**Fichiers.** `src/modules/app-shell/PgnImportModal.tsx`, `src/modules/board-ui/LicenseModal.tsx`, `src/modules/game-review/GameReviewModal.tsx`, `src/modules/board-ui/ThemeSelector.tsx` ; `ModalShell.tsx` uniquement si une option manquante se révèle (ex. variante de placement du sélecteur de thème, actuellement ancré en haut à droite — à arbitrer dans le lot, jamais en contournant `ModalShell`). Les `GameControls.tsx` et `MobileBoardActionBar.tsx` remplacent leur `document.querySelector('[role="dialog"]')` dupliqué par le garde partagé `isShortcutUnavailable` (`src/modules/keyboard/shortcuts.ts`), qui couvre `hasOpenDialog()` et conserve le blocage des raccourcis lorsqu'un dialogue quelconque est ouvert : `MobileBoardActionBar.tsx` reprend le garde tel quel ; `GameControls.tsx` le complète de son exclusion locale des `BUTTON` (un bouton focalisé garde la barre d'espace). Il n'existe aucune « API d'état globale » des dialogues — `ModalShell` ne reçoit que le `isOpen` de chaque appelant ; le garde partagé est la solution, pas un état global.

**Tests à écrire.** Aucun nouveau ; les comportements attendus (focus, Escape, scroll lock) sont déjà couverts par `modal-shell.test.tsx`.

**Tests à réécrire.** `license-modal.test.tsx`, `game-review-ui.test.tsx`, `modal-shell.test.tsx` si nécessaire — toute réécriture d'assertion doit être motivée par un comportement préservé ou amélioré, jamais par un affaiblissement (`AGENTS.md` §3). Vérifier aussi `e2e` sur les flux concernés (import PGN, revue) si les sélecteurs bougent.

### `BC-06` — Primitive `Switch` ; migration des 7 sites

**Ce qui change pour l'utilisateur.** Un seul visuel d'interrupteur partout (piste + pastille coulissant — fiche `comp-interrupteur`), avec libellé affirmatif, `role="switch"`, `aria-checked`, application immédiate. Aujourd'hui : 7 implémentations dans 5 fichiers, au moins deux rendus différents (pastille `rounded-full` dans `GeneralSettingsDialog`, piste/knob dans `LabAnalysisPanel`).

**Lot qui doit venir avant.** `BC-01`, `BC-02`.

**Fichiers.** `src/modules/ui-primitives/Switch.tsx`, barrel, puis `GeneralSettingsDialog.tsx` (×3, constante `ROW` partagée), `MobileBoardSheet.tsx`, `SetupLabCards.tsx`, `ThemeSelectorFooter.tsx`, `LabAnalysisPanel.tsx`. La variante visuelle retenue suit la fiche (piste contrastée, pastille coulissante, animation neutralisée sous `prefers-reduced-motion`).

**Décision tranchée dans le lot.** L'unification en un seul visuel : les occurrences migrées perdent leur style ad hoc. **Dès qu'un rendu existant change — quelle que soit la direction de la convergence (y compris vers la fiche ou vers le style majoritaire) — l'accord du propriétaire est requis avant fusion** (`ADR-026` §3 ; verrou §4) ; la reprise « à l'identique » n'est possible que lorsqu'aucun site ne change de rendu.

**Tests à écrire.** `switch.test.tsx` : `role`/`aria-checked`, bascule clavier et pointeur, libellé associé (`aria-labelledby` ou libellé englobant), cibles ≥ 44 px.

**Tests à réécrire.** `settings`-… les suites des fichiers migrés (`general-settings` via suites dédiées, `lab-mode.test.tsx`, `mobile-board-sheet.test.tsx`, `theme-color.test.tsx` selon assertions de rendu) — comportement préservé exigé.

### `BC-07` — Primitives `Field` / `Input` / `Select` / `Textarea` ; migration des champs

**Ce qui change pour l'utilisateur.** Champs homogènes : libellé associé (`htmlFor`/`id`), état d'erreur avec message relié (`aria-describedby`), focus visible unique (`BC-02`), hauteurs et rayons alignés sur `comp-champ`. Aucune validation métier ajoutée.

**Lot qui doit venir avant.** `BC-01`, `BC-02`.

**Fichiers.** `src/modules/ui-primitives/Field.tsx`, `Input.tsx`, `Select.tsx`, `Textarea.tsx`, barrel ; puis migration : 19 `<input>` (hors `type="range"` → `BC-07b` non planifié, voir §5), dont les 11 curseurs de `CustomDifficultyModal` (×7) et `EngineAdvancedSettings` (×4) restent hors primitive (fiche `comp-curseur` à traiter dans un lot ultérieur), 9 `<select>` (voir annexe A — `comp-liste` : arbitrer par select entre `Select` natif stylé et listbox existante de `LanguageSelector`/`DarkModeToggle`, qu'on ne migre pas ici), 1 `<textarea>`.

**Tests à écrire.** `field.test.tsx` : association libellé/contrôle, description d'erreur, `disabled`, focus visible.

**Tests à réécrire.** Suites des fichiers migrés (`setup-screen.test.tsx`, `simulation-setup.test.ts`, `human-vs-human-local.test.tsx`, `time-control.test.ts`, `custom-difficulty-modal.test.tsx`…), assertions de comportement uniquement.

### `BC-08` — Primitive `Alert` ; migration des 9 sites

**Ce qui change pour l'utilisateur.** Les messages d'erreur/infirmation auront une icône et un texte (jamais la couleur seule), et un `role` **porté par le ton** — `error` → `role="alert"` (erreur urgente), `info` et `success` → `role="status"` (poli) — conformément à la fiche `comp-alerte` (« `role="status"` pour une information et `role="alert"` uniquement pour une erreur urgente »), sans le volet toast (non planifié, voir §5). Les 9 sites actuels sont des erreurs urgentes : leur `role="alert"` est conservé tel quel.

**Lot qui doit venir avant.** `BC-01`.

**Fichiers.** `src/modules/ui-primitives/Alert.tsx`, barrel ; migration : `SetupCadencePicker.tsx`, `SetupLabCards.tsx`, `SetupBotPersonaPicker.tsx`, `HumanVsHumanLocalPanel.tsx`, `SoloGameLobby.tsx` (×2), `SoloGamePanel.tsx`, `TimeControlPanel.tsx`, `HomeScreen.tsx`. Aucun nouveau texte visible ; libellés existants repris tels quels.

**Tests à écrire.** `alert.test.tsx` : correspondance ton → rôle (`error` → `role="alert"` ; `info` et `success` → `role="status"`), présence d'un texte non vide, ton appliqué, icône `aria-hidden`.

**Tests à réécrire.** Suites des fichiers migrés (mêmes principes que `BC-06`). Toute migration d'un site dont le **rôle change** (ex. bascule `alert` → `status`) est documentée dans la PR et s'accompagne, dans le même changement, de la mise à jour des sélecteurs concernés (suites Vitest, `e2e/pages/XiangqiPage.ts` si applicable) ; aucun rôle n'est modifié « en douce ».

### `BC-09` — Primitive `Badge` / `Chip` ; migration des pilules candidates

**Ce qui change pour l'utilisateur.** Les pastilles de statut (rôles de `comp-badge` : statut, filtre) deviennent cohérentes en taille, rayon et ton ; les pastilles purement décoratives (points d'état des `Switch` migrés en `BC-06`) ne sont pas concernées.

**Lot qui doit venir avant.** `BC-01`.

**Fichiers.** `src/modules/ui-primitives/Badge.tsx`, barrel. Triage préalable listé dans le lot au moment de l'exécution : ~24 occurrences `rounded-full` + texte ≤ `text-[11px]` identifiées (annexe B) — chaque occurrence est classée *badge* (migrée), *décorative* (ignorée) ou *autre* (ignorée), le classement étant consigné dans la PR.

**Tests à écrire.** `badge.test.tsx` : rendu, tons, taille minimale.

**Tests à réécrire.** Ceux des fichiers effectivement migrés.

### `BC-10` — Anti-régression et documentation de la bibliothèque

**Ce qui change pour l'utilisateur.** Rien directement ; ce qui change pour le dépôt : les motifs extraits ne peuvent plus réapparaître hors de la bibliothèque, et les documents de gouvernance reflètent l'existence de la bibliothèque.

**Lot qui doit venir avant.** `BC-03`…`BC-09`.

**Fichiers.** `src/tests/component-library-rules.test.ts` (échecs nommés et situés) : (1) les chaînes de classes extraites — à figer au moment du lot — ne doivent pas réapparaître hors `ui-primitives` ; (2) aucune couleur hex/`rgb(a)` littérale dans `ui-primitives` hors jetons ; (3) tout fichier de `ui-primitives` importe au plus React, `@xiangqi-forge/design` et ses voisins (recouvrement volontaire avec `module-boundaries`, assumé) ; (4) chaque primitive exportée du bar'rel a un test comportemental associé. Documentation : `module-responsibilities.md` (rôle de `ui-primitives` comme hôte de la bibliothèque), `AGENTS.md` §4 (inventaire des primitives et règle « nouvel écran = primitives »), §6 si la couverture requise change, ajout d'une entrée `ui-primitives` dans l'arbre « Project Structure » du [`README.md`](../../../README.md) racine (section `src/modules/`, ~lignes 179–191) — le document ne décrit pas encore ce module : ajouter la ligne, au lieu de modifier une ligne existante.

**Tests à écrire.** Le fichier `component-library-rules.test.ts` ci-dessus.

**Tests à réécrire.** Aucun.

### `BC-11` — Clôture du chantier

**Ce qui change pour l'utilisateur.** Rien ; ce qui change pour le dépôt : le plan sort de `roadmap/current/` vers `roadmap/archive/` avec sa ligne de correspondance dans [`archive/README.md`](../archive/README.md), l'arbre et les tables du §5 de [`docs/README.md`](../../README.md) sont mis à jour dans le même changement, et l'en-tête de ce plan déclare sa clôture avec les commits de livraison (règle `AGENTS.md` §3, point 6).

**Lot qui doit venir avant.** `BC-10` et tous les lots techniques livrés.

**Fichiers.** `docs/roadmap/archive/plan-bibliotheque-composants.md` (déplacement), `docs/roadmap/archive/README.md`, `docs/README.md`.

**Tests à vérifier.** `bunx vitest run src/tests/docs-integrity.test.ts`.

## 4. Risques et parades

| Risque | Parade |
|---|---|
| Régression du contrat E2E (501 `data-testid`, sélecteurs `XiangqiPage`) | Aucun `data-testid` ni rôle n'est renommé sans mise à jour du même changement ; les suites des fichiers migrés et `e2e/` restent vertes avant fusion |
| Régression visuelle (baselines `e2e:visual`, snapshots) | Reproduction à l'identique des classes existantes ; baselines re-capturées explicitement si un diff survient, jamais en aveugle ; écarts visuels → validation propriétaire |
| Dérive de direction visuelle par accumulation de « petites » unifications | Toute unification qui change un rendu existant — quel que soit le sens de la convergence — est signalée « validation propriétaire » dans son lot (`BC-02`, `BC-06`) et bloquée sans accord ; la charte et `ADR-026` restent la référence |
| `max-lines` 500 dépassé dans les fichiers migrés | Extraction de constantes absorbées dans les primitives ; si un fichier doit être scindé, il sort du cliquet `eslint.config.mjs` dans le même lot, jamais par relèvement de plafond |
| i18n : libellés d'infobulles ou d'alertes oubliés | Aucun nouveau libellé prévu ; tout oubli se traite par clé dans les 8 dictionnaires dans le même lot |
| Bibliothèque contournée par les nouveaux écrans | `BC-10` + règle de revue `AGENTS.md` §4 ; contrôle `check:jsx-literals` existant |
| Estimation globale dépassée | Les lots `BC-08`/`BC-09` sont compressibles (faible risque) ; `BC-03` est le lot critique — sa migration couvre seulement les fichiers les plus denses, le reste suit en longue traîne opportuniste |

## 5. Ce que ce plan ne décide pas (décisions ultérieures explicites)

Chacun de ces points exige une décision du propriétaire et, le cas échéant, un ADR ; aucun n'est engagé ici :

1. Option B (paquet `@xiangqi-forge/ui`) — réouverture conditionnelle au second consommateur ;
2. volet **toast** de `comp-alerte` et bandeau d'état `comp-bandeau` (`role="status"`) — la fiche `comp-alerte` marque le toast « cible non implémentée » ; son introduction est un ajout, pas une factorisation ;
3. `ProgressBar` (`comp-progression`), `EmptyState` (`comp-vide` — extraction ajournée ; un état vide ad hoc existe déjà côté PGN, voir annexe A), `Pagination` (`comp-pagination`), `SegmentedControl` (`comp-segmente`), `Tabs` (`comp-onglets`), tableau/lignes (`comp-tableau`), dropzone générique (`comp-depot`), `curseur` (`comp-curseur`) : constructions neuves ou chantiers propres, à planifier séparément ;
4. bascule des CTA ambrées vers le « principal dégradé rouge » de la charte (évolution visuelle, `ADR-026` §3) ;
5. remplacement des deux listbox maison (`LanguageSelector`, `DarkModeToggle`) par le `Select` de `BC-07` — conservées en l'état ici.

---

## Annexe A — Inventaire par fiche (mesuré le 2026-12-01)

Légende : ✅ partagé · 🟡 existant mais dupliqué/ad hoc · 🔴 absent. Comptages sur `src/**/*.tsx` **hors `src/tests/`** (78 fichiers), par scan textuel (annexe C) ; les ordres de grandeur sont fiables, les unités exactes non.

| Fiche charte | Statut | Constat mesuré |
|---|---|---|
| comp-bouton | 🟡 | **202 `<button>`** dans ~48 fichiers ; **83 chaînes `className` distinctes** (≥ 10 car.) ; 0 composant partagé. CTA ambrées (`bg-amber-500 hover:bg-amber-400`) ~7 sites ; CTA rouges (`bg-red-600 hover:bg-red-500`) ~8 sites ; ambré foncé 2 ; emerald 2 ; 35 boutons icône/ghost (`justify-center`) ; 72 sites avec transitions ; 63 avec `dark:` ; **7 seulement avec `focus-visible:`**. `MobileBoardActionBar.tsx` maintient ses propres constantes (`ACTION_BTN_NEUTRAL` ×5, `ICON_BTN_NEUTRAL` ×6) — le besoin, enfermé dans un fichier |
| comp-carte | 🟡 | Cartes-boutons ad hoc : `ThemeSelector`, `SoloGameLobby` (personas), `SetupLabCards`, `HomeScreen` (hub), `EngineEloEstimationCard`, `ThemePreviewMini` ; aucune `Card` partagée ; aucun motif exact dominant — extraction future, pas factorisation pure |
| comp-panneau | 🟡 | Panneaux = divs ad hoc ; motifs de ligne dupliqués localement (`ROW` dans `GeneralSettingsDialog`, sections de `Sidebar`) |
| comp-champ | 🟡 | 19 `<input>` + 9 `<select>` + 1 `<textarea>` + 11 `type="range"` ; 22 `<label>` ; `accent-amber-*` sur 2 fichiers ; aucun `Field`/`Input`/`Select` ; selects stylés à la main |
| comp-liste | 🟡 | Deux implémentations concurrentes : 9 `<select>` natifs **et** 2 listbox maison (`LanguageSelector.tsx:304`, `DarkModeToggle.tsx:156`) |
| comp-segmente | 🟡 | Groupes de choix exclusifs en boutons nus ; `aria-pressed` n'apparaît que **2 fois** dans toute l'app ; aucun composant segmenté |
| comp-interrupteur | 🟡 | **7 `role="switch"` dans 5 fichiers** : `GeneralSettingsDialog.tsx` ×3, `MobileBoardSheet.tsx` ×1, `SetupLabCards.tsx` ×1, `ThemeSelectorFooter.tsx` ×1, `LabAnalysisPanel.tsx` ×1 ; au moins deux rendus (pastille vs piste/knob) |
| comp-curseur | 🟡 | 11 `type="range"` dans 2 fichiers : `CustomDifficultyModal.tsx` ×7, `EngineAdvancedSettings.tsx` ×4 ; aucune primitive |
| comp-accordeon | 🟡 | 3 `<details>` dans 2 fichiers (`EngineAdvancedSettings.tsx`, `SimulationSetupFields.tsx`) — natif, acceptable ; `comp-progression` sans rapport |
| comp-progression | 🔴 | **0** `role="progressbar"` ; aucun composant (les occurrences « progress » sont des commentaires et noms de variables, ex. `SoloGamePanel.tsx` ×6) |
| comp-dialogue | 🟡 | **Partiel.** `ModalShell` partagé, **12 importateurs** ✅ ; **4 dialogues maison** : `PgnImportModal.tsx`, `LicenseModal.tsx`, `GameReviewModal.tsx`, `ThemeSelector.tsx` — backdrop + `Escape` réimplémentés (vérifié), **sans** focus trap, verrou de scroll ni inset clavier. `GameControls.tsx:132` et `MobileBoardActionBar.tsx:124` : `querySelector('[role="dialog"]')` — fuite d'implémentation |
| comp-checkbox | 🔴 | **0** `type="checkbox"` natif ; les choix binaires passent par switches ou boutons ad hoc |
| comp-onglets | 🟡 | **1 seule** implémentation `role="tablist"`/`role="tab"` : `MobileBoardSheet.tsx` ; ailleurs, choix mutuellement exclusifs en cartes/boutons ; aucun `Tabs` |
| comp-alerte | 🟡 | **9 `role="alert"`** en `<p>` rouges ad hoc : `SetupCadencePicker.tsx`, `SetupLabCards.tsx`, `SetupBotPersonaPicker.tsx`, `HumanVsHumanLocalPanel.tsx`, `SoloGameLobby.tsx` ×2, `SoloGamePanel.tsx`, `TimeControlPanel.tsx`, `HomeScreen.tsx` ; aucun composant ; aucun toast |
| comp-badge | 🟡 | ~24 pilules `rounded-full` + texte ≤ `text-[11px]` (63 `rounded-full` au total, tous rôles confondus) ; aucun `Badge` |
| comp-infobulle | 🟡 | **94 `title=`** (1 littéral, 93 expressions) ; concentration : `MobileBoardActionBar.tsx` 18, `GameControls.tsx` 12, `MoveHistoryTable.tsx` 8, `Sidebar.tsx` 7, `CapturedPiecesCompartment.tsx` 6, `SoloGamePanel.tsx` 5, `GameReviewBanner.tsx` 5, `GameOverModal.tsx` 4, `EngineBanner.tsx` 3, `MobileAppHeader.tsx` 3 ; infobulles natives inaccessibles clavier/tactile (écart DS-03 de la charte) ; 1 seule infobulle CSS (`Sidebar.tsx`, motif `group-hover` ×5–6, desktop uniquement) |
| comp-vide | 🟡 | État vide ad hoc côté PGN : `PgnDatabaseBrowser.tsx:159–162` affiche `t('ui.database.noResults')` quand `filteredGames.length === 0` ; rien de dédié côté `MoveHistoryTable.tsx` ; **aucune primitive partagée** ; extraction ajournée (§5) |
| comp-pagination | 🔴 | **0** occurrence de pagination comme composant (une mention en commentaire) ; aucune liste paginée |
| comp-tableau | 🟡 | **0 `<table>`** : `MoveHistoryTable.tsx` et `PgnDatabaseBrowser.tsx` rendent des listes en divs (écart sémantique documenté par la fiche, plan DS-02 clos) |
| comp-barre-outils | 🟡 | `GameControls.tsx` (11 `<button>`) + `MobileBoardActionBar.tsx` (18) ; **aucun** `role="toolbar"` ; `title=` partout ; `aria-pressed` quasi absent (voir comp-segmente) |
| comp-bandeau | 🟡 | `EngineBanner.tsx` + `CompactEvalStrip.tsx` (+ `EngineSwitchWaitingWindow.tsx`) ; aucun `role="status"`/`aria-live` (écart déjà consigné par la fiche, plan DS-04 clos) |
| comp-depot | 🟡 | `PgnImportTab.tsx` (+ `PgnImportModal.tsx`) : unique site `onDrop`/drag ; dropzone non mutualisée, ad hoc |
| comp-navigation | 🟡 | `Sidebar.tsx` (14 `<button>`, groupes ad hoc) + tiroir mobile `MobileBoardSheet.tsx` ; aucun `NavItem` partagé |
| comp-feuille-mobile | 🟡 | `MobileBoardSheet.tsx` (onglets + switches) — réutilise `ModalShell` ✅ ; unique, non généralisée |
| comp-evaluation | 🟡 | `EvaluationBar.tsx`, `CompactEvalStrip.tsx`, `EvaluationGraph.tsx` ; partagent `RED/BLACK_PLAYER_COLOR` (`ui-primitives/player-colors.ts`) ✅ ; pas de jeton d'échelle partagé |

## Annexe B — Duplications transverses (mesurées le 2026-12-01)

**Chaînes littérales `className`** (littéraux ≥ 30 car., hors tests) : **699 distinctes** ; **99 dupliquées en ≥ 2 usages → 305 occurrences**. Motifs les plus répétés :

| Occurrences | Motif |
|---|---|
| 12 | `flex items-center justify-between` |
| 8 | `flex items-center gap-2 min-w-0` |
| 7 | `text-[11px] text-slate-500 dark:text-slate-400` |
| 7 | `flex items-center justify-between text-xs font-semibold` |
| 7 | `font-mono text-amber-600 dark:text-amber-400 font-bold` |
| 7 | `w-full accent-amber-600 cursor-pointer` (curseurs, `CustomDifficultyModal` ×7, `EngineAdvancedSettings`) |
| 7 | `flex justify-between text-[10px] text-slate-400` |
| 6 | `flex items-center gap-2.5 min-w-0` |
| 6 | `px-1.5 py-0.5 rounded bg-slate-100 …` |
| 6 | `hidden group-hover:flex absolute left-full …` (infobulle CSS de `Sidebar.tsx`) |
| 5 | `text-[10px] text-slate-600 dark:text-slate-400 truncate` |
| 5 | `text-xs text-slate-600 dark:text-slate-400 leading-relaxed` |
| 4 | `px-2 py-0.5 rounded-md bg-slate-200/80 …` |

**Focus visible** : `focus-visible` présent dans **10 fichiers**, ~30 occurrences, **teintes dérivantes** — `ring-red-600` majoritaire, `ring-red-500` (`MobileMoveStrip`), `ring-teal-600` ×2, `ring-teal-500`, `ring-emerald-500` (`HomeScreen.tsx:377`), `ring-inset` ; offsets variables (`ring-offset-2`, `ring-offset-surface-paper`, `ring-offset-slate-950`). **Aucun jeton dédié** (`--color-focus-ring` inexistant ; `packages/design/src/data/ui-tokens.json` n'en déclare pas).

**Chaînes de boutons** : 83 distinctes ; doublons exacts notables — `ICON_BTN_NEUTRAL` ×6 et `ACTION_BTN_NEUTRAL` ×5 (`MobileBoardActionBar.tsx`), `flex-1 max-w-[48px] h-8 rounded-lg bg-slate-100 …` ×4, `absolute top-4 right-4 p-1.5 rounded-lg …` ×3, `w-full py-2.5 px-3 rounded-xl font-black text-xs bg-amber-500 hover:bg-amber-400 …` ×2.

**Autres compteurs** : 22 `<label>` ; 4 `<form>` ; 4 `<ul>` ; **501 `data-testid`** ; **0** `type="radio"` ; 1 `type="file"` ; `aria-pressed` ×2 ; `role="listbox"` ×2 (2 fichiers) ; `role="tablist"`/`role="tab"` ×1 fichier ; `role="progressbar"` ×0 ; `<table>` ×0 ; `role="dialog"` ×7 (dont 4 hors `ModalShell`, voir annexe A).

**Fichiers les plus denses en `<button>`** (pour l'ordonnancement de `BC-03`) : `MobileBoardActionBar.tsx` 18, `Sidebar.tsx` 14, `MobileBoardSheet.tsx` 12, `GameControls.tsx` 11, `SoloGameLobby.tsx` 11, `PgnDatabaseBrowser.tsx` 9, `MoveHistoryTable.tsx` 9, `ThemeSelector.tsx` 9, `SoloGamePanel.tsx` 8, `HumanVsHumanLocalPanel.tsx` 7, `GeneralSettingsDialog.tsx` 6, `HomeScreen.tsx` 5.

## Annexe C — Méthode et marges

Comptages réalisés le 2026-12-01 par scans textuels (`grep` + script Node ad hoc) sur `src/**/*.tsx` **hors `src/tests/`** : les expressions régulières comptent des **occurrences textuelles**, y compris dans des constantes locales et des commentaires ; elles ne résolvent ni les compositions multilignes par gabarits (`className={ROW}`) ni les conditions. Les chiffres sont des **ordres de grandeur** destinés à ordonnancer les lots, pas des valeurs contractuelles ; à recalculer à l'exécution de chaque lot. `git grep` et les suites de tests restent les arbitres d'exécution. Aucun fichier de production n'a été modifié pour cette mesure.
