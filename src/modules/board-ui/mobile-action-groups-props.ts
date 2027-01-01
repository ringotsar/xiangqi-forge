/**
 * Shared props of the mobile action bar button groups (issue #347, lot 5).
 *
 * @packageDocumentation
 */
import type { BoardCommandId } from './board-commands';
import type { MobileBoardActionBarProps } from './MobileBoardActionBar';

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
