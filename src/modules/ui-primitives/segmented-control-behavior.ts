/**
 * Shared DOM behavior, spring thumb animation, and keyboard navigation helpers
 * for segmented radio controls (`SegmentedControl` and `design-system.html`).
 *
 * Kept free of React, JSX, color literals, and external imports so it can be
 * bundled both by the application and by `scripts/ci/design-system-rules.ts`.
 */

/** Keyframes applied to the inner thumb wrapper on horizontal transitions. */
export const SEGMENTED_THUMB_BOUNCE_KEYFRAMES: Keyframe[] = [
  { transform: 'scale(1, 1)', offset: 0 },
  { transform: 'scale(0.94, 0.87)', offset: 0.36 },
  { transform: 'scale(1.018, 1.015)', offset: 0.76 },
  { transform: 'scale(1, 1)', offset: 1 },
];

/** Web Animations timing options matching the bouncy spring curve. */
export const SEGMENTED_THUMB_BOUNCE_OPTIONS: KeyframeAnimationOptions = {
  duration: 280,
  easing: 'cubic-bezier(0.22, 1.22, 0.36, 1)',
  fill: 'none',
};

/** Options for mounting thumb positioning and interactions on a segmented container. */
export interface MountSegmentedControlOptions {
  /** Selector matching each segment button inside the root container. */
  buttonSelector?: string;
  /** Selector matching the bounding box measured for the sliding thumb. */
  slotSelector?: string;
  /** CSS class name assigned to the injected thumb element. */
  thumbClassName?: string;
  /** CSS class name assigned to the inner animated wrapper inside the thumb. */
  thumbInnerClassName?: string;
  /** Whether clicking or keyboard-navigating updates DOM selection state directly. */
  manageSelection?: boolean;
  /** Callback invoked after a segment is activated via click or keyboard. */
  onSelect?: (button: HTMLButtonElement, index: number) => void;
}

/**
 * Resolves the next enabled segment index for horizontal radiogroup keyboard navigation.
 *
 * @param buttons - Candidate segment buttons in visual order.
 * @param currentIndex - Currently focused or checked segment index.
 * @param key - KeyboardEvent key (`ArrowRight`, `ArrowDown`, `ArrowLeft`, `ArrowUp`, `Home`, `End`).
 * @returns Target index to activate, or `-1` when no enabled segment matches or the key is unhandled.
 */
export function resolveSegmentedNextIndex(
  buttons: readonly HTMLButtonElement[],
  currentIndex: number,
  key: string,
): number {
  const count = buttons.length;
  if (count === 0) return -1;

  const isEnabled = (index: number): boolean => {
    const button = buttons[index];
    return Boolean(button) && !button.disabled && button.getAttribute('aria-disabled') !== 'true';
  };

  if (key === 'Home') {
    for (let i = 0; i < count; i += 1) {
      if (isEnabled(i)) return i;
    }
    return -1;
  }

  if (key === 'End') {
    for (let i = count - 1; i >= 0; i -= 1) {
      if (isEnabled(i)) return i;
    }
    return -1;
  }

  const step =
    key === 'ArrowRight' || key === 'ArrowDown'
      ? 1
      : key === 'ArrowLeft' || key === 'ArrowUp'
        ? -1
        : 0;
  if (step === 0) return -1;

  const origin = currentIndex >= 0 && currentIndex < count ? currentIndex : 0;
  for (let offset = 1; offset <= count; offset += 1) {
    const candidate = (origin + step * offset + count) % count;
    if (isEnabled(candidate)) return candidate;
  }
  return -1;
}

/**
 * Returns whether the environment requests reduced motion.
 */
export function isSegmentedReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Resolves the slot element wrapping a segment button when measuring the thumb.
 */
function resolveSlotElement(
  root: HTMLElement,
  activeButton: HTMLElement,
  slotSelector: string,
): HTMLElement {
  const explicitSlot = slotSelector ? activeButton.closest<HTMLElement>(slotSelector) : null;
  if (explicitSlot) return explicitSlot;
  if (activeButton.parentElement && activeButton.parentElement !== root) {
    return activeButton.parentElement;
  }
  return activeButton;
}

/**
 * Hides the sliding thumb when no segment is checked so it never points at an unselected option.
 *
 * @param thumb - Sliding thumb outer element.
 * @param thumbInner - Optional inner animated wrapper whose running animations are cancelled.
 */
export function hideSegmentedThumb(thumb: HTMLElement, thumbInner?: HTMLElement): void {
  delete thumb.dataset.sliding;
  if (thumbInner && typeof thumbInner.getAnimations === 'function') {
    for (const animation of thumbInner.getAnimations()) {
      animation.cancel();
    }
  }
  thumb.hidden = true;
  thumb.style.display = 'none';
  thumb.style.width = '';
  thumb.style.height = '';
  thumb.style.transform = '';
}

/**
 * Measures the active segment slot and positions the sliding thumb element over it.
 *
 * @param root - Segmented radiogroup container element.
 * @param thumb - Sliding thumb outer element.
 * @param thumbInner - Inner element receiving the spring squash-and-stretch animation.
 * @param activeButton - Active radio button element.
 * @param slotSelector - Selector for the measured slot wrapper around a button.
 * @param animate - Whether to animate the horizontal move when geometry changed.
 */
export function syncSegmentedThumb(
  root: HTMLElement,
  thumb: HTMLElement,
  thumbInner: HTMLElement,
  activeButton: HTMLElement,
  slotSelector: string,
  animate: boolean,
): void {
  const wasHidden = thumb.hidden || thumb.style.display === 'none';
  if (wasHidden) {
    thumb.style.transition = 'none';
    thumb.hidden = false;
    thumb.style.display = '';
  }

  const slot = resolveSlotElement(root, activeButton, slotSelector);
  const isPill =
    root.classList.contains('ui-segmented-pill') || root.classList.contains('demo-segmented--pill');
  const thumbWidth = slot.offsetWidth;
  const thumbHeight = isPill ? Math.max(0, root.clientHeight - 6) : activeButton.offsetHeight;
  if (thumbWidth <= 0 || thumbHeight <= 0) {
    if (wasHidden) thumb.style.transition = '';
    return;
  }

  root.dataset.animated = 'true';
  const thumbX = slot.offsetLeft;
  const thumbY = isPill ? (root.clientHeight - thumbHeight) / 2 : slot.offsetTop;

  if (!animate || wasHidden || isSegmentedReducedMotion()) {
    delete thumb.dataset.sliding;
    thumb.style.transition = 'none';
    thumb.style.width = `${thumbWidth}px`;
    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translate(${thumbX}px, ${thumbY}px)`;
    void thumb.offsetWidth;
    thumb.style.transition = '';
    return;
  }

  thumb.dataset.sliding = 'true';
  thumb.style.width = `${thumbWidth}px`;
  thumb.style.height = `${thumbHeight}px`;
  thumb.style.transform = `translate(${thumbX}px, ${thumbY}px)`;

  if (typeof thumbInner.getAnimations === 'function') {
    for (const animation of thumbInner.getAnimations()) {
      animation.cancel();
    }
  }
  if (typeof thumbInner.animate === 'function') {
    thumbInner.animate(SEGMENTED_THUMB_BOUNCE_KEYFRAMES, SEGMENTED_THUMB_BOUNCE_OPTIONS);
  }
}

/**
 * Enhances a `[role="radiogroup"]` segmented control container with animated thumb
 * tracking, roving `tabIndex`, resize/font reflow syncing, and optional DOM click &
 * keyboard selection management.
 *
 * @param root - Container element (`role="radiogroup"`), or `null` for a safe no-op.
 * @param options - Optional class names, selectors, and selection callbacks.
 * @returns Cleanup function that disconnects observers and removes listeners.
 */
export function mountSegmentedControl(
  root: HTMLElement | null,
  options: MountSegmentedControlOptions = {},
): () => void {
  if (!root) return () => {};

  const buttonSelector = options.buttonSelector ?? 'button[role="radio"]';
  const slotSelector = options.slotSelector ?? '[data-segmented-slot], .demo-segmented-slot';
  const thumbClassName = options.thumbClassName ?? 'ui-segmented-thumb';
  const thumbInnerClassName = options.thumbInnerClassName ?? 'ui-segmented-thumb-inner';
  const manageSelection = options.manageSelection ?? true;

  let thumb = root.querySelector<HTMLElement>(`:scope > .${thumbClassName}`);
  let createdThumb = false;
  if (!thumb) {
    thumb = document.createElement('span');
    thumb.className = thumbClassName;
    thumb.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('span');
    inner.className = thumbInnerClassName;
    thumb.appendChild(inner);
    root.insertBefore(thumb, root.firstChild);
    createdThumb = true;
  }

  let thumbInner = thumb.querySelector<HTMLElement>(`.${thumbInnerClassName}`);
  if (!thumbInner) {
    thumbInner = document.createElement('span');
    thumbInner.className = thumbInnerClassName;
    thumb.appendChild(thumbInner);
  }

  root.dataset.animated = 'true';
  const addedTabIndex = !root.hasAttribute('tabindex');
  if (addedTabIndex) {
    root.setAttribute('tabindex', '-1');
  }

  const getButtons = (): HTMLButtonElement[] =>
    Array.from(root.querySelectorAll<HTMLButtonElement>(buttonSelector));

  const isButtonEnabled = (button: HTMLButtonElement): boolean =>
    !button.disabled && button.getAttribute('aria-disabled') !== 'true';

  const syncRovingTabIndex = (buttons: readonly HTMLButtonElement[]): void => {
    const active = buttons.find(
      (button) => button.getAttribute('aria-checked') === 'true' && isButtonEnabled(button),
    );
    const tabStop = active ?? buttons.find(isButtonEnabled) ?? null;
    for (const button of buttons) {
      button.tabIndex = button === tabStop ? 0 : -1;
    }
  };

  // Applique immédiatement le tab stop : sans cela, un bouton désactivé coché
  // resterait atteignable par Tab jusqu'au premier requestAnimationFrame. Et masque
  // la pastille sans attendre rAF si aucune radio n'est cochée au montage.
  const initialButtons = getButtons();
  syncRovingTabIndex(initialButtons);
  if (!initialButtons.some((button) => button.getAttribute('aria-checked') === 'true')) {
    hideSegmentedThumb(thumb, thumbInner);
  }

  let mutationObserver: MutationObserver | null = null;

  const syncActiveThumb = (animate: boolean): void => {
    if (!thumb || !thumbInner) return;
    const buttons = getButtons();
    syncRovingTabIndex(buttons);
    const active = buttons.find((button) => button.getAttribute('aria-checked') === 'true');
    if (!active) {
      hideSegmentedThumb(thumb, thumbInner);
      return;
    }
    syncSegmentedThumb(root, thumb, thumbInner, active, slotSelector, animate);
  };

  const activateButton = (
    target: HTMLButtonElement,
    buttons: readonly HTMLButtonElement[],
  ): void => {
    const index = buttons.indexOf(target);
    if (index < 0 || target.disabled || target.getAttribute('aria-disabled') === 'true') return;

    const prevChecked = buttons.find((button) => button.getAttribute('aria-checked') === 'true');
    if (manageSelection) {
      for (const button of buttons) {
        const isTarget = button === target;
        button.setAttribute('aria-checked', String(isTarget));
        button.tabIndex = isTarget ? 0 : -1;
      }
      mutationObserver?.takeRecords();
      syncActiveThumb(Boolean(prevChecked) && prevChecked !== target);
    }

    options.onSelect?.(target, index);
  };

  const handleTransitionEnd = (event: TransitionEvent): void => {
    if (event.target === thumb && event.propertyName === 'transform') {
      delete thumb.dataset.sliding;
    }
  };

  const handleClick = (event: MouseEvent): void => {
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>(buttonSelector)
        : null;
    if (!target || !root.contains(target)) return;
    activateButton(target, getButtons());
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>(buttonSelector)
        : null;
    if (!target || !root.contains(target)) return;
    const buttons = getButtons();
    const currentIndex = buttons.indexOf(target);
    const nextIndex = resolveSegmentedNextIndex(buttons, currentIndex, event.key);
    if (nextIndex < 0) return;

    const nextButton = buttons[nextIndex];
    if (!nextButton) return;
    event.preventDefault();
    activateButton(nextButton, buttons);
    nextButton.focus();
  };

  thumb.addEventListener('transitionend', handleTransitionEnd);
  root.addEventListener('click', handleClick);
  root.addEventListener('keydown', handleKeyDown);

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => syncActiveThumb(false));
    resizeObserver.observe(root);
  }

  if (typeof MutationObserver === 'function') {
    mutationObserver = new MutationObserver(() => syncActiveThumb(false));
    mutationObserver.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-checked', 'disabled', 'aria-disabled'],
    });
  }

  let disposed = false;
  let rafId = 0;
  if (typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(() => {
      if (!disposed) syncActiveThumb(false);
    });
  } else {
    syncActiveThumb(false);
  }

  const handleResize = (): void => syncActiveThumb(false);
  window.addEventListener('resize', handleResize);
  void document.fonts?.ready?.then(() => {
    if (!disposed) syncActiveThumb(false);
  });

  return () => {
    disposed = true;
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
    window.removeEventListener('resize', handleResize);
    thumb.removeEventListener('transitionend', handleTransitionEnd);
    root.removeEventListener('click', handleClick);
    root.removeEventListener('keydown', handleKeyDown);
    if (createdThumb) {
      thumb.remove();
    }
    if (addedTabIndex) {
      root.removeAttribute('tabindex');
    }
    delete root.dataset.animated;
  };
}
