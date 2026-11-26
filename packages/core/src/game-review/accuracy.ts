/**
 * Classifies evaluated moves and aggregates player accuracy and critical moments.
 *
 * @remarks
 * This pure analysis layer consumes cached engine evaluations and the Xiangqi game
 * model; it does not start engine searches or own review UI state.
 *
 * @packageDocumentation
 */
import type { PgnMoveNode } from '../pgn-parser/types';
import type { EngineEvaluation } from '../engine/types';
import { evaluateXiangqiStatic } from '../engine/fallback-evaluator';
import { XiangqiGame } from '../xiangqi-core/game';
import { INITIAL_XIANGQI_FEN } from '../xiangqi-core/constants';
import { PIECE_CENTIPAWN_VALUES } from '../xiangqi-core/material';
import type { Position } from '../xiangqi-core/types';
import {
  CLASSIFICATION_TO_GLYPH,
  ReviewExplanationCode,
  type GameReviewData,
  type MoveClassification,
  type ReviewExplanationCode as ReviewExplanationCodeType,
  type ReviewExplanationParams,
  type ReviewedMove,
} from './types';
import type { SupportedLanguage, TranslationDictionary } from '../i18n/types';
import { formatLocalizedDecimal } from '../i18n/formatters';
import { DEFAULT_DICTIONARY } from '../i18n/dictionary-loaders';

/**
 * Detects whether a move makes a genuine material sacrifice in the current position.
 *
 * @param gameBeforeMove Position before the candidate move.
 * @param from Source square.
 * @param to Destination square.
 * @returns `true` when the move creates a meaningful material loss without an obvious recapture.
 */
export function isRealPieceSacrifice(
  gameBeforeMove: XiangqiGame,
  from: Position,
  to: Position,
): boolean {
  const board = gameBeforeMove.getBoard();
  const movingPiece = board[from.row]?.[from.col];
  if (!movingPiece) return false;

  const playerColor = movingPiece.color;
  const movingVal = PIECE_CENTIPAWN_VALUES[movingPiece.type] ?? 0;
  const capturedPiece = board[to.row]?.[to.col];
  const capturedVal = capturedPiece ? (PIECE_CENTIPAWN_VALUES[capturedPiece.type] ?? 0) : 0;

  // Non-trivialité : simple échange égal (ex: Cavalier prend Cavalier protégé, Chariot prend Chariot)
  if (capturedVal === movingVal && capturedVal >= 400) {
    return false;
  }

  // Non-trivialité : reprise forcée immédiate d'une pièce de même valeur capturée au coup précédent
  const history = gameBeforeMove.getHistory();
  const lastMove = history[history.length - 1];
  if (
    lastMove &&
    lastMove.to.row === to.row &&
    lastMove.to.col === to.col &&
    lastMove.captured &&
    movingVal === (PIECE_CENTIPAWN_VALUES[lastMove.piece.type] ?? 0) &&
    capturedVal === (PIECE_CENTIPAWN_VALUES[lastMove.captured.type] ?? 0)
  ) {
    return false;
  }

  // Simulation du coup pour examiner la réponse adverse
  const sim = gameBeforeMove.clone();
  const executed = sim.makeMove(from, to);
  if (!executed) return false;

  const opponentMoves = sim.getLegalMoves();

  // 1. Sacrifice direct : la pièce déplacée sur `to` peut être capturée par l'adversaire
  const attacksOnMovedPiece = opponentMoves.filter(
    (m) => m.to.row === to.row && m.to.col === to.col,
  );

  if (attacksOnMovedPiece.length > 0) {
    // Attaquant adverse de moindre valeur
    let minAttackerVal = Infinity;
    let cheapestAttack = attacksOnMovedPiece[0]!;

    for (const att of attacksOnMovedPiece) {
      const attPiece = sim.getBoard()[att.from.row]?.[att.from.col];
      const attVal = attPiece ? (PIECE_CENTIPAWN_VALUES[attPiece.type] ?? 0) : 0;
      if (attVal < minAttackerVal) {
        minAttackerVal = attVal;
        cheapestAttack = att;
      }
    }

    // Tester si la case `to` est protégée par une reprise du joueur
    const simAfterOpponent = sim.clone();
    simAfterOpponent.makeMove(cheapestAttack.from, cheapestAttack.to);
    const playerRecaptures = simAfterOpponent
      .getLegalMoves()
      .filter((m) => m.to.row === to.row && m.to.col === to.col);
    const isDefended = playerRecaptures.length > 0;

    if (!isDefended) {
      // Pièce non protégée : perte nette >= 200 cp (au moins A, E, H, C, R)
      const netLoss = movingVal - capturedVal;
      if (netLoss >= 200) {
        return true;
      }
    } else {
      // Pièce protégée mais sacrifiée contre une pièce de valeur inférieure (ex: Chariot pour Cavalier ou Pion)
      const netLoss = movingVal - minAttackerVal - capturedVal;
      if (netLoss >= 200) {
        return true;
      }
    }
  }

  // 2. Sacrifice indirect : le coup joué laisse volontairement une autre pièce de valeur (>= 200 cp)
  // en prise et non défendue, avec perte nette >= 200 cp
  for (const opMove of opponentMoves) {
    const targetPiece = sim.getBoard()[opMove.to.row]?.[opMove.to.col];
    if (!targetPiece || targetPiece.color !== playerColor) continue;

    const targetVal = PIECE_CENTIPAWN_VALUES[targetPiece.type] ?? 0;
    if (targetVal < 200) continue;

    const netHangingLoss = targetVal - capturedVal;
    if (netHangingLoss < 200) continue;

    const simAfterHang = sim.clone();
    simAfterHang.makeMove(opMove.from, opMove.to);
    const playerRecaptures = simAfterHang
      .getLegalMoves()
      .filter((m) => m.to.row === opMove.to.row && m.to.col === opMove.to.col);

    if (playerRecaptures.length === 0) {
      return true;
    }
  }

  return false;
}

/**
 * Classify a move based on centipawn loss, score swing, and gap to second best move.
 *
 * @param lossCp Evaluation loss from the moving side's perspective, in centipawns.
 * @param scoreBeforeCp Red-perspective evaluation before the move, in centipawns.
 * @param scoreAfterCp Red-perspective evaluation after the move, in centipawns.
 * @param isRed Whether the moving side is Red.
 * @param gapToSecondBestCp Optional evaluation gap between the top two engine lines.
 * @param isSacrifice Whether the move was identified as a genuine material sacrifice.
 * @returns The move's review classification.
 * @remarks
 * A brilliant classification requires a near-best move, a genuine sacrifice, and
 * either a maintained win or a saved draw.
 */
export function classifyMove(
  lossCp: number,
  scoreBeforeCp: number,
  scoreAfterCp: number,
  isRed: boolean,
  gapToSecondBestCp?: number,
  isSacrifice?: boolean,
): MoveClassification {
  // 1. Brilliant move check (!!) :
  // Condition 1 : Optimalité - coup optimal (lossCp <= 10)
  // Condition 2 : Sacrifice matériel réel (isSacrifice === true)
  // Condition 3 : Maintien du gain (scoreAfter >= 150) ou sauvetage de nulle (scoreBefore <= -150 et scoreAfter >= -50)
  // Condition 4 : Non-trivialité (assurée par isRealPieceSacrifice)
  const isOptimal = lossCp <= 10;
  const isWinning = isRed ? scoreAfterCp >= 150 : scoreAfterCp <= -150;
  const isSavingDraw = isRed
    ? scoreBeforeCp <= -150 && scoreAfterCp >= -50
    : scoreBeforeCp >= 150 && scoreAfterCp <= 50;

  if (isOptimal && isSacrifice === true && (isWinning || isSavingDraw)) {
    return 'brilliant';
  }

  // 2. ?? (Gaffe) : perte supérieure à environ 200 à 300 centipions (chute de 2 à 3 pions)
  if (lossCp > 200) {
    return 'blunder';
  }

  // 3. ? (Erreur) : perte typique d'environ 90 à 200 centipions
  if (lossCp > 90) {
    return 'mistake';
  }

  // 4. ?! (Imprécision / douteux) : perte d'environ 30 à 90 centipions
  if (lossCp >= 30) {
    return 'inaccuracy';
  }

  // 5. ! (Meilleur coup / coup précis) : conservation quasi parfaite de l'évaluation
  // avec un écart significatif sur le deuxième meilleur coup
  if (lossCp <= 10) {
    if (gapToSecondBestCp !== undefined) {
      if (gapToSecondBestCp >= 50) {
        return 'best'; // Represents '!'
      }
      return 'excellent';
    }
    return 'best'; // Default to best '!' when gap is unmeasured
  }

  return 'excellent';
}

/**
 * Converts centipawn loss to a bounded percentage accuracy score.
 *
 * @param lossCp Centipawn loss; non-positive values represent no loss.
 * @returns Accuracy from 0 through 100.
 */
export function calculateMoveAccuracy(lossCp: number): number {
  if (lossCp <= 0) return 100;
  // Exponential decay curve: loss of 100cp gives ~75% accuracy, loss of 300cp gives ~40%
  const acc = 100 * Math.exp(-0.0032 * lossCp);
  return Math.max(0, Math.min(100, Math.round(acc * 10) / 10));
}

/**
 * Derives a language-independent explanation code and typed parameters for a classified move.
 *
 * @param classification Move classification assigned by {@link classifyMove}.
 * @param lossCp Centipawn loss from the moving side's perspective.
 * @param scoreBeforeCp Red-perspective score before the move, in centipawns.
 * @param scoreAfterCp Red-perspective score after the move, in centipawns.
 * @param isRed Whether the moving side is Red.
 * @param gapToSecondBestCp Optional centipawn gap between the top two engine lines.
 * @returns Structured code and optional numeric parameters.
 */
export function resolveReviewExplanation(
  classification: MoveClassification,
  lossCp: number,
  scoreBeforeCp: number,
  scoreAfterCp: number,
  isRed: boolean,
  gapToSecondBestCp?: number,
): { code: ReviewExplanationCodeType; params?: ReviewExplanationParams } {
  switch (classification) {
    case 'blunder':
      return { code: ReviewExplanationCode.BLUNDER, params: { lossCp } };
    case 'mistake':
      return { code: ReviewExplanationCode.MISTAKE, params: { lossCp } };
    case 'inaccuracy':
      return { code: ReviewExplanationCode.INACCURACY, params: { lossCp } };
    case 'brilliant': {
      const isSaving = isRed
        ? scoreBeforeCp <= -150 && scoreAfterCp >= -50
        : scoreBeforeCp >= 150 && scoreAfterCp <= 50;
      return {
        code: isSaving
          ? ReviewExplanationCode.BRILLIANT_SAVING
          : ReviewExplanationCode.BRILLIANT_WINNING,
      };
    }
    case 'best':
      return gapToSecondBestCp !== undefined
        ? { code: ReviewExplanationCode.BEST_WITH_GAP, params: { gapCp: gapToSecondBestCp } }
        : { code: ReviewExplanationCode.BEST_NO_GAP };
    case 'excellent':
      return { code: ReviewExplanationCode.EXCELLENT, params: { lossCp } };
    case 'good':
      return { code: ReviewExplanationCode.GOOD };
  }
}

/**
 * Formats a structured review explanation code and parameters in the requested language.
 *
 * @param code Machine explanation code from {@link resolveReviewExplanation}.
 * @param params Optional numeric parameters (`lossCp`, `gapCp`).
 * @param language Target UI language, for the number formatting.
 * @param dictionary Dictionary the caller is currently displaying. The package does not
 * choose one: reading a dictionary by language code would drag all eight into any
 * consumer, which is exactly what the on-demand language loading avoids.
 * @returns Localized explanation string.
 *
 * @example
 * ```ts
 * import { DEFAULT_DICTIONARY } from '../i18n/dictionary-loaders';
 * formatReviewExplanation(ReviewExplanationCode.GOOD, undefined, 'en', DEFAULT_DICTIONARY);
 * ```
 */
export function formatReviewExplanation(
  code: ReviewExplanationCodeType,
  params: ReviewExplanationParams | undefined,
  language: SupportedLanguage,
  dictionary: TranslationDictionary,
): string {
  const reviewText = dictionary.ui.review;
  const interpolate = (template: string, values: Record<string, string>): string =>
    Object.entries(values).reduce(
      (text, [key, value]) => text.replace(`{${key}}`, value),
      template,
    );

  const lossCp = params?.lossCp ?? 0;
  const lossPawnText = () =>
    formatLocalizedDecimal(lossCp / 100, language, { minDecimals: 2, maxDecimals: 2 });

  switch (code) {
    case ReviewExplanationCode.BLUNDER:
      return interpolate(reviewText.blunderMoveExplanation, {
        pawns: lossPawnText(),
        cp: String(lossCp),
      });
    case ReviewExplanationCode.MISTAKE:
      return interpolate(reviewText.mistakeMoveExplanation, {
        pawns: lossPawnText(),
        cp: String(lossCp),
      });
    case ReviewExplanationCode.INACCURACY:
      return interpolate(reviewText.inaccuracyMoveExplanation, {
        pawns: lossPawnText(),
        cp: String(lossCp),
      });
    case ReviewExplanationCode.BRILLIANT_SAVING:
      return reviewText.brilliantSavingMoveExplanation;
    case ReviewExplanationCode.BRILLIANT_WINNING:
      return reviewText.brilliantWinningMoveExplanation;
    case ReviewExplanationCode.BEST_WITH_GAP:
      return interpolate(reviewText.bestMoveGapExplanation, {
        gap: String(params?.gapCp ?? 0),
      });
    case ReviewExplanationCode.BEST_NO_GAP:
      return reviewText.bestMoveNoGapExplanation;
    case ReviewExplanationCode.EXCELLENT:
      return interpolate(reviewText.excellentMoveExplanation, { cp: String(lossCp) });
    case ReviewExplanationCode.GOOD:
      return reviewText.goodMoveExplanation;
  }
}

/**
 * Generates move classifications, accuracy summaries, and critical moments for a game.
 *
 * @param mainLine Main-line moves in chronological order.
 * @param evalCache Engine evaluations keyed by ply.
 * @param initialFen Starting position; defaults to the standard Xiangqi setup.
 * @param language Language used for generated explanations.
 * @returns Per-side accuracy and counts, reviewed moves, and critical moments.
 * @throws Error if `initialFen` cannot be parsed as a Xiangqi position.
 * @example
 * import { parsePgn } from '../pgn-parser';
 * import { generateGameReview } from './accuracy';
 *
 * const parsed = parsePgn('1. H2+3');
 * const review = generateGameReview(parsed.mainLine);
 */
export function generateGameReview(
  mainLine: PgnMoveNode[],
  evalCache: Record<number, EngineEvaluation> = {},
  initialFen: string = INITIAL_XIANGQI_FEN,
  language: SupportedLanguage = 'fr',
  dictionary: TranslationDictionary = DEFAULT_DICTIONARY,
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
    let scoreBeforeCp: number;
    const cachedBefore = evalCache[ply - 1];
    if (cachedBefore && cachedBefore.score) {
      scoreBeforeCp = Math.round(cachedBefore.score.scoreRed * 100);
    } else {
      scoreBeforeCp = evaluateXiangqiStatic(tempGame);
    }

    // Check for real piece sacrifice BEFORE making the move on tempGame
    const isSacrifice = isRealPieceSacrifice(tempGame, node.move.from, node.move.to);

    // Execute move on simulation board
    tempGame.makeMove(node.move.from, node.move.to);

    // Get score after move (ply)
    let scoreAfterCp: number;
    const cachedAfter = evalCache[ply];
    if (cachedAfter && cachedAfter.score) {
      scoreAfterCp = Math.round(cachedAfter.score.scoreRed * 100);
    } else {
      scoreAfterCp = evaluateXiangqiStatic(tempGame);
    }

    // Centipawn loss from the player's perspective
    let lossCp = isRed ? scoreBeforeCp - scoreAfterCp : scoreAfterCp - scoreBeforeCp;
    lossCp = Math.max(0, lossCp);

    // Gap to second best move if multiPV info is available in cachedBefore
    let gapToSecondBestCp: number | undefined = undefined;
    if (cachedBefore?.lines && cachedBefore.lines.length >= 2) {
      const line1 = cachedBefore.lines[0];
      const line2 = cachedBefore.lines[1];
      if (line1 && line2 && line1.score && line2.score) {
        const score1 = isRed
          ? Math.round(line1.score.scoreRed * 100)
          : -Math.round(line1.score.scoreRed * 100);
        const score2 = isRed
          ? Math.round(line2.score.scoreRed * 100)
          : -Math.round(line2.score.scoreRed * 100);
        gapToSecondBestCp = Math.max(0, score1 - score2);
      }
    }

    const classification = classifyMove(
      lossCp,
      scoreBeforeCp,
      scoreAfterCp,
      isRed,
      gapToSecondBestCp,
      isSacrifice,
    );
    const moveAccuracy = calculateMoveAccuracy(lossCp);

    if (isRed) {
      countsRed[classification]++;
      redAccuracies.push(moveAccuracy);
    } else {
      countsBlack[classification]++;
      blackAccuracies.push(moveAccuracy);
    }

    const glyph = CLASSIFICATION_TO_GLYPH[classification] ?? undefined;
    const structured = resolveReviewExplanation(
      classification,
      lossCp,
      scoreBeforeCp,
      scoreAfterCp,
      isRed,
      gapToSecondBestCp,
    );
    const explanation = formatReviewExplanation(
      structured.code,
      structured.params,
      language,
      dictionary,
    );

    const reviewedMove: ReviewedMove = {
      ply,
      moveNumber: node.moveNumber,
      turn: node.turn,
      uci: node.move.uci,
      wxf: node.move.wxf,
      chinese: node.move.chinese,
      classification,
      glyph,
      centipawnLoss: lossCp,
      scoreBeforeCp,
      scoreAfterCp,
      gapToSecondBestCp,
      isSacrifice,
      bestMoveWxf: cachedBefore?.pvMoves?.[0]?.wxf,
      explanationCode: structured.code,
      explanationParams: structured.params,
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
