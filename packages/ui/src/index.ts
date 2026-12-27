/**
 * Presentation primitives shared by Xiangqi Forge web applications: dialog
 * shell, controls, feedback primitives, and player colour tokens.
 *
 * @remarks
 * A leaf web package (`@xiangqi-forge/ui`): it imports React, React DOM, and
 * `@xiangqi-forge/design` only — never any host application module.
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
export { LOGO_SVG_URL } from './brand-assets';
export {
  ADAPTIVE_DRAWER_MAX_OPTIONS,
  ADAPTIVE_DRAWER_MIN_OPTIONS,
  isAdaptiveDrawerOptionCount,
  useAnimatedPresence,
} from './useAnimatedPresence';
