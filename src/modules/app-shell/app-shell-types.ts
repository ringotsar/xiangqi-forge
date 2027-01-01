/**
 * Shared types of the application shell: the four wired sessions and the
 * window/sidebar states the shell surfaces open and close.
 *
 * @remarks
 * Extracted from `App.tsx`, which stays the only place sessions are declared
 * (`AGENTS.md` §5.10): these types only describe what the shell components
 * receive, they hold no state and run no hook.
 *
 * @packageDocumentation
 */
import type { Dispatch, MutableRefObject, ReactNode, SetStateAction } from 'react';
import type { useXiangqiGameSession } from '../xiangqi-core/useXiangqiGameSession';
import type { GameModeController } from '../game-mode';
import type { useEngineAnalysis } from '../engine/useEngineAnalysis';
import type { useGameReviewSession } from '../game-review/useGameReviewSession';
import type { MobileSheetTab } from '../board-ui/MobileBoardActionBar';

/** Core game session (PGN data, navigation, selection). */
export type GameSession = ReturnType<typeof useXiangqiGameSession>;
/** Engine analysis session. */
export type EngineSession = ReturnType<typeof useEngineAnalysis>;
/** Automated game review session. */
export type ReviewSession = ReturnType<typeof useGameReviewSession>;

/** The four sessions `App.tsx` wires, passed to the shell components. */
export interface AppSessions {
  gameSession: GameSession;
  gameModeController: GameModeController;
  engineAnalysis: EngineSession;
  gameReviewSession: ReviewSession;
}

/** Modal, sidebar and mobile-sheet states owned by the shell. */
export interface AppWindows {
  isImportModalOpen: boolean;
  setIsImportModalOpen: Dispatch<SetStateAction<boolean>>;
  modalInitialTab: 'database' | 'import';
  setModalInitialTab: Dispatch<SetStateAction<'database' | 'import'>>;
  isGeneralSettingsOpen: boolean;
  setIsGeneralSettingsOpen: Dispatch<SetStateAction<boolean>>;
  isSettingsModalOpen: boolean;
  setIsSettingsModalOpen: Dispatch<SetStateAction<boolean>>;
  isLicenseModalOpen: boolean;
  setIsLicenseModalOpen: Dispatch<SetStateAction<boolean>>;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: Dispatch<SetStateAction<boolean>>;
  mobileSheetOpen: boolean;
  setMobileSheetOpen: Dispatch<SetStateAction<boolean>>;
  mobileSheetTab: MobileSheetTab;
  setMobileSheetTab: Dispatch<SetStateAction<MobileSheetTab>>;
  isSidebarCollapsed: boolean;
  toggleSidebar: () => void;
  openDatabaseModal: () => void;
  openImportModal: () => void;
}

/** Analysis-aid visibility switches of the board workspace. */
export interface BoardWorkspaceAids {
  evaluationBar: boolean;
  evaluationGraph: boolean;
  bestMoveArrow: boolean;
  engineBanner: boolean;
}

/** Tab of the mobile bottom sheet. */
export type { MobileSheetTab };

/** Fragment a route adds next to the shared modals. */
export type SharedModalsSlot = ReactNode;

/** Board stage container reference, shared with the fit observer. */
export type BoardStageRef = MutableRefObject<HTMLDivElement | null>;
