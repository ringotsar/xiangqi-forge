import type { HumanVsBotMatchSnapshot } from '@xiangqi-forge/core/game-mode';
import type { OpponentMoveRequest } from '../engine/opponent-engine';

/** Live solo parameters. Only a restored match pins the saved engine build. */
export type SoloOpponent = Omit<HumanVsBotMatchSnapshot['opponent'], 'engine'> & {
  engine?: HumanVsBotMatchSnapshot['opponent']['engine'];
};

/**
 * Engine build and resources frozen for one solo match.
 *
 * @remarks
 * The bot plays with the build, thread count and hash size read when the match
 * starts. A settings change therefore applies to the next match, never to a
 * search already running: reconfiguring threads or a hash table under a live
 * search would invalidate it, and a provider switch would silently swap the
 * opponent mid-game. A restored match keeps the engine build it was saved with.
 */
export type SoloEngineResources = Pick<OpponentMoveRequest, 'engine' | 'threads' | 'hashSizeMb'>;
