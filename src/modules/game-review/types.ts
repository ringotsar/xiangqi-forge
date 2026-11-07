import { PieceColor } from '../xiangqi-core/types';

export type MoveClassification =
  | 'brilliant'   // !! Coup brillant (optimal <= 10 cp + sacrifice matériel réel + maintien de l'avantage / sauvetage de nulle)
  | 'best'        // ! Meilleur coup / coup précis (conservation quasi parfaite de l'évaluation avec écart significatif)
  | 'excellent'   // Excellent coup (< 30 cp loss)
  | 'good'        // Bon coup (< 30 cp loss)
  | 'inaccuracy'  // ?! Imprécision / douteux (perte de 30 à 90 centipions)
  | 'mistake'     // ? Erreur (perte typique de 90 à 200 centipions)
  | 'blunder';    // ?? Gaffe (perte supérieure à environ 200 à 300 centipions)

export type AnnotationGlyph = '??' | '?' | '?!' | '!' | '!!' | '!?';

export interface AnnotationGlyphDefinition {
  glyph: AnnotationGlyph;
  classification: MoveClassification | 'interesting';
  name: string;
  shortName: string;
  description: string;
  minLossCp?: number | undefined;
  maxLossCp?: number | undefined;
  colorClass: string;
  badgeBgClass: string;
  badgeBorderClass: string;
  badgeTextClass: string;
}

export const ANNOTATION_GLYPHS: Record<AnnotationGlyph, AnnotationGlyphDefinition> = {
  '??': {
    glyph: '??',
    classification: 'blunder',
    name: 'Gaffe',
    shortName: 'Gaffe',
    description: 'Perte supérieure à environ 200 à 300 centipions (chute de 2 à 3 pions).',
    minLossCp: 201,
    colorClass: 'text-red-600 dark:text-red-400',
    badgeBgClass: 'bg-red-100 dark:bg-red-950/80',
    badgeBorderClass: 'border-red-300 dark:border-red-700',
    badgeTextClass: 'text-red-800 dark:text-red-200',
  },
  '?': {
    glyph: '?',
    classification: 'mistake',
    name: 'Erreur',
    shortName: 'Erreur',
    description: "Perte typique d'environ 90 à 200 centipions.",
    minLossCp: 91,
    maxLossCp: 200,
    colorClass: 'text-orange-600 dark:text-orange-400',
    badgeBgClass: 'bg-orange-100 dark:bg-orange-950/80',
    badgeBorderClass: 'border-orange-300 dark:border-orange-700',
    badgeTextClass: 'text-orange-800 dark:text-orange-200',
  },
  '?!': {
    glyph: '?!',
    classification: 'inaccuracy',
    name: 'Imprécision / douteux',
    shortName: 'Imprécision',
    description: "Perte d'environ 30 à 90 centipions.",
    minLossCp: 30,
    maxLossCp: 90,
    colorClass: 'text-amber-600 dark:text-amber-400',
    badgeBgClass: 'bg-amber-100 dark:bg-amber-950/80',
    badgeBorderClass: 'border-amber-300 dark:border-amber-700',
    badgeTextClass: 'text-amber-800 dark:text-amber-200',
  },
  '!': {
    glyph: '!',
    classification: 'best',
    name: 'Meilleur coup / coup précis',
    shortName: 'Coup précis',
    description: "Conservation quasi parfaite de l'évaluation avec un écart significatif sur le deuxième meilleur coup.",
    maxLossCp: 10,
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    badgeBgClass: 'bg-emerald-100 dark:bg-emerald-950/80',
    badgeBorderClass: 'border-emerald-300 dark:border-emerald-700',
    badgeTextClass: 'text-emerald-800 dark:text-emerald-200',
  },
  '!!': {
    glyph: '!!',
    classification: 'brilliant',
    name: 'Brillant',
    shortName: 'Brillant',
    description: "Coup optimal (<= 10 cp) avec sacrifice matériel réel, maintenant une position gagnante ou sauvant une nulle compromise.",
    maxLossCp: 10,
    colorClass: 'text-cyan-600 dark:text-cyan-400',
    badgeBgClass: 'bg-cyan-100 dark:bg-cyan-950/80',
    badgeBorderClass: 'border-cyan-300 dark:border-cyan-700',
    badgeTextClass: 'text-cyan-800 dark:text-cyan-200',
  },
  '!?': {
    glyph: '!?',
    classification: 'interesting',
    name: 'Intéressant',
    shortName: 'Intéressant',
    description: 'Coup intéressant méritant attention avec complications.',
    colorClass: 'text-blue-600 dark:text-blue-400',
    badgeBgClass: 'bg-blue-100 dark:bg-blue-950/80',
    badgeBorderClass: 'border-blue-300 dark:border-blue-700',
    badgeTextClass: 'text-blue-800 dark:text-blue-200',
  },
};

export const CLASSIFICATION_TO_GLYPH: Record<MoveClassification, string | null> = {
  brilliant: '!!',
  best: '!',
  excellent: null,
  good: null,
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
};

export interface ReviewedMove {
  ply: number;
  moveNumber: number;
  turn: PieceColor;
  uci: string;
  wxf: string;
  chinese?: string | undefined;
  classification: MoveClassification;
  glyph?: string | undefined; // '??' | '?' | '?!' | '!' | '!!'
  centipawnLoss: number;
  scoreBeforeCp: number;
  scoreAfterCp: number;
  gapToSecondBestCp?: number | undefined;
  isSacrifice?: boolean | undefined;
  bestMoveUci?: string | undefined;
  bestMoveWxf?: string | undefined;
  explanation?: string | undefined;
}

export interface GameReviewData {
  totalPlies: number;
  accuracyRed: number;   // 0 to 100%
  accuracyBlack: number; // 0 to 100%
  countsRed: Record<MoveClassification, number>;
  countsBlack: Record<MoveClassification, number>;
  reviewedMoves: ReviewedMove[];
  criticalMoments: ReviewedMove[]; // inaccuracies, mistakes, blunders
}
