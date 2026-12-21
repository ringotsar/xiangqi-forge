/**
 * Presents the supported application-language choices.
 *
 * @remarks
 * Language validation and persistence are handled by the i18n provider.
 *
 * @packageDocumentation
 */
import React, { useState, useRef, useEffect, useCallback, useMemo, useId } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useI18n, SupportedLanguage, LanguageInfo } from '../i18n';
import { FlagIcon } from '../i18n/flags';
import { prefetchDictionary } from '../i18n/dictionary-loader';
import {
  FOCUS_OUTLINE_CLASS,
  isAdaptiveDrawerOptionCount,
  useAnimatedPresence,
} from '@xiangqi-forge/ui';

interface LanguageSelectorProps {
  className?: string | undefined;
  compact?: boolean;
  /** Enlarges the compact trigger to a 44×44 px coarse-pointer touch target. */
  touchTarget?: boolean;
  /** Shows the dropdown chevron even when `compact` is enabled (e.g., Home pill trigger). */
  showChevronInCompact?: boolean;
  /** Optional style override for the trigger button. */
  triggerClassName?: string | undefined;
  dropDirection?: 'up' | 'down';
  /** Horizontal edge the compact menu anchors to (`'left'` by default). */
  dropdownAlign?: 'left' | 'right';
}

const ASIAN_LANGUAGE_CODES: ReadonlySet<SupportedLanguage> = new Set<SupportedLanguage>([
  'zh-CN',
  'zh-TW',
  'vi',
]);

/** Lets the user select the application's display language. */
export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  className = '',
  compact = false,
  touchTarget = false,
  showChevronInCompact = false,
  triggerClassName = '',
  dropDirection = 'down',
  dropdownAlign = 'left',
}) => {
  const { language, setLanguage, availableLanguages, currentLanguageInfo, t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const { shouldRender, isShown } = useAnimatedPresence(isOpen);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const listId = useId();
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  useEffect(() => {
    if (isOpen) listRef.current?.focus();
  }, [isOpen]);

  // Group Asian languages at the bottom of the selector
  const flatLanguages = useMemo(() => {
    const western = availableLanguages.filter((l) => !ASIAN_LANGUAGE_CODES.has(l.code));
    const asian = availableLanguages.filter((l) => ASIAN_LANGUAGE_CODES.has(l.code));
    return [...western, ...asian];
  }, [availableLanguages]);
  const isMobileDrawer = isAdaptiveDrawerOptionCount(flatLanguages.length);

  // A dictionary is downloaded while the visitor is still choosing, not when they
  // commit: hovering or arrowing onto a language starts the request, so the click
  // usually lands on a dictionary already in memory. A failure here is silent.
  useEffect(() => {
    if (!isOpen || focusedIndex < 0) return;
    const focused = flatLanguages[focusedIndex];
    if (focused) prefetchDictionary(focused.code);
    document.getElementById(`${listId}-${focusedIndex}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [isOpen, focusedIndex, flatLanguages, listId]);

  // Close dropdown when clicking outside without triggering any background action (no double action)
  useEffect(() => {
    if (!isOpen) return;

    // Persistent click capture listener to swallow the subsequent click after pointerdown/mousedown
    const swallowNextClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if ('stopImmediatePropagation' in e) {
        e.stopImmediatePropagation();
      }
      document.removeEventListener('click', swallowNextClick, true);
    };

    const handleOutsidePointer = (event: PointerEvent | MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        event.preventDefault();
        event.stopPropagation();
        if ('stopImmediatePropagation' in event) {
          event.stopImmediatePropagation();
        }

        // Ensure the upcoming click event is unconditionally caught and destroyed in capture phase
        document.addEventListener('click', swallowNextClick, true);
        setTimeout(() => {
          document.removeEventListener('click', swallowNextClick, true);
        }, 500);

        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        event.preventDefault();
        event.stopPropagation();
        if ('stopImmediatePropagation' in event) {
          event.stopImmediatePropagation();
        }
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    // Capture phase on pointerdown, mousedown and click ensures outside interactions are swallowed
    document.addEventListener('pointerdown', handleOutsidePointer, true);
    document.addEventListener('mousedown', handleOutsidePointer, true);
    document.addEventListener('click', handleOutsideClick, true);

    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer, true);
      document.removeEventListener('mousedown', handleOutsidePointer, true);
      document.removeEventListener('click', handleOutsideClick, true);
    };
  }, [isOpen]);

  const openMenu = useCallback(() => {
    const currentIdx = flatLanguages.findIndex((l) => l.code === language);
    setFocusedIndex(currentIdx >= 0 ? currentIdx : 0);
    setIsOpen(true);
  }, [flatLanguages, language]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openMenu();
        }
        return;
      }

      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          setIsOpen(false);
          triggerRef.current?.focus();
          break;
        case 'ArrowDown':
          e.preventDefault();
          setFocusedIndex((prev) => (prev + 1) % flatLanguages.length);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setFocusedIndex((prev) => (prev <= 0 ? flatLanguages.length - 1 : prev - 1));
          break;
        case 'Home':
          e.preventDefault();
          setFocusedIndex(0);
          break;
        case 'End':
          e.preventDefault();
          setFocusedIndex(flatLanguages.length - 1);
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex < flatLanguages.length) {
            const selected = flatLanguages[focusedIndex];
            if (selected) {
              setLanguage(selected.code);
            }
          }
          setIsOpen(false);
          triggerRef.current?.focus();
          break;
        case 'Tab':
          if (isMobileDrawer && typeof window !== 'undefined' && window.innerWidth < 640) {
            e.preventDefault();
          } else {
            setIsOpen(false);
          }
          break;
      }
    },
    [isOpen, isMobileDrawer, flatLanguages, focusedIndex, openMenu, setLanguage],
  );

  const handleSelectLanguage = (langCode: SupportedLanguage) => {
    setLanguage(langCode);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  let compactSizeClass = 'w-8 h-8 p-1.5';
  if (showChevronInCompact) {
    compactSizeClass = 'w-[62px] h-11 px-3 gap-1.5';
  } else if (touchTarget) {
    compactSizeClass = 'w-11 h-11 p-1.5';
  }
  let defaultWidth = '';
  if (compact && !showChevronInCompact) {
    defaultWidth = touchTarget ? 'w-11' : 'w-8';
  } else if (!compact && !className.includes('w-')) {
    defaultWidth = 'w-32';
  }
  let openLayerClass = '';
  if (shouldRender) {
    openLayerClass = isMobileDrawer ? 'sm:z-[60]' : 'z-[60]';
  }
  const dropdownPositionClass = dropDirection === 'up' ? 'bottom-full mb-1.5' : 'mt-1.5';
  const compactAnchorClass =
    dropdownAlign === 'right'
      ? 'right-0 w-max max-w-[calc(100vw-2rem)]'
      : 'left-0 w-max max-w-[calc(100vw-2rem)]';
  const dropdownWidthClass = compact ? compactAnchorClass : 'left-0 min-w-[170px] w-full';

  const renderOption = (lang: LanguageInfo, flatIdx: number) => {
    const isSelected = lang.code === language;
    const isFocused = flatIdx === focusedIndex;

    return (
      <li
        id={`${listId}-${flatIdx}`}
        key={lang.code}
        data-testid={`language-option-${lang.code}`}
        role="option"
        aria-selected={isSelected}
        onClick={() => handleSelectLanguage(lang.code)}
        onMouseEnter={() => setFocusedIndex(flatIdx)}
        className={`px-2.5 py-2 ${isMobileDrawer ? 'max-sm:min-h-11 max-sm:px-4 max-sm:py-2.5 ' : ''}text-xs flex items-center justify-between gap-3 cursor-pointer transition-colors ${
          isSelected
            ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-200'
            : isFocused
              ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <FlagIcon language={lang.code} className="w-4 h-3 shrink-0" />
          <span
            className={`text-xs ${isMobileDrawer ? 'max-sm:text-sm ' : ''}font-medium leading-tight truncate`}
          >
            {lang.label}
          </span>
        </div>

        <Check
          aria-hidden="true"
          className={`w-3.5 h-3.5 text-red-600 dark:text-red-400 stroke-[2.5] shrink-0 ${isSelected ? '' : 'invisible'}`}
        />
      </li>
    );
  };

  return (
    <>
      {/* Backdrop layer: swallows press without unmounting before click completes, blocking trigger & background controls */}
      {isOpen && (
        <div
          className={`fixed inset-0 z-[55] ${
            isMobileDrawer ? 'bg-transparent max-sm:bg-slate-950/40' : 'bg-transparent'
          } cursor-default select-none`}
          aria-hidden="true"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsOpen(false);
            triggerRef.current?.focus();
          }}
        />
      )}

      <div
        ref={containerRef}
        className={`relative inline-block text-left shrink-0 ${defaultWidth} ${className} ${openLayerClass}`.trim()}
      >
        {/* Trigger Button */}
        <button
          ref={triggerRef}
          type="button"
          data-testid="language-selector-trigger"
          onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
          onKeyDown={handleKeyDown}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-label={`${t('header.selectLanguage')} : ${currentLanguageInfo.label}`}
          title={`${t('header.language')} : ${currentLanguageInfo.label}`}
          className={`${
            triggerClassName ||
            'rounded-lg bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700/90 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 shadow-sm'
          } text-xs font-semibold flex items-center transition-[color,background-color,border-color,box-shadow] ${FOCUS_OUTLINE_CLASS} ${
            compact
              ? `${compactSizeClass} justify-center`
              : 'h-8 w-full px-2.5 py-1.5 justify-between'
          } ${
            isOpen
              ? 'ring-2 ring-red-500/50 border-red-500/50 bg-slate-200 dark:bg-slate-700/90'
              : ''
          }`}
        >
          <span className="flex items-center gap-1.5 pointer-events-none truncate min-w-0">
            <FlagIcon language={currentLanguageInfo.code} className="w-4 h-3 shrink-0" />
            {!compact && (
              <span className="font-medium tracking-tight truncate">
                {currentLanguageInfo.label}
              </span>
            )}
          </span>
          {(!compact || showChevronInCompact) && (
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${
                isOpen ? 'rotate-180 text-red-500 dark:text-red-400' : ''
              }`}
            />
          )}
        </button>

        {/* Dropdown Menu */}
        {shouldRender && (
          <div
            data-open={isShown ? 'true' : 'false'}
            data-drop-direction={dropDirection}
            {...(isMobileDrawer ? { 'data-mobile-drawer': 'true' } : {})}
            aria-hidden={!isOpen || undefined}
            className={`dropdown-popover absolute ${dropdownPositionClass} ${dropdownWidthClass} rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-xl dark:shadow-2xl py-1 z-50 overflow-hidden ${
              isOpen ? '' : 'pointer-events-none'
            }`.trim()}
          >
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              tabIndex={-1}
              aria-label={t('header.language')}
              {...(isOpen && focusedIndex >= 0
                ? { 'aria-activedescendant': `${listId}-${focusedIndex}` }
                : {})}
              className={`py-1 focus:outline-none overflow-y-auto modal-scroll ${
                isMobileDrawer
                  ? 'max-sm:max-h-[60dvh] sm:max-h-[min(18rem,calc(100dvh-4.5rem))]'
                  : 'max-h-[min(18rem,calc(100dvh-4.5rem))]'
              }`}
              onKeyDown={handleKeyDown}
            >
              {flatLanguages.map((lang, idx) => renderOption(lang, idx))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
};
