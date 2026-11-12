/**
 * Models Xiangqi game outcomes and the ongoing-versus-terminated state.
 *
 * @remarks
 * Termination values are domain data only; user-facing localization and game
 * orchestration belong to higher layers.
 *
 * @packageDocumentation
 */
import type { PieceColor } from './types';

/**
 * Game termination reasons in Xiangqi
 * Represented via an 'as const' object map with a derived union type (per strict TS standards, no 'enum').
 */
export const GameTerminationReason = {
  CHECKMATE: 'checkmate',         // 绝杀 / 杀 : King is under check with no escape (Loss for side in check)
  STALEMATE: 'stalemate',         // 困毙 : King is NOT under check, but player has no legal moves (Loss for stalemated side in Xiangqi)
  RULE_60_MOVES: 'rule_60_moves', // 60 full moves (120 half-moves) without capture / pawn move (Draw)
  REPETITION: 'repetition',       // Perpetual check or repetitive chase violation (Loss/Forfeit) or agreement
  RESIGNATION: 'resignation',     // Voluntary surrender
  DRAW_AGREEMENT: 'draw_agreement', // Mutual agreement
  TIMEOUT: 'timeout',             // Time forfeit
} as const;

/** Union of the supported Xiangqi game-ending reason identifiers. */
export type GameTerminationReason =
  (typeof GameTerminationReason)[keyof typeof GameTerminationReason];

/**
 * Parameters to construct a GameTermination instance
 */
export interface GameTerminationParams {
  reason: GameTerminationReason;
  winner: PieceColor | null;
  loser: PieceColor | null;
  isCheck: boolean;
  score: '1-0' | '0-1' | '1/2-1/2' | '*';
  description: string;
  chineseDescription: string;
}

/**
 * Value Object encapsulating the end-of-game outcome in Xiangqi.
 * Distinctly models checkmate (绝杀) and stalemate (困毙) as separate conditions
 * while correctly reflecting that both result in a loss for the player without legal moves.
 */
export class GameTermination {
  public readonly reason: GameTerminationReason;
  public readonly winner: PieceColor | null;
  public readonly loser: PieceColor | null;
  public readonly isCheck: boolean;
  public readonly score: '1-0' | '0-1' | '1/2-1/2' | '*';
  public readonly description: string;
  public readonly chineseDescription: string;

  constructor(params: GameTerminationParams) {
    this.reason = params.reason;
    this.winner = params.winner;
    this.loser = params.loser;
    this.isCheck = params.isCheck;
    this.score = params.score;
    this.description = params.description;
    this.chineseDescription = params.chineseDescription;
  }

  public isDraw(): boolean {
    return this.winner === null;
  }

  public isDecisive(): boolean {
    return this.winner !== null;
  }

  /**
   * Factory for Checkmate (Échec et mat / 绝杀)
   * The King is under check and no legal move can escape check.
   * In Xiangqi, the mated player loses.
   */
  public static checkmate(turnToMove: PieceColor): GameTermination {
    const winner: PieceColor = turnToMove === 'red' ? 'black' : 'red';
    const loser: PieceColor = turnToMove;
    const score = winner === 'red' ? '1-0' : '0-1';

    return new GameTermination({
      reason: GameTerminationReason.CHECKMATE,
      winner,
      loser,
      isCheck: true,
      score,
      description: `Échec et mat (绝杀) : victoire des ${winner === 'red' ? 'Rouges' : 'Noirs'}`,
      chineseDescription: '绝杀',
    });
  }

  /**
   * Factory for Stalemate (Pat / Blocage / 困毙)
   * The King is NOT in check, but the player has zero legal moves anywhere on the board.
   * In traditional Xiangqi rules (WXF / AXF), the stalemated player LOSES the match.
   */
  public static stalemate(turnToMove: PieceColor): GameTermination {
    const winner: PieceColor = turnToMove === 'red' ? 'black' : 'red';
    const loser: PieceColor = turnToMove;
    const score = winner === 'red' ? '1-0' : '0-1';

    return new GameTermination({
      reason: GameTerminationReason.STALEMATE,
      winner,
      loser,
      isCheck: false,
      score,
      description: `Pat / Blocage (困毙) : les ${loser === 'red' ? 'Rouges' : 'Noirs'} n'ont aucun coup légal et perdent la partie`,
      chineseDescription: '困毙',
    });
  }

  /**
   * Factory for the 60-moves rule (自然限着 - 120 plies without captures or pawn moves)
   */
  public static rule60Moves(): GameTermination {
    return new GameTermination({
      reason: GameTerminationReason.RULE_60_MOVES,
      winner: null,
      loser: null,
      isCheck: false,
      score: '1/2-1/2',
      description: 'Partie nulle par la règle des 60 coups (120 demi-coups sans prise)',
      chineseDescription: '自然限着和棋',
    });
  }

  /**
   * Factory for Resignation (Abandon / 认输)
   */
  public static resignation(resigningColor: PieceColor): GameTermination {
    const winner: PieceColor = resigningColor === 'red' ? 'black' : 'red';
    const loser: PieceColor = resigningColor;
    const score = winner === 'red' ? '1-0' : '0-1';

    return new GameTermination({
      reason: GameTerminationReason.RESIGNATION,
      winner,
      loser,
      isCheck: false,
      score,
      description: `Abandon des ${resigningColor === 'red' ? 'Rouges' : 'Noirs'} (认输)`,
      chineseDescription: '认输',
    });
  }

  /**
   * Factory for Mutual Agreement (Accord mutuel / 协议和棋)
   */
  public static drawAgreement(): GameTermination {
    return new GameTermination({
      reason: GameTerminationReason.DRAW_AGREEMENT,
      winner: null,
      loser: null,
      isCheck: false,
      score: '1/2-1/2',
      description: 'Partie nulle par accord mutuel (协议和棋)',
      chineseDescription: '协议和棋',
    });
  }

  /**
   * Factory for Repetition Rule Violation (Répétition / 长将 / 长捉)
   */
  public static repetition(loserColor: PieceColor | null): GameTermination {
    if (loserColor === null) {
      return new GameTermination({
        reason: GameTerminationReason.REPETITION,
        winner: null,
        loser: null,
        isCheck: false,
        score: '1/2-1/2',
        description: 'Partie nulle par répétition mutuelle',
        chineseDescription: '不变作和',
      });
    }

    const winner: PieceColor = loserColor === 'red' ? 'black' : 'red';
    const score = winner === 'red' ? '1-0' : '0-1';

    return new GameTermination({
      reason: GameTerminationReason.REPETITION,
      winner,
      loser: loserColor,
      isCheck: false,
      score,
      description: `Défaite par violation des règles de répétition (échec/chasse perpétuelle)`,
      chineseDescription: '长将/长捉违规判负',
    });
  }

  /**
   * Factory for Timeout (Temps écoulé / 超时)
   */
  public static timeout(timedOutColor: PieceColor): GameTermination {
    const winner: PieceColor = timedOutColor === 'red' ? 'black' : 'red';
    const loser: PieceColor = timedOutColor;
    const score = winner === 'red' ? '1-0' : '0-1';

    return new GameTermination({
      reason: GameTerminationReason.TIMEOUT,
      winner,
      loser,
      isCheck: false,
      score,
      description: `Victoire au temps des ${winner === 'red' ? 'Rouges' : 'Noirs'}`,
      chineseDescription: '超时判负',
    });
  }
}

/**
 * Discriminated union modeling the complete state of a Xiangqi game lifecycle.
 */
export type GameStatus =
  | { readonly status: 'ongoing'; readonly isCheck: boolean }
  | { readonly status: 'terminated'; readonly termination: GameTermination };
