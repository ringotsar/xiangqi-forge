# Plan d'action — Application responsive et compatible Chrome mobile / Safari mobile

> **Document archivé le 2026-11-17.** Il est remplacé par la feuille de route unique
> [`docs/roadmap/current/multi-platform-roadmap.md`](../current/multi-platform-roadmap.md). Conservé pour
> l'historique et les détails d'implémentation ; ne plus le mettre à jour.


> Document de travail. Base d'analyse : commit `2077a4a` de `main`
> (branche `arena/b46d7f11-xiangqi-forge`), état au 2026-11-17.
> Les références de fichiers et de lignes reflètent cette base ; vérifier avant d'appliquer.
>
> Ce plan concerne **uniquement l'application web** (Vite + React 18 + Tailwind CSS 4).
> Il complète `docs/old/mobile-native-architecture-and-testing.md`, qui traite d'une future
> application native Android/iOS et n'est pas un prérequis.
>
> Convention de statut : `⬜ Planifié` · `🔄 En cours` · `✅ Livré` (avec le commit/PR).

---

## Glossaire

- **Viewport** : zone d'affichage de la page. Sur mobile, le **viewport visuel** se réduit
  quand la barre d'URL ou le clavier virtuel apparaissent, contrairement au **viewport de
  mise en page** (`window.innerHeight`).
- **`vh` / `dvh` / `svh` / `lvh`** : unités de hauteur relatives au viewport. `100vh` ignore
  la barre d'URL mobile (page plus haute que l'écran) ; `100dvh` suit la hauteur dynamique
  (Safari ≥ 15.4, Chrome ≥ 108) ; `svh`/`lvh` correspondent aux états barre visible/masquée.
- **Safe areas (`env(safe-area-inset-*)`)** : marges réservées à l'encoche, au Dynamic
  Island et à la barre gestuelle iOS. Elles ne sont exposées que si la balise viewport
  contient `viewport-fit=cover`.
- **`pointer: coarse`** : média CSS vrai sur écran tactile (doigt), faux à la souris.
  Sert à agrandir les cibles tactiles sans alourdir l'interface desktop.
- **`touch-action`** : propriété CSS indiquant au navigateur quels gestes natifs
  (défilement, pincement, double-tap zoom) il doit laisser à la page. `touch-none` désactive
  tous les gestes sur l'élément, ce qui est nécessaire pour glisser une pièce.
- **Auto-zoom iOS** : Safari agrandit automatiquement la page quand un champ de formulaire
  dont la police est inférieure à 16 px reçoit le focus. C'est perçu comme un bug de mise en page.
- **COOP / COEP** : en-têtes `Cross-Origin-Opener-Policy` et
  `Cross-Origin-Embedder-Policy`, nécessaires pour activer `SharedArrayBuffer`, donc le
  moteur WASM multi-thread. Déjà servis par `public/_headers` et `vite.config.ts`.
- **SAB (`SharedArrayBuffer`)** : mémoire partagée entre le thread principal et le Worker du
  moteur ; indispensable au multi-thread WASM.
- **CLS / INP / LCP** : métriques Web Vitals (stabilité visuelle, réactivité, affichage du
  contenu principal) mesurées par Lighthouse et Chrome UX Report.
- **PWA** : application web installable (manifeste + icônes + mode `standalone`). Optionnel
  dans ce plan, mais les balises iOS associées sont peu coûteuses.

---

## 1. Objectif et périmètre

### 1.1 Objectif

Rendre l'application pleinement utilisable, sans régression desktop, sur :

| Cible | Version minimale | Remarque |
|---|---|---|
| Chrome Android | 2 dernières versions stables (≥ 120) | Chrome mobile = Chromium ; `dvh` et Pointer Events disponibles |
| Safari iOS / iPadOS | **16.4+** (plancher réel imposé par Tailwind CSS 4) | iPhone 8 et plus récents ; prévoir une dégradation lisible sur 15.8 |
| Safari macOS / Chrome desktop | versions courantes | non-régression uniquement |
| Tablettes | 768–1024 px | une seule colonne actuellement, à confirmer |

> Tailwind CSS 4 cible Safari 16.4+, Chrome 111+, Firefox 128+ (vérifier la matrice exacte
> de la version `4.3.5` épinglée dans `package.json`). En dessous, l'application n'est pas
> seulement « non responsive » : elle peut perdre ses styles. Ce plancher doit être assumé
> et documenté dans le README.

### 1.2 Formats à couvrir

- Portrait : 320×568 (iPhone SE 1re gén.), 360×640, 375×667 (SE 2/3), 390×844 (iPhone 14),
  393×852, 412×915, 430×932.
- Paysage : 568×320, 667×375, 844×390, 932×430.
- Tablette : 768×1024, 820×1180, 1024×768.
- Zoom navigateur 200 % (WCAG 1.4.4) et taille de police système agrandie.

### 1.3 Hors périmètre

- Application native, wrapper Capacitor/WebView (voir `docs/old/mobile-native-architecture-and-testing.md`).
- Refonte visuelle desktop, changement de charte graphique.
- Mode hors-ligne complet/PWA installable : traité en option (§F5).
- Accessibilité clavier complète du plateau : dépend du point 14 de
  `architecture-improvement-plans.md`, mais les correctifs tactiles ne doivent pas l'aggraver.

---

## 2. Synthèse et séquencement

| # | Chantier | Priorité | Effort | Risque | Dépend de | Statut |
|---|---|---|---|---|---|---|
| A | Socle viewport, thème, safe areas | 🔴 P0 | 0,5–1 j | faible | — | ⬜ |
| B | Hauteurs dynamiques, scroll, clavier | 🔴 P0 | 1–1,5 j | faible | A | ⬜ |
| C | Shell responsive et navigation mobile | 🔴 P0 | 1–1,5 j | moyen | A, B | ⬜ |
| D | Plateau et interaction tactile | 🔴 P0 | 2–3 j | **élevé** (E2E, géométrie) | C | ⬜ |
| E | Composants, barres d'outils et modales | 🟠 P1 | 2–3 j | moyen | B | ⬜ |
| F | Moteur WASM, audio et stockage sur mobile | 🟠 P1 | 1–2 j | moyen | — | ⬜ |
| G | Performance réseau/mobile | 🟡 P2 | 1–1,5 j | faible | E, F | ⬜ |
| H | Tests Playwright mobiles et CI | 🔴 P0 | 1,5–2 j | moyen (CI) | A (puis continu) | ⬜ |

**Séquence recommandée en 5 PR** (chacune avec tests verts et `AGENTS.md` mis à jour si une
règle change) :

1. **PR 1 — socle mesurable** : H (projets Playwright mobiles + spec de non-régression) + A + B.
   Objectif : disposer d'un filet avant de toucher au plateau.
2. **PR 2 — shell et navigation** : C + les primitives de modale de E1.
3. **PR 3 — plateau tactile** : D, avec mise à jour explicite des tests de géométrie et du
   Page Object E2E.
4. **PR 4 — composants et modales** : E2–E9.
5. **PR 5 — moteur, audio, performance** : F + G.

Total estimé : **10–15 jours-homme**, hors validation sur appareils réels (0,5–1 j).

---

## 3. Audit de l'existant

### 3.1 Ce qui fonctionne déjà (à préserver)

- **Aucune largeur de page fixe** : le shell utilise `min-h-screen` + `flex flex-col lg:flex-row`
  (`src/App.tsx` l. 213) et une grille `grid-cols-1 lg:grid-cols-12` (l. 271).
- **Drawer mobile opérationnel** : header mobile `lg:hidden` (l. 215), sidebar `fixed` +
  `-translate-x-full` + overlay (`src/modules/board-ui/Sidebar.tsx` l. 157–171), état persisté.
- **Plateau vectoriel fluide** : `viewBox` + `w-full h-full` et conteneur avec `aspectRatio`
  584/640 (`src/modules/board-ui/XiangqiBoard.tsx` l. 254, 278–284) : le plateau se met à
  l'échelle sans JS.
- **Interactions déjà Pointer Events** : `onPointerDown/Move/Up/Cancel`, seuil tactile 10 px,
  compensation du doigt, `touch-none`, `setPointerCapture` (`useBoardDrag.ts`).
- **Audio déverrouillé sur geste** : `audioService.ensureAudioContext()` appelé au
  `pointerdown` (conforme à la politique iOS), `webkitAudioContext` géré
  (`audio-service.ts` l. 91–128).
- **Stockage défensif** : tous les accès `localStorage` sont dans des `try/catch`
  (mode privé Safari), schémas Zod pour les réglages.
- **Fallback moteur** : timeout de 10 s et bascule sur l'évaluateur heuristique
  (`local-worker-provider.ts`), moteur HCE 1,6 Mo par défaut (`settings.ts` l. 209–220).
- **Modales scrollables** : `max-h-[90/92vh]` + `overflow-y-auto` sur la plupart.

### 3.2 Constats classés

Sévérité : 🔴 bloquant mobile · 🟠 majeur · 🟡 moyen · ⚪ mineur.

| ID | Sévérité | Constat | Preuve / fichier |
|---|---|---|---|
| F1 | 🔴 | **Cibles tactiles du plateau trop petites.** À 375 px, le plateau fait ~310 px de large ; une case ≈ 30 px et la zone cliquable (`r=26` en unités SVG) ≈ 28 px. En dessous du confort tactile (44 px), proche du minimum WCAG 2.5.8 (24 px). | `XiangqiBoard.tsx` l. 117–122, 349–366 |
| F2 | 🔴 | **Modales dimensionnées en `vh`** : sur iOS, `100vh` dépasse le viewport visible et le clavier réduit encore la zone. `PgnImportModal` cumule `max-h-[92vh]` et `min-h-[460px]` : sur un écran de 568 px de haut, le contenu est clippé par `overflow-hidden`. | `PgnImportModal.tsx` l. 184, 269, 370, 425, 591 ; `EngineSettingsModal.tsx` l. 230 ; `GameReviewModal.tsx` l. 143 ; `ThemeSelector.tsx` l. 195 ; `CustomDifficultyModal.tsx` l. 134 |
| F3 | 🔴 | **Auto-zoom iOS sur les champs** : la plupart des `input`/`select`/`textarea` sont en `text-xs` (12 px). Safari zoome à chaque focus, puis la page reste zoomée. | `PgnImportModal.tsx` (search, textarea), `SoloGamePanel.tsx` (select, inputs numériques), `EngineSettingsModal.tsx`, `CustomDifficultyModal.tsx` |
| F4 | 🟠 | **Aucune contrainte de hauteur du plateau** : en paysage (667×375), un plateau de 584×640 est plus haut que l'écran ; il faut défiler pour voir tout le plateau et ses compartiments. | `App.tsx` l. 299–313 ; `XiangqiBoard.tsx` l. 254 |
| F5 | 🟠 | **Safe areas absentes** : viewport sans `viewport-fit=cover`, header sticky et drawer collés sous l'encoche/la barre gestuelle. | `index.html` l. 10 ; `App.tsx` l. 215 ; `Sidebar.tsx` l. 164 |
| F6 | 🟠 | **Aides uniquement au survol** : infobulles du sidebar replié et descriptions de pièces capturées en `group-hover`/`title` ; inaccessibles au doigt (iOS n'affiche pas `title`). | `Sidebar.tsx` l. 334, 403, 444, 485, 526, 560 ; `CapturedPiecesCompartment.tsx` l. 325 |
| F7 | 🟠 | **Curseurs `input[type=range]` en `appearance-none` sans style de pouce** : sur Safari, `appearance: none` supprime le rendu natif et `accent-color` ne dessine pas le pouce ⇒ curseur potentiellement invisible. | `EngineSettingsModal.tsx` l. 555, 619, 701, 798 ; `src/index.css` (aucun `::-webkit-slider-thumb`) |
| F8 | 🟠 | **Pas de verrou de défilement derrière les modales** : le fond continue de défiler sur iOS ; aucun piège de focus. | tous les modales ; seuls des écouteurs `Escape` existent (`PgnImportModal.tsx` l. 70, `EngineSettingsModal.tsx` l. 171, `GameReviewModal.tsx`, etc.) |
| F9 | 🟠 | **En-tête PGN trop chargé à 320–390 px** : titre + badge + 2 onglets + fermeture sur une seule ligne `justify-between`, sans `flex-wrap`, avec `px-6`. | `PgnImportModal.tsx` l. 186–263 |
| F10 | 🟡 | **Barre d'évaluation verticale fixe** de 32 px + libellés, hauteur imposée `420/520 px` : consomme ~40 px de largeur utile au plateau sur téléphone. | `App.tsx` l. 303 ; `EvaluationBar.tsx` l. 53–70 |
| F11 | 🟡 | **Hauteur de page en `min-h-screen`/`100vh`** : provient du viewport de mise en page, d'où un décalage/scroll parasite quand la barre d'URL iOS se replie. | `index.html` l. 30 ; `App.tsx` l. 213 ; `Sidebar.tsx` l. 165 |
| F12 | 🟡 | **Moteur non adapté au mobile** : `threads: 2` par défaut et NNUE 12,9 Mo proposé sans détection de capacité mémoire ni de `crossOriginIsolated`. Risque de lenteur, voire de rechargement de page sur iOS (limite mémoire). | `settings.ts` l. 209–220 ; `local-worker-provider.ts` l. 214 ; `public/engine/engine-worker.js` |
| F13 | 🟡 | **Audio interrompu non repris** : iOS met l'`AudioContext` en état `interrupted` (non couvert par le type TS) ; aucun `visibilitychange` ne relance le contexte. | `audio-service.ts` l. 91–128 |
| F14 | 🟡 | **Pas de `theme-color`** : la barre d'état Chrome/Android ne suit pas le thème clair/sombre ; l'icône `apple-touch-icon` pointe une PNG 32 px. | `index.html` l. 5–9 |
| F15 | 🟡 | **Densité des contrôles** : barre d'outils et lecture en `h-8` (32 px), badges `py-0.5`, lignes d'historique ~28 px : sous 44 px au doigt. | `GameControls.tsx` l. 124–175, 275–420 ; `MoveHistoryTable.tsx` l. 166, 215–244 |
| F16 | ⚪ | **Callout iOS** : appui long sur une pièce peut déclencher le menu contextuel/la loupe système ; seul `select-none` est appliqué. | `XiangqiBoard.tsx` l. 284 |
| F17 | ⚪ | **Polices Google externes** : requêtes bloquantes sur réseau mobile, et à vérifier sous COEP (`require-corp`). Poids de `Noto Serif SC` non négligeable. | `index.html` l. 33–36 ; `public/_headers` |
| F18 | ⚪ | **`mousedown` pour fermer les popovers** : sur iOS, la détection de clic extérieur via `mousedown` est moins fiable qu'avec `pointerdown`. | `ThemeSelector.tsx` l. 74–112 ; `LanguageSelector.tsx` l. 95 |

---

## 4. Chantier A — Socle viewport, thème et safe areas

### A1. Balises `index.html`

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#f8fafc" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#020617" media="(prefers-color-scheme: dark)" />
<meta name="format-detection" content="telephone=no" />
<meta name="apple-mobile-web-app-title" content="Xiangqi Forge" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
```

Actions :

1. Ajouter `viewport-fit=cover` (indispensable pour `env(safe-area-inset-*)`).
2. **Ne pas** ajouter `maximum-scale=1` ni `user-scalable=no` : cela casserait le zoom
   (WCAG 1.4.4) et le zoom de secours iOS.
3. Ajouter deux `theme-color` (clair/sombre). Le script inline de thème existant peut aussi
   mettre à jour la balise `theme-color` lors du basculement manuel.
4. Générer une icône 180×180 (`public/apple-touch-icon.png`) à partir de
   `public/logo_circle.png`, et conserver `favicon.png` pour le reste.
5. Vérifier que le script inline de thème (l. 12–27) positionne bien `color-scheme` **avant**
   le premier rendu : c'est déjà le cas, à préserver.

### A2. Variables de safe area et unités modernes (`src/index.css`)

```css
:root {
  --safe-top: env(safe-area-inset-top, 0px);
  --safe-right: env(safe-area-inset-right, 0px);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
  --safe-left: env(safe-area-inset-left, 0px);
  /* Ratio intrinsèque du plateau : 584 / 640 */
  --board-aspect: 0.9125;
  /* En-tête + barre d'outils + deux compartiments + gouttières */
  --board-chrome: 11rem;
}

html {
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}

.app-shell {
  min-height: 100vh; /* repli */
  min-height: 100dvh;
}
```

- `-webkit-text-size-adjust: 100%` empêche iOS d'agrandir arbitrairement le texte en paysage.
- La double déclaration `100vh` puis `100dvh` est le repli recommandé (les navigateurs qui
  ignorent `dvh` conservent `vh`).

### A3. Application aux surfaces

- Header mobile (`App.tsx` l. 215) : `pt-[var(--safe-top)]` (ou `pt-[env(safe-area-inset-top)]`)
  et `px` augmenté de `--safe-left/right`.
- Drawer (`Sidebar.tsx` l. 164) : `pt-[var(--safe-top)] pb-[var(--safe-bottom)]` et largeur
  `w-[min(18rem,85vw)]`.
- Modales et popovers : `pb-[var(--safe-bottom)]`, et marges latérales tenant compte des
  safe areas en paysage (encoche à gauche/droite).

### A4. Critères d'acceptation

- [ ] Sur iPhone avec encoche/Dynamic Island, le header n'est jamais masqué ; le drawer
      laisse la barre gestuelle accessible.
- [ ] La barre d'état Android suit le thème clair/sombre.
- [ ] Aucun `user-scalable=no` dans le HTML.
- [ ] Le script de thème inline reste exécuté avant le rendu.

---

## 5. Chantier B — Hauteurs dynamiques, défilement et clavier

### B1. Remplacer les hauteurs de viewport statiques

| Fichier | Actuel | Cible |
|---|---|---|
| `index.html` l. 30 | `min-h-screen` sur `<body>` | `min-h-dvh` (ou `.app-shell`) |
| `App.tsx` l. 213 | `min-h-screen` | `min-h-dvh` |
| `Sidebar.tsx` l. 165 | `lg:h-screen lg:max-h-screen` | `lg:h-dvh lg:max-h-dvh` |
| `Sidebar.tsx` drawer | `top-0 bottom-0` | idem + paddings safe area |
| `CustomDifficultyModal.tsx` l. 134 | `max-h-[50vh]` | `max-h-[min(50dvh,20rem)]` |
| Toutes les modales | `max-h-[90vh]`, `max-h-[92vh]`, `max-h-[85vh]` | `…dvh` |

> Attention : `src/tests/sidebar.test.tsx` (l. 115–130) affirme la présence littérale de
> `lg:h-screen` et `lg:max-h-screen`. Le test doit être mis à jour **dans le même commit**
> (vers `lg:h-dvh`), sans affaiblir l'intention (sidebar épinglée et scrollable en interne).

### B2. Primitive de modale partagée

Créer `src/modules/board-ui/ModalShell.tsx` (composant interne, pas un UI kit — conforme à
`AGENTS.md`) et l'utiliser pour `PgnImportModal`, `EngineSettingsModal`, `LicenseModal`,
`GameOverModal`, `GameReviewModal`, `CustomDifficultyModal`, `InterruptGameModal` et
`ThemeSelector`.

Responsabilités :

```tsx
interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  labelledBy: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '3xl' | '5xl';
  /** true = feuille glissante depuis le bas sur mobile */
  mobileSheet?: boolean;
}
```

- `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `Escape`, clic sur le fond.
- `max-h-[92dvh]` + `flex flex-col` + zone de contenu `flex-1 min-h-0 overflow-y-auto`.
- `overscroll-behavior: contain` sur la zone scrollable (évite le scroll chaîné iOS).
- Verrou de défilement du body (voir B3).
- Piège de focus minimal : mémoriser l'élément actif, focaliser le premier contrôle
  pertinent **sans** ouvrir le clavier automatiquement (utiliser `preventScroll` et ne pas
  cibler un champ texte à l'ouverture).
- Fermeture : bouton 44×44 px, `aria-label` localisé.

```css
.modal-scroll {
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}
```

### B3. Verrou de défilement iOS

`overflow: hidden` sur `<body>` ne suffit pas sur Safari iOS. Implémenter un hook
`useBodyScrollLock(isOpen)` :

```ts
const scrollY = window.scrollY;
body.style.position = 'fixed';
body.style.top = `-${scrollY}px`;
body.style.left = '0';
body.style.right = '0';
body.style.width = '100%';
// restauration : window.scrollTo(0, scrollY)
```

Compter les ouvertures imbriquées (compteur module) pour ne pas restaurer trop tôt.

### B4. Clavier virtuel et `visualViewport`

```ts
const [keyboardInset, setKeyboardInset] = useState(0);
useEffect(() => {
  const vv = window.visualViewport;
  if (!vv) return;
  const update = () => {
    setKeyboardInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
  };
  update();
  vv.addEventListener('resize', update);
  vv.addEventListener('scroll', update);
  return () => {
    vv.removeEventListener('resize', update);
    vv.removeEventListener('scroll', update);
  };
}, []);
```

Appliquer `style={{ maxHeight: `calc(100dvh - ${keyboardInset}px)` }}` à la modale active.
Comportement attendu : le champ PGN et le bouton de validation restent visibles au-dessus du
clavier. Ne pas utiliser `scrollIntoView({ behavior: 'smooth' })` (saccadé sur iOS) ;
`block: 'nearest'` suffit.

### B5. Critères d'acceptation

- [ ] Plus aucun `vh` pour une hauteur de modale (grep `max-h-\[.*vh\]` vide).
- [ ] Sur iPhone, ouvrir le clavier dans la modale PGN ne masque ni le champ ni le bouton
      principal ; le fond ne bouge pas.
- [ ] La sidebar desktop reste épinglée et scrollable (test mis à jour, pas supprimé).
- [ ] Aucun saut de page à l'apparition/disparition de la barre d'URL (test manuel + vidéo).

---

## 6. Chantier C — Shell responsive et navigation

### C1. Header mobile

- Hauteur 56 px + safe area, `px-3` et `gap-2`.
- Badge de mode (`GAME_MODES[...].badgeLabel`) : `max-w-[7rem] truncate` et
  `title`/`aria-label` complet ; en dessous de 360 px, masquer le badge ou n'afficher que
  l'icône du mode.
- Le nom bilingue « Xiangqi Forge / 象棋分析器 » doit pouvoir se réduire : `truncate`, et
  conserver le nom latin comme priorité (masquer le sous-titre sous 360 px).
- Boutons header : 44×44 px au doigt (`pointer-coarse:w-11 pointer-coarse:h-11`).

### C2. Drawer et overlay

- Largeur `min(18rem, 85vw)` ; jamais plein écran (permet de voir qu'on peut fermer).
- Fermeture : bouton dédié, overlay (`pointerdown` plutôt que `mousedown`), `Escape`,
  sélection d'un mode.
- `overscroll-behavior: contain` sur le conteneur scrollable ; `pb-[var(--safe-bottom)]`.
- `aria-hidden`/`inert` sur le contenu principal quand le drawer est ouvert ; focus déplacé
  dans le drawer puis rendu au bouton hamburger.
- Le drawer est déjà `lg:hidden` via la translation, mais il reste dans le DOM : ajouter
  `aria-hidden={!mobileOpen}` et `inert` en mobile fermé pour éviter le focus hors écran.

### C3. Architecture de l'information sur mobile

Aujourd'hui, tout est empilé sous le plateau : barre d'outils, panneau solo, bannière moteur,
graphe, lecture, historique — soit plusieurs milliers de pixels de défilement. Deux options :

- **C3-a (recommandée, légère)** : plateau d'abord, puis panneaux repliables
  (`<details>` ou accordéons) pour « Analyse », « Historique », « Configuration ». Le
  plateau reste visible pendant la configuration d'une partie.
- **C3-b (plus lourde)** : barre d'onglets fixe en bas (`Plateau · Analyse · Coups · Réglages`)
  avec un seul panneau affiché à la fois. Meilleure ergonomie, mais restructuration d'`App.tsx`
  et des tests.

Décider en début de PR 2 ; ne pas mélanger avec le chantier D.

### C4. Tablette et paysage

- À partir de `md` (768 px), envisager deux colonnes (`md:grid-cols-12`) pour éviter une
  colonne unique de 700 px de large avec un plateau de 584 px centré.
- En paysage téléphone (`orientation: landscape` et `max-height: 600px`), passer en
  disposition « plateau à gauche / panneau scrollable à droite », header compact ou masqué.
  Le plateau peut alors utiliser toute la hauteur disponible (voir D1).

Exemple de structure :

```tsx
<main className="flex-1 w-full mx-auto p-2 sm:p-4 lg:p-6
                 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-start
                 landscape:max-lg:grid-cols-[minmax(0,auto)_minmax(18rem,1fr)]">
```

(La variante `landscape:` existe nativement dans Tailwind ; `max-lg` borne aux écrans
< 1024 px. Vérifier la syntaxe exacte supportée par la version épinglée.)

### C5. Débordement horizontal

- Ajouter un test E2E qui échoue si `documentElement.scrollWidth > clientWidth` aux largeurs
  320, 360, 375, 390, 430 et 844.
- **Ne pas** masquer un débordement avec `overflow-x: hidden` global : corriger les composants
  fautifs (voir §E) pour conserver le défilement interne voulu.

### C6. Critères d'acceptation

- [ ] Le menu s'ouvre et se ferme au doigt, sans double action, à 320 px.
- [ ] Le focus ne sort pas du drawer ouvert et revient au déclencheur.
- [ ] Aucun débordement horizontal à toutes les largeurs testées.
- [ ] En paysage, le plateau et ses compartiments tiennent dans la hauteur.

---

## 7. Chantier D — Plateau et interaction tactile

C'est le chantier le plus sensible : le plateau concentre ~100 `data-testid` consommés par
`e2e/pages/XiangqiPage.ts`, et plusieurs tests unitaires figent la géométrie SVG
(`board-coordinates.test.ts`, `board-drag-drop.test.ts` l. 224 qui attend `r="26"`).

### D1. Dimensionnement avec contrainte de hauteur

Le plateau est déjà fluide en largeur, mais sans limite en hauteur. Ajouter une classe
dédiée (plutôt qu'un style inline, pour la testabilité) :

```css
.board-frame {
  width: min(100%, 584px);
}

/* Paysage téléphone : la hauteur disponible devient la contrainte */
@media (orientation: landscape) and (max-height: 600px) {
  .board-frame {
    width: min(100%, 584px, calc((100dvh - var(--board-chrome)) * var(--board-aspect)));
  }
}
```

- `--board-chrome` doit être ajustée à la mise en page paysage retenue (header compact +
  barre d'outils + compartiments compacts) ; la mesurer au navigateur plutôt que la deviner.
- En portrait, la largeur reste la contrainte : la formule est sans effet.
- Alternative robuste si le CSS devient fragile : un hook `useBoardViewportSize()` basé sur
  `ResizeObserver` qui calcule la plus grande boîte 584:640 tenant dans le conteneur. Plus
  précis, mais ajoute du JS et un test happy-dom.
- **Ne pas modifier** `marginX`, `marginY`, `cellSize` : cela casserait les positions SVG
  attendues par les tests et l'E2E. La mise à l'échelle doit rester purement CSS.

### D2. Récupérer de la largeur utile sur téléphone

À 375 px, la largeur du plateau est réduite par :

- le padding de `main` (`p-3` = 12 px de chaque côté),
- le padding de la rangée plateau (`p-2` = 8 px),
- la barre d'évaluation verticale (32 px + libellés) et ses gouttières.

Actions :

1. `main` : `p-2 sm:p-4 lg:p-6` (gain 8 px).
2. Rangée plateau : `p-1 sm:p-4`, `gap-1.5 sm:gap-3` (gain ~10 px).
3. **Barre d'évaluation horizontale sous le plateau en mobile** (ou masquée au profit du
   score dans la bannière moteur). Ajouter une prop `orientation: 'vertical' | 'horizontal'`
   à `EvaluationBar` ; en horizontal, hauteur ~10 px et libellé compact. Gain ~40 px de
   largeur, soit une case ~4 px plus grande.
4. Compartiments de pièces capturées : conserver `min-h-[44px]`, autoriser le défilement
   horizontal des jetons (`overflow-x-auto no-scrollbar`) et tronquer les noms.

> Mesure de référence : à 375 px, plateau ≈ 310 px ⇒ case ≈ 30 px. Avec D2, plateau
> ≈ 350 px ⇒ case ≈ 34 px. C'est le maximum physique sans zoom ni loupe.

### D3. Cibles tactiles du plateau

Trois niveaux, à livrer dans cet ordre :

**D3-a — pavage complet des intersections (correctif minimal, faible risque).**

Les cercles interactifs ont `r=26` pour une demi-case de 28 : il reste des zones mortes.
Passer à `r={cellSize / 2}` (28) pour que chaque case soit entièrement couverte.

```tsx
<circle
  key={`click_${c}_${r}`}
  data-testid={`intersection-${c}-${r}`}
  cx={x} cy={y} r={cellSize / 2}
  fill="transparent"
  pointerEvents="all"
  className="cursor-pointer"
  {...handlersFor(c, r)}
/>
```

Mettre à jour `board-drag-drop.test.ts` (assertion `r="26"` → `r="28"`).

**D3-b — accroche au point le plus proche en périphérie.**

Les 68 unités de marge SVG ne sont pas cliquables. Ajouter quatre rectangles transparents
(frontière, rivière, bords) qui délèguent au point le plus proche, ou élargir le snapping de
`coordsToPos`. À faire seulement si les tests tactiles montrent des taps manqués aux bords.

**D3-c — surface unique + mapping au plus proche (option structurante).**

Remplacer les 90 cercles par un `<rect>` couvrant tout le plateau et calculer l'intersection
la plus proche avec un rayon d'accroche (0,9 case). C'est la solution la plus confortable,
mais elle change le DOM : il faut alors conserver les `data-testid` sous forme de marqueurs
non interactifs et adapter le Page Object E2E (clics par coordonnées ou `tap` sur le SVG).
À planifier séparément, avec un test de non-régression des 90 intersections.

> Cadrage honnête : sur un téléphone de 375 px, une cible de 44 px par intersection est
> impossible sans agrandir le plateau au-delà de l'écran ou ajouter une loupe. L'objectif
> réaliste est : ≥ 24 px (WCAG 2.5.8 AA) garanti, ~34 px visé, et un geste de glissement
> tolérant. Documenter cette exception dans le README si le seuil de 44 px n'est pas atteint.

### D4. Compensation du doigt proportionnelle à l'écran

Actuellement `touchOffsetY = 28` en **unités SVG** (`useBoardDrag.ts`), soit ~15 px CSS sur
un téléphone : le doigt masque encore la pièce. Convertir un décalage physique en unités SVG :

```ts
const rect = svgRef.current?.getBoundingClientRect();
const touchLiftSvg = interaction.pointerType === 'touch' && rect
  ? (44 / rect.width) * width // 44 px CSS au-dessus du doigt
  : 0;
```

Utiliser `touchLiftSvg` dans `handleBoardPointerMove` et `handleBoardPointerUp`.

### D5. Gestes et pièges iOS

- `touch-action: none` est déjà posé sur le SVG : conserver (sinon le glissement fait défiler
  la page), mais ne pas l'étendre à tout le body (le zoom pincé doit rester possible ailleurs).
- Ajouter sur le plateau :
  ```css
  .xiangqi-surface {
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
  ```
- Intercepter `contextmenu` sur le SVG (`e.preventDefault()`) pour éviter le menu d'appui long.
- Vérifier `setPointerCapture` sur Safari : déjà entouré de `try/catch`, conserver.
- Ignorer un second pointeur pendant un drag (le code ne suit qu'un `pointerId` : ajouter un
  test).
- Conserver `pointerType === 'touch' ? 10 : 5` comme seuil (bon compromis).

### D6. Retour visuel et loupe (option)

- Pendant un drag tactile, agrandir la pièce saisie (~1,2×) et afficher la cible magnétique
  (déjà présent) : vérifier la lisibilité sur petit écran.
- Loupe contextuelle (bulle au-dessus du doigt) : option P2, à valider par un test utilisateur.
  Elle résout à la fois la visibilité et la précision, sans changer la géométrie du plateau.

### D7. Compartiments, coordonnées et libellés

- Compartiments : `min-h-[44px]`, noms tronqués (`max-w-[100px]`), jetons 28 px → 32 px au
  doigt, défilement horizontal si nécessaire.
- Coordonnées : taille de police SVG constante (elles se réduisent avec le plateau) ;
  envisager de les masquer sous 360 px ou de les agrandir en unités SVG.
- Vérifier que les pièces restent lisibles à 30 px : `pieceRadius=24` sur 56 ⇒ 26 px de
  diamètre à l'écran. Prévoir un style « pièces compactes » si les tests visuels montrent
  une perte de lisibilité.

### D8. Critères d'acceptation

- [ ] Un tap sur chacune des 90 intersections sélectionne la bonne case, à 320 px et 390 px.
- [ ] Un glissement fonctionne avec le doigt, sans défilement de page, sur Chrome Android
      et Safari iOS.
- [ ] En paysage 844×390, plateau + compartiments visibles sans défilement vertical.
- [ ] Aucune régression desktop : les 90 intersections, les coordonnées et les animations
      existantes restent identiques (tests unitaires mis à jour de façon ciblée).
- [ ] Le Page Object E2E est mis à jour dans le même commit si un `data-testid` change.

---

## 8. Chantier E — Composants, barres d'outils et modales

### E1. Modale partagée

Voir §B2. Migration progressive : commencer par `GameOverModal` et `CustomDifficultyModal`
(les plus simples), puis PGN et réglages moteur. Aucun changement de `data-testid`.

### E2. Modale PGN (`PgnImportModal.tsx`)

1. En-tête : `flex-col items-stretch gap-2 sm:flex-row sm:items-center`, `px-3 sm:px-6`,
   titre `text-sm sm:text-lg truncate`, sous-titre `hidden sm:block`.
2. Onglets : `w-full sm:w-auto`, boutons `flex-1 sm:flex-none`, libellés tronqués.
3. Contenu : remplacer `min-h-[460px]` par `flex-1 min-h-0 md:min-h-[460px]`.
4. Vue base de données : sur mobile, empiler les deux panneaux avec une hauteur max par
   panneau (`max-h-[40dvh]`) au lieu de `h-full` dans un conteneur `overflow-hidden`.
5. Listes internes : `max-h-[500px]` → `max-h-[min(500px,45dvh)]` (ou `flex-1 min-h-0`).
6. Champs : `text-base sm:text-xs` (≥ 16 px sur mobile), `inputMode`, `autoCapitalize="off"`,
   `autoComplete="off"`, `spellCheck={false}` sur la zone PGN.
7. Pied de page : boutons `flex-col-reverse sm:flex-row`, cibles ≥ 44 px.

### E3. Réglages moteur (`EngineSettingsModal.tsx`)

1. `max-h-[92dvh]`, `overscroll-contain`, footer `flex-col-reverse sm:flex-row`.
2. **Curseurs** : ajouter la classe `slider` et les styles de piste/pouce dans `index.css`
   (Safari ne rend pas de pouce avec `appearance: none`). Hauteur de pouce 24 px, zone
   interactive ≥ 44 px via `padding-block`.
3. Champs numériques : `text-base sm:text-xs`, `inputMode="numeric"`.
4. Panneau avancé (`<details>`) : résumé `min-h-[44px]`, chevron inchangé.
5. Grille `grid-cols-4` des tailles de hash : passer à `grid-cols-2 xs:grid-cols-4` ou
   laisser le `flex-wrap` existant.
6. Vérifier que l'échelle d'Elo et les libellés longs (allemand/russe) ne débordent pas.

### E4. Sélecteur de thème (`ThemeSelector.tsx`)

1. `max-h-[85dvh]`, `inset-x-2 sm:inset-x-3 top-[calc(4rem+var(--safe-top))]`, `pb` safe area.
2. Contenu scrollable `flex-1 min-h-0 overflow-y-auto overscroll-contain` (actuellement le
   conteneur entier est `overflow-hidden`).
3. Cartes déjà en `grid-cols-1 sm:grid-cols-2` : conserver.
4. Fermeture extérieure au `pointerdown` (pas seulement `mousedown`).
5. Vérifier les aperçus miniatures (`ThemePreviewMini`) sur petit écran : hauteur minimale
   et pas de débordement.

### E5. Autres modales

- `GameOverModal`, `GameReviewModal`, `InterruptGameModal`, `LicenseModal`,
  `CustomDifficultyModal` : `max-h-[92dvh]`, boutons empilés sur mobile, texte `text-xs`
  lisible mais champs à 16 px.
- `GameReviewModal` : grilles `grid-cols-2` à conserver, mais autoriser le retour à la ligne
  des noms de joueurs (`break-words`).
- `LicenseModal` : liens et bouton de fermeture à 44 px.

### E6. Barres d'outils et lecture (`GameControls.tsx`)

- `h-8` → `h-9 sm:h-8` et `pointer-coarse:h-11` ; ou classe utilitaire
  `.touch-target { min-height: 44px; min-width: 44px; }` appliquée au doigt.
- Autoriser le retour à la ligne des libellés (`flex-wrap` déjà présent) et tronquer le nom
  de thème (`max-w-[150px]` déjà présent).
- Sélecteur de vitesse : `<select>` à 16 px, `min-h-[44px]`.
- Bouton lecture : 44×44 px, `aria-label` explicite.

### E7. Historique et graphe

- Lignes de l'historique : `py-1.5` → `py-2.5` au doigt (≥ 44 px), `break-words` sur les
  annotations.
- `MoveHistoryTable` : hauteur max en `dvh` (`max-h-[min(380px,50dvh)]`).
- `EvaluationGraph` : le scrubbing doit utiliser `onPointerDown/Move` avec capture, et
  `touch-action: none` **uniquement** sur le graphe ; un tap doit sélectionner le coup le
  plus proche. Vérifier la taille du `viewBox` (287 lignes, rendu SVG).
- `EngineBanner` : ligne de PV déjà en `overflow-x-auto` ; conserver et ajouter
  `overscroll-x-contain`.

### E8. Hover uniquement

- Sidebar repliée : les infobulles `group-hover` doivent aussi s'ouvrir au tap
  (`focus`/`click`), ou être remplacées par un popover (`collapsedPopoverMode` existe déjà).
- Jetons de pièces capturées : le `title` ne s'affiche pas sur iOS ; ajouter un bouton
  d'information (le composant a déjà une icône `Info`) ouvrant un panneau accessible.
- Tout élément interactif doit avoir un `aria-label` indépendant du survol.

### E9. Formulaires et clavier

- Règle globale dans `index.css` :

  ```css
  @media (pointer: coarse) {
    input, select, textarea { font-size: 16px; line-height: 1.35; }
  }
  ```

  (Variante Tailwind possible : `pointer-coarse:text-base` — vérifier la disponibilité de la
  variante dans la version de Tailwind épinglée, sinon définir
  `@custom-variant touch (@media (pointer: coarse));`.)
- `enterKeyHint="done"` sur les champs numériques, `inputMode="numeric"` sur minutes/secondes.
- Éviter l'ouverture automatique du clavier à l'ouverture d'une modale : ne pas focaliser un
  champ texte par défaut.

### E10. Critères d'acceptation

- [ ] Aucune modale ne dépasse l'écran, y compris clavier ouvert, à 320×568.
- [ ] Tous les boutons visibles font au moins 44×44 px au doigt (hors intersections du
      plateau, exception documentée).
- [ ] Les curseurs moteur sont visibles et manipulables sur Safari iOS.
- [ ] Les noms/annotations longs ne provoquent pas de débordement horizontal.
- [ ] Les aides au survol ont un équivalent tactile ou sont décoratives.

---

## 9. Chantier F — Safari/Chrome : médias, audio, moteur, stockage

### F1. Audio iOS

1. Traiter l'état `interrupted` (iOS) en plus de `suspended` :

   ```ts
   const state = this.audioCtx.state as AudioContextState | 'interrupted';
   if (state === 'suspended' || state === 'interrupted') void this.audioCtx.resume();
   ```

2. Ajouter un écouteur `visibilitychange` qui reprend le contexte au retour au premier plan,
   **uniquement** après une interaction utilisateur (sinon iOS refuse).
3. Vérifier le premier son après un tap sur le plateau, après verrouillage/déverrouillage de
   l'écran, et en mode silencieux (l'audio Web n'est pas coupé par l'interrupteur silencieux,
   mais le volume peut être bas).
4. Test unitaire : `audio-service` avec un faux `AudioContext` en état `interrupted`.

### F2. Moteur WASM sur mobile

1. **Détection de capacité** au démarrage du provider :

   ```ts
   const canUseThreads =
     self.crossOriginIsolated === true &&
     typeof SharedArrayBuffer !== 'undefined' &&
     (navigator.hardwareConcurrency ?? 1) > 1;
   const threads = canUseThreads ? Math.min(settings.threads, navigator.hardwareConcurrency ?? 1) : 1;
   ```

2. En l'absence de COI/SAB (Safari non isolé, WebView), forcer `threads: 1` et le signaler
   dans `EngineBanner` (nouvelle clé i18n, dans les 8 locales).
3. Sur mobile, privilégier **HCE** (1,6 Mo) et ne charger NNUE (12,9 Mo) que sur action
   explicite, avec un avertissement mémoire. `DEFAULT_ENGINE_SETTINGS` reste HCE.
4. Conserver le timeout de 10 s et le fallback heuristique ; ajouter un message lisible
   (« moteur indisponible sur cet appareil, évaluation simplifiée ») plutôt qu'un silence.
5. Tester sur iPhone réel : chargement du Worker, `SharedArrayBuffer`, mémoire, bascule en
   arrière-plan/retour. Playwright WebKit ne reproduit pas les limites mémoire d'iOS.
6. Vérifier que `public/_headers` (COOP/COEP) est bien appliqué par l'hébergeur Cloudflare ;
   sinon les threads tombent silencieusement à 1.
7. Ne pas lancer le moteur avant une action utilisateur sur mobile (économie de batterie et
   de données) : l'analyse à l'ouverture peut être différée.

### F3. Polices et COEP

- Vérifier en production que `fonts.googleapis.com`/`fonts.gstatic.com` ne sont pas bloqués
  par `Cross-Origin-Embedder-Policy: require-corp`. En cas de blocage, auto-héberger les
  polices (recoupe le point 8 de `architecture-improvement-plans.md`).
- Sur mobile, éviter de télécharger `Noto Serif SC` complet : la pile contient déjà
  `PingFang SC` (iOS) et `Microsoft YaHei`, et la plupart des appareils savent rendre les
  caractères chinois. Option : charger la police décorative uniquement au-delà d'un seuil
  de largeur ou après interaction.
- Ajouter `font-display: swap` (déjà via l'URL Google) et des métriques de repli pour limiter
  le CLS.

### F4. Stockage

- Les accès sont déjà protégés ; vérifier les cas suivants : navigation privée Safari
  (quota 0), mode « stockage saturé », suppression des données par iOS.
- Ne pas stocker de gros objets (parties PGN) dans `localStorage` : l'historique des parties
  est en mémoire (`game-records.ts`). À documenter.
- Le jour où un cache IndexedDB arrive (point 12 de l'architecture), prévoir le fallback
  quota et l'éviction iOS.

### F5. Balises PWA (optionnel, faible coût)

```html
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
```

À ne faire que si le mode `standalone` est réellement testé (safe areas, navigation, retour).
Sinon, s'en tenir aux balises de A1 (aucun risque).

### F6. Critères d'acceptation

- [ ] Sur Safari iOS, le premier son est audible après un tap ; le son revient après
      verrouillage/déverrouillage.
- [ ] Le moteur fonctionne (ou bascule proprement) sur iPhone et Android, sans écran figé.
- [ ] Aucune erreur console liée à COEP/SharedArrayBuffer sur les deux navigateurs.
- [ ] Le thème et la langue survivent à un rechargement en navigation privée.

---

## 10. Chantier G — Performance mobile

| Action | Gain attendu | Fichier |
|---|---|---|
| Polices non bloquantes/auto-hébergées, pas de Noto Serif SC complet sur mobile | LCP −300 à −800 ms | `index.html`, `src/index.css` |
| Charger le moteur à la demande (après interaction) | données/batterie | `useEngineAnalysis`, provider |
| Réduire les filtres SVG et `will-change` sur les pièces pendant les animations | fluidité, mémoire | `XiangqiBoard.tsx`, `PieceView.tsx`, `index.css` |
| `prefers-reduced-motion` : animations quasi instantanées | accessibilité + batterie | `index.css` |
| Réserver les hauteurs (plateau, compartiments, graphe) | CLS < 0,1 | déjà en partie fait |
| Éviter les `animate-in` décoratifs sur mobile | fluidité | modales |

Cibles mesurées (Lighthouse mobile, throttling « Slow 4G », Moto G Power ou équivalent) :

- Performance ≥ 85, Accessibilité ≥ 95, Best Practices ≥ 95.
- LCP < 2,5 s, CLS < 0,1, INP < 200 ms.
- Aucune tâche longue > 200 ms pendant une partie locale (hors calcul moteur, exécuté dans
  un Worker).

> Le moteur WASM est déjà isolé dans un Worker : vérifier qu'aucune analyse synchrone
> (parsing PGN, revue de partie) ne bloque le thread principal sur un téléphone.

---

## 11. Chantier H — Tests, CI et validation

### H1. Projets Playwright mobiles

Dans `playwright.config.ts`, ajouter deux projets :

```ts
{
  name: 'mobile-chrome',
  testIgnore: [/engine-analysis\.spec\.ts/],
  use: { ...devices['Pixel 7'] },
},
{
  name: 'mobile-safari',
  testIgnore: [/engine-analysis\.spec\.ts/],
  use: { ...devices['iPhone 14'] },
},
```

- Le moteur (`engine-analysis.spec.ts`) reste **desktop Chromium uniquement** : les
  assertions de timing et le multi-thread WASM sont trop fragiles sur émulation mobile.
- `devices['Pixel 7']` active `isMobile` et `hasTouch` ; `devices['iPhone 14']` utilise
  WebKit. Vérifier les noms exacts dans la version de Playwright épinglée.
- Dans `ci.yml`, ajouter une jambe `mobile` à la matrice E2E et installer WebKit :
  `bunx playwright install --with-deps chromium webkit`.
- Utiliser `bun run test:e2e:mobile` (nouveau script) pour lancer les deux projets mobiles
  en local.

### H2. Nouvelle spec `e2e/mobile-layout.spec.ts`

Assertions minimales :

```ts
test('aucun débordement horizontal', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('le plateau tient dans la hauteur en paysage', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const box = await page.getByTestId('xiangqi-board-svg').boundingBox();
  expect(box!.height).toBeLessThanOrEqual(390);
});
```

Autres scénarios :

- Ouverture/fermeture du drawer au tap, focus rendu au hamburger.
- Modale PGN : en-tête sur deux lignes à 360 px, champ et bouton visibles.
- **Déplacement au tap** : sélectionner une pièce puis une destination avec `tap()`
  (et non `click()`), vérifier l'historique.
- Glissement tactile : `page.touchscreen.tap` ne suffit pas pour un drag ; utiliser
  `page.mouse` avec `hasTouch` ou dispatch des événements `pointerdown/move/up` via
  `locator.dispatchEvent`, en documentant la limite.
- Rotation : `page.setViewportSize({ width: 390, height: 844 })` puis l'inverse.
- Thème sombre/clair : `colorScheme` dans le contexte Playwright.
- Locales longues : vérifier l'absence de débordement avec `locale: 'de-DE'` et `'ru-RU'`.

### H3. Captures de référence

- `toHaveScreenshot` aux formats 375×667, 390×844, 844×390, thème clair et sombre.
- `animations: 'disabled'`, `maxDiffPixelRatio: 0.01`.
- Masquer les zones dynamiques (évaluation moteur, horloges) via `mask`.
- Générer les baselines sous Linux (CI), les committer, et documenter la procédure
  `--update-snapshots`. Prévoir un test de garde pour éviter les captures géantes.

### H4. Tests Vitest à ajouter/mettre à jour

| Test | Contenu |
|---|---|
| `sidebar.test.tsx` | mise à jour `lg:h-screen` → `lg:h-dvh`, ajout safe area/drawer `inert` |
| `board-drag-drop.test.ts` | `r="26"` → `r="28"` (D3-a) |
| `board-drag-interaction.test.tsx` | drag tactile, compensation du doigt, second pointeur ignoré |
| `board-coordinates.test.ts` | **inchangé** (géométrie SVG conservée) |
| nouveau `modal-shell.test.tsx` | `role=dialog`, `aria-modal`, `max-h-[92dvh]`, verrou de scroll |
| nouveau `mobile-layout.test.tsx` | classes de conteneur, `pointer-coarse`, `text-base` sur les champs |
| `audio.test.ts` | état `interrupted`, reprise après visibilité |
| `engine-settings-modal.test.tsx` | classe `slider`, footer empilé, ordre des boutons |
| `engine-providers.test.ts` | détection COI/SAB, threads bornés |

Contraintes `AGENTS.md` : aucun test préexistant supprimé ou affaibli ; les nouveaux
`data-testid` restent stables ; les textes UI passent par `t()` (8 locales) ; les noms de
fichiers/tests suivent le vocabulaire du guide (`solo`, `lab`, `humanVsHumanLocal`).

### H5. Validation manuelle appareils réels

| Appareil | Navigateur | Points à vérifier |
|---|---|---|
| iPhone SE 2/3 (375×667) | Safari iOS 16/17/18 | tap + drag, clavier, modales, audio, moteur HCE |
| iPhone 14/15 (390/393×852) | Safari iOS 17/18 | encoche, barre gestuelle, paysage |
| Pixel 6a/7 (412×915) | Chrome Android | barre d'URL dynamique, retour arrière, moteur |
| iPad (820×1180) | Safari iPadOS | deux colonnes, modales, paysage |
| Desktop 1280×800 | Chrome/Safari | non-régression complète, captures |

Checklist sur chaque appareil :

- [ ] Aucun défilement horizontal.
- [ ] Tap sur chaque pièce et chaque destination légale.
- [ ] Glissement d'une pièce sans défilement parasite.
- [ ] Zoom 200 % : contenu lisible, pas de chevauchement bloquant.
- [ ] Rotation portrait ↔ paysage sans perte d'état.
- [ ] Clavier ouvert : champ visible, bouton principal atteignable.
- [ ] Thème clair/sombre + 4 locales (fr, en, de, ru) sans débordement.
- [ ] Son après tap, après verrouillage.
- [ ] Moteur : démarrage, bascule fallback, retour au premier plan.
- [ ] Aucune erreur console.

### H6. Définition de « terminé » (DoD)

- [ ] `bun run typecheck`, `bun run test`, `bun run build`, `bun run check:jsx-literals` verts.
- [ ] E2E desktop + mobile verts en CI ; aucune régression du projet moteur desktop.
- [ ] Aucun débordement horizontal aux largeurs 320/360/375/390/430/844.
- [ ] Modales utilisables clavier ouvert sur iPhone SE.
- [ ] Cibles tactiles ≥ 44 px partout, sauf intersections du plateau (exception documentée,
      ≥ 24 px garanti).
- [ ] Captures de référence validées en clair et sombre, portrait et paysage.
- [ ] `README.md` et `AGENTS.md` mis à jour (matrice navigateurs, commandes mobiles,
      éventuelle exception tactile).
- [ ] Aucun changement de comportement desktop non voulu.

---

## 12. Risques et parades

| Risque | Impact | Parade |
|---|---|---|
| Le chantier D casse la géométrie SVG et ~100 testids | Élevé | Livrer D3-a seul d'abord ; ne pas toucher `marginX/marginY/cellSize` ; test de parité des 90 intersections ; Page Object mis à jour dans le même commit |
| Playwright WebKit ne reproduit pas Safari iOS (mémoire, clavier, audio) | Moyen | Conserver une passe manuelle sur appareils réels à chaque PR ; documenter les limites |
| Les captures de référence sont instables (polices, moteur) | Moyen | Masques, seuil 1 %, baselines Linux CI, désactiver les animations |
| `dvh` non supporté sur une version cible basse | Faible | Double déclaration `vh` puis `dvh` ; plancher Safari 16.4 assumé |
| COEP bloque les polices Google en production | Moyen | Vérifier via l'onglet réseau ; auto-héberger les polices (point 8) |
| Le moteur NNUE provoque un rechargement iOS | Moyen | HCE par défaut, chargement NNUE explicite, threads bornés, fallback |
| Migration des modales vers `ModalShell` casse des tests | Moyen | Migration modale par modale, tests conservés, aucun `data-testid` renommé |
| Le mode paysage « deux colonnes » complexifie `App.tsx` | Moyen | Option C3-a d'abord (empilement + accordéons), paysage en PR séparée |

---

## 13. Décisions à prendre avant de coder

1. **Version minimale iOS** : 16.4 (recommandé, aligné Tailwind 4) ou 17+ ?
2. **Architecture mobile** : accordéons (C3-a, faible risque) ou onglets fixes (C3-b) ?
3. **Barre d'évaluation** : horizontale compacte en mobile, ou masquée au profit du score
   dans `EngineBanner` ?
4. **Plateau tactile** : s'arrêter à D3-a (pavage complet, risque faible) ou planifier D3-c
   (surface unique + Page Object) ?
5. **Polices** : conserver Google Fonts ou auto-héberger (impacte le point 8 de
   l'architecture et le CSP) ?
6. **PWA installable** : dans ce plan ou dans un chantier séparé ?

Ces décisions doivent être tranchées au début de la PR 1 et consignées dans ce document
(statuts et notes de livraison).

---

## 14. Annexes

### 14.1 Fichiers probablement touchés

- `index.html`, `src/index.css`, `src/App.tsx`
- `src/modules/board-ui/XiangqiBoard.tsx`, `useBoardDrag.ts`, `EvaluationBar.tsx`,
  `CapturedPiecesCompartment.tsx`, `GameControls.tsx`, `MoveHistoryTable.tsx`,
  `EvaluationGraph.tsx`, `Sidebar.tsx`, `ThemeSelector.tsx`, `LanguageSelector.tsx`,
  `PgnImportModal.tsx`, `EngineSettingsModal.tsx`, `LicenseModal.tsx`,
  `src/modules/board-ui/ModalShell.tsx` (nouveau)
- `src/modules/solo-game/*Modal.tsx`, `src/modules/game-review/GameReviewModal.tsx`,
  `src/modules/game-mode/InterruptGameModal.tsx`, `src/modules/time-control/TimeControlPanel.tsx`
- `src/modules/engine/providers/local-worker-provider.ts`, `settings.ts`,
  `src/modules/audio/audio-service.ts`
- `playwright.config.ts`, `e2e/pages/XiangqiPage.ts`, `e2e/mobile-layout.spec.ts` (nouveau),
  `.github/workflows/ci.yml`
- `src/tests/sidebar.test.tsx`, `board-drag-drop.test.ts`, `board-drag-interaction.test.tsx`,
  `audio.test.ts`, `engine-providers.test.ts`, `engine-settings-modal.test.tsx`,
  `modal-shell.test.tsx` (nouveau), `mobile-layout.test.tsx` (nouveau)
- `README.md`, `AGENTS.md`, ce document

### 14.2 Commandes utiles

```bash
# Développement accessible depuis un téléphone du réseau local
bun run dev -- --host 0.0.0.0

# Vérifications
bun run typecheck
bun run test
bun run check:jsx-literals

# E2E desktop
bun run test:e2e

# E2E mobile (à ajouter)
bun run test:e2e:mobile

# Baselines de captures (Linux/CI uniquement)
bun run test:e2e:mobile -- --update-snapshots
```

> Sur téléphone réel, vérifier que le serveur Vite conserve les en-têtes COOP/COEP
> (`vite.config.ts`, `server.headers`) : sans eux, le moteur passe en mono-thread.

### 14.3 Références externes

- WCAG 2.2 — 1.4.4 (redimensionnement du texte), 2.5.8 (taille de cible minimale).
- MDN — `env()`, `dvh`, `touch-action`, Pointer Events, `visualViewport`.
- WebKit — politiques de lecture audio et `AudioContext` sur iOS.
- Tailwind CSS 4 — matrice de navigateurs et variantes `pointer-coarse`.
- Playwright — émulation d'appareils (`devices`), WebKit et limites connues.
