/**
 * Renders the bot persona picker (`humanVsBot`) of the pre-game setup screen.
 *
 * @remarks
 * Extracted from `SetupScreen.tsx` (roadmap D11 / W-16).
 *
 * @packageDocumentation
 */
import React from 'react';
import { Bot, Check, Flame, Play, Sprout, Swords } from 'lucide-react';
import {
  BOT_PRESET_DIFFICULTIES,
  getDifficultyConfig,
  type BotCustomSettings,
  type BotDifficulty,
  type BotPresetDifficulty,
} from '@xiangqi-forge/core/solo-game';
import { useI18n } from '../i18n';
import { Alert, FOCUS_OUTLINE_CLASS } from '@xiangqi-forge/ui';

interface BotPersonaPickerProps {
  readonly difficulty: BotDifficulty;
  readonly customSettings: BotCustomSettings;
  readonly onDifficultyChange: (difficulty: BotPresetDifficulty) => void;
  readonly isFallbackActive: boolean;
  /** Preset personas holding a suspended match (play badge on their card). */
  readonly suspendedPersonas?: readonly BotPresetDifficulty[] | undefined;
}

const PRESET_ICON: Readonly<
  Record<BotPresetDifficulty, React.ComponentType<{ className?: string }>>
> = {
  easy: Sprout,
  medium: Flame,
  hard: Swords,
  expert: Bot,
};

export const BotPersonaPicker: React.FC<BotPersonaPickerProps> = ({
  difficulty,
  customSettings,
  onDifficultyChange,
  isFallbackActive,
  suspendedPersonas,
}) => {
  const { t, language } = useI18n();
  const activeConfig = getDifficultyConfig(difficulty, customSettings, language);
  const activeDesc = t(`soloGame.bots.${difficulty}.description`);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-xs font-bold text-text-primary">
        <span className="truncate">{t('soloGame.botSelectionTitle')}</span>
        <span className="text-xs font-mono font-semibold text-[#991b1b] dark:text-red-300 shrink-0 tabular-nums">
          ~{activeConfig.elo} Elo
        </span>
      </div>

      <div
        role="group"
        aria-label={t('soloGame.botSelectionTitle')}
        className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2.5"
      >
        {BOT_PRESET_DIFFICULTIES.map((preset) => {
          const isSelected = difficulty === preset;
          const presetConfig = getDifficultyConfig(preset, customSettings, language);
          const botName = t(`soloGame.bots.${preset}.name`);
          const botTitle = t(`soloGame.bots.${preset}.title`);
          const Icon = PRESET_ICON[preset];
          const hasSavedGame = suspendedPersonas?.includes(preset) ?? false;
          return (
            <button
              key={preset}
              type="button"
              data-testid={`solo-difficulty-${preset}`}
              aria-pressed={isSelected}
              onClick={() => onDifficultyChange(preset)}
              className={`relative min-h-16 p-3 rounded-2xl text-left flex items-center gap-3 border-2 cursor-pointer transition-[color,background-color,border-color,box-shadow] min-w-0 ${FOCUS_OUTLINE_CLASS} ${
                isSelected
                  ? 'bg-[#fff3ef] dark:bg-red-950/35 text-text-primary border-[#b91c1c] dark:border-red-400 shadow-[0_4px_14px_rgba(185,28,28,0.10)]'
                  : 'bg-surface-card hover:bg-surface-sheet-item-hover text-text-primary border-border-warm shadow-[0_2px_8px_rgba(15,23,42,0.03)]'
              }`}
            >
              <span className="relative shrink-0">
                <span
                  aria-hidden="true"
                  className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors ${
                    isSelected
                      ? 'bg-surface-badge-warm border-[#b91c1c]/40 dark:border-red-400/50 text-[#991b1b] dark:text-red-950'
                      : 'bg-surface-badge-warm border-border-badge-warm text-brand-ink dark:text-slate-950'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                {hasSavedGame && (
                  <span
                    data-testid={`solo-difficulty-${preset}-saved-badge`}
                    title={t('ui.board.savedGameExists')}
                    className="absolute -bottom-1 -right-1 flex w-5 h-5 items-center justify-center rounded-full border border-border-success bg-surface-success text-text-success shadow-sm"
                  >
                    <Play aria-hidden="true" className="w-3 h-3 fill-current translate-x-px" />
                    <span className="sr-only">{t('ui.board.savedGameExists')}</span>
                  </span>
                )}
              </span>
              <span className="flex-1 min-w-0 pr-4">
                <span className="block text-sm font-bold leading-tight truncate text-text-primary">
                  {botName}
                </span>
                <span
                  className={`block text-xs leading-tight truncate mt-0.5 ${
                    isSelected
                      ? 'text-[#7f1d1d] dark:text-red-200 font-medium'
                      : 'text-text-secondary'
                  }`}
                >
                  {botTitle} · ~{presetConfig.elo}
                </span>
              </span>
              {isSelected && (
                <Check
                  aria-hidden="true"
                  className="w-4 h-4 text-[#b91c1c] dark:text-red-300 absolute top-2.5 right-2.5 shrink-0"
                />
              )}
            </button>
          );
        })}
      </div>

      <p className="setup-optional-hint h-[2.75em] text-xs text-text-secondary leading-snug line-clamp-2 px-0.5">
        {activeDesc}
      </p>

      {isFallbackActive && (
        <Alert tone="info" testId="solo-fallback-alert">
          <span className="font-semibold">{t('soloGame.fallbackAlertTitle')}</span>
        </Alert>
      )}
    </div>
  );
};
