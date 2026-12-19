// @vitest-environment happy-dom
/**
 * Tests the `M` mute shortcut and its shared keyboard guards.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { useSoundShortcut } from '../modules/audio/useSoundShortcut';
import { useXiangqiAudio } from '../modules/audio/useXiangqiAudio';
import { audioService } from '../modules/audio/audio-service';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root;
let host: HTMLDivElement;

function Harness({ onToggle }: { onToggle: () => void }) {
  useSoundShortcut({ onToggle });
  return <div />;
}

function mount(onToggle: () => void): void {
  act(() => root.render(<Harness onToggle={onToggle} />));
}

/** Dispatches a keydown the way the browser does, from `target`. */
function press(init: KeyboardEventInit, target: EventTarget = window): void {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));
  });
}

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

describe('M mutes and unmutes', () => {
  it('flips the sound on m and M, whatever the case of the keyboard state', () => {
    const onToggle = vi.fn();
    mount(onToggle);

    press({ key: 'm' });
    press({ key: 'M' });

    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  it('ignores every other key', () => {
    const onToggle = vi.fn();
    mount(onToggle);

    press({ key: 'n' });
    press({ key: 'Enter' });
    press({ key: ' ' });

    expect(onToggle).not.toHaveBeenCalled();
  });

  it('leaves the browser shortcuts alone when a modifier is held', () => {
    const onToggle = vi.fn();
    mount(onToggle);

    press({ key: 'm', ctrlKey: true });
    press({ key: 'm', metaKey: true });
    press({ key: 'm', altKey: true });

    expect(onToggle).not.toHaveBeenCalled();
  });

  it('never fires while the user is typing', () => {
    const onToggle = vi.fn();
    mount(onToggle);
    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    document.body.append(input, textarea);

    press({ key: 'm' }, input);
    press({ key: 'm' }, textarea);
    input.remove();
    textarea.remove();

    expect(onToggle).not.toHaveBeenCalled();
  });

  it('never fires while a dialog owns the keyboard', () => {
    const onToggle = vi.fn();
    mount(onToggle);
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.append(dialog);

    press({ key: 'm' });
    dialog.remove();

    expect(onToggle).not.toHaveBeenCalled();
  });

  it('stops listening once unmounted', () => {
    const onToggle = vi.fn();
    mount(onToggle);
    act(() => root.unmount());

    press({ key: 'm' });

    expect(onToggle).not.toHaveBeenCalled();
    // The shared root is re-created for the teardown of the next test.
    root = createRoot(host);
  });
});

describe('M is wired to the real sound service', () => {
  it('mutes and restores the application sound', () => {
    const initial = audioService.getSettings().enabled;
    mount(() => audioService.toggleEnabled());

    press({ key: 'm' });
    expect(audioService.getSettings().enabled).toBe(!initial);

    press({ key: 'm' });
    expect(audioService.getSettings().enabled).toBe(initial);
  });

  it('keeps newly mounted useXiangqiAudio consumers synchronized when M toggles sound', () => {
    const initial = audioService.getSettings().enabled;
    function ToolbarWithShortcut() {
      const { soundEnabled, toggleSound } = useXiangqiAudio();
      useSoundShortcut({ onToggle: toggleSound });
      return <button type="button" data-sound-enabled={String(soundEnabled)} />;
    }

    act(() => root.render(<ToolbarWithShortcut />));
    const button = host.querySelector('button')!;
    expect(button.getAttribute('data-sound-enabled')).toBe(String(initial));

    press({ key: 'm' });
    expect(button.getAttribute('data-sound-enabled')).toBe(String(!initial));

    press({ key: 'm' });
    expect(button.getAttribute('data-sound-enabled')).toBe(String(initial));
  });
});
