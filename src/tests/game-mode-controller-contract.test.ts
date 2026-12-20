/**
 * Guards the controller contract against the controller implementation.
 *
 * @remarks
 * `game-mode-controller-types.ts` is written by hand: it states what callers may use,
 * independently of how the hook happens to build it. That freedom is also a risk — add an
 * action to the hook and forget the interface, and every caller still compiles while the
 * documented surface lies. The assertion below is checked by `bun check`, not at runtime, so a
 * divergence fails `bun run typecheck` even though the behavioural tests stay green.
 *
 * @packageDocumentation
 */
import { describe, expectTypeOf, it } from 'bun:test';
import { useGameModeController } from '../modules/game-mode/useGameModeController';
import type { GameModeController } from '../modules/game-mode/game-mode-controller-types';

describe('contrat du contrôleur de mode', () => {
  it('décrit exactement ce que le hook retourne', () => {
    expectTypeOf<ReturnType<typeof useGameModeController>>().toEqualTypeOf<GameModeController>();
  });

  it('ne déclare ni ne cache aucune clé', () => {
    expectTypeOf<keyof ReturnType<typeof useGameModeController>>().toEqualTypeOf<
      keyof GameModeController
    >();
  });
});
