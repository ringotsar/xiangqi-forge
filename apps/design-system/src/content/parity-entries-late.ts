/**
 * Parity catalog entries for component sheets §6.20–§6.31.
 *
 * @remarks
 * Extracted from `parity-registry.ts` (issue #347, lot 11); entries keep
 * their exact order, `PARITY_REGISTRY` concatenates both halves.
 *
 * @packageDocumentation
 */
import type { ParityEntry } from './parity-registry';

/** §6.20–§6.31 entries, in registry order. */
export const PARITY_ENTRIES_LATE: readonly ParityEntry[] = [
  {
    id: 'comp-badge',
    section: '6.20',
    title: 'Badge de statut et puce de filtre',
    status: 'partial',
    appFiles: ['packages/ui/src/Badge.tsx'],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [
      'La puce de filtre cliquable (aria-pressed) n’est pas encore portée par Badge.',
      'La fiche rend une démonstration locale de la cible graphique plutôt que de monter directement Badge depuis @xiangqi-forge/ui (comp-segmente et comp-joueur montent directement le composant réel).',
    ],
  },
  {
    id: 'comp-infobulle',
    section: '6.21',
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
    section: '6.22',
    title: 'État vide',
    status: 'target',
    appFiles: ['src/modules/app-shell/PgnDatabaseBrowser.tsx'],
    divergences: ['Aucune primitive EmptyState partagée ; rendu cible autonome.'],
  },
  {
    id: 'comp-pagination',
    section: '6.23',
    title: 'Pagination et chargement progressif',
    status: 'target',
    appFiles: ['src/modules/app-shell/PgnDatabaseBrowser.tsx'],
    divergences: ['Contrôles de pagination cibles non encore présents dans l’application.'],
  },
  {
    id: 'comp-tableau',
    section: '6.24',
    title: 'Tableau et liste de lignes',
    status: 'target',
    appFiles: ['src/modules/board-ui/MoveHistoryTable.tsx'],
    divergences: [
      'Écart de géométrie, sémantique ARIA et mise en valeur du coup actif documenté dans la fiche.',
    ],
  },
  {
    id: 'comp-barre-outils',
    section: '6.25',
    title: "Barre d'outils d'icônes",
    status: 'target',
    appFiles: [
      'src/modules/board-ui/BoardToolbar.tsx',
      'src/modules/board-ui/PlaybackControls.tsx',
      'src/modules/board-ui/MobileBoardActionBar.tsx',
    ],
    divergences: [
      'Sémantique toolbar, infobulles et homogénéité des états cibles non alignées sur l’app actuelle.',
    ],
  },
  {
    id: 'comp-bandeau',
    section: '6.26',
    title: "Bandeau d'état persistant (moteur d'analyse)",
    status: 'target',
    appFiles: ['src/modules/board-ui/EngineBanner.tsx'],
    divergences: [
      'États loading/analyzing/offline/error/ready enrichis dans la cible, non encore refondus dans EngineBanner.tsx.',
    ],
  },
  {
    id: 'comp-depot',
    section: '6.27',
    title: 'Zone de dépôt de fichier (import PGN)',
    status: 'target',
    appFiles: ['src/modules/board-ui/PgnImportTab.tsx'],
    divergences: [
      'États de glissement valide/invalide, taille max et annonce aria-live enrichis dans la cible.',
    ],
  },
  {
    id: 'comp-navigation',
    section: '6.28',
    title: 'Élément de navigation (barre latérale et tiroir)',
    status: 'target',
    appFiles: ['src/modules/app-shell/Sidebar.tsx'],
    divergences: [
      'Marqueur aria-current="page" et état replié avec infobulles clavier cibles à aligner.',
    ],
  },
  {
    id: 'comp-feuille-mobile',
    section: '6.29',
    title: 'Feuille mobile à onglets (MobileBoardSheet)',
    status: 'target',
    appFiles: ['src/modules/app-shell/MobileBoardSheet.tsx'],
    divergences: [
      'Hauteur 78dvh et neutralisation documentée des raccourcis plateau en cours de convergence.',
    ],
  },
  {
    id: 'comp-evaluation',
    section: '6.30',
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
    section: '6.31',
    title: 'Compartiment joueur (identité, horloge, captures)',
    status: 'aligned',
    appFiles: [
      'packages/ui/src/PlayerCompartment.tsx',
      'packages/ui/src/PieceArtwork.tsx',
      'packages/ui/src/PieceIcon.tsx',
      'src/modules/board-ui/XiangqiBoard.tsx',
      'src/modules/board-ui/useBoardViewport.ts',
      'src/modules/engine/opponent-engine.ts',
      'packages/core/src/game-mode/player-display.ts',
    ],
    sharedPackage: '@xiangqi-forge/ui',
    divergences: [],
  },
];
