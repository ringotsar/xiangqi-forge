import { useState, useMemo, useCallback, useRef, useEffect, type Dispatch, type SetStateAction } from 'react';
import { XiangqiGame } from './game';
import { parsePgn } from '../pgn-parser/parser';
import type { ParsedPgn } from '../pgn-parser/types';
import type { Position, PieceColor, Piece } from './types';
import { SAMPLE_GAMES } from '../board-ui/sample-games';

export interface UseXiangqiGameSessionOptions {
  readonly initialPgnString?: string | undefined;
  readonly defaultPlaybackSpeed?: number | undefined;
}

export interface XiangqiGameSession {
  readonly parsedPgn: ParsedPgn;
  readonly setParsedPgn: Dispatch<SetStateAction<ParsedPgn>>;
  readonly currentPly: number;
  readonly setCurrentPly: Dispatch<SetStateAction<number>>;
  readonly selectedSquare: Position | null;
  readonly setSelectedSquare: (pos: Position | null) => void;
  readonly isPlaying: boolean;
  readonly setIsPlaying: Dispatch<SetStateAction<boolean>>;
  readonly playbackSpeed: number;
  readonly setPlaybackSpeed: (speed: number) => void;
  readonly currentGame: XiangqiGame;
  readonly totalPlies: number;
  readonly currentTurn: PieceColor;
  readonly isInCheck: boolean;
  readonly legalDestinations: Position[];
  readonly lastMove: { from: Position; to: Position; piece: Piece; captured?: Piece | undefined } | null;
  readonly isJump: boolean;
  readonly goToPly: (ply: number) => void;
  readonly goToFirst: () => void;
  readonly goToPrev: () => void;
  readonly goToNext: () => void;
  readonly goToLast: () => void;
  readonly togglePlay: () => void;
  readonly annotateMove: (ply: number, glyph: string | null) => void;
  readonly resetSession: (newPgn?: ParsedPgn) => void;
  readonly loadPgn: (
    pgnString: string,
    onSuccess?: (parsed: ParsedPgn) => void
  ) => { success: boolean; errors: string[] };
}

/**
 * Custom hook encapsulating Xiangqi PGN data, playback, navigation, and core game state.
 */
export function useXiangqiGameSession(options?: UseXiangqiGameSessionOptions): XiangqiGameSession {
  const defaultPgnString = options?.initialPgnString ?? SAMPLE_GAMES[0]?.pgn ?? '';
  const initialPlaybackSpeed = options?.defaultPlaybackSpeed ?? 1200;

  const [parsedPgn, setParsedPgn] = useState<ParsedPgn>(() => parsePgn(defaultPgnString));
  const [currentPly, setCurrentPly] = useState<number>(0);
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(initialPlaybackSpeed);

  // Compute the current XiangqiGame instance by replaying moves up to currentPly
  const currentGame = useMemo<XiangqiGame>(() => {
    const game = new XiangqiGame(parsedPgn.initialFen);
    for (let i = 0; i < currentPly && i < parsedPgn.mainLine.length; i++) {
      const node = parsedPgn.mainLine[i];
      if (node) {
        game.makeMove(node.move.from, node.move.to);
      }
    }
    return game;
  }, [parsedPgn, currentPly]);

  const totalPlies = parsedPgn.mainLine.length;
  const currentTurn = currentGame.getTurn();
  const isInCheck = currentGame.isCheck();

  // Legal move destination squares for currently selected piece
  const legalDestinations = useMemo<Position[]>(() => {
    if (!selectedSquare) return [];
    return currentGame
      .getLegalMoves()
      .filter((m) => m.from.row === selectedSquare.row && m.from.col === selectedSquare.col)
      .map((m) => m.to);
  }, [currentGame, selectedSquare]);

  // Track previous ply to distinguish single move steps from multi-ply jumps
  const prevPlyRef = useRef<number>(currentPly);
  const isJump = Math.abs(currentPly - prevPlyRef.current) > 1;

  useEffect(() => {
    prevPlyRef.current = currentPly;
  }, [currentPly]);

  // Last move played
  const lastMove = useMemo<{ from: Position; to: Position; piece: Piece; captured?: Piece | undefined } | null>(() => {
    if (currentPly === 0 || parsedPgn.mainLine.length === 0) return null;
    const node = parsedPgn.mainLine[currentPly - 1];
    if (!node) return null;
    return {
      from: node.move.from,
      to: node.move.to,
      piece: node.move.piece,
      captured: node.move.captured,
    };
  }, [currentPly, parsedPgn.mainLine]);

  // Auto-playback interval loop
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setCurrentPly((prev) => {
        if (prev >= totalPlies) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, playbackSpeed);

    return () => clearInterval(interval);
  }, [isPlaying, totalPlies, playbackSpeed]);

  // Navigation handlers
  const goToPly = useCallback((ply: number) => {
    setIsPlaying(false);
    setSelectedSquare(null);
    setCurrentPly(Math.max(0, Math.min(totalPlies, ply)));
  }, [totalPlies]);

  const goToFirst = useCallback(() => goToPly(0), [goToPly]);
  const goToPrev = useCallback(() => goToPly(currentPly - 1), [goToPly, currentPly]);
  const goToNext = useCallback(() => goToPly(currentPly + 1), [goToPly, currentPly]);
  const goToLast = useCallback(() => goToPly(totalPlies), [goToPly, totalPlies]);
  const togglePlay = useCallback(() => setIsPlaying((p) => !p), []);

  const annotateMove = useCallback((ply: number, glyph: string | null) => {
    setParsedPgn((prev) => {
      const newMainLine = prev.mainLine.map((node) => {
        if (node.ply !== ply) return node;
        const currentNags = [...(node.nags || [])];
        let updatedNags: string[];
        if (glyph === null) {
          updatedNags = currentNags.filter((n) => !['!', '?!', '?', '??', '!!', '!?'].includes(n));
        } else {
          const otherNags = currentNags.filter((n) => !['!', '?!', '?', '??', '!!', '!?'].includes(n));
          if (currentNags.includes(glyph)) {
            updatedNags = otherNags;
          } else {
            updatedNags = [...otherNags, glyph];
          }
        }
        return {
          ...node,
          nags: updatedNags,
        };
      });
      return {
        ...prev,
        mainLine: newMainLine,
      };
    });
  }, []);

  const resetSession = useCallback((newPgn?: ParsedPgn) => {
    if (newPgn) {
      setParsedPgn(newPgn);
    }
    setCurrentPly(0);
    setSelectedSquare(null);
    setIsPlaying(false);
  }, []);

  const loadPgn = useCallback(
    (
      pgnString: string,
      onSuccess?: (parsed: ParsedPgn) => void
    ): { success: boolean; errors: string[] } => {
      try {
        const parsed = parsePgn(pgnString);
        if (parsed.errors.length > 0 && parsed.mainLine.length === 0) {
          return { success: false, errors: parsed.errors };
        }
        setParsedPgn(parsed);
        setCurrentPly(0);
        setSelectedSquare(null);
        setIsPlaying(false);
        if (onSuccess) {
          onSuccess(parsed);
        }
        return { success: true, errors: [] };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        return { success: false, errors: [msg] };
      }
    },
    []
  );

  return {
    parsedPgn,
    setParsedPgn,
    currentPly,
    setCurrentPly,
    selectedSquare,
    setSelectedSquare,
    isPlaying,
    setIsPlaying,
    playbackSpeed,
    setPlaybackSpeed,
    currentGame,
    totalPlies,
    currentTurn,
    isInCheck,
    legalDestinations,
    lastMove,
    isJump,
    goToPly,
    goToFirst,
    goToPrev,
    goToNext,
    goToLast,
    togglePlay,
    annotateMove,
    resetSession,
    loadPgn,
  };
}
