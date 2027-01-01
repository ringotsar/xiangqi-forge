/**
 * Grid of theme presets for one appearance category.
 *
 * @remarks
 * Extracted from `ThemeSelector.tsx` (issue #356, lot 2): the three category
 * grids (chinese, western, fantasy) shared the same card markup and differed
 * only by the preset list, the help text and the accent classes. The accent
 * classes live here, keyed by category; the caller passes only the data.
 *
 * @packageDocumentation
 */
import React from 'react';
import { Check } from 'lucide-react';
import {
  type BoardPieceThemeState,
  type ThemePreset,
  getBoardTheme,
  getPieceTheme,
} from './themes';
import { ThemePreviewMini } from './ThemePreviewMini';
import { useThemeLabels } from './theme-selector-labels';

/** Categories that own a preset grid (the personalized tab has its own panel). */
type PresetGridCategory = ThemePreset['category'];

/** Accent classes of one category: selected card, badge and checkmark. */
interface CategoryAccent {
  selectedClassName: string;
  badgeClassName: string;
  checkClassName: string;
}

const CATEGORY_ACCENTS: Record<PresetGridCategory, CategoryAccent> = {
  chinese: {
    selectedClassName:
      'bg-red-50/90 dark:bg-red-950/40 border-red-500 dark:border-red-600 ring-2 ring-red-500/30 shadow-md shadow-red-900/10',
    badgeClassName:
      'text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60',
    checkClassName:
      'absolute top-2 right-2 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xs',
  },
  western: {
    selectedClassName:
      'bg-red-50/90 dark:bg-red-950/40 border-red-500 dark:border-red-600 ring-2 ring-red-500/30 shadow-md shadow-red-900/10',
    badgeClassName:
      'text-[9px] font-semibold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60',
    checkClassName:
      'absolute top-2 right-2 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xs',
  },
  fantasy: {
    selectedClassName:
      'bg-rose-50/90 dark:bg-rose-950/40 border-rose-500 dark:border-rose-600 ring-2 ring-rose-500/30 shadow-md shadow-rose-900/10',
    badgeClassName:
      'text-[9px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60',
    checkClassName:
      'absolute top-2 right-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-xs',
  },
};

interface ThemePresetGridProps {
  /** Presets of the category, in display order. */
  presets: readonly ThemePreset[];
  /** Category the grid belongs to; drives the selected state. */
  category: PresetGridCategory;
  /** Help text shown above the grid (already translated). */
  helpText: string;
  /** Persisted theme selection; drives the selected state. */
  themeState: BoardPieceThemeState;
  /** Selects a preset. */
  onSelectPreset: (presetId: string) => void;
}

/** Grid of preset cards for one appearance category. */
export const ThemePresetGrid: React.FC<ThemePresetGridProps> = ({
  presets,
  category,
  helpText,
  themeState,
  onSelectPreset,
}) => {
  const { getPresetName, getPresetDesc, getPresetBadge, getBoardName, getPieceName } =
    useThemeLabels();
  const accent = CATEGORY_ACCENTS[category];

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500 dark:text-slate-400">{helpText}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {presets.map((preset) => {
          const isSelected = themeState.category === category && themeState.presetId === preset.id;
          const bTheme = getBoardTheme(preset.boardThemeId);
          const pTheme = getPieceTheme(preset.pieceThemeId);

          return (
            <button
              type="button"
              data-testid={`theme-preset-${preset.id}`}
              key={preset.id}
              onClick={() => onSelectPreset(preset.id)}
              className={`w-full text-left relative p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 group ${
                isSelected
                  ? accent.selectedClassName
                  : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {/* Visual Preview Swatch */}
              <ThemePreviewMini
                boardTheme={bTheme}
                pieceTheme={pTheme}
                size={64}
                className="group-hover:scale-105 transition-transform"
              />

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {getPresetName(preset)}
                  </h3>
                  {preset.badge && (
                    <span className={accent.badgeClassName}>{getPresetBadge(preset)}</span>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2 mb-2">
                  {getPresetDesc(preset)}
                </p>

                <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    {getBoardName(bTheme)}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600">+</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    {getPieceName(pTheme)}
                  </span>
                </div>
              </div>

              {/* Selected Checkmark */}
              {isSelected && (
                <div className={accent.checkClassName}>
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
