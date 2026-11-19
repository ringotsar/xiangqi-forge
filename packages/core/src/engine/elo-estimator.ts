/**
 * Estimates engine strength from its selected mode and search configuration.
 *
 * @remarks
 * The result is a UI-facing estimate, not a measured rating or part of engine
 * search execution.
 *
 * @packageDocumentation
 */
import type { EngineSettings } from './settings';

/** Descriptive strength tier assigned to an estimated Elo rating. */
export type EloCategory =
  | 'beginner'
  | 'amateur'
  | 'club'
  | 'regionalMaster'
  | 'nationalMaster'
  | 'grandmaster'
  | 'superGrandmaster'
  | 'supercomputer';

/** Engine strength estimate and its display category. */
export interface EloEstimationResult {
  readonly elo: number;
  readonly category: EloCategory;
  readonly isCloud: boolean;
  readonly progressPercent: number;
}

/**
 * Maps an Elo rating to a Xiangqi/chess strength category.
 *
 * @param elo Estimated rating.
 * @returns The category whose threshold contains the rating.
 */
export function getEloCategory(elo: number): EloCategory {
  if (elo >= 3050) return 'supercomputer';
  if (elo >= 2800) return 'superGrandmaster';
  if (elo >= 2500) return 'grandmaster';
  if (elo >= 2200) return 'nationalMaster';
  if (elo >= 1900) return 'regionalMaster';
  if (elo >= 1600) return 'club';
  if (elo >= 1300) return 'amateur';
  return 'beginner';
}

/**
 * Estimates the operational playing strength (Elo) of the engine based on
 * chosen calculation mode and fine-tuned search parameters.
 *
 * Parameters modeled:
 * 1. Engine mode (HCE, NNUE, ChessDB cloud tablebase, Custom API)
 * 2. Search depth (ply)
 * 3. Search time (seconds per move)
 * 4. MultiPV width (lines > 1 disable aggressive alpha-beta pruning)
 * 5. Threads (Lazy SMP parallel efficiency)
 * 6. Hash size (transposition table collision reduction)
 *
 * @param settings Validated engine settings to model.
 * @param hardwareCores Available hardware concurrency; defaults to four cores.
 * @returns Estimated rating, category, cloud flag, and normalized progress percentage.
 * @remarks
 * This is a configuration-based estimate for display, not a measured playing-strength test.
 */
export function estimateEngineElo(
  settings: EngineSettings,
  hardwareCores = 4,
): EloEstimationResult {
  const mode = settings.engineMode ?? 'fairy-stockfish-hce';

  // 1. ChessDB Cloud Mode
  // Pre-computed cluster opening book & endgame tablebases (depth 30-60+).
  // Local hardware settings (depth, time, threads, hash) are non-applicable.
  if (mode === 'chessdb') {
    const elo = 3150;
    return {
      elo,
      category: 'supercomputer',
      isCloud: true,
      progressPercent: 98,
    };
  }

  // 2. Custom API Cloud Mode
  // Dedicated remote cluster or server running native C++ binary (e.g. Pikafish AVX2).
  if (mode === 'custom-api') {
    let baseElo = 3050;
    if (settings.depth > 0) {
      baseElo += (settings.depth - 22) * 15;
    }
    // MultiPV penalty on remote server
    baseElo += (settings.multiPv - 1) * -35;
    const elo = Math.max(2600, Math.min(3350, Math.round(baseElo)));
    return {
      elo,
      category: getEloCategory(elo),
      isCloud: true,
      progressPercent: Math.min(100, Math.max(10, Math.round(((elo - 800) / (3200 - 800)) * 100))),
    };
  }

  // 3. Local WASM Engines: Fairy-Stockfish NNUE vs Fairy-Stockfish HCE
  const isNnue = mode === 'fairy-stockfish-nnue';

  // Base reference ratings at depth 18, 4s, 2 threads, 128MB hash, MultiPV 1
  const baseElo = isNnue ? 2450 : 1900;

  // Determine effective depth:
  // If depth is fixed (> 0), use it directly.
  // If depth is 0 (unlimited), estimate effective depth reached given searchTimeSeconds.
  let effDepth: number;
  if (settings.depth > 0) {
    effDepth = settings.depth;
  } else if (settings.searchTimeSeconds === 0) {
    // Infinite / deep analysis
    effDepth = isNnue ? 26 : 28;
  } else {
    // Logarithmic depth progression as a function of allocated thinking time
    const timeFactor = Math.log2(Math.max(1, settings.searchTimeSeconds));
    effDepth = isNnue
      ? Math.min(30, Math.round(14 + timeFactor * 3.5))
      : Math.min(32, Math.round(16 + timeFactor * 4.0));
  }

  // Depth scaling:
  // Steeper drops below reference depth 18, moderate gains above.
  let depthDelta: number;
  if (effDepth <= 18) {
    const penaltyPerPly = isNnue ? 55 : 50;
    depthDelta = -(18 - effDepth) * penaltyPerPly;
  } else {
    const gainPerPly = isNnue ? 35 : 25;
    depthDelta = (effDepth - 18) * gainPerPly;
  }

  // Time modifier (when depth is fixed, allocated time still bounds search quality)
  let timeDelta = 0;
  if (settings.depth > 0) {
    if (settings.searchTimeSeconds === 0) {
      timeDelta = 30;
    } else if (settings.searchTimeSeconds === 1) {
      timeDelta = isNnue ? -45 : -35;
    } else if (settings.searchTimeSeconds === 2) {
      timeDelta = isNnue ? -20 : -15;
    } else if (settings.searchTimeSeconds === 4) {
      timeDelta = 0; // Reference
    } else if (settings.searchTimeSeconds <= 8) {
      timeDelta = isNnue ? 25 : 20;
    } else {
      timeDelta = isNnue ? 40 : 30;
    }
  }

  // MultiPV penalty:
  // Exploring multiple lines prevents aggressive alpha-beta pruning
  const multiPvPenalties = isNnue ? [0, 0, -60, -100, -135, -165] : [0, 0, -45, -80, -110, -135];
  const clampedMpv = Math.max(1, Math.min(5, settings.multiPv));
  const mpvDelta = multiPvPenalties[clampedMpv] ?? 0;

  // Threads scaling:
  // Parallel Lazy SMP speedup bounded by client hardware cores
  const effectiveThreads = Math.max(1, Math.min(settings.threads, hardwareCores));
  let threadDelta: number;
  if (effectiveThreads <= 1) {
    threadDelta = isNnue ? -30 : -25;
  } else if (effectiveThreads === 2) {
    threadDelta = 0; // Reference
  } else if (effectiveThreads < 8) {
    threadDelta = isNnue ? 40 : 30;
  } else if (effectiveThreads < 12) {
    threadDelta = isNnue ? 75 : 50;
  } else {
    threadDelta = isNnue ? 95 : 65;
  }

  // Hash table memory scaling:
  // Larger hash buffers mitigate evictions in middlegame / endgames
  let hashDelta: number;
  if (settings.hashSizeMb <= 16) {
    hashDelta = isNnue ? -30 : -25;
  } else if (settings.hashSizeMb <= 32) {
    hashDelta = isNnue ? -15 : -10;
  } else if (settings.hashSizeMb <= 64) {
    hashDelta = 0; // Reference
  } else if (settings.hashSizeMb <= 128) {
    hashDelta = 15;
  } else if (settings.hashSizeMb <= 256) {
    hashDelta = 25;
  } else {
    hashDelta = 35;
  }

  // Aggregate and clamp to realistic Elo floors/ceilings
  const rawElo = baseElo + depthDelta + timeDelta + mpvDelta + threadDelta + hashDelta;
  const minElo = isNnue ? 1100 : 900;
  const maxElo = isNnue ? 2850 : 2250;
  const elo = Math.max(minElo, Math.min(maxElo, Math.round(rawElo)));

  const category = getEloCategory(elo);
  const progressPercent = Math.min(
    100,
    Math.max(5, Math.round(((elo - 800) / (3200 - 800)) * 100)),
  );

  return {
    elo,
    category,
    isCloud: false,
    progressPercent,
  };
}
