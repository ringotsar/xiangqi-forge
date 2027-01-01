/**
 * Application shell: screens and windows `App.tsx` composes around the wired
 * sessions. The session declarations stay in `App.tsx` (`AGENTS.md` §5.10).
 *
 * @packageDocumentation
 */
export { AppSharedModals, type AppSharedModalsProps } from './AppSharedModals';
export { MobileAppHeader, type MobileAppHeaderProps } from './MobileAppHeader';
export { BoardWorkspace, type BoardWorkspaceProps } from './BoardWorkspace';
export { SetupRoute, type SetupRouteProps } from './SetupRoute';
export { MatchResultModals, type MatchResultModalsProps } from './MatchResultModals';
export { useAppWindows } from './useAppWindows';
export { useBoardCommandModel, type BoardCommandModelInput } from './useBoardCommandModel';
export {
  useHumanVsBotSuspense,
  type HumanVsBotMatchDraft,
  type HumanVsBotSuspenseInput,
} from './useHumanVsBotSuspense';
export type {
  AppSessions,
  AppWindows,
  BoardStageRef,
  BoardWorkspaceAids,
  EngineSession,
  GameSession,
  ReviewSession,
  SharedModalsSlot,
} from './app-shell-types';
