/**
 * Defines supported-language validation and the shared translation dictionary shape.
 *
 * @remarks
 * The dictionary contract is the compile-time boundary that keeps every locale
 * aligned; runtime language selection is handled by the i18n context. The
 * per-domain groups live in `translation-ui.ts`, `translation-game-screen.ts`
 * and `translation-modals.ts`; this file assembles them.
 *
 * @packageDocumentation
 */
import { z } from 'zod';
import type { UiDictionary } from './translation-ui';
import type {
  EngineBannerDictionary,
  EvaluationDictionary,
  GameContextDictionary,
  GameControlsDictionary,
  GameRecordDictionary,
  HeaderDictionary,
  MoveHistoryDictionary,
  PlayerRowDictionary,
} from './translation-game-screen';
import type {
  EngineModalDictionary,
  InterruptModalDictionary,
  LicenseModalDictionary,
  PgnModalDictionary,
  ResignModalDictionary,
  ThemeModalDictionary,
} from './translation-modals';

/** Validates the language codes supported by the application. */
export const SupportedLanguageSchema = z.enum([
  'fr',
  'en',
  'de',
  'es',
  'ru',
  'zh-CN',
  'zh-TW',
  'vi',
]);
/** Language code inferred from {@link SupportedLanguageSchema}. */
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

/**
 * Language used when nothing else applies: no stored choice, no browser hint that
 * matches one of the eight dictionaries.
 *
 * @remarks
 * This is the third and last step of the startup resolution, not the language of
 * the product: French keeps the same weight as the other six once the visitor has
 * chosen it or asked for it. It lives here rather than beside the dictionaries so
 * that resolving a language never pulls the eight dictionaries into the module
 * graph — the startup path must stay loadable without them.
 */
export const DEFAULT_LANGUAGE: SupportedLanguage = 'en';

/** Native and English display labels and accessible flag text for a language. */
export interface LanguageInfo {
  code: SupportedLanguage;
  label: string; // Native label (e.g. "Français", "English", "Deutsch")
  englishLabel: string;
  flagAlt: string;
}

/** Complete nested translation shape required for every supported language. */
export interface TranslationDictionary {
  ui: UiDictionary;
  languageName: string;
  header: HeaderDictionary;
  engineBanner: EngineBannerDictionary;
  playerRow: PlayerRowDictionary;
  gameContext: GameContextDictionary;
  gameControls: GameControlsDictionary;
  moveHistory: MoveHistoryDictionary;
  gameRecord: GameRecordDictionary;
  evaluation: EvaluationDictionary;
  pgnModal: PgnModalDictionary;
  engineModal: EngineModalDictionary;
  themeModal: ThemeModalDictionary;
  resignModal: ResignModalDictionary;
  interruptModal: InterruptModalDictionary;
  soloGame: {
    title: string;
    botSelectionTitle: string;
    chooseSide: string;
    sideRed: string;
    sideBlack: string;
    sideRandom: string;
    timeControlTitle: string;
    startGame: string;
    inGameWith: string;
    changeBot: string;
    resign: string;
    offerDraw: string;
    offerDrawTooltip: string;
    claimDraw60: string;
    claimDrawTooltip: string;
    restart: string;
    fallbackAlertTitle: string;
    fallbackAlertDesc: string;
    bots: {
      easy: { name: string; title: string; description: string };
      medium: { name: string; title: string; description: string };
      hard: { name: string; title: string; description: string };
      expert: { name: string; title: string; description: string };
      custom: { name: string; title: string; description: string };
    };
  };
  humanVsHumanLocal: {
    title: string;
    subtitle: string;
    timeControlTitle: string;
    startGame: string;
    inGameTitle: string;
    turnRed: string;
    turnBlack: string;
    clocksNote: string;
    resign: string;
    offerDraw: string;
    claimDraw60: string;
    claimDrawTooltip: string;
    newGame: string;
    customMinutes: string;
    customSeconds: string;
    customIncrement: string;
    validateCustom: string;
    customError: string;
  };
  licenseModal: LicenseModalDictionary;
}
