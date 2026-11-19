/**
 * Pure screen-state projection for the zero-scroll shell architecture (roadmap D11).
 *
 * @remarks
 * Separates the landing hub (`home`), pre-game configuration (`setup`), and live
 * board or analysis workspace (`board`) without any router or DOM dependency so
 * both the web SPA and the future React Native app share identical navigation rules.
 *
 * @packageDocumentation
 */
import { MatchStatus, type GameMode } from './types';

/**
 * Mutually exclusive top-level application screens:
 *
 * - `'home'`: Dedicated landing screen (3 primary modes + "More" menu + quick preferences).
 * - `'setup'`: Pre-game configuration lobby (`humanVsBot`, `humanVsHumanLocal`, `lab`).
 * - `'board'`: Active play, replay, spectator, or analysis board screen.
 */
export type AppScreen = 'home' | 'setup' | 'board';

/**
 * Destination requested by a navigation action that may interrupt an active live match.
 */
export type NavigationTarget = GameMode | 'home';

/**
 * Primary game modes highlighted directly on the home screen, in display order.
 */
export const HOME_PRIMARY_MODES = ['humanVsBot', 'lab', 'analysis'] as const;

/** Union of the primary modes surfaced directly on the home screen. */
export type HomePrimaryMode = (typeof HOME_PRIMARY_MODES)[number];

/**
 * Secondary game modes grouped inside the home screen "More" menu, in display order.
 */
export const HOME_MORE_MODES = ['humanVsHumanLocal', 'botVsBot'] as const;

/** Union of the secondary modes grouped in the home screen "More" menu. */
export type HomeMoreMode = (typeof HOME_MORE_MODES)[number];

/**
 * Game modes configured on the dedicated boardless `setup` screen before play starts.
 */
export const SETUP_MODES = ['humanVsBot', 'humanVsHumanLocal', 'lab', 'botVsBot'] as const;

/** Union of the game modes that use the pre-game `setup` screen. */
export type SetupMode = (typeof SETUP_MODES)[number];

/**
 * Reports whether entering `mode` opens a pre-game setup screen before starting play.
 *
 * @param mode Game mode selected by the user.
 * @returns `true` (narrowing `mode` to {@link SetupMode}) for `humanVsBot`,
 * `humanVsHumanLocal`, `lab`, and `botVsBot`; `false` otherwise.
 */
export function modeUsesSetupScreen(mode: GameMode): mode is SetupMode {
  return (SETUP_MODES as readonly GameMode[]).includes(mode);
}

/**
 * Derives the active top-level screen from landing state, selected mode, and match status.
 *
 * @param isAtHome Whether the user is currently on the landing screen.
 * @param mode Selected game mode when not on the landing screen.
 * @param matchStatus Current match lifecycle state.
 * @returns The exclusive {@link AppScreen} to display.
 *
 * @example
 * ```ts
 * resolveAppScreen(true, 'analysis', 'idle'); // 'home'
 * resolveAppScreen(false, 'humanVsBot', 'setup'); // 'setup'
 * resolveAppScreen(false, 'humanVsBot', 'playing'); // 'board'
 * resolveAppScreen(false, 'analysis', 'idle'); // 'board'
 * ```
 */
export function resolveAppScreen(
  isAtHome: boolean,
  mode: GameMode,
  matchStatus: MatchStatus,
): AppScreen {
  if (isAtHome) {
    return 'home';
  }
  if (modeUsesSetupScreen(mode) && matchStatus === MatchStatus.SETUP) {
    return 'setup';
  }
  return 'board';
}

/**
 * Reports whether the background analysis engine should evaluate the displayed position.
 *
 * @param screen Active {@link AppScreen}.
 * @returns `false` on `'home'` and `'setup'` (avoiding unnecessary WASM startup on load
 * or during pre-game selection); `true` on `'board'`.
 */
export function shouldRunEngineOnScreen(screen: AppScreen): boolean {
  return screen === 'board';
}
