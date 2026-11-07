import { PieceColor } from '../xiangqi-core/types';

export type MoveClassification =
  | 'brilliant'   // !! Exceptional move that swings or seals the game
  | 'best'        // Star / Best move determined by engine
  | 'excellent'   // Very close to best (< 30 cp loss)
  | 'good'        // Solid (< 75 cp loss)
  | 'inaccuracy'  // ?! Noticeable loss of advantage (75 to 150 cp)
  | 'mistake'     // ? Serious disadvantage created (150 to 300 cp)
  | 'blunder';    // ?? Game-losing or massive blunder (> 300 cp)

export interface ReviewedMove {
  ply: number;
  moveNumber: number;
  turn: PieceColor;
  uci: string;
  wxf: string;
  chinese?: string | undefined;
  classification: MoveClassification;
  centipawnLoss: number;
  scoreBeforeCp: number;
  scoreAfterCp: number;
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
