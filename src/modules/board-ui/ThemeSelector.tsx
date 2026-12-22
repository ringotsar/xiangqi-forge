/**
 * Presents board and piece theme categories and preset selection controls.
 *
 * @remarks
 * Available themes and persistence are provided by the theme context; this
 * component does not define theme storage behavior.
 *
 * @packageDocumentation
 */
import React, { useState, useEffect, useRef } from 'react';
import { Palette, Check, X, Sparkles, ChevronDown } from 'lucide-react';
import { useBoardPieceTheme } from './board-theme-context';
import {
  CHINESE_PRESETS,
  WESTERN_PRESETS,
  FANTASY_PRESETS,
  ThemeCategory,
  getBoardTheme,
  getPieceTheme,
  getPreset,
} from './themes';
import { ThemePreviewMini } from './ThemePreviewMini';
import { ThemeSelectorFooter } from './ThemeSelectorFooter';
import { ThemePersonalizedPanel } from './ThemePersonalizedPanel';
import { useThemeLabels } from './theme-selector-labels';
import { useI18n } from '../i18n';
import { FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';

interface ThemeSelectorProps {
  className?: string;
  variant?: 'header' | 'button' | 'compact';
  showTrigger?: boolean;
}

/** Lets the user choose a board and piece appearance preset. */
export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  className = '',
  showTrigger = true,
}) => {
  const { themeState, isPopoverOpen, closePopover, togglePopover, setPreset } =
    useBoardPieceTheme();

  const { t } = useI18n();

  // Local active tab within popover
  const [activeTab, setActiveTab] = useState<ThemeCategory>(themeState.category);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const prevIsOpenRef = useRef(false);

  // Sync tab with themeState when popover opens
  useEffect(() => {
    if (isPopoverOpen && !prevIsOpenRef.current) {
      setActiveTab(themeState.category);
    }
    prevIsOpenRef.current = isPopoverOpen;
  }, [isPopoverOpen, themeState.category]);

  // Click outside to close popover
  useEffect(() => {
    if (!isPopoverOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        closePopover();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePopover();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPopoverOpen, closePopover]);

  const { getPresetName, getPresetDesc, getPresetBadge, getBoardName, getPieceName } =
    useThemeLabels();

  const currentPreset = themeState.presetId ? getPreset(themeState.presetId) : null;
  const currentLabel =
    themeState.category === 'personalized'
      ? t('themeModal.personalized')
      : currentPreset
        ? getPresetName(currentPreset)
        : t('themeModal.chinese');

  if (!showTrigger && !isPopoverOpen) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={
        showTrigger
          ? `relative inline-block ${className}`
          : isPopoverOpen
            ? 'relative z-50'
            : 'hidden'
      }
    >
      {/* Trigger Button */}
      {showTrigger && (
        <button
          ref={triggerRef}
          type="button"
          onClick={togglePopover}
          aria-haspopup="dialog"
          aria-expanded={isPopoverOpen}
          aria-label={t('themeModal.selectTheme')}
          title={`${t('gameControls.themeLabel')} : ${currentLabel}`}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 border transition-[color,background-color,border-color,box-shadow] shadow-sm ${FOCUS_OUTLINE_CLASS} ${
            isPopoverOpen
              ? 'bg-red-50 dark:bg-red-950/70 border-red-500 text-red-700 dark:text-red-200 ring-2 ring-red-500/30'
              : 'bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700/90 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          <span className="font-medium tracking-tight truncate max-w-[130px] sm:max-w-[160px]">
            {currentLabel}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
              isPopoverOpen ? 'rotate-180 text-red-500 dark:text-red-400' : ''
            }`}
          />
        </button>
      )}

      {/* Popover Screen Overlay & Dialog */}
      {isPopoverOpen && (
        <>
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xs z-40 transition-opacity animate-in fade-in duration-150"
            onClick={closePopover}
            aria-hidden="true"
          />

          {/* Popover Card */}
          <div
            ref={popoverRef}
            role="dialog"
            data-testid="theme-appearance-dialog"
            aria-modal="true"
            aria-label={t('themeModal.dialogAria')}
            className="fixed inset-x-3 top-16 md:inset-auto md:right-8 md:top-16 md:w-[680px] lg:w-[740px] max-h-[85dvh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl dark:shadow-2xl z-50 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-red-600 flex items-center justify-center text-white shadow-md shadow-red-900/30">
                  <Palette className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{t('themeModal.title')}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/60">
                      Xiangqi
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t('themeModal.subtitle')}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closePopover}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                aria-label={t('themeModal.close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Navigation Tabs */}
            <div className="px-5 pt-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex gap-2">
                {/* Chinese Tab */}
                <button
                  type="button"
                  data-testid="theme-category-chinese"
                  onClick={() => setActiveTab('chinese')}
                  className={`flex-1 pb-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-all ${
                    activeTab === 'chinese'
                      ? 'border-red-600 text-red-600 dark:text-red-400 font-bold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="text-sm">🇨🇳</span>
                  <span>{t('themeModal.chineseCategory')}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {CHINESE_PRESETS.length}
                  </span>
                </button>

                {/* Western Tab */}
                <button
                  type="button"
                  data-testid="theme-category-western"
                  onClick={() => setActiveTab('western')}
                  className={`flex-1 pb-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-all ${
                    activeTab === 'western'
                      ? 'border-red-600 text-red-600 dark:text-red-400 font-bold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="text-sm">🌐</span>
                  <span>{t('themeModal.westernCategory')}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {WESTERN_PRESETS.length}
                  </span>
                </button>

                {/* Fantasy Tab */}
                <button
                  type="button"
                  data-testid="theme-category-fantasy"
                  onClick={() => setActiveTab('fantasy')}
                  className={`flex-1 pb-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-all ${
                    activeTab === 'fantasy'
                      ? 'border-rose-600 text-rose-600 dark:text-rose-400 font-bold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="text-sm">🎨</span>
                  <span>{t('themeModal.fantasyCategory')}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    {FANTASY_PRESETS.length}
                  </span>
                </button>

                {/* Personalized Tab */}
                <button
                  type="button"
                  data-testid="theme-category-personalized"
                  onClick={() => setActiveTab('personalized')}
                  className={`flex-1 pb-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-all ${
                    activeTab === 'personalized'
                      ? 'border-red-600 text-red-600 dark:text-red-400 font-bold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t('themeModal.personalizedCategory')}</span>
                </button>
              </div>
            </div>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto modal-scroll p-4 sm:p-5 space-y-4">
              {/* TAB 1: Chinese Themes Presets */}
              {activeTab === 'chinese' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('themeModal.chineseHelp')}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CHINESE_PRESETS.map((preset) => {
                      const isSelected =
                        themeState.category === 'chinese' && themeState.presetId === preset.id;
                      const bTheme = getBoardTheme(preset.boardThemeId);
                      const pTheme = getPieceTheme(preset.pieceThemeId);

                      return (
                        <button
                          type="button"
                          data-testid={`theme-preset-${preset.id}`}
                          key={preset.id}
                          onClick={() => setPreset(preset.id)}
                          className={`w-full text-left relative p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 group ${
                            isSelected
                              ? 'bg-red-50/90 dark:bg-red-950/40 border-red-500 dark:border-red-600 ring-2 ring-red-500/30 shadow-md shadow-red-900/10'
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
                                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                                  {getPresetBadge(preset)}
                                </span>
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
                            <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xs">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: Western Themes Presets */}
              {activeTab === 'western' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('themeModal.westernHelp')}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {WESTERN_PRESETS.map((preset) => {
                      const isSelected =
                        themeState.category === 'western' && themeState.presetId === preset.id;
                      const bTheme = getBoardTheme(preset.boardThemeId);
                      const pTheme = getPieceTheme(preset.pieceThemeId);

                      return (
                        <button
                          type="button"
                          data-testid={`theme-preset-${preset.id}`}
                          key={preset.id}
                          onClick={() => setPreset(preset.id)}
                          className={`w-full text-left relative p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 group ${
                            isSelected
                              ? 'bg-red-50/90 dark:bg-red-950/40 border-red-500 dark:border-red-600 ring-2 ring-red-500/30 shadow-md shadow-red-900/10'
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
                                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60">
                                  {getPresetBadge(preset)}
                                </span>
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
                            <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xs">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: Fantasy Themes Presets */}
              {activeTab === 'fantasy' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t('themeModal.fantasyHelp')}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {FANTASY_PRESETS.map((preset) => {
                      const isSelected =
                        themeState.category === 'fantasy' && themeState.presetId === preset.id;
                      const bTheme = getBoardTheme(preset.boardThemeId);
                      const pTheme = getPieceTheme(preset.pieceThemeId);

                      return (
                        <button
                          type="button"
                          data-testid={`theme-preset-${preset.id}`}
                          key={preset.id}
                          onClick={() => setPreset(preset.id)}
                          className={`w-full text-left relative p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 group ${
                            isSelected
                              ? 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-500 dark:border-rose-600 ring-2 ring-rose-500/30 shadow-md shadow-rose-900/10'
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
                                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60">
                                  {getPresetBadge(preset)}
                                </span>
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
                            <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-xs">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: Personalized Theme Option */}
              {activeTab === 'personalized' && <ThemePersonalizedPanel />}
            </div>

            <ThemeSelectorFooter />
          </div>
        </>
      )}
    </div>
  );
};
