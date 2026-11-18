/**
 * Defines the move classifications and aggregate data used by game review.
 *
 * @remarks
 * These contracts are shared by analysis and UI; presentation text is localized
 * by the i18n layer rather than embedded in the data model.
 *
 * @packageDocumentation
 */
import { PieceColor } from '../xiangqi-core/types';

/** Quality category assigned to a move during game review. */
export type MoveClassification =
  | 'brilliant' // !! Coup brillant (optimal <= 10 cp + sacrifice matériel réel + maintien de l'avantage / sauvetage de nulle)
  | 'best' // ! Meilleur coup / coup précis (conservation quasi parfaite de l'évaluation avec écart significatif)
  | 'excellent' // Excellent coup (< 30 cp loss)
  | 'good' // Bon coup (< 30 cp loss)
  | 'inaccuracy' // ?! Imprécision / douteux (perte de 30 à 90 centipions)
  | 'mistake' // ? Erreur (perte typique de 90 à 200 centipions)
  | 'blunder'; // ?? Gaffe (perte supérieure à environ 200 à 300 centipions)

/** Symbolic annotation glyphs used to label move quality. */
export type AnnotationGlyph = '??' | '?' | '?!' | '!' | '!!' | '!?';

/** Display text and translation key associated with an annotation glyph. */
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

/** Maps each review classification to its conventional annotation symbol. */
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
    description:
      "Conservation quasi parfaite de l'évaluation avec un écart significatif sur le deuxième meilleur coup.",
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
    description:
      'Coup optimal (<= 10 cp) avec sacrifice matériel réel, maintenant une position gagnante ou sauvant une nulle compromise.',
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

/** Maps a move classification to its annotation glyph, when one is defined. */
export const CLASSIFICATION_TO_GLYPH: Record<MoveClassification, string | null> = {
  brilliant: '!!',
  best: '!',
  excellent: null,
  good: null,
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
};

/**
 * Stable, language-independent codes describing why a move received its review verdict.
 *
 * @remarks
 * Mirrors the `TerminationCode` pattern (`AGENTS.md` §5.7): `reviewGame` records both
 * the structured code + numeric parameters and the localized explanation so web and
 * native views can re-localize or attach domain annotations without parsing text.
 */
export const ReviewExplanationCode = {
  BLUNDER: 'blunder',
  MISTAKE: 'mistake',
  INACCURACY: 'inaccuracy',
  BRILLIANT_SAVING: 'brilliant_saving',
  BRILLIANT_WINNING: 'brilliant_winning',
  BEST_WITH_GAP: 'best_with_gap',
  BEST_NO_GAP: 'best_no_gap',
  EXCELLENT: 'excellent',
  GOOD: 'good',
} as const;

/** Stable machine code for a reviewed move's primary explanation. */
export type ReviewExplanationCode =
  (typeof ReviewExplanationCode)[keyof typeof ReviewExplanationCode];

/** Typed numeric/string parameters accompanying a {@link ReviewExplanationCode}. */
export interface ReviewExplanationParams {
  readonly lossCp?: number | undefined;
  readonly gapCp?: number | undefined;
}

/**
 * Extensible structured domain annotation attached to a reviewed move (for example
 * opening book transitions, tactical motifs, or endgame classifications in post-roadmap phases).
 */
export interface ReviewAnnotation {
  readonly code: string;
  readonly params?: Readonly<Record<string, string | number>> | undefined;
}

/** Evaluation and annotation details for one reviewed move. */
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
  /** Stable machine explanation code independent of UI language. */
  explanationCode: ReviewExplanationCode;
  /** Optional typed parameters referenced when formatting {@link explanationCode}. */
  explanationParams?: ReviewExplanationParams | undefined;
  /** Optional supplementary structured annotations (empty/omitted when none apply). */
  annotations?: readonly ReviewAnnotation[] | undefined;
  explanation?: string | undefined;
}

/** Aggregate review results for both sides and the game's critical moves. */
export interface GameReviewData {
  totalPlies: number;
  accuracyRed: number; // 0 to 100%
  accuracyBlack: number; // 0 to 100%
  countsRed: Record<MoveClassification, number>;
  countsBlack: Record<MoveClassification, number>;
  reviewedMoves: ReviewedMove[];
  criticalMoments: ReviewedMove[]; // inaccuracies, mistakes, blunders
}
