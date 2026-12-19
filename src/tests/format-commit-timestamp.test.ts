/**
 * Tests the development footer's commit timestamp formatting.
 *
 * @packageDocumentation
 */
import { describe, expect, it } from 'bun:test';
import { formatCommitTimestamp } from '../modules/board-ui/format-commit-timestamp';

const pad = (value: number): string => String(value).padStart(2, '0');

describe('formatCommitTimestamp', () => {
  it('formats an ISO timestamp as local date-time with a signed offset', () => {
    const iso = '2026-11-26T12:34:56.000Z';
    const date = new Date(iso);

    const formatted = formatCommitTimestamp(iso);
    expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} [+-]\d{2}:\d{2}$/);

    const [dayPart = '', timePart = ''] = formatted.split(' ');
    expect(dayPart).toBe(
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    );
    expect(timePart).toBe(
      `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
    );

    const offsetMinutes = -date.getTimezoneOffset();
    const offsetSign = offsetMinutes >= 0 ? '+' : '-';
    const absolute = Math.abs(offsetMinutes);
    expect(
      formatted.endsWith(`${offsetSign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`),
    ).toBe(true);
  });
});
