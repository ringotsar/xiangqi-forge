// @vitest-environment happy-dom
/**
 * Covers the bottom-sheet dialog wrapper: always-bottom placement, sheet
 * panel shape (square bottom corners) and appearance merging.
 * Behaviour inherited from ModalShell is covered by modal-shell.test.tsx.
 *
 * @packageDocumentation
 */
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { BottomSheetDialog } from '@xiangqi-forge/ui';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

function renderSheet(props: Partial<React.ComponentProps<typeof BottomSheetDialog>> = {}) {
  const onClose = props.onClose ?? vi.fn();
  act(() => {
    root.render(
      <BottomSheetDialog isOpen testId="sheet" onClose={onClose} {...props}>
        <p>Contenu</p>
      </BottomSheetDialog>,
    );
  });
  const dialog = host.querySelector<HTMLElement>('[data-testid="sheet"]')!;
  const panel = dialog.firstElementChild as HTMLElement;
  return { onClose, dialog, panel };
}

function classTokens(element: HTMLElement): string[] {
  return element.className.split(/\s+/).filter(Boolean);
}

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
    {} as DOMRect,
  ] as unknown as DOMRectList);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.removeAttribute('style');
  vi.restoreAllMocks();
});

describe('BottomSheetDialog', () => {
  it('renders nothing when closed', () => {
    act(() => {
      root.render(
        <BottomSheetDialog isOpen={false} testId="sheet" onClose={vi.fn()}>
          <p>Contenu</p>
        </BottomSheetDialog>,
      );
    });
    expect(host.querySelector('[data-testid="sheet"]')).toBeNull();
  });

  it('anchors the backdrop at the bottom edge at every width (mobile drawer)', () => {
    const { dialog } = renderSheet();
    const tokens = classTokens(dialog);
    expect(tokens).toContain('items-end');
    expect(tokens).toContain('p-0');
    expect(tokens).not.toContain('items-center');
    expect(tokens).not.toContain('sm:items-center');
    expect(tokens).not.toContain('sm:p-4');
  });

  it('gives the panel square bottom corners (top corners rounded only)', () => {
    const { panel } = renderSheet();
    const tokens = classTokens(panel);
    expect(tokens).toContain('w-full');
    expect(tokens).toContain('rounded-t-3xl');
    expect(tokens).not.toContain('rounded-3xl');
    expect(tokens).not.toContain('rounded-b-3xl');
    expect(tokens).not.toContain('sm:rounded-3xl');
  });

  it('merges the caller appearance classes after the sheet shape', () => {
    const { panel } = renderSheet({ panelClassName: 'bg-surface-sheet p-5 shadow-xl' });
    const tokens = classTokens(panel);
    expect(tokens).toContain('bg-surface-sheet');
    expect(tokens).toContain('p-5');
    expect(tokens).toContain('shadow-xl');
    expect(panel.className.indexOf('rounded-t-3xl')).toBeLessThan(
      panel.className.indexOf('bg-surface-sheet'),
    );
  });
});
