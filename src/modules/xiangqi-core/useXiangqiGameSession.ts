/**
 * Connects the pure Xiangqi game model to React replay and selection state.
 *
 * @remarks
 * This is the core module's stateful boundary: timers and audio are coordinated
 * here, while move legality and board transitions remain in the game model.
 *
 * @packageDocumentation
 */
import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  useLayoutEffect,
  type Dispatch,
  type SetStateAction,
} from 'react';
import {
  XiangqiGame,
  type Position,
  type PieceColor,
  type Piece,
} from '@xiangqi-forge/core/xiangqi-core';
import { parsePgn, type ParsedPgn } from '@xiangqi-forge/core/pgn-parser';
/*
 * Direct module import, not the `game-database` barrel: the barrel builds the
 * sample list from the whole built-in catalog, which must stay out of the
 * entry chunk until the lazy database browser asks for it. The record below
 * is the same featured game that heads `SAMPLE_GAMES` (asserted in tests).
 */
import { DAN_TI_PAO_GAME } from '../game-database/dan-ti-pao-game';
import { audioService } from '../audio';

/** Initial content and playback defaults for {@link useXiangqiGameSession}. */
export interface UseXiangqiGameSessionOptions {
  readonly initialPgnString?: string | undefined;
  readonly defaultPlaybackSpeed?: number | undefined;
  readonly initialPly?: number | undefined;
}

/** Game state and navigation actions exposed by {@link useXiangqiGameSession}. */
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
  /**
   * FEN of every main-line position, indexed by ply: entry `0` is the initial
   * position and entry `n` the position reached after the n-th half-move.
   */
  readonly positionFens: readonly string[];
  readonly totalPlies: number;
  readonly currentTurn: PieceColor;
  readonly isInCheck: boolean;
  readonly legalDestinations: Position[];
  readonly lastMove: {
    from: Position;
    to: Position;
    piece: Piece;
    captured?: Piece | undefined;
  } | null;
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
    onSuccess?: (parsed: ParsedPgn) => void,
  ) => { success: boolean; errors: string[] };
}

interface CachedGameSnapshots {
  initialFen: string;
  games: XiangqiGame[];
  moveSignatures: string[];
}

function getMoveSignature(from: Position, to: Position): string {
  return `${from.row},${from.col}->${to.row},${to.col}`;
}

/**
 * Manages the current PGN, replay controls, selection, and derived Xiangqi position.
 *
 * @param options Optional initial PGN and playback settings.
 * @returns Current game session state and actions.
 * @remarks
 * Position snapshots are cached per ply to keep replay navigation constant-time after
 * the move line has been calculated. Forward single-ply navigation also plays move audio.
 */
export function useXiangqiGameSession(options?: UseXiangqiGameSessionOptions): XiangqiGameSession {
  const defaultPgnString = options?.initialPgnString ?? DAN_TI_PAO_GAME.pgn;
  const initialPlaybackSpeed = options?.defaultPlaybackSpeed ?? 1200;
  const initialPly = options?.initialPly ?? 0;

  const [parsedPgn, setParsedPgn] = useState<ParsedPgn>(() => parsePgn(defaultPgnString));
  const [currentPly, setCurrentPly] = useState<number>(initialPly);
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(initialPlaybackSpeed);

  // Snapshot cache ref to enable incremental updates when moves are appended or undone
  const cacheRef = useRef<CachedGameSnapshots>({
    initialFen: '',
    games: [],
    moveSignatures: [],
  });

  // Precompute and memoize XiangqiGame snapshots for every ply (0..N) in O(1) lookup during navigation
  const gamesByPly = useMemo<XiangqiGame[]>(() => {
    const cached = cacheRef.current;
    const initialFen = parsedPgn.initialFen;
    const mainLine = parsedPgn.mainLine;

    const isSameInitialFen = cached.initialFen === initialFen;
    const incomingSignatures: string[] = mainLine.map((node) =>
      getMoveSignature(node.move.from, node.move.to),
    );

    let validPrefix = 0;
    if (isSameInitialFen) {
      const maxCheck = Math.min(cached.moveSignatures.length, incomingSignatures.length);
      while (
        validPrefix < maxCheck &&
        cached.moveSignatures[validPrefix] === incomingSignatures[validPrefix]
      ) {
        validPrefix++;
      }
    }

    // Reuse valid snapshots prefix up to validPrefix
    const games: XiangqiGame[] =
      isSameInitialFen && cached.games.length > validPrefix
        ? cached.games.slice(0, validPrefix + 1)
        : [new XiangqiGame(initialFen)];

    // Incrementally play any remaining moves beyond validPrefix
    for (let i = validPrefix; i < mainLine.length; i++) {
      const node = mainLine[i];
      const previousGame = games[i];
      if (!node || !previousGame) break;

      const nextGame = previousGame.clone();
      nextGame.makeMove(node.move.from, node.move.to);
      games.push(nextGame);
    }

    cacheRef.current = {
      initialFen,
      games,
      moveSignatures: incomingSignatures,
    };

    return games;
  }, [parsedPgn.initialFen, parsedPgn.mainLine]);

  // Compute the current XiangqiGame instance in O(1) from the snapshot cache
  const currentGame = useMemo<XiangqiGame>(() => {
    const safePly = Math.max(0, Math.min(gamesByPly.length - 1, currentPly));
    const cachedGame = gamesByPly[safePly];
    if (cachedGame) {
      return cachedGame;
    }
    const fallback = gamesByPly[0];
    if (fallback) {
      return fallback;
    }
    return new XiangqiGame(parsedPgn.initialFen);
  }, [gamesByPly, currentPly, parsedPgn.initialFen]);

  // Stable identity of each main-line position, used to key per-position data
  const positionFens = useMemo<readonly string[]>(
    () => gamesByPly.map((game) => game.getFen()),
    [gamesByPly],
  );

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

  // Track previous ply to distinguish single move steps from multi-ply jumps and play tactile sound
  const prevPlyRef = useRef<number>(currentPly);
  const isInitialMountRef = useRef<boolean>(true);
  const isJump = Math.abs(currentPly - prevPlyRef.current) > 1;

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      prevPlyRef.current = currentPly;
      return;
    }

    // Play tactile sound feedback only when advancing forward by exactly 1 ply
    if (currentPly === prevPlyRef.current + 1 && currentPly > 0) {
      const node = parsedPgn.mainLine[currentPly - 1];
      if (node) {
        const isCapture = Boolean(node.move.captured);
        const isCheck = Boolean(node.move.isCheck);
        audioService.playMoveOutcome(isCapture, isCheck);
      }
    }

    prevPlyRef.current = currentPly;
  }, [currentPly, parsedPgn.mainLine]);

  // Last move played
  const lastMove = useMemo<{
    from: Position;
    to: Position;
    piece: Piece;
    captured?: Piece | undefined;
  } | null>(() => {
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

  const totalPliesRef = useRef(totalPlies);
  useLayoutEffect(() => {
    totalPliesRef.current = totalPlies;
  }, [totalPlies]);

  // Navigation handlers
  const goToPly = useCallback((ply: number) => {
    setIsPlaying(false);
    setSelectedSquare(null);
    setCurrentPly(Math.max(0, Math.min(totalPliesRef.current, ply)));
  }, []);

  const goToFirst = useCallback(() => goToPly(0), [goToPly]);
  const goToPrev = useCallback(() => goToPly(currentPly - 1), [goToPly, currentPly]);
  const goToNext = useCallback(() => goToPly(currentPly + 1), [goToPly, currentPly]);
  const goToLast = useCallback(() => goToPly(totalPliesRef.current), [goToPly]);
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
          const otherNags = currentNags.filter(
            (n) => !['!', '?!', '?', '??', '!!', '!?'].includes(n),
          );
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
      onSuccess?: (parsed: ParsedPgn) => void,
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
    [],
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
    positionFens,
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
