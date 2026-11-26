/**
 * Formats a commit timestamp as local date-time with its UTC offset.
 *
 * @remarks
 * Pure formatting for the development footer. The timezone is the runtime's
 * local timezone; the printed offset carries the sign the wall clock uses.
 *
 * @packageDocumentation
 */

/** Formats an ISO commit timestamp as `YYYY-MM-DD HH:mm:ss ±HH:mm` in local time. */
export function formatCommitTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  const offsetMinutes = -date.getTimezoneOffset();
  const offsetSign = offsetMinutes >= 0 ? '+' : '-';
  const absoluteOffsetMinutes = Math.abs(offsetMinutes);
  const timezoneOffset = `${offsetSign}${pad(Math.floor(absoluteOffsetMinutes / 60))}:${pad(absoluteOffsetMinutes % 60)}`;

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${timezoneOffset}`;
}
