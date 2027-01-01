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
import { Palette, X, Sparkles, ChevronDown } from 'lucide-react';
import { useBoardPieceTheme } from './board-theme-context';
import {
  CHINESE_PRESETS,
  WESTERN_PRESETS,
  FANTASY_PRESETS,
  ThemeCategory,
  getPreset,
} from './themes';
import { ThemePresetGrid } from './ThemePresetGrid';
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

  const { getPresetName } = useThemeLabels();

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
                <ThemePresetGrid
                  presets={CHINESE_PRESETS}
                  category="chinese"
                  helpText={t('themeModal.chineseHelp')}
                  themeState={themeState}
                  onSelectPreset={setPreset}
                />
              )}

              {/* TAB 2: Western Themes Presets */}
              {activeTab === 'western' && (
                <ThemePresetGrid
                  presets={WESTERN_PRESETS}
                  category="western"
                  helpText={t('themeModal.westernHelp')}
                  themeState={themeState}
                  onSelectPreset={setPreset}
                />
              )}

              {/* TAB 3: Fantasy Themes Presets */}
              {activeTab === 'fantasy' && (
                <ThemePresetGrid
                  presets={FANTASY_PRESETS}
                  category="fantasy"
                  helpText={t('themeModal.fantasyHelp')}
                  themeState={themeState}
                  onSelectPreset={setPreset}
                />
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
