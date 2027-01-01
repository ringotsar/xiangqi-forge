/**
 * One option row of the {@link Select} listbox: label, selected check and
 * pointer/keyboard activation, disabled state included.
 *
 * @remarks
 * Extracted from `Select.tsx` (issue #347, lot 10). The row owns only its
 * presentation; focus and selection decisions stay in `Select`.
 *
 * @packageDocumentation
 */
import type { ReactElement } from 'react';
import type { SelectOption } from './Select';

const CheckIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

function getOptionClassName(
  isSelected: boolean,
  isFocused: boolean,
  isDisabled: boolean,
  isMobileDrawer: boolean,
): string {
  const mobileClass = isMobileDrawer ? 'max-sm:min-h-11 max-sm:px-4 max-sm:py-2.5 ' : '';
  if (isDisabled) {
    return `px-3 py-2.5 ${mobileClass}text-sm flex items-center justify-between gap-3 opacity-50 cursor-not-allowed text-text-secondary`;
  }
  let stateClass = 'text-text-primary hover:bg-surface-sheet-item-hover';
  if (isSelected) {
    stateClass = 'bg-red-50 dark:bg-red-950/45 text-red-900 dark:text-red-200 font-semibold';
  } else if (isFocused) {
    stateClass = 'bg-surface-sheet-item-hover text-text-primary';
  }
  return `px-3 py-2.5 ${mobileClass}text-sm flex items-center justify-between gap-3 cursor-pointer transition-colors ${stateClass}`;
}

interface SelectOptionRowProps<T extends string> {
  readonly option: SelectOption<T>;
  readonly optionId: string;
  readonly isSelected: boolean;
  readonly isFocused: boolean;
  readonly isMobileDrawer: boolean;
  readonly onFocusOption: () => void;
  readonly onSelectOption: (option: SelectOption<T>) => void;
}

export function SelectOptionRow<T extends string>({
  option,
  optionId,
  isSelected,
  isFocused,
  isMobileDrawer,
  onFocusOption,
  onSelectOption,
}: SelectOptionRowProps<T>): ReactElement {
  const isDisabled = Boolean(option.disabled);
  return (
    <li
      id={optionId}
      role="option"
      aria-selected={isSelected}
      {...(isDisabled ? { 'aria-disabled': true } : {})}
      data-value={option.value}
      data-active={isFocused ? 'true' : undefined}
      onMouseEnter={() => {
        if (!isDisabled) onFocusOption();
      }}
      onClick={() => onSelectOption(option)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelectOption(option);
        }
      }}
      className={getOptionClassName(isSelected, isFocused, isDisabled, isMobileDrawer)}
    >
      <span className="min-w-0 truncate">{option.label}</span>
      <CheckIcon
        className={`w-4 h-4 shrink-0 text-red-700 dark:text-red-400 ${
          isSelected ? '' : 'invisible'
        }`}
      />
    </li>
  );
}
