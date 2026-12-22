// @vitest-environment happy-dom
/**
 * Tests that `useXiangqiAudio` consumers follow the shared sound service.
 *
 * @packageDocumentation
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { useXiangqiAudio } from '../modules/audio/useXiangqiAudio';
import { audioService } from '../modules/audio/audio-service';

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

function SoundButton() {
  const { soundEnabled, toggleSound } = useXiangqiAudio();
  return <button type="button" data-sound-enabled={String(soundEnabled)} onClick={toggleSound} />;
}

describe('useXiangqiAudio', () => {
  it('keeps a mounted consumer synchronized when sound is toggled', () => {
    const initial = audioService.getSettings().enabled;
    act(() => root.render(<SoundButton />));
    const button = host.querySelector('button')!;
    expect(button.getAttribute('data-sound-enabled')).toBe(String(initial));

    act(() => button.click());
    expect(button.getAttribute('data-sound-enabled')).toBe(String(!initial));

    act(() => button.click());
    expect(button.getAttribute('data-sound-enabled')).toBe(String(initial));
  });
});
