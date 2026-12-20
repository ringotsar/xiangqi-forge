/**
 * Form field wrapper primitive (`comp-champ`) associating a `<label>` with its
 * control (`htmlFor` / `id`) and linking any error message via `aria-describedby`.
 *
 * @packageDocumentation
 */
import React, { useEffect, useId, useRef } from 'react';
import { Select } from './Select';

/** Props passed to the render-prop or cloned child inside {@link Field}. */
export interface FieldControlProps {
  readonly id?: string;
  readonly 'aria-describedby'?: string;
  readonly 'aria-invalid'?: boolean;
  readonly 'aria-labelledby'?: string;
}

/** Props accepted by {@link Field}. */
export interface FieldProps {
  /** Visible label for the form control. */
  readonly label: string;
  /** Optional error message displayed below the control. */
  readonly error?: string;
  /** Optional helper text displayed when there is no error. */
  readonly hint?: string;
  /** Control element (e.g. `Input`, `Select`, `Textarea`). */
  readonly children: React.ReactElement<FieldControlProps>;
  /** Optional extra class names for the wrapper. */
  readonly className?: string;
}

function isCustomSelectElement(element: React.ReactElement<FieldControlProps>): boolean {
  const elementType: unknown = element.type;
  if (elementType === Select) return true;
  if (typeof elementType === 'object' && elementType !== null && 'type' in elementType) {
    return elementType.type === Select;
  }
  return false;
}

/**
 * Wraps a form control with an associated `<label>` and optional error/hint text.
 */
export const Field: React.FC<FieldProps> = ({ label, error, hint, children, className = '' }) => {
  const generatedId = useId();
  const labelId = useId();
  const labelRef = useRef<HTMLSpanElement>(null);
  const controlId = children.props.id ?? generatedId;
  const messageId = useId();
  const hasMessage = Boolean(error || hint);
  const isCustomSelect = isCustomSelectElement(children);

  useEffect(() => {
    const labelElement = labelRef.current;
    if (!isCustomSelect || !labelElement) return;
    // Focus the combobox trigger on label click without exposing the label as a button
    // or triggering a native <label htmlFor> synthetic click that opens the listbox.
    const handleLabelClick = () => {
      document.getElementById(controlId)?.focus();
    };
    labelElement.addEventListener('click', handleLabelClick);
    return () => {
      labelElement.removeEventListener('click', handleLabelClick);
    };
  }, [isCustomSelect, controlId]);

  const existingDescribedBy = children.props['aria-describedby'];
  const describedBy = hasMessage
    ? [existingDescribedBy, messageId].filter(Boolean).join(' ')
    : existingDescribedBy;

  const control = React.cloneElement(children, {
    id: controlId,
    ...(isCustomSelect ? { 'aria-labelledby': labelId } : {}),
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    ...(error ? { 'aria-invalid': true } : {}),
  });

  let messageNode: React.ReactNode = null;
  if (error) {
    messageNode = (
      <p id={messageId} role="alert" className="text-xs text-red-700 dark:text-red-400">
        {error}
      </p>
    );
  } else if (hint) {
    messageNode = (
      <p id={messageId} className="text-xs text-text-secondary">
        {hint}
      </p>
    );
  }

  return (
    <div className={`flex flex-col gap-1.5 ${className}`.trim()}>
      {isCustomSelect ? (
        <span
          ref={labelRef}
          id={labelId}
          className="text-xs font-bold text-text-primary cursor-default"
        >
          {label}
        </span>
      ) : (
        <label htmlFor={controlId} className="text-xs font-bold text-text-primary">
          {label}
        </label>
      )}
      {control}
      {messageNode}
    </div>
  );
};
