// @vitest-environment happy-dom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import {
  SegmentedControl,
  mountSegmentedControl,
  type SegmentedControlOption,
} from '../modules/ui-primitives';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  host.remove();
});

function installMockSegmentGeometry(): () => void {
  const originalWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
  const originalHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  const originalLeft = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetLeft');

  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get() {
      return 60;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get() {
      return 36;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetLeft', {
    configurable: true,
    get(this: HTMLElement) {
      const parent = this.parentElement;
      if (!parent) return 0;
      const buttons = Array.from(parent.querySelectorAll('button[role="radio"]'));
      const idx = buttons.indexOf(this as HTMLButtonElement);
      return idx >= 0 ? idx * 64 : 0;
    },
  });

  return () => {
    if (originalWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalWidth);
    if (originalHeight)
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalHeight);
    if (originalLeft) Object.defineProperty(HTMLElement.prototype, 'offsetLeft', originalLeft);
  };
}

const SIDE_OPTIONS: readonly SegmentedControlOption<'red' | 'random' | 'black'>[] = [
  { value: 'red', label: 'Rouge', testId: 'seg-red' },
  { value: 'random', label: 'Aléatoire', testId: 'seg-random', disabled: true },
  { value: 'black', label: 'Noir', testId: 'seg-black' },
];

const ICON_OPTIONS: readonly SegmentedControlOption<'system' | 'light' | 'dark'>[] = [
  {
    value: 'system',
    label: 'Système',
    testId: 'opt-system',
    icon: <svg data-testid="icon-system" aria-hidden="true" />,
  },
  {
    value: 'light',
    label: 'Clair',
    testId: 'opt-light',
    icon: <svg data-testid="icon-light" aria-hidden="true" />,
  },
  {
    value: 'dark',
    label: 'Sombre',
    testId: 'opt-dark',
    icon: <svg data-testid="icon-dark" aria-hidden="true" />,
  },
];

describe('SegmentedControl', () => {
  it('renders default shape with radiogroup role, roving tabIndex, and sliding thumb track', () => {
    const onValueChange = vi.fn();
    act(() => {
      root.render(
        <SegmentedControl
          options={SIDE_OPTIONS}
          value="red"
          onValueChange={onValueChange}
          ariaLabel="Camp choisi"
          testId="side-segmented"
        />,
      );
    });

    const group = host.querySelector('[role="radiogroup"]') as HTMLElement;
    expect(group).not.toBeNull();
    expect(group.getAttribute('aria-label')).toBe('Camp choisi');
    expect(group.getAttribute('data-testid')).toBe('side-segmented');
    expect(group.className).toContain('ui-segmented-default');
    expect(group.querySelector('.ui-segmented-thumb')).not.toBeNull();
    expect(group.querySelector('.ui-segmented-thumb-inner')).not.toBeNull();

    const radios = Array.from(
      group.querySelectorAll('button[role="radio"]'),
    ) as HTMLButtonElement[];
    expect(radios.map((btn) => btn.textContent)).toEqual(['Rouge', 'Aléatoire', 'Noir']);
    expect(radios[0]?.getAttribute('aria-checked')).toBe('true');
    expect(radios[0]?.tabIndex).toBe(0);
    expect(radios[1]?.disabled).toBe(true);
    expect(radios[1]?.tabIndex).toBe(-1);
    expect(radios[2]?.getAttribute('aria-checked')).toBe('false');
    expect(radios[2]?.tabIndex).toBe(-1);

    act(() => {
      radios[2]?.click();
    });
    expect(onValueChange).toHaveBeenCalledWith('black');

    act(() => {
      radios[1]?.click();
    });
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('skips disabled segments during ArrowRight, ArrowLeft, Home, and End navigation', () => {
    const onValueChange = vi.fn();
    const Harness = () => {
      const [selected, setSelected] = useState<'red' | 'random' | 'black'>('red');
      return (
        <SegmentedControl
          options={SIDE_OPTIONS}
          value={selected}
          onValueChange={(next) => {
            setSelected(next);
            onValueChange(next);
          }}
          ariaLabel="Camp choisi"
        />
      );
    };

    act(() => {
      root.render(<Harness />);
    });

    const radios = Array.from(host.querySelectorAll('button[role="radio"]')) as HTMLButtonElement[];
    act(() => {
      radios[0]?.focus();
      radios[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(onValueChange).toHaveBeenLastCalledWith('black');
    expect(radios[2]?.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(radios[2]);

    act(() => {
      radios[2]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    });
    expect(onValueChange).toHaveBeenLastCalledWith('red');
    expect(radios[0]?.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(radios[0]);

    act(() => {
      radios[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    });
    expect(onValueChange).toHaveBeenLastCalledWith('black');
    expect(radios[2]?.getAttribute('aria-checked')).toBe('true');

    act(() => {
      radios[2]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    });
    expect(onValueChange).toHaveBeenLastCalledWith('red');
    expect(radios[0]?.getAttribute('aria-checked')).toBe('true');
  });

  it('exposes the group as focusable without adding it to the Tab order', () => {
    act(() => {
      root.render(
        <SegmentedControl
          options={SIDE_OPTIONS}
          value="red"
          onValueChange={vi.fn()}
          ariaLabel="Camp choisi"
        />,
      );
    });

    const group = host.querySelector('[role="radiogroup"]') as HTMLElement;
    expect(group.getAttribute('tabindex')).toBe('-1');
  });

  it('falls back to the first enabled option as tab stop when the selected option is disabled', () => {
    act(() => {
      root.render(
        <SegmentedControl
          options={SIDE_OPTIONS}
          value="random"
          onValueChange={vi.fn()}
          ariaLabel="Camp choisi"
        />,
      );
    });

    const radios = Array.from(host.querySelectorAll('button[role="radio"]')) as HTMLButtonElement[];
    expect(radios[1]?.disabled).toBe(true);
    expect(radios[1]?.getAttribute('aria-checked')).toBe('true');
    expect(radios[0]?.tabIndex).toBe(0);
    expect(radios[1]?.tabIndex).toBe(-1);
    expect(radios[2]?.tabIndex).toBe(-1);
  });

  it('uses the first enabled option as tab stop when no option matches the value', () => {
    act(() => {
      root.render(
        <SegmentedControl
          options={SIDE_OPTIONS}
          value={'inconnu' as 'red'}
          onValueChange={vi.fn()}
          ariaLabel="Camp choisi"
        />,
      );
    });

    const radios = Array.from(host.querySelectorAll('button[role="radio"]')) as HTMLButtonElement[];
    expect(radios[0]?.tabIndex).toBe(0);
    expect(radios[1]?.tabIndex).toBe(-1);
    expect(radios[2]?.tabIndex).toBe(-1);
  });

  it('renders pill shape with icon-only segments, aria-labels, and tooltip on focus / Escape', () => {
    const onValueChange = vi.fn();
    act(() => {
      root.render(
        <SegmentedControl
          shape="pill"
          options={ICON_OPTIONS}
          value="system"
          onValueChange={onValueChange}
          ariaLabel="Choisir le thème"
          testId="theme-segmented"
        />,
      );
    });

    const group = host.querySelector('[data-testid="theme-segmented"]') as HTMLElement;
    expect(group.className).toContain('ui-segmented-pill');

    const systemBtn = host.querySelector('[data-testid="opt-system"]') as HTMLButtonElement;
    expect(systemBtn.getAttribute('aria-label')).toBe('Système');
    expect(systemBtn.textContent).toBe('');
    expect(host.querySelector('[data-testid="icon-system"]')).not.toBeNull();

    act(() => {
      systemBtn.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });
    const tooltip = host.querySelector('[role="tooltip"]');
    expect(tooltip?.textContent).toBe('Système');

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    expect(host.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('repositions the sliding thumb when options reorder without changing value or shape', () => {
    const initialOptions: readonly SegmentedControlOption<'a' | 'b' | 'c'>[] = [
      { value: 'a', label: 'Un' },
      { value: 'b', label: 'Deux' },
      { value: 'c', label: 'Trois' },
    ];
    const reorderedOptions: readonly SegmentedControlOption<'a' | 'b' | 'c'>[] = [
      { value: 'c', label: 'Trois' },
      { value: 'b', label: 'Deux' },
      { value: 'a', label: 'Un' },
    ];

    const restoreGeometry = installMockSegmentGeometry();
    try {
      act(() => {
        root.render(
          <SegmentedControl
            options={initialOptions}
            value="a"
            onValueChange={vi.fn()}
            ariaLabel="Ordre"
          />,
        );
      });

      const thumb = host.querySelector('.ui-segmented-thumb') as HTMLElement;
      expect(thumb.style.transform).toBe('translate(0px, 0px)');

      act(() => {
        root.render(
          <SegmentedControl
            options={reorderedOptions}
            value="a"
            onValueChange={vi.fn()}
            ariaLabel="Ordre"
          />,
        );
      });

      expect(thumb.style.transform).toBe('translate(128px, 0px)');
    } finally {
      restoreGeometry();
    }
  });

  it('hides the thumb when the selected option disappears or mismatches, and shows it again once restored', () => {
    const allOptions: readonly SegmentedControlOption<'a' | 'b' | 'c'>[] = [
      { value: 'a', label: 'Un' },
      { value: 'b', label: 'Deux' },
      { value: 'c', label: 'Trois' },
    ];
    const withoutA: readonly SegmentedControlOption<'a' | 'b' | 'c'>[] = [
      { value: 'b', label: 'Deux' },
      { value: 'c', label: 'Trois' },
    ];

    const restoreGeometry = installMockSegmentGeometry();
    try {
      act(() => {
        root.render(
          <SegmentedControl
            options={allOptions}
            value="a"
            onValueChange={vi.fn()}
            ariaLabel="Sélection"
          />,
        );
      });

      const thumb = host.querySelector('.ui-segmented-thumb') as HTMLElement;
      expect(thumb.hidden).toBe(false);
      expect(thumb.style.display).toBe('');
      expect(thumb.style.transform).toBe('translate(0px, 0px)');

      act(() => {
        root.render(
          <SegmentedControl
            options={withoutA}
            value="a"
            onValueChange={vi.fn()}
            ariaLabel="Sélection"
          />,
        );
      });

      expect(thumb.hidden).toBe(true);
      expect(thumb.style.display).toBe('none');
      expect(thumb.style.transform).toBe('');

      act(() => {
        root.render(
          <SegmentedControl
            options={withoutA}
            value="c"
            onValueChange={vi.fn()}
            ariaLabel="Sélection"
          />,
        );
      });

      expect(thumb.hidden).toBe(false);
      expect(thumb.style.display).toBe('');
      expect(thumb.style.transform).toBe('translate(64px, 0px)');

      act(() => {
        root.render(
          <SegmentedControl
            options={allOptions}
            value={'inconnu' as 'a'}
            onValueChange={vi.fn()}
            ariaLabel="Sélection"
          />,
        );
      });

      expect(thumb.hidden).toBe(true);
      expect(thumb.style.display).toBe('none');
    } finally {
      restoreGeometry();
    }
  });
});

describe('mountSegmentedControl', () => {
  it('enhances a static radiogroup with thumb, selection handling, keyboard nav, and cleanup', () => {
    const container = document.createElement('div');
    container.className = 'demo-segmented';
    container.setAttribute('role', 'radiogroup');
    container.innerHTML = [
      '<button type="button" role="radio" aria-checked="true">Rouge</button>',
      '<button type="button" role="radio" aria-checked="false" disabled>Aléatoire</button>',
      '<button type="button" role="radio" aria-checked="false">Noir</button>',
    ].join('');
    host.appendChild(container);

    const onSelect = vi.fn();
    const cleanup = mountSegmentedControl(container, {
      thumbClassName: 'demo-segmented-thumb',
      thumbInnerClassName: 'demo-segmented-thumb-inner',
      onSelect,
    });

    expect(container.dataset.animated).toBe('true');
    expect(container.querySelector('.demo-segmented-thumb-inner')).not.toBeNull();

    const buttons = Array.from(
      container.querySelectorAll('button[role="radio"]'),
    ) as HTMLButtonElement[];
    buttons[0]?.focus();
    buttons[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(buttons[2]?.getAttribute('aria-checked')).toBe('true');
    expect(buttons[0]?.getAttribute('aria-checked')).toBe('false');
    expect(onSelect).toHaveBeenCalledWith(buttons[2], 2);

    buttons[0]?.click();
    expect(buttons[0]?.getAttribute('aria-checked')).toBe('true');

    cleanup();
    expect(container.dataset.animated).toBeUndefined();
    expect(container.querySelector('.demo-segmented-thumb')).toBeNull();
  });

  it('makes the container focusable without adding it to the Tab order', () => {
    const container = document.createElement('div');
    container.setAttribute('role', 'radiogroup');
    container.innerHTML = [
      '<button type="button" role="radio" aria-checked="true">Rouge</button>',
      '<button type="button" role="radio" aria-checked="false">Noir</button>',
    ].join('');
    host.appendChild(container);

    const cleanup = mountSegmentedControl(container);
    expect(container.tabIndex).toBe(-1);
    cleanup();
    expect(container.hasAttribute('tabindex')).toBe(false);
  });

  it('moves the tab stop to the first enabled radio when the checked radio is disabled', () => {
    const container = document.createElement('div');
    container.setAttribute('role', 'radiogroup');
    container.innerHTML = [
      '<button type="button" role="radio" aria-checked="false">Rouge</button>',
      '<button type="button" role="radio" aria-checked="true" disabled>Aléatoire</button>',
      '<button type="button" role="radio" aria-checked="false">Noir</button>',
    ].join('');
    host.appendChild(container);

    const cleanup = mountSegmentedControl(container);
    const buttons = Array.from(
      container.querySelectorAll('button[role="radio"]'),
    ) as HTMLButtonElement[];
    expect(buttons[0]?.tabIndex).toBe(0);
    expect(buttons[1]?.tabIndex).toBe(-1);
    expect(buttons[2]?.tabIndex).toBe(-1);

    cleanup();
  });

  it('moves the tab stop to the first enabled radio when no radio is checked and hides the thumb until a selection is made', async () => {
    const restoreGeometry = installMockSegmentGeometry();
    const container = document.createElement('div');
    container.setAttribute('role', 'radiogroup');
    container.innerHTML = [
      '<button type="button" role="radio" aria-checked="false" disabled>Rouge</button>',
      '<button type="button" role="radio" aria-checked="false">Aléatoire</button>',
      '<button type="button" role="radio" aria-checked="false">Noir</button>',
    ].join('');
    host.appendChild(container);

    const cleanup = mountSegmentedControl(container);
    try {
      const thumb = container.querySelector('.ui-segmented-thumb') as HTMLElement;
      const buttons = Array.from(
        container.querySelectorAll('button[role="radio"]'),
      ) as HTMLButtonElement[];
      expect(buttons[0]?.tabIndex).toBe(-1);
      expect(buttons[1]?.tabIndex).toBe(0);
      expect(buttons[2]?.tabIndex).toBe(-1);
      expect(thumb.hidden).toBe(true);
      expect(thumb.style.display).toBe('none');
      expect(thumb.style.transform).toBe('');

      buttons[2]?.click();
      expect(buttons[2]?.getAttribute('aria-checked')).toBe('true');
      expect(thumb.hidden).toBe(false);
      expect(thumb.style.display).toBe('');
      expect(thumb.style.transform).toBe('translate(128px, 0px)');

      buttons[2]?.setAttribute('aria-checked', 'false');
      await Promise.resolve();
      expect(buttons[1]?.tabIndex).toBe(0);
      expect(thumb.hidden).toBe(true);
      expect(thumb.style.display).toBe('none');
      expect(thumb.style.transform).toBe('');
    } finally {
      cleanup();
      restoreGeometry();
    }
  });
});
