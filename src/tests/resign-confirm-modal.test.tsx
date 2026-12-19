// @vitest-environment happy-dom
/**
 * Tests the shared resignation confirmation dialog.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { ResignConfirmModal } from '../modules/game-mode/ResignConfirmModal';
import { LanguageProvider } from '../modules/i18n';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function show(isOpen = true) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  act(() => {
    root.render(
      <LanguageProvider>
        <ResignConfirmModal isOpen={isOpen} onConfirm={onConfirm} onCancel={onCancel} />
      </LanguageProvider>,
    );
  });
  return { onConfirm, onCancel };
}

function click(testId: string): void {
  const button = host.querySelector(`[data-testid="${testId}"]`);
  expect(button).not.toBeNull();
  act(() => (button as HTMLElement).click());
}

describe('ResignConfirmModal', () => {
  it('renders nothing while closed', () => {
    show(false);

    expect(host.querySelector('[data-testid="resign-confirm-modal"]')).toBeNull();
  });

  it('asks the question and states that the game cannot be resumed', () => {
    show();

    const dialog = host.querySelector('[data-testid="resign-confirm-modal"]');
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain('Abandonner la partie ?');
    expect(dialog?.textContent).toContain('ne peut pas être reprise');
  });

  it('confirms the resignation only when the user asks for it', () => {
    const { onConfirm, onCancel } = show();

    click('resign-confirm-btn');

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels from the button, the close icon and the Escape key', () => {
    const { onConfirm, onCancel } = show();

    click('resign-confirm-cancel-btn');
    click('resign-confirm-close-btn');
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });

    expect(onCancel).toHaveBeenCalledTimes(3);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
