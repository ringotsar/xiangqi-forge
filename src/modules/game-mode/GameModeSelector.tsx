/**
 * Renders controls for selecting the current analysis or play mode.
 *
 * @remarks
 * Mode transitions are requested through callbacks; active-game interruption
 * policy is handled by the game-mode controller.
 *
 * @packageDocumentation
 */
import React, { useState, useRef, useEffect } from 'react';
import { GameMode } from '@xiangqi-forge/core/game-mode';
import { BookOpen, Bot, Users, Swords, ChevronDown, Check, FlaskConical } from 'lucide-react';
import { useI18n } from '../i18n';

interface GameModeSelectorProps {
  currentMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
}

/** Allows the user to switch between the analysis, human, bot and laboratory game modes. */
export const GameModeSelector: React.FC<GameModeSelectorProps> = ({
  currentMode,
  onSelectMode,
}) => {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const getModeTitle = (mode: GameMode) => {
    switch (mode) {
      case 'analysis':
        return t('ui.sidebar.modeAnalysis');
      case 'humanVsBot':
        return t('ui.sidebar.modeHumanVsBot');
      case 'humanVsHumanLocal':
        return t('ui.sidebar.modeHumanVsHumanLocal');
      case 'botVsBot':
        return t('ui.sidebar.modeBotVsBot');
      case 'lab':
        return t('ui.sidebar.modeLab');
    }
  };

  const getModeBadge = (mode: GameMode) => {
    switch (mode) {
      case 'analysis':
        return t('ui.sidebar.modeAnalysisShort');
      case 'humanVsBot':
        return t('ui.sidebar.modeHumanVsBotShort');
      case 'humanVsHumanLocal':
        return t('ui.sidebar.modeHumanVsHumanLocalShort');
      case 'botVsBot':
        return t('ui.sidebar.modeBotVsBotShort');
      case 'lab':
        return t('ui.sidebar.modeLabShort');
    }
  };

  const getModeDescription = (mode: GameMode) => {
    switch (mode) {
      case 'analysis':
        return t('ui.sidebar.modeAnalysisDescription');
      case 'humanVsBot':
        return t('ui.sidebar.modeHumanVsBotDescription');
      case 'humanVsHumanLocal':
        return t('ui.sidebar.modeHumanVsHumanLocalDescription');
      case 'botVsBot':
        return t('ui.sidebar.modeBotVsBotDescription');
      case 'lab':
        return t('ui.sidebar.modeLabDescription');
    }
  };

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const getModeIcon = (mode: GameMode, className = 'w-4 h-4') => {
    switch (mode) {
      case 'analysis':
        return <BookOpen className={className} />;
      case 'humanVsBot':
        return <Bot className={className} />;
      case 'humanVsHumanLocal':
        return <Users className={className} />;
      case 'botVsBot':
        return <Swords className={className} />;
      case 'lab':
        return <FlaskConical className={className} />;
    }
  };

  return (
    <div className="relative inline-block shrink-0" ref={containerRef}>
      <button
        data-testid="game-mode-toggle"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`min-w-[105px] h-8 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-between gap-1.5 shadow-md transition-all border shrink-0 ${
          currentMode === 'humanVsBot'
            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-600 ring-2 ring-amber-300 dark:ring-amber-400'
            : currentMode === 'humanVsHumanLocal'
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-700 ring-2 ring-emerald-300'
              : currentMode === 'botVsBot'
                ? 'bg-purple-600 hover:bg-purple-500 text-white border-purple-700 ring-2 ring-purple-300'
                : currentMode === 'lab'
                  ? 'bg-teal-600 hover:bg-teal-500 text-white border-teal-700 ring-2 ring-teal-300'
                  : 'bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
        }`}
        title={t('ui.sidebar.toggleMode')}
      >
        {getModeIcon(currentMode, 'w-4 h-4')}
        <span>{getModeBadge(currentMode)}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
            {t('ui.sidebar.gameModes')}
          </div>

          {(['analysis', 'humanVsBot', 'humanVsHumanLocal', 'botVsBot', 'lab'] as GameMode[]).map(
            (mode) => {
              const isSelected = mode === currentMode;

              return (
                <button
                  key={mode}
                  data-testid={`game-mode-option-${mode}`}
                  onClick={() => {
                    onSelectMode(mode);
                    setIsOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left flex items-start gap-2.5 transition-colors ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div
                    className={`mt-0.5 p-1 rounded-md ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {getModeIcon(mode, 'w-3.5 h-3.5')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{getModeTitle(mode)}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 font-normal">
                      {getModeDescription(mode)}
                    </p>
                  </div>
                </button>
              );
            },
          )}
        </div>
      )}
    </div>
  );
};
