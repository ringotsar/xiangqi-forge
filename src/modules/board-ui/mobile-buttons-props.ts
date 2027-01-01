/**
 * Shared props of the mobile action bar and its button groups (issue #347, lot 5).
 *
 * @remarks
 * The action bar props live here, beside the button-group props derived from them, so the
 * type graph stays acyclic: `MobileBoardActionBar` imports the groups, the groups import
 * these types, and this module imports no component module.
 *
 * @packageDocumentation
 */
import type { GameMode, MatchStatus } from '@xiangqi-forge/core/game-mode';
import type { BoardCommand, BoardCommandId } from './board-commands';

export type MobileSheetTab = 'moves' | 'analysis' | 'aids' | 'options';

export interface MobileBoardActionBarProps {
  gameMode: GameMode;
  matchStatus: MatchStatus;
  totalPlies: number;
  isPlaying: boolean;
  /** Commands offered on this board, from `boardCommandsFor`. */
  commands: readonly BoardCommand[];
  activeLabAidCount: number;
  isReviewLoading: boolean;
  onFirst: () => void;
  onPrev: () => void;
  onNext: () => void;
  onLast: () => void;
  onTogglePlay: () => void;
  onUndo: () => void;
  /** Toggles the humanVsBot pause (human-vs-bot only, PMB-06); the pause button renders only when offered. */
  onPauseToggle?: () => void;
  /** True while the humanVsBot match is paused: the workspace is inert under the veil and the bar button keeps its Pause icon/label. */
  isHumanVsBotPaused?: boolean;
  /** Leave (PMB-07): saves the humanVsBot match and returns home; renders only when offered. */
  onLeave?: () => void;
  onOfferDraw: () => void;
  onClaim60MovesDraw: () => void;
  onResign: () => void;
  onRestart: () => void;
  onReconfigure: () => void;
  onStartReview: () => void;
  onOpenSheet: (tab: MobileSheetTab) => void;
  /** Layout variant: bottom `'bar'` (portrait) or compact side `'rail'` (landscape). @defaultValue 'bar' */
  layout?: 'bar' | 'rail';
}

/** Shared shell offers/availability plus callbacks the button groups consume. */
export interface MobileButtonsProps extends Omit<
  MobileBoardActionBarProps,
  'commands' | 'matchStatus' | 'onPauseToggle' | 'onLeave' | 'layout'
> {
  readonly isEnded: boolean;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  readonly playDisabled: boolean;
  /** True when the board model offers this command. */
  readonly offers: (id: BoardCommandId) => boolean;
  /** True when the board model both offers and enables this command. */
  readonly can: (id: BoardCommandId) => boolean;
  readonly onPauseToggle: MobileBoardActionBarProps['onPauseToggle'] | undefined;
  readonly onLeave: MobileBoardActionBarProps['onLeave'] | undefined;
  readonly layout: MobileBoardActionBarProps['layout'] | undefined;
}
