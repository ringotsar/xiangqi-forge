/**
 * Target theme preset card selector (`§6.5.2`, `ThemeSelector.tsx`).
 *
 * @packageDocumentation
 */
import React, { useRef, useState } from 'react';

type PresetId = 'bois-imperial' | 'jade-nocturne' | 'ivoire-classique';

const PRESETS: readonly {
  readonly id: PresetId;
  readonly label: string;
  readonly subtitle: string;
  readonly description: string;
  readonly bg: string;
  readonly grid: string;
  readonly redFill: string;
  readonly redStroke: string;
  readonly blackFill: string;
  readonly blackStroke: string;
}[] = [
  {
    id: 'bois-imperial',
    label: 'Bois impérial',
    subtitle: 'Bois clair · Traditionnel',
    description: 'plateau bois chaleureux et pièces traditionnelles contrastées.',
    bg: '#f3d9a8',
    grid: '#8b5a2b',
    redFill: '#fff7e6',
    redStroke: '#b91c1c',
    blackFill: '#f8fafc',
    blackStroke: '#1e293b',
  },
  {
    id: 'jade-nocturne',
    label: 'Jade nocturne',
    subtitle: 'Ardoise · Moderne',
    description: 'plateau ardoise sombre et pions lisibles en faible luminosité.',
    bg: '#1e293b',
    grid: '#64748b',
    redFill: '#450a0a',
    redStroke: '#f87171',
    blackFill: '#0f172a',
    blackStroke: '#cbd5e1',
  },
  {
    id: 'ivoire-classique',
    label: 'Ivoire classique',
    subtitle: 'Parchemin · Occidental',
    description: 'plateau parchemin sobre et symboles occidentaux.',
    bg: '#faf6ee',
    grid: '#64748b',
    redFill: '#fffdf9',
    redStroke: '#991b1b',
    blackFill: '#fffdf9',
    blackStroke: '#0f172a',
  },
];

/** Accessible radiogroup theme-preset selector with SVG miniature previews. */
export const ThemeSelectorDemo: React.FC = () => {
  const [selected, setSelected] = useState<PresetId>('bois-imperial');
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const activePreset = PRESETS.find((item) => item.id === selected) ?? PRESETS[0];

  const moveSelection = (index: number, focus: boolean): void => {
    const target = PRESETS[(index + PRESETS.length) % PRESETS.length];
    if (!target) return;
    setSelected(target.id);
    if (focus) refs.current[(index + PRESETS.length) % PRESETS.length]?.focus();
  };

  return (
    <div className="demo-theme-selector" id="demo-theme-selector">
      <div
        className="demo-theme-grid"
        role="radiogroup"
        aria-label="Sélecteur de thème avec vignette d'aperçu"
        id="demo-theme-radiogroup"
      >
        {PRESETS.map((preset, index) => {
          const checked = preset.id === selected;
          return (
            <button
              key={preset.id}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              className="demo-theme-card"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              data-theme-preset={preset.id}
              data-theme-label={preset.label}
              onClick={() => moveSelection(index, false)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                  event.preventDefault();
                  moveSelection(index + 1, true);
                } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  moveSelection(index - 1, true);
                }
              }}
            >
              <svg className="demo-theme-swatch" viewBox="0 0 44 44" aria-hidden="true">
                <rect width="44" height="44" rx="6" fill={preset.bg} />
                <path d="M8 14h28M8 30h28M14 8v28M30 8v28" stroke={preset.grid} strokeWidth="1" />
                <circle
                  cx="16"
                  cy="28"
                  r="7"
                  fill={preset.redFill}
                  stroke={preset.redStroke}
                  strokeWidth="1.5"
                />
                <circle
                  cx="29"
                  cy="16"
                  r="7"
                  fill={preset.blackFill}
                  stroke={preset.blackStroke}
                  strokeWidth="1.5"
                />
              </svg>
              <span className="demo-theme-info">
                <strong>{preset.label}</strong>
                <span>{preset.subtitle}</span>
              </span>
              <span className="demo-theme-check" aria-hidden="true">
                ✓
              </span>
            </button>
          );
        })}
      </div>
      <div className="demo-theme-preview" id="demo-theme-preview" data-theme-preset={selected}>
        {PRESETS.map((preset) => (
          <div key={preset.id} className="demo-theme-preview-item" data-preview-preset={preset.id}>
            <strong>Aperçu actif : {preset.label}</strong> — {preset.description}
          </div>
        ))}
      </div>
      <span className="small" role="status" aria-live="polite" id="demo-theme-status">
        Thème sélectionné : {activePreset?.label}.
      </span>
    </div>
  );
};
