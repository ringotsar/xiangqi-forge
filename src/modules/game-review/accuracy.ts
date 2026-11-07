import { PgnMoveNode } from '../pgn-parser/types';
import { EngineEvaluation } from '../engine/types';
import { XiangqiGame } from '../xiangqi-core/game';
import { evaluateXiangqiStatic } from '../engine/fallback-evaluator';
import { INITIAL_XIANGQI_FEN } from '../xiangqi-core/constants';
import { MoveClassification, ReviewedMove, GameReviewData } from './types';

/**
 * Classify a move based on centipawn loss and score swing
 */
export function classifyMove(
  lossCp: number,
  scoreBeforeCp: number,
  scoreAfterCp: number,
  isRed: boolean
): MoveClassification {
  // Brilliant move check: turned losing into winning
  const previousDisadvantage = isRed ? scoreBeforeCp <= -150 : scoreBeforeCp >= 150;
  const currentAdvantage = isRed ? scoreAfterCp >= 150 : scoreAfterCp <= -150;
  if (previousDisadvantage && currentAdvantage && lossCp <= 15) {
    return 'brilliant';
  }

  if (lossCp <= 10) return 'best';
  if (lossCp <= 35) return 'excellent';
  if (lossCp <= 80) return 'good';
  if (lossCp <= 150) return 'inaccuracy';
  if (lossCp <= 300) return 'mistake';
  return 'blunder';
}

/**
 * Convert centipawn loss into standard percentage accuracy [0..100]
 */
export function calculateMoveAccuracy(lossCp: number): number {
  if (lossCp <= 0) return 100;
  // Exponential decay curve: loss of 100cp gives ~75% accuracy, loss of 300cp gives ~40%
  const acc = 100 * Math.exp(-0.0032 * lossCp);
  return Math.max(0, Math.min(100, Math.round(acc * 10) / 10));
}

/**
 * Generate full game review summary and annotated moves
 */
export function generateGameReview(
  mainLine: PgnMoveNode[],
  evalCache: Record<number, EngineEvaluation> = {},
  initialFen: string = INITIAL_XIANGQI_FEN
): GameReviewData {
  const countsRed: Record<MoveClassification, number> = {
    brilliant: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };

  const countsBlack: Record<MoveClassification, number> = {
    brilliant: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };

  const redAccuracies: number[] = [];
  const blackAccuracies: number[] = [];
  const reviewedMoves: ReviewedMove[] = [];
  const criticalMoments: ReviewedMove[] = [];

  const tempGame = new XiangqiGame(initialFen);

  for (let i = 0; i < mainLine.length; i++) {
    const node = mainLine[i];
    if (!node) continue;

    const ply = node.ply;
    const isRed = node.turn === 'red';

    // Get score before move (ply - 1)
    let scoreBeforeCp = 0;
    const cachedBefore = evalCache[ply - 1];
    if (cachedBefore && cachedBefore.score) {
      scoreBeforeCp = Math.round(cachedBefore.score.scoreRed * 100);
    } else {
      scoreBeforeCp = evaluateXiangqiStatic(tempGame);
    }

    // Execute move on simulation board
    tempGame.makeMove(node.move.from, node.move.to);

    // Get score after move (ply)
    let scoreAfterCp = 0;
    const cachedAfter = evalCache[ply];
    if (cachedAfter && cachedAfter.score) {
      scoreAfterCp = Math.round(cachedAfter.score.scoreRed * 100);
    } else {
      scoreAfterCp = evaluateXiangqiStatic(tempGame);
    }

    // Centipawn loss from the player's perspective
    let lossCp = isRed ? scoreBeforeCp - scoreAfterCp : scoreAfterCp - scoreBeforeCp;
    lossCp = Math.max(0, lossCp);

    const classification = classifyMove(lossCp, scoreBeforeCp, scoreAfterCp, isRed);
    const moveAccuracy = calculateMoveAccuracy(lossCp);

    if (isRed) {
      countsRed[classification]++;
      redAccuracies.push(moveAccuracy);
    } else {
      countsBlack[classification]++;
      blackAccuracies.push(moveAccuracy);
    }

    // Generate informative explanation
    let explanation: string | undefined = undefined;
    if (classification === 'blunder') {
      explanation = `Gaffe majeure : perte de ${(lossCp / 100).toFixed(2)} pions d'avantage.`;
    } else if (classification === 'mistake') {
      explanation = `Erreur tactique : perte de ${(lossCp / 100).toFixed(2)} pions.`;
    } else if (classification === 'inaccuracy') {
      explanation = `Légère imprécision : un meilleur coup était possible.`;
    } else if (classification === 'brilliant') {
      explanation = `Coup brillant qui retourne la situation en votre faveur !`;
    } else if (classification === 'best') {
      explanation = `Le meilleur coup calculé par le moteur.`;
    }

    const reviewedMove: ReviewedMove = {
      ply,
      moveNumber: node.moveNumber,
      turn: node.turn,
      uci: node.move.uci,
      wxf: node.move.wxf,
      chinese: node.move.chinese,
      classification,
      centipawnLoss: lossCp,
      scoreBeforeCp,
      scoreAfterCp,
      bestMoveWxf: cachedBefore?.pvMoves?.[0]?.wxf,
      explanation,
    };

    reviewedMoves.push(reviewedMove);

    if (
      classification === 'blunder' ||
      classification === 'mistake' ||
      classification === 'inaccuracy'
    ) {
      criticalMoments.push(reviewedMove);
    }
  }

  const avg = (arr: number[]) =>
    arr.length === 0 ? 100 : Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;

  return {
    totalPlies: mainLine.length,
    accuracyRed: avg(redAccuracies),
    accuracyBlack: avg(blackAccuracies),
    countsRed,
    countsBlack,
    reviewedMoves,
    criticalMoments,
  };
}
