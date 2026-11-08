import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useI18n, SupportedLanguage } from '../i18n';
import { FlagIcon } from '../i18n/flags';

interface LanguageSelectorProps {
  className?: string | undefined;
  compact?: boolean;
  dropDirection?: 'up' | 'down';
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  className = '',
  compact = false,
  dropDirection = 'down',
}) => {
  const { language, setLanguage, availableLanguages, currentLanguageInfo, t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxRef = useRef<HTMLUListElement | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setIsOpen(true);
          const currentIdx = availableLanguages.findIndex((l) => l.code === language);
          setFocusedIndex(currentIdx >= 0 ? currentIdx : 0);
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
          setFocusedIndex((prev) => (prev + 1) % availableLanguages.length);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setFocusedIndex((prev) =>
            prev <= 0 ? availableLanguages.length - 1 : prev - 1
          );
          break;
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex < availableLanguages.length) {
            const selected = availableLanguages[focusedIndex];
            if (selected) {
              setLanguage(selected.code);
            }
          }
          setIsOpen(false);
          triggerRef.current?.focus();
          break;
        case 'Tab':
          setIsOpen(false);
          break;
      }
    },
    [isOpen, availableLanguages, focusedIndex, language, setLanguage]
  );

  const handleSelectLanguage = (langCode: SupportedLanguage) => {
    setLanguage(langCode);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const defaultWidth = compact ? 'w-8' : className.includes('w-') ? '' : 'w-32';
  const dropdownPositionClass = dropDirection === 'up'
    ? 'bottom-full mb-1.5'
    : 'mt-1.5';
  const dropdownWidthClass = compact ? 'left-0 w-48' : 'left-0 min-w-[170px] w-full';

  return (
    <div
      ref={containerRef}
      className={`relative inline-block text-left shrink-0 ${defaultWidth} ${className}`.trim()}
    >
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={t('header.selectLanguage', 'Sélectionner la langue')}
        title={`${t('header.language', 'Langue')} : ${currentLanguageInfo.label}`}
        className={`h-8 rounded-lg bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700/90 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500/50 ${
          compact ? 'w-8 justify-center p-1.5' : 'w-full px-2.5 py-1.5 justify-between'
        } ${
          isOpen ? 'ring-2 ring-red-500/50 border-red-500/50 bg-slate-200 dark:bg-slate-700/90' : ''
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
        {!compact && (
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-red-500 dark:text-red-400' : ''
            }`}
          />
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className={`absolute ${dropdownPositionClass} ${dropdownWidthClass} rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-xl dark:shadow-2xl py-1 z-50 animate-in fade-in zoom-in-95 duration-100 overflow-hidden`}>
          <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 truncate">
            {t('header.language', 'Langue')}
          </div>
          <ul
            ref={listboxRef}
            role="listbox"
            aria-label={t('header.language', 'Langue')}
            className="py-1 focus:outline-none max-h-72 overflow-y-auto"
            tabIndex={-1}
            onKeyDown={handleKeyDown}
          >
            {availableLanguages.map((lang, idx) => {
              const isSelected = lang.code === language;
              const isFocused = idx === focusedIndex;

              return (
                <li
                  key={lang.code}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectLanguage(lang.code)}
                  onMouseEnter={() => setFocusedIndex(idx)}
                  className={`px-2.5 py-1.5 text-xs flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-200 font-semibold'
                      : isFocused
                      ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FlagIcon language={lang.code} className="w-4 h-3 shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-medium leading-tight truncate">{lang.label}</span>
                      <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono leading-tight truncate">
                        {lang.englishLabel}
                      </span>
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-red-600 dark:text-red-400 stroke-[2.5] shrink-0" />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
