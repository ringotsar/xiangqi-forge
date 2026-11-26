/**
 * Derives what the interface shows about the current bot: search settings, persona and name.
 *
 * @remarks
 * Three values, three sources — the difficulty table, the persona table, and the dictionary —
 * all keyed by the same two inputs. Keeping them together means the interface can never show a
 * name from one difficulty with the settings of another.
 *
 * @packageDocumentation
 */
import { useMemo } from 'react';
import { useI18n } from '../i18n';
import {
  getBotPersona,
  getDifficultyConfig,
  type BotCustomSettings,
  type BotDifficulty,
} from '../solo-game';

/** Settings, persona and translated name of the bot currently faced. */
export interface BotPresentation {
  readonly currentDiffConfig: ReturnType<typeof getDifficultyConfig>;
  readonly currentBotPersona: ReturnType<typeof getBotPersona>;
  readonly currentBotName: string;
}

/**
 * Returns the presentation of one difficulty.
 *
 * @param botDifficulty - Difficulty currently selected.
 * @param customBotSettings - User-tuned settings, used when the difficulty is custom.
 * @returns Settings, persona and name, each memoised on its own inputs.
 */
export function useBotPresentation(
  botDifficulty: BotDifficulty,
  customBotSettings: BotCustomSettings,
): BotPresentation {
  const { t, language } = useI18n();
  const currentDiffConfig = useMemo(
    () => getDifficultyConfig(botDifficulty, customBotSettings, language),
    [botDifficulty, customBotSettings, language],
  );
  const currentBotPersona = useMemo(
    () => getBotPersona(botDifficulty, customBotSettings),
    [botDifficulty, customBotSettings],
  );
  const currentBotName = t(`soloGame.bots.${botDifficulty}.name`);
  return { currentDiffConfig, currentBotPersona, currentBotName };
}
