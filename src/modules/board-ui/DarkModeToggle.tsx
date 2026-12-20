/**
 * Presents the application theme choices.
 *
 * @remarks
 * Theme persistence and system-preference resolution belong to the theme context.
 *
 * @packageDocumentation
 */
import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Laptop, Moon, Sun } from 'lucide-react';
import { THEME_OPTIONS, useTheme, type ThemeMode } from '../theme';
import { useI18n } from '../i18n';
import {
  FOCUS_OUTLINE_CLASS,
  SegmentedControl,
  isAdaptiveDrawerOptionCount,
  useAnimatedPresence,
} from '../ui-primitives';

const THEME_ICONS = { system: Laptop, light: Sun, dark: Moon };
const THEME_LABELS: Record<ThemeMode, string> = {
  system: 'header.themeSystem',
  light: 'header.themeLight',
  dark: 'header.themeDark',
};

const HomeSegmentedThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { theme, setTheme } = useTheme();
  const { t } = useI18n();

  return (
    <SegmentedControl<ThemeMode>
      shape="pill"
      testId="dark-mode-toggle"
      ariaLabel={t('header.selectTheme')}
      value={theme}
      onValueChange={setTheme}
      className={`shrink-0 ${className}`.trim()}
      options={THEME_OPTIONS.map((option) => {
        const OptionIcon = THEME_ICONS[option.mode];
        return {
          value: option.mode,
          label: t(option.labelKey),
          testId: `theme-option-${option.mode}`,
          icon: <OptionIcon className="w-4 h-4 shrink-0" aria-hidden="true" />,
        };
      })}
    />
  );
};

/** Lets the user select the application's system, light, or dark theme. */
export const DarkModeToggle: React.FC<{
  className?: string;
  showLabel?: boolean;
  variant?: 'default' | 'homeSegmented';
}> = ({ className = '', showLabel = false, variant = 'default' }) => {
  if (variant === 'homeSegmented') {
    return <HomeSegmentedThemeToggle className={className} />;
  }

  return <DropdownThemeToggle className={className} showLabel={showLabel} />;
};

const DropdownThemeToggle: React.FC<{
  className?: string;
  showLabel?: boolean;
}> = ({ className = '', showLabel = false }) => {
  const { theme, setTheme } = useTheme();
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const { shouldRender, isShown } = useAnimatedPresence(isOpen);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const Icon = THEME_ICONS[theme];
  const isMobileDrawer = isAdaptiveDrawerOptionCount(THEME_OPTIONS.length);

  useEffect(() => {
    if (isOpen) listRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    document.getElementById(`${listId}-${focusedIndex}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [isOpen, focusedIndex, listId]);

  const open = () => {
    setFocusedIndex(
      Math.max(
        0,
        THEME_OPTIONS.findIndex((option) => option.mode === theme),
      ),
    );
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const select = (mode: ThemeMode) => {
    setTheme(mode);
    close();
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        close();
        break;
      case 'ArrowDown':
        event.preventDefault();
        setFocusedIndex((index) => (index + 1) % THEME_OPTIONS.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        setFocusedIndex((index) => (index + THEME_OPTIONS.length - 1) % THEME_OPTIONS.length);
        break;
      case 'Home':
        event.preventDefault();
        setFocusedIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setFocusedIndex(THEME_OPTIONS.length - 1);
        break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const option = THEME_OPTIONS[focusedIndex];
        if (option) select(option.mode);
        break;
      }
      case 'Tab':
        if (isMobileDrawer && typeof window !== 'undefined' && window.innerWidth < 640) {
          event.preventDefault();
        } else {
          setIsOpen(false);
        }
        break;
    }
  };

  const triggerClass = showLabel
    ? 'w-full min-h-11 px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/70'
    : 'min-w-11 min-h-11 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700';

  let openLayerClass = '';
  if (shouldRender) {
    openLayerClass = isMobileDrawer ? 'sm:z-[60]' : 'z-[60]';
  }
  return (
    <>
      {isOpen && (
        <div
          className={`fixed inset-0 z-[55] ${
            isMobileDrawer ? 'bg-transparent max-sm:bg-slate-950/40' : 'bg-transparent'
          }`}
          aria-hidden="true"
          onPointerDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onMouseDown={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            close();
          }}
        />
      )}
      <div className={`relative ${showLabel ? 'w-full' : 'shrink-0'} ${openLayerClass}`}>
        <button
          ref={triggerRef}
          type="button"
          data-testid="dark-mode-toggle"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          aria-label={`${t('header.selectTheme')} : ${t(THEME_LABELS[theme])}`}
          title={`${t('header.theme')} : ${t(THEME_LABELS[theme])}`}
          onClick={() => (isOpen ? close() : open())}
          onKeyDown={(event) => {
            if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
              event.preventDefault();
              open();
            }
          }}
          className={`${triggerClass} ${className} flex items-center justify-between gap-2 text-xs font-medium transition-colors ${FOCUS_OUTLINE_CLASS}`.trim()}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            {showLabel && <span className="truncate">{t('header.theme')}</span>}
          </span>
          {showLabel && <span className="ml-auto truncate">{t(THEME_LABELS[theme])}</span>}
          <ChevronDown
            data-testid="theme-selector-chevron"
            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>
        {shouldRender && (
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            data-open={isShown ? 'true' : 'false'}
            data-drop-direction="down"
            {...(isMobileDrawer ? { 'data-mobile-drawer': 'true' } : {})}
            aria-hidden={!isOpen || undefined}
            aria-label={t('header.selectTheme')}
            aria-activedescendant={`${listId}-${focusedIndex}`}
            tabIndex={-1}
            onKeyDown={handleListKeyDown}
            className={`dropdown-popover absolute ${showLabel ? 'left-0 w-full' : 'right-0 w-max max-w-[calc(100vw-2rem)]'} mt-1.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 py-1 shadow-xl z-50 focus:outline-none ${
              isMobileDrawer ? 'max-sm:max-h-[60dvh] max-sm:overflow-y-auto modal-scroll ' : ''
            }${isOpen ? '' : 'pointer-events-none'}`.trim()}
          >
            {THEME_OPTIONS.map((option, index) => {
              const OptionIcon = THEME_ICONS[option.mode];
              let optionToneClass =
                'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60';
              if (theme === option.mode) {
                optionToneClass = 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-200';
              } else if (index === focusedIndex) {
                optionToneClass =
                  'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100';
              }
              return (
                <li
                  id={`${listId}-${index}`}
                  key={option.mode}
                  role="option"
                  aria-selected={theme === option.mode}
                  data-testid={`theme-option-${option.mode}`}
                  onClick={() => select(option.mode)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      select(option.mode);
                    }
                  }}
                  onMouseEnter={() => setFocusedIndex(index)}
                  className={`px-2.5 py-2 ${isMobileDrawer ? 'max-sm:min-h-11 max-sm:px-4 max-sm:py-2.5 max-sm:text-sm ' : ''}text-xs font-medium flex items-center justify-between gap-3 cursor-pointer ${optionToneClass}`}
                >
                  <span className="flex items-center gap-2.5">
                    <OptionIcon className="w-4 h-4" aria-hidden="true" />
                    {t(option.labelKey)}
                  </span>
                  <Check
                    className={`w-4 h-4 shrink-0 ${theme === option.mode ? '' : 'invisible'}`}
                    aria-hidden="true"
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
};
