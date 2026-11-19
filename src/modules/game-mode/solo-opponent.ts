import type { SoloMatchSnapshot } from '@xiangqi-forge/core/game-mode';

/** Live solo parameters. Only a restored match pins the saved engine build. */
export type SoloOpponent = Omit<SoloMatchSnapshot['opponent'], 'engine'> & {
  engine?: SoloMatchSnapshot['opponent']['engine'];
};
