/**
 * Renders the bot persona picker (`humanVsBot`) of the pre-game setup screen.
 *
 * @remarks
 * Extracted from `SetupScreen.tsx` (roadmap D11 / W-16).
 *
 * @packageDocumentation
 */
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  BOT_PERSONAS,
  BOT_PRESET_DIFFICULTIES,
  getDifficultyConfig,
  type BotCustomSettings,
  type BotDifficulty,
  type BotPresetDifficulty,
} from '@xiangqi-forge/core/solo-game';
import { useI18n } from '../i18n';
import { FOCUS_OUTLINE_CLASS } from '../ui-primitives';

interface BotPersonaPickerProps {
  readonly difficulty: BotDifficulty;
  readonly customSettings: BotCustomSettings;
  readonly onDifficultyChange: (difficulty: BotPresetDifficulty) => void;
  readonly isFallbackActive: boolean;
}

export const BotPersonaPicker: React.FC<BotPersonaPickerProps> = ({
  difficulty,
  customSettings,
  onDifficultyChange,
  isFallbackActive,
}) => {
  const { t, language } = useI18n();
  const activeConfig = getDifficultyConfig(difficulty, customSettings, language);
  const activeDesc = t(`soloGame.bots.${difficulty}.description`);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
        <span className="truncate">{t('soloGame.botSelectionTitle')}</span>
        <span className="text-[11px] font-mono text-amber-800 dark:text-amber-300 font-bold shrink-0">
          ~{activeConfig.elo} Elo
        </span>
      </div>

      <div
        role="group"
        aria-label={t('soloGame.botSelectionTitle')}
        className="grid grid-cols-2 gap-1.5 sm:gap-2"
      >
        {BOT_PRESET_DIFFICULTIES.map((preset) => {
          const isSelected = difficulty === preset;
          const persona = BOT_PERSONAS[preset];
          const presetConfig = getDifficultyConfig(preset, customSettings, language);
          const botName = t(`soloGame.bots.${preset}.name`);
          const botTitle = t(`soloGame.bots.${preset}.title`);
          return (
            <button
              key={preset}
              type="button"
              data-testid={`solo-difficulty-${preset}`}
              aria-pressed={isSelected}
              onClick={() => onDifficultyChange(preset)}
              className={`min-h-14 p-2.5 rounded-xl text-left flex items-center gap-2 transition-[color,background-color,border-color,box-shadow] min-w-0 ${FOCUS_OUTLINE_CLASS} ${
                isSelected
                  ? 'bg-amber-500 text-slate-950 border border-amber-600 dark:border-amber-300 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-950/70 dark:hover:bg-slate-800/80 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800'
              }`}
            >
              <span aria-hidden="true" className="text-lg leading-none shrink-0">
                {persona.avatar}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-xs font-extrabold leading-tight truncate">
                  {botName}
                </span>
                <span
                  className={`block text-[11px] leading-tight truncate mt-0.5 ${
                    isSelected
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {botTitle} · ~{presetConfig.elo}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="setup-optional-hint min-h-[2.75em] text-[11px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2 px-0.5">
        {activeDesc}
      </p>

      {isFallbackActive && (
        <div
          role="alert"
          data-testid="solo-fallback-alert"
          className="px-2.5 py-1.5 rounded-lg bg-amber-100/80 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 text-[11px] flex items-center gap-2"
        >
          <AlertTriangle aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
          <span className="font-semibold truncate">{t('soloGame.fallbackAlertTitle')}</span>
        </div>
      )}
    </div>
  );
};
