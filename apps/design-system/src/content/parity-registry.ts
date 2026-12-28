/**
 * Single source of truth tracking alignment between the target design system
 * (future redesign reference) and the current application implementation.
 *
 * @remarks
 * Per `ADR-030`, target visuals are never downgraded to match older
 * application screens. Each entry explicitly classifies whether it is:
 * - `'aligned'`: 1:1 shared reuse from `@xiangqi-forge/*`.
 * - `'partial'`: shared primitive reused with documented visual/API gaps.
 * - `'target'`: target redesign spec preserved under `apps/design-system/src/targets/`.
 *
 * @packageDocumentation
 */

/** Three-tier sharing classification between charter target and current app. */
export type ParityStatus = 'aligned' | 'partial' | 'target';

/** One tracked design-system entry and its corresponding application files. */
export interface ParityEntry {
  /** HTML anchor matching the charter section or component sheet (`#comp-*`, `#echiquier`). */
  readonly id: string;
  /** Numbered section identifier (e.g. `6.4`, `6.5.1`). */
  readonly section: string;
  /** French display title shown in the charter and governance table. */
  readonly title: string;
  /** Current sharing status between the charter and the game application. */
  readonly status: ParityStatus;
  /** Repository-relative paths of the corresponding app/package files. */
  readonly appFiles: readonly string[];
  /** Shared workspace package when reused directly by both apps. */
  readonly sharedPackage?: string;
  /** Explicit divergences kept open for the future app redesign. */
  readonly divergences: readonly string[];
}

/**
 * Complete parity catalog for §6.4 (`#echiquier`) and component sheets §6.5.1–§6.5.26.
 * Every path in `appFiles` is verified to exist on disk by unit tests.
 */
export const PARITY_REGISTRY: readonly ParityEntry[] = [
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
    section: '6.5.1',
    title: 'Bouton (principal, secondaire, discret, icône)',
    status: 'partial',
    appFiles: ['packages/ui/src/Button.tsx', 'packages/ui/src/IconButton.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'Button (primary, secondary, discreet) est aligné via .ui-btn-* ; IconButton utilise encore des classes slate/amber héritées de l’app actuelle.',
      'La fiche §6.5 rend une démonstration locale de la cible graphique plutôt que de monter directement la primitive @xiangqi-forge/ui (seule comp-segmente monte SegmentedControl directement).',
    ],
  },
  {
    id: 'comp-carte',
    section: '6.5.2',
    title: "Carte d'action et sélecteur de thème",
    status: 'target',
    appFiles: ['src/modules/app-shell/HomeScreen.tsx', 'src/modules/board-ui/ThemeSelector.tsx'],
    divergences: [
      'La carte d’action sombre dégradée cible est validée sur l’accueil ; le sélecteur de thème de l’application conserve une présentation distincte de la grille cible.',
    ],
  },
  {
    id: 'comp-panneau',
    section: '6.5.3',
    title: 'Panneau de contenu',
    status: 'target',
    appFiles: ['src/modules/app-shell/HomeScreen.tsx'],
    divergences: [
      'Les panneaux de contenu dégradés sombres de la cible ne sont pas encore déployés hors de l’écran d’accueil.',
    ],
  },
  {
    id: 'comp-champ',
    section: '6.5.4',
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
      'La fiche §6.5 rend une démonstration locale de la cible graphique plutôt que de monter directement Field/Input/Textarea depuis @xiangqi-forge/ui (seule comp-segmente monte SegmentedControl directement).',
    ],
  },
  {
    id: 'comp-liste',
    section: '6.5.5',
    title: 'Liste déroulante',
    status: 'partial',
    appFiles: ['packages/ui/src/Select.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'Select existe dans @xiangqi-forge/ui mais quatre sélecteurs applicatifs restent à migrer (SetupCadencePicker, SimulationSetupFields, ResponsePaceSelect, GameControls) ; la fiche conserve la démonstration CharterDropdown pour le contrat CSS/E2E de la charte.',
    ],
  },
  {
    id: 'comp-segmente',
    section: '6.5.6',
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
    section: '6.5.7',
    title: 'Interrupteur (role="switch")',
    status: 'partial',
    appFiles: ['packages/ui/src/Switch.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'Switch partagé en palette slate/red existante ; la palette chaude cible reste à appliquer lors de la refonte.',
      'La fiche §6.5 rend une démonstration locale de la cible graphique plutôt que de monter directement Switch depuis @xiangqi-forge/ui (seule comp-segmente monte SegmentedControl directement).',
    ],
  },
  {
    id: 'comp-curseur',
    section: '6.5.8',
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
    section: '6.5.9',
    title: 'Accordéon / bloc dépliable',
    status: 'target',
    appFiles: ['src/modules/board-ui/EngineAdvancedSettings.tsx'],
    divergences: ['Pas encore extrait dans @xiangqi-forge/ui.'],
  },
  {
    id: 'comp-progression',
    section: '6.5.10',
    title: 'Barre de progression et état de chargement',
    status: 'target',
    appFiles: ['src/modules/app-shell/ScreenFallback.tsx'],
    divergences: [
      'La barre déterminée / indéterminée cible et le chargeur plein écran enrichi ne sont pas encore implémentés.',
    ],
  },
  {
    id: 'comp-dialogue',
    section: '6.5.11',
    title: 'Fenêtre de dialogue et feuille mobile (ModalShell)',
    status: 'partial',
    appFiles: ['packages/ui/src/ModalShell.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'ModalShell existe dans @xiangqi-forge/ui ; la fiche conserve un <dialog> natif local pour préserver le contrat DOM/CSS cible (#demo-component-dialog) de la charte.',
    ],
  },
  {
    id: 'comp-checkbox',
    section: '6.5.12',
    title: 'Case à cocher',
    status: 'target',
    appFiles: ['src/modules/app-shell/PgnDatabaseBrowser.tsx'],
    divergences: [
      'Les variantes courte et carte de filtre cibles n’ont pas encore de primitive partagée.',
    ],
  },
  {
    id: 'comp-onglets',
    section: '6.5.13',
    title: 'Onglets (role="tablist")',
    status: 'target',
    appFiles: ['src/modules/board-ui/ThemeSelector.tsx'],
    divergences: ['Pas encore extrait dans @xiangqi-forge/ui.'],
  },
  {
    id: 'comp-alerte',
    section: '6.5.14',
    title: "Bandeau d'alerte et notification temporaire (toast)",
    status: 'partial',
    appFiles: ['packages/ui/src/Alert.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'La notification temporaire (toast) est une cible non implémentée dans l’application.',
      'La fiche §6.5 rend une démonstration locale de la cible graphique plutôt que de monter directement Alert depuis @xiangqi-forge/ui (seule comp-segmente monte SegmentedControl directement).',
    ],
  },
  {
    id: 'comp-badge',
    section: '6.5.15',
    title: 'Badge de statut et puce de filtre',
    status: 'partial',
    appFiles: ['packages/ui/src/Badge.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'La puce de filtre cliquable (aria-pressed) n’est pas encore portée par Badge.',
      'La fiche §6.5 rend une démonstration locale de la cible graphique plutôt que de monter directement Badge depuis @xiangqi-forge/ui (seule comp-segmente monte SegmentedControl directement).',
    ],
  },
  {
    id: 'comp-infobulle',
    section: '6.5.16',
    title: 'Infobulle (tooltip)',
    status: 'partial',
    appFiles: ['packages/ui/src/Tooltip.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'Tooltip existe dans @xiangqi-forge/ui (palette slate) ; la fiche conserve un rendu cible local (#demo-component-tooltip) avec fermeture Échap pour le contrat visuel/E2E de la charte.',
    ],
  },
  {
    id: 'comp-vide',
    section: '6.5.17',
    title: 'État vide',
    status: 'target',
    appFiles: ['src/modules/app-shell/PgnDatabaseBrowser.tsx'],
    divergences: ['Aucune primitive EmptyState partagée ; rendu cible autonome.'],
  },
  {
    id: 'comp-pagination',
    section: '6.5.18',
    title: 'Pagination et chargement progressif',
    status: 'target',
    appFiles: ['src/modules/app-shell/PgnDatabaseBrowser.tsx'],
    divergences: ['Contrôles de pagination cibles non encore présents dans l’application.'],
  },
  {
    id: 'comp-tableau',
    section: '6.5.19',
    title: 'Tableau et liste de lignes',
    status: 'target',
    appFiles: ['src/modules/board-ui/MoveHistoryTable.tsx'],
    divergences: [
      'Écart de géométrie, sémantique ARIA et mise en valeur du coup actif documenté dans la fiche.',
    ],
  },
  {
    id: 'comp-barre-outils',
    section: '6.5.20',
    title: "Barre d'outils d'icônes",
    status: 'target',
    appFiles: [
      'src/modules/board-ui/GameControls.tsx',
      'src/modules/board-ui/MobileBoardActionBar.tsx',
    ],
    divergences: [
      'Sémantique toolbar, infobulles et homogénéité des états cibles non alignées sur l’app actuelle.',
    ],
  },
  {
    id: 'comp-bandeau',
    section: '6.5.21',
    title: "Bandeau d'état persistant (moteur d'analyse)",
    status: 'target',
    appFiles: ['src/modules/board-ui/EngineBanner.tsx'],
    divergences: [
      'États loading/analyzing/offline/error/ready enrichis dans la cible, non encore refondus dans EngineBanner.tsx.',
    ],
  },
  {
    id: 'comp-depot',
    section: '6.5.22',
    title: 'Zone de dépôt de fichier (import PGN)',
    status: 'target',
    appFiles: ['src/modules/board-ui/PgnImportTab.tsx'],
    divergences: [
      'États de glissement valide/invalide, taille max et annonce aria-live enrichis dans la cible.',
    ],
  },
  {
    id: 'comp-navigation',
    section: '6.5.23',
    title: 'Élément de navigation (barre latérale et tiroir)',
    status: 'target',
    appFiles: ['src/modules/app-shell/Sidebar.tsx'],
    divergences: [
      'Marqueur aria-current="page" et état replié avec infobulles clavier cibles à aligner.',
    ],
  },
  {
    id: 'comp-feuille-mobile',
    section: '6.5.24',
    title: 'Feuille mobile à onglets (MobileBoardSheet)',
    status: 'target',
    appFiles: ['src/modules/app-shell/MobileBoardSheet.tsx'],
    divergences: [
      'Hauteur 78dvh et neutralisation documentée des raccourcis plateau en cours de convergence.',
    ],
  },
  {
    id: 'comp-evaluation',
    section: '6.5.25',
    title: "Visualisations d'évaluation",
    status: 'target',
    appFiles: [
      'src/modules/board-ui/EvaluationBar.tsx',
      'src/modules/board-ui/CompactEvalStrip.tsx',
      'src/modules/board-ui/EvaluationGraph.tsx',
    ],
    divergences: [
      'Rendus cible (barre, bande compacte, courbe) alignés sur la palette chaude de la refonte.',
    ],
  },
  {
    id: 'comp-joueur',
    section: '6.5.26',
    title: 'Compartiment joueur (identité, horloge, captures)',
    status: 'target',
    appFiles: [
      'src/modules/board-ui/PlayerCompartment.tsx',
      'src/modules/board-ui/XiangqiBoard.tsx',
      'src/modules/board-ui/useBoardViewport.ts',
      'src/modules/engine/opponent-engine.ts',
      'packages/core/src/game-mode/player-display.ts',
    ],
    divergences: [
      'La démonstration cible couvre les états du badge « réflexion », le badge moteur de ligne 2 à droite et leur verrouillage fallback (rouge persistant entre les tours et pendant les tentatives de redémarrage du worker, retour au vert à la poignée de main réussie) ; le badge moteur est masqué en humanVsBot, où réflexion/horloge portent déjà la couleur. Le gabarit deux lignes est unique à toutes les largeurs (56 px mobile, 66 px desktop) ; en paysage à hauteur limitée (max-height 900 px), les compartiments passent en colonne à droite du plateau ; sur téléphone paysage, cette colonne accueille aussi le rail d’actions et la bande d’évaluation compacte.',
    ],
  },
];

/**
 * Returns the parity status registered for `id` (`#comp-*`, `#echiquier`).
 *
 * @remarks
 * This registry is the single source of truth: component sheets derive their badge from
 * here instead of repeating a hard-coded `parity` prop that can drift from the governance
 * table. An unknown `id` is a programming error, so this throws rather than guessing.
 */
export function parityStatusForId(id: string): ParityStatus {
  const entry = PARITY_REGISTRY.find((candidate) => candidate.id === id);
  if (!entry) {
    throw new Error(`Unknown parity registry entry: ${id}`);
  }
  return entry.status;
}
