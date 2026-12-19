/**
 * Presentation primitives shared by every module of the application: the dialog
 * shell every window sits in, and the player colour tokens.
 *
 * @remarks
 * A leaf module: it imports React and nothing else from the application. Any module
 * may depend on it, and it must never depend on one — that is what lets `game-mode`,
 * `game-review` and `solo-game` render dialogs without importing `board-ui`, and what
 * removes the two folder cycles the architecture roadmap recorded.
 *
 * @packageDocumentation
 */
export { Alert, type AlertProps, type AlertTone } from './Alert';
export { Badge, type BadgeProps, type BadgeTone } from './Badge';
export { Button, type ButtonProps, type ButtonShape, type ButtonVariant } from './Button';
export { FOCUS_OUTLINE_CLASS } from './focus-outline';
export { Field, type FieldControlProps, type FieldProps } from './Field';
export { IconButton, type IconButtonProps, type IconButtonVariant } from './IconButton';
export { Input, type InputProps } from './Input';
export { Select, type SelectOption, type SelectProps } from './Select';
export { Textarea, type TextareaProps } from './Textarea';
export { Switch, type SwitchProps } from './Switch';
export {
  SegmentedControl,
  type SegmentedControlOption,
  type SegmentedControlProps,
  type SegmentedControlShape,
} from './SegmentedControl';
export {
  SEGMENTED_THUMB_BOUNCE_KEYFRAMES,
  SEGMENTED_THUMB_BOUNCE_OPTIONS,
  hideSegmentedThumb,
  isSegmentedReducedMotion,
  mountSegmentedControl,
  resolveSegmentedNextIndex,
  syncSegmentedThumb,
  type MountSegmentedControlOptions,
} from './segmented-control-behavior';
export { Tooltip, type TooltipPlacement, type TooltipProps } from './Tooltip';
export { ModalShell, type ModalShellProps } from './ModalShell';
export { BLACK_PLAYER_COLOR, RED_PLAYER_COLOR } from './player-colors';
export {
  ADAPTIVE_DRAWER_MAX_OPTIONS,
  ADAPTIVE_DRAWER_MIN_OPTIONS,
  isAdaptiveDrawerOptionCount,
  useAnimatedPresence,
} from './useAnimatedPresence';
