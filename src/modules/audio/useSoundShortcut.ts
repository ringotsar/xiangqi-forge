/**
 * Mutes and unmutes the application with the `M` key.
 *
 * @remarks
 * The shortcut is a desktop affordance — it needs a physical keyboard, and the
 * mobile surfaces already offer the same toggle in the `⋯` options. It is
 * mounted once, above the screens, so it works on the landing screen, the
 * preparation and the board alike, and it stays out of the way of text fields,
 * open dialogs and modified keys (see `keyboard/shortcuts.ts`).
 *
 * @packageDocumentation
 */
import { useEffect } from 'react';
import { isPlainKey, isShortcutUnavailable } from '../keyboard/shortcuts';

/** Options of {@link useSoundShortcut}. */
export interface SoundShortcutOptions {
  /** Applies the flip; typically `toggleSound` from `useXiangqiAudio`. */
  readonly onToggle: () => void;
}

/**
 * Installs the `M` shortcut while the component is mounted.
 *
 * @param options Action that flips the mute state.
 */
export function useSoundShortcut({ onToggle }: SoundShortcutOptions): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (!isPlainKey(event, 'm') || isShortcutUnavailable(event)) return;
      event.preventDefault();
      onToggle();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onToggle]);
}
