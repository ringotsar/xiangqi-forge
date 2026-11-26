/**
 * Lists the built-in board and piece theme combinations offered as presets.
 *
 * @remarks
 * Preset ids key the `themeModal.presets.<id>.*` translation entries, so adding
 * or renaming one requires the matching locale update (AGENTS.md §5.3).
 *
 * @packageDocumentation
 */
import type { ThemePreset } from './theme-types';

/** Ready-to-use combinations of Chinese-style themes. */
export const CHINESE_PRESETS: ThemePreset[] = [
  {
    id: 'chinese-classic',
    name: 'Classique Dynastique',
    category: 'chinese',
    description: 'Plateau en bois noble traditionnel et pièces calligraphiées bicolores.',
    boardThemeId: 'classic-wood',
    pieceThemeId: 'traditional-wood',
    badge: 'Populaire',
  },
  {
    id: 'chinese-bamboo',
    name: 'Bambou & Calligraphie',
    category: 'chinese',
    description: 'Plateau bambou naturel et sinogrammes gravés aux tons doux.',
    boardThemeId: 'bamboo',
    pieceThemeId: 'traditional-wood',
  },
  {
    id: 'chinese-ink',
    name: 'Encre & Parchemin',
    category: 'chinese',
    description:
      'Papier de riz sépia antique et calligraphie traditionnelle à l’encre noire et cinnabre.',
    boardThemeId: 'ink-parchment',
    pieceThemeId: 'ink-calligraphy',
    badge: 'Zen',
  },
  {
    id: 'chinese-jade',
    name: 'Jade Impérial',
    category: 'chinese',
    description:
      'Échiquier de jade vert céladon et pièces précieuses rubis et néphrite serties d’or.',
    boardThemeId: 'imperial-jade',
    pieceThemeId: 'carved-jade',
    badge: 'Prestige',
  },
  {
    id: 'chinese-lacquer',
    name: 'Cité Interdite (Laque & Or)',
    category: 'chinese',
    description: 'Somptueuse laque rouge cinnabre et or royal de la cour impériale.',
    boardThemeId: 'red-lacquer',
    pieceThemeId: 'imperial-gold',
    badge: 'Impérial',
  },
];

/** Ready-to-use combinations of Western-style themes. */
export const WESTERN_PRESETS: ThemePreset[] = [
  {
    id: 'western-tournament',
    name: 'Tournoi WXF International',
    category: 'western',
    description:
      'Notation officielle WXF bilingue sur échiquier en noyer classique de compétition.',
    boardThemeId: 'walnut',
    pieceThemeId: 'western-wood',
    badge: 'Officiel',
  },
  {
    id: 'western-icons',
    name: 'Échiquier Graphique Illustré',
    category: 'western',
    description:
      'Icônes occidentales vectorielles universelles (Couronne, Garde, Cavalier, Tour, Canon, Pion).',
    boardThemeId: 'classic-wood',
    pieceThemeId: 'chess-icons',
    badge: 'Accessible',
  },
  {
    id: 'western-marble',
    name: 'Marbre & Albâtre',
    category: 'western',
    description: 'Échiquier en marbre contemporain épuré avec pièces quartz et albâtre poli.',
    boardThemeId: 'marble-white',
    pieceThemeId: 'royal-marble',
  },
  {
    id: 'western-studio',
    name: 'Studio Ardoise Sombre',
    category: 'western',
    description: 'Design moderne haute précision sombre avec lettrage contrasté noir et blanc.',
    boardThemeId: 'slate-dark',
    pieceThemeId: 'modern-flat',
    badge: 'OLED',
  },
  {
    id: 'western-vintage',
    name: 'Club Cuir Fauve',
    category: 'western',
    description: 'Ambiance feutrée en cuir fauve patiné avec lettrage WXF chaleureux.',
    boardThemeId: 'vintage-leather',
    pieceThemeId: 'western-wood',
  },
];

/** Ready-to-use combinations of fantasy-style themes. */
export const FANTASY_PRESETS: ThemePreset[] = [
  {
    id: 'child-drawing',
    name: "Dessin d'Enfant",
    category: 'fantasy',
    description:
      'Univers naïf et joyeux aux feutres et crayons de couleur, disques de papier découpé et rivière illustrée.',
    boardThemeId: 'child-drawing-board',
    pieceThemeId: 'child-drawing-pieces',
    badge: 'Nouveau',
  },
];

/** All built-in board and piece theme combinations. */
export const ALL_PRESETS: ThemePreset[] = [
  ...CHINESE_PRESETS,
  ...WESTERN_PRESETS,
  ...FANTASY_PRESETS,
];
