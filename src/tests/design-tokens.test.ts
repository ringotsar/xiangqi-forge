/**
 * Tests semantic board overlay token completeness, contrast, fallbacks, and zero hardcoded colors.
 *
 * @packageDocumentation
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BOARD_THEMES,
  DARK_BOARD_OVERLAY_TOKENS,
  LIGHT_BOARD_OVERLAY_TOKENS,
  computeContrastRatio,
  resolveBoardOverlayTokens,
  type BoardOverlayTokens,
  type BoardTheme,
} from '@xiangqi-forge/design/themes';

const OVERLAY_ROLES: readonly (keyof BoardOverlayTokens)[] = [
  'lastMoveFrom',
  'lastMoveTo',
  'checkWarning',
  'selectedSquare',
  'legalTargetQuiet',
  'legalTargetCapture',
  'pvArrow',
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const FILL_VALUE_RE = /^(?:none|#[0-9a-fA-F]{6}|rgba\(\d+,\s*\d+,\s*\d+,\s*0?\.\d+\))$/;

describe('Design overlay tokens (C-09)', () => {
  it('resolves all seven semantic overlay roles with valid fill and stroke for every board theme', () => {
    for (const theme of Object.values(BOARD_THEMES)) {
      const tokens = resolveBoardOverlayTokens(theme);
      for (const role of OVERLAY_ROLES) {
        const pair = tokens[role];
        expect(pair.stroke, `${theme.id}.${role}.stroke`).toMatch(HEX_COLOR_RE);
        expect(pair.fill, `${theme.id}.${role}.fill`).toMatch(FILL_VALUE_RE);
      }
    }
  });

  it('guarantees WCAG 2.1 graphical contrast (>= 3.0:1) between every overlay stroke and its board background', () => {
    for (const theme of Object.values(BOARD_THEMES)) {
      const tokens = resolveBoardOverlayTokens(theme);
      for (const role of OVERLAY_ROLES) {
        const ratio = computeContrastRatio(theme.boardBg, tokens[role].stroke);
        expect(ratio, `${theme.id}.${role} on ${theme.boardBg}`).not.toBeNull();
        expect(
          ratio ?? 0,
          `${theme.id}.${role} (${tokens[role].stroke}) on ${theme.boardBg}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('uses distinct crimson-safe non-red check warning on red-lacquer', () => {
    const lacquer = BOARD_THEMES['red-lacquer']!;
    const tokens = resolveBoardOverlayTokens(lacquer);
    expect(tokens.checkWarning.stroke).not.toBe('#ef4444');
    expect(tokens.legalTargetCapture.stroke).not.toBe('#ef4444');
  });

  it('falls back by boardBg luminance for unknown custom themes and supports partial overrides', () => {
    const customDark: BoardTheme = {
      ...BOARD_THEMES['classic-wood']!,
      id: 'custom-night',
      boardBg: '#111827',
    };
    expect(resolveBoardOverlayTokens(customDark)).toEqual(DARK_BOARD_OVERLAY_TOKENS);

    const customLight: BoardTheme = {
      ...BOARD_THEMES['classic-wood']!,
      id: 'custom-ivory',
      boardBg: '#f8fafc',
      overlays: {
        pvArrow: { fill: '#4338ca', stroke: '#4338ca' },
      },
    };
    const resolvedLight = resolveBoardOverlayTokens(customLight);
    expect(resolvedLight.pvArrow).toEqual({ fill: '#4338ca', stroke: '#4338ca' });
    expect(resolvedLight.lastMoveFrom).toEqual(LIGHT_BOARD_OVERLAY_TOKENS.lastMoveFrom);
  });

  it('keeps BoardHighlights.tsx free of hardcoded hex or rgba color literals', () => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/modules/board-ui/BoardHighlights.tsx'),
      'utf-8',
    );
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\s*\(/);
  });
});
