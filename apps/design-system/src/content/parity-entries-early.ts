/**
 * Parity catalog entries for §6.4 and component sheets §6.6–§6.19.
 *
 * @remarks
 * Extracted from `parity-registry.ts` (issue #347, lot 11); entries keep
 * their exact order, `PARITY_REGISTRY` concatenates both halves.
 *
 * @packageDocumentation
 */
import type { ParityEntry } from './parity-registry';

/** §6.4–§6.19 entries, in registry order. */
export const PARITY_ENTRIES_EARLY: readonly ParityEntry[] = [
  {
    id: 'echiquier',
    section: '6.4',
    title: 'Échiquier et calques',
    status: 'target',
    appFiles: ['src/modules/board-ui/XiangqiBoard.tsx', 'src/modules/board-ui/BoardHighlights.tsx'],
    sharedPackage: '@xiangqi-forge/core',
    divergences: [
      'L’UI et les calques du démonstrateur cible (pièce fantôme, trajet bicolore, étincelles de capture, flèches Multi-PV 1/2/3, contour de lisibilité) ne sont pas encore intégrés dans XiangqiBoard.tsx / BoardHighlights.tsx.',
      'Dans le laboratoire de plateau de la charte (board-lab-svg-helpers.tsx et BoardLabLayers.tsx), les pièces et la rivière utilisent encore des polices figées (serif / Outfit, sans-serif) au lieu de pieceTheme.fontFamily (Cinzel, Inter) et de --font-chinese (Noto Serif SC) comme dans l’application (PieceArtwork.tsx).',
    ],
  },
  {
    id: 'comp-bouton',
    section: '6.6',
    title: 'Bouton (principal, secondaire, discret, icône)',
    status: 'partial',
    appFiles: ['packages/ui/src/Button.tsx', 'packages/ui/src/IconButton.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'Button (primary, secondary, discreet) est aligné via .ui-btn-* ; IconButton utilise encore des classes slate/amber héritées de l’app actuelle.',
      'La fiche rend une démonstration locale de la cible graphique plutôt que de monter directement la primitive @xiangqi-forge/ui (comp-segmente et comp-joueur montent directement le composant réel).',
    ],
  },
  {
    id: 'comp-carte',
    section: '6.7',
    title: "Carte d'action et sélecteur de thème",
    status: 'target',
    appFiles: ['src/modules/app-shell/HomeScreen.tsx', 'src/modules/board-ui/ThemeSelector.tsx'],
    divergences: [
      'La carte d’action sombre dégradée cible est validée sur l’accueil ; le sélecteur de thème de l’application conserve une présentation distincte de la grille cible.',
    ],
  },
  {
    id: 'comp-panneau',
    section: '6.8',
    title: 'Panneau de contenu',
    status: 'target',
    appFiles: ['src/modules/app-shell/HomeScreen.tsx'],
    divergences: [
      'Les panneaux de contenu dégradés sombres de la cible ne sont pas encore déployés hors de l’écran d’accueil.',
    ],
  },
  {
    id: 'comp-champ',
    section: '6.9',
    title: 'Champ de saisie',
    status: 'partial',
    appFiles: [
      'packages/ui/src/Field.tsx',
      'packages/ui/src/Input.tsx',
      'packages/ui/src/Textarea.tsx',
    ],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'Les variantes recherche avec effacement rapide et lecture seule annotée restent des propositions cibles.',
      'La fiche rend une démonstration locale de la cible graphique plutôt que de monter directement Field/Input/Textarea depuis @xiangqi-forge/ui (comp-segmente et comp-joueur montent directement le composant réel).',
    ],
  },
  {
    id: 'comp-liste',
    section: '6.10',
    title: 'Liste déroulante',
    status: 'partial',
    appFiles: ['packages/ui/src/Select.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'Select existe dans @xiangqi-forge/ui mais trois sélecteurs applicatifs restent à migrer (SetupCadencePicker, SimulationSetupFields, ResponsePaceSelect), plus le sélecteur de vitesse de PlaybackControls.tsx, qui reste un <select> natif ; la fiche conserve la démonstration CharterDropdown pour le contrat CSS/E2E de la charte.',
    ],
  },
  {
    id: 'comp-segmente',
    section: '6.11',
    title: 'Sélecteur segmenté / groupe radio',
    status: 'aligned',
    appFiles: [
      'packages/ui/src/SegmentedControl.tsx',
      'packages/ui/src/segmented-control-behavior.ts',
    ],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [],
  },
  {
    id: 'comp-interrupteur',
    section: '6.12',
    title: 'Interrupteur (role="switch")',
    status: 'partial',
    appFiles: ['packages/ui/src/Switch.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'Switch partagé en palette slate/red existante ; la palette chaude cible reste à appliquer lors de la refonte.',
      'La fiche rend une démonstration locale de la cible graphique plutôt que de monter directement Switch depuis @xiangqi-forge/ui (comp-segmente et comp-joueur montent directement le composant réel).',
    ],
  },
  {
    id: 'comp-curseur',
    section: '6.13',
    title: 'Curseur de réglage (input[type="range"])',
    status: 'target',
    appFiles: [
      'src/modules/board-ui/EngineAdvancedSettings.tsx',
      'src/modules/solo-game/CustomDifficultyModal.tsx',
    ],
    divergences: [
      'Aucune primitive Slider partagée ; les curseurs actuels restent stylés localement.',
    ],
  },
  {
    id: 'comp-accordeon',
    section: '6.14',
    title: 'Accordéon / bloc dépliable',
    status: 'target',
    appFiles: ['src/modules/board-ui/EngineAdvancedSettings.tsx'],
    divergences: ['Pas encore extrait dans @xiangqi-forge/ui.'],
  },
  {
    id: 'comp-progression',
    section: '6.15',
    title: 'Barre de progression et état de chargement',
    status: 'target',
    appFiles: ['src/modules/app-shell/ScreenFallback.tsx'],
    divergences: [
      'La barre déterminée / indéterminée cible et le chargeur plein écran enrichi ne sont pas encore implémentés.',
    ],
  },
  {
    id: 'comp-dialogue',
    section: '6.16',
    title: 'Fenêtre de dialogue et feuille mobile (ModalShell)',
    status: 'partial',
    appFiles: ['packages/ui/src/ModalShell.tsx', 'packages/ui/src/BottomSheetDialog.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'ModalShell existe dans @xiangqi-forge/ui ; la fiche conserve un <dialog> natif local pour préserver le contrat DOM/CSS cible (#demo-component-dialog) de la charte.',
    ],
  },
  {
    id: 'comp-checkbox',
    section: '6.17',
    title: 'Case à cocher',
    status: 'target',
    appFiles: ['src/modules/app-shell/PgnDatabaseBrowser.tsx'],
    divergences: [
      'Les variantes courte et carte de filtre cibles n’ont pas encore de primitive partagée.',
    ],
  },
  {
    id: 'comp-onglets',
    section: '6.18',
    title: 'Onglets (role="tablist")',
    status: 'target',
    appFiles: ['src/modules/board-ui/ThemeSelector.tsx'],
    divergences: ['Pas encore extrait dans @xiangqi-forge/ui.'],
  },
  {
    id: 'comp-alerte',
    section: '6.19',
    title: "Bandeau d'alerte et notification temporaire (toast)",
    status: 'partial',
    appFiles: ['packages/ui/src/Alert.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'La notification temporaire (toast) est une cible non implémentée dans l’application.',
      'La fiche rend une démonstration locale de la cible graphique plutôt que de monter directement Alert depuis @xiangqi-forge/ui (comp-segmente et comp-joueur montent directement le composant réel).',
    ],
  },
];
