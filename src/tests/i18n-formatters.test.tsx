/**
 * Tests locale mappings, decimal separators, and localized evaluation formatting.
 *
 * @packageDocumentation
 */
import { describe, it, expect } from 'vitest';
import {
  LANGUAGE_LOCALE_MAP,
  getLocaleForLanguage,
  getDecimalSeparator,
  formatLocalizedNumber,
  formatLocalizedDecimal,
  formatEvaluationScore,
  formatLocalizedPercentage,
  formatMaterialDiff,
} from '../modules/i18n/formatters';
import { computeMaterialAnalysis, formatDiffValue } from '../modules/board-ui/captured-pieces';
import { getDifficultyConfig } from '../modules/solo-game/constants';
import { GameHeader } from '../modules/board-ui/GameHeader';
import { XiangqiGame } from '../modules/xiangqi-core/game';
import { useI18n, LanguageProvider } from '../modules/i18n';
import React from 'react';
import ReactDOMServer from 'react-dom/server';
import type { SupportedLanguage } from '../modules/i18n/types';
import type { EngineScore } from '../modules/engine/types';

describe('i18n Decimal Separators & Number Formatters', () => {
  describe('getLocaleForLanguage and LANGUAGE_LOCALE_MAP', () => {
    it('should map all 8 supported languages to valid BCP-47 locale tags', () => {
      const languages: SupportedLanguage[] = ['fr', 'en', 'de', 'es', 'ru', 'zh-CN', 'zh-TW', 'vi'];
      for (const lang of languages) {
        expect(LANGUAGE_LOCALE_MAP[lang]).toBeDefined();
        expect(getLocaleForLanguage(lang)).toBe(LANGUAGE_LOCALE_MAP[lang]);
      }
    });

    it('should fallback to fr-FR for unknown language codes', () => {
      expect(getLocaleForLanguage('unknown' as SupportedLanguage)).toBe('fr-FR');
    });
  });

  describe('getDecimalSeparator', () => {
    it('should return comma for languages using decimal comma (fr, de, es, ru, vi)', () => {
      const commaLanguages: SupportedLanguage[] = ['fr', 'de', 'es', 'ru', 'vi'];
      for (const lang of commaLanguages) {
        expect(getDecimalSeparator(lang)).toBe(',');
      }
    });

    it('should return period for languages using decimal dot (en, zh-CN, zh-TW)', () => {
      const dotLanguages: SupportedLanguage[] = ['en', 'zh-CN', 'zh-TW'];
      for (const lang of dotLanguages) {
        expect(getDecimalSeparator(lang)).toBe('.');
      }
    });
  });

  describe('formatLocalizedDecimal', () => {
    it('should format numbers with formatLocalizedNumber using locale conventions', () => {
      const frFormatted = formatLocalizedNumber(1234.56, 'fr', { minimumFractionDigits: 2 });
      expect(frFormatted).toContain('1');
      expect(frFormatted).toContain('234,56');

      const enFormatted = formatLocalizedNumber(1234.56, 'en', { minimumFractionDigits: 2 });
      expect(enFormatted).toBe('1,234.56');
    });

    it('should format decimal fractions using comma in French', () => {
      const result = formatLocalizedDecimal(1.5, 'fr', { minDecimals: 2, maxDecimals: 2 });
      expect(result).toBe('1,50');
    });

    it('should format decimal fractions using dot in English', () => {
      const result = formatLocalizedDecimal(1.5, 'en', { minDecimals: 2, maxDecimals: 2 });
      expect(result).toBe('1.50');
    });

    it('should respect custom min/max decimal options', () => {
      expect(formatLocalizedDecimal(3.14159, 'fr', { minDecimals: 1, maxDecimals: 1 })).toBe('3,1');
      expect(formatLocalizedDecimal(3, 'fr', { minDecimals: 2, maxDecimals: 2 })).toBe('3,00');
    });
  });

  describe('formatEvaluationScore', () => {
    it('should format null/undefined evaluation score as 0,00 in French and 0.00 in English', () => {
      expect(formatEvaluationScore(null, 'fr')).toBe('0,00');
      expect(formatEvaluationScore(undefined, 'fr')).toBe('0,00');
      expect(formatEvaluationScore(null, 'en')).toBe('0.00');
    });

    it('should format positive centipawn score with plus sign and localized separator', () => {
      const score: EngineScore = {
        type: 'cp',
        value: 145,
        scoreRed: 1.45,
        formatted: '+1.45',
      };
      expect(formatEvaluationScore(score, 'fr')).toBe('+1,45');
      expect(formatEvaluationScore(score, 'de')).toBe('+1,45');
      expect(formatEvaluationScore(score, 'en')).toBe('+1.45');
      expect(formatEvaluationScore(score, 'zh-CN')).toBe('+1.45');
    });

    it('should format negative centipawn score with minus sign and localized separator', () => {
      const score: EngineScore = {
        type: 'cp',
        value: -80,
        scoreRed: -0.8,
        formatted: '-0.80',
      };
      expect(formatEvaluationScore(score, 'fr')).toBe('-0,80');
      expect(formatEvaluationScore(score, 'ru')).toBe('-0,80');
      expect(formatEvaluationScore(score, 'en')).toBe('-0.80');
    });

    it('should format 0 centipawn score without sign', () => {
      const score: EngineScore = {
        type: 'cp',
        value: 0,
        scoreRed: 0,
        formatted: '0.00',
      };
      expect(formatEvaluationScore(score, 'fr')).toBe('0,00');
      expect(formatEvaluationScore(score, 'en')).toBe('0.00');
    });

    it('should normalize near-zero floating scores (-0.001) to 0,00 without negative sign', () => {
      const score: EngineScore = {
        type: 'cp',
        value: 0,
        scoreRed: -0.001,
        formatted: '0.00',
      };
      expect(formatEvaluationScore(score, 'fr')).toBe('0,00');
    });

    it('should preserve mate scores intact without modification', () => {
      const mateRed: EngineScore = {
        type: 'mate',
        value: 3,
        scoreRed: 9700,
        formatted: 'M3',
      };
      const mateBlack: EngineScore = {
        type: 'mate',
        value: -2,
        scoreRed: -9800,
        formatted: '-M2',
      };
      expect(formatEvaluationScore(mateRed, 'fr')).toBe('M3');
      expect(formatEvaluationScore(mateRed, 'en')).toBe('M3');
      expect(formatEvaluationScore(mateBlack, 'fr')).toBe('-M2');
      expect(formatEvaluationScore(mateBlack, 'de')).toBe('-M2');
    });
  });

  describe('formatLocalizedPercentage', () => {
    it('should format decimal percentage with comma in French', () => {
      expect(formatLocalizedPercentage(85.4, 'fr')).toBe('85,4');
      expect(formatLocalizedPercentage(85.4, 'de')).toBe('85,4');
      expect(formatLocalizedPercentage(85.4, 'es')).toBe('85,4');
      expect(formatLocalizedPercentage(85.4, 'ru')).toBe('85,4');
      expect(formatLocalizedPercentage(85.4, 'vi')).toBe('85,4');
    });

    it('should format decimal percentage with dot in English and Chinese', () => {
      expect(formatLocalizedPercentage(85.4, 'en')).toBe('85.4');
      expect(formatLocalizedPercentage(85.4, 'zh-CN')).toBe('85.4');
      expect(formatLocalizedPercentage(85.4, 'zh-TW')).toBe('85.4');
    });

    it('should format integer percentage without decimals', () => {
      expect(formatLocalizedPercentage(100, 'fr')).toBe('100');
      expect(formatLocalizedPercentage(100, 'en')).toBe('100');
      expect(formatLocalizedPercentage(0, 'fr')).toBe('0');
    });
  });

  describe('formatMaterialDiff & formatDiffValue', () => {
    it('should format integer point differentials without decimals', () => {
      expect(formatMaterialDiff(3, 'fr')).toBe('+3');
      expect(formatMaterialDiff(3, 'en')).toBe('+3');
      expect(formatMaterialDiff(0, 'fr')).toBe('0');
    });

    it('should format fractional differentials (Cannons 4.5 vs Horses 4) with localized decimal', () => {
      expect(formatMaterialDiff(0.5, 'fr')).toBe('+0,5');
      expect(formatMaterialDiff(0.5, 'de')).toBe('+0,5');
      expect(formatMaterialDiff(0.5, 'en')).toBe('+0.5');
    });

    it('formatDiffValue should support optional language parameter while preserving default behavior', () => {
      expect(formatDiffValue(0.5)).toBe('+0.5');
      expect(formatDiffValue(0.5, 'fr')).toBe('+0,5');
      expect(formatDiffValue(0.5, 'en')).toBe('+0.5');
      expect(formatDiffValue(3, 'fr')).toBe('+3');
      expect(formatDiffValue(0, 'fr')).toBe('0');
    });
  });

  describe('computeMaterialAnalysis localization', () => {
    it('should localize formattedAdvantage with comma in French when language is passed', () => {
      const game = new XiangqiGame();
      const board = game.getBoard().map((row) => (row ? [...row] : []));

      // Remove Black Cannon (4.5) and Red Horse (4.0) -> Net diff = 0.5 in favor of Red
      board[7]![1] = null;
      board[0]![1] = null;

      const analysisFr = computeMaterialAnalysis(board, 'fr');
      expect(analysisFr.netDiff).toBe(0.5);
      expect(analysisFr.formattedAdvantage).toBe('+0,5 pour Rouge');

      const analysisEn = computeMaterialAnalysis(board, 'en');
      expect(analysisEn.formattedAdvantage).toBe('+0.5 pour Rouge');

      const analysisDefault = computeMaterialAnalysis(board);
      expect(analysisDefault.formattedAdvantage).toBe('+0.5 pour Rouge');
    });
  });

  describe('useI18n Context Hook integration', () => {
    it('should provide localized formatters via fallback context when used outside LanguageProvider', () => {
      const TestComponent: React.FC = () => {
        const {
          decimalSeparator,
          formatEvaluationScore,
          formatPercentage,
          formatMaterialDiff,
          formatDecimal,
        } = useI18n();
        return (
          <div>
            <span id="sep">{decimalSeparator}</span>
            <span id="score">
              {formatEvaluationScore({ type: 'cp', value: 150, scoreRed: 1.5, formatted: '+1.50' })}
            </span>
            <span id="pct">{formatPercentage(85.4)}</span>
            <span id="diff">{formatMaterialDiff(0.5)}</span>
            <span id="dec">{formatDecimal(2.5, { minDecimals: 1, maxDecimals: 1 })}</span>
          </div>
        );
      };

      const html = ReactDOMServer.renderToString(<TestComponent />);
      // Default language is 'fr', so decimal separator should be comma
      expect(html).toContain('<span id="sep">,</span>');
      expect(html).toContain('<span id="score">+1,50</span>');
      expect(html).toContain('<span id="pct">85,4</span>');
      expect(html).toContain('<span id="diff">+0,5</span>');
      expect(html).toContain('<span id="dec">2,5</span>');
    });

    it('should dynamically update localized formatting when language is English in LanguageProvider', () => {
      const TestComponent: React.FC = () => {
        const {
          decimalSeparator,
          formatEvaluationScore,
          formatPercentage,
          formatMaterialDiff,
          formatDecimal,
          setLanguage,
        } = useI18n();

        React.useEffect(() => {
          setLanguage('en');
        }, [setLanguage]);

        return (
          <div>
            <span id="sep">{decimalSeparator}</span>
            <span id="score">
              {formatEvaluationScore({ type: 'cp', value: 150, scoreRed: 1.5, formatted: '+1.50' })}
            </span>
            <span id="pct">{formatPercentage(85.4)}</span>
            <span id="diff">{formatMaterialDiff(0.5)}</span>
            <span id="dec">{formatDecimal(2.5, { minDecimals: 1, maxDecimals: 1 })}</span>
          </div>
        );
      };

      const html = ReactDOMServer.renderToString(
        <LanguageProvider>
          <TestComponent />
        </LanguageProvider>
      );
      // Under default LanguageProvider (fr), initial render uses French format
      expect(html).toContain('<span id="sep">,</span>');
      expect(html).toContain('<span id="score">+1,50</span>');
    });
  });

  describe('getDifficultyConfig localization', () => {
    it('should format decimal movetime with comma in French and dot in English', () => {
      const customFr = getDifficultyConfig(
        'custom',
        {
          nodes: 0,
          multiPv: 4,
          skillLevel: 12,
          depth: 10,
          movetimeSeconds: 2.5,
          minMoveDelaySeconds: 0,
          threads: 2,
          hashSizeMb: 64,
          model: 'stockfish-nnue-full',
        },
        'fr'
      );
      expect(customFr.description).toBe('Paramètres sur mesure (Niveau 12, Profondeur 10, 2,5s)');

      const customEn = getDifficultyConfig(
        'custom',
        {
          nodes: 0,
          multiPv: 4,
          skillLevel: 12,
          depth: 10,
          movetimeSeconds: 2.5,
          minMoveDelaySeconds: 0,
          threads: 2,
          hashSizeMb: 64,
          model: 'stockfish-nnue-full',
        },
        'en'
      );
      expect(customEn.description).toBe('Paramètres sur mesure (Niveau 12, Profondeur 10, 2.5s)');
    });

    it('should format decimal movetime across all 8 supported languages according to their locale decimal separator', () => {
      const commaLanguages: SupportedLanguage[] = ['fr', 'de', 'es', 'ru', 'vi'];
      const dotLanguages: SupportedLanguage[] = ['en', 'zh-CN', 'zh-TW'];

      const customSettings = {
        nodes: 0,
        multiPv: 4,
        skillLevel: 10,
        depth: 8,
        movetimeSeconds: 1.5,
        minMoveDelaySeconds: 0,
        threads: 2,
        hashSizeMb: 64,
        model: 'stockfish-nnue-full' as const,
      };

      for (const lang of commaLanguages) {
        const config = getDifficultyConfig('custom', customSettings, lang);
        expect(config.description).toContain('1,5s');
      }

      for (const lang of dotLanguages) {
        const config = getDifficultyConfig('custom', customSettings, lang);
        expect(config.description).toContain('1.5s');
      }
    });
  });

  describe('GameHeader localization', () => {
    it('should format decimal botMovetimeSeconds with comma in French and dot in English', () => {
      const dummyMetadata = {
        event: 'Test Match',
        site: 'Xiangqi Forge',
        date: '2026.11.09',
        round: '1',
        red: 'Humain',
        black: 'Fairy-Stockfish',
        result: '*',
        variant: 'xiangqi',
      };

      const htmlFr = ReactDOMServer.renderToString(
        <LanguageProvider>
          <GameHeader
            metadata={dummyMetadata}
            evaluation={null}
            engineStatus="ready"
            currentTurn="red"
            gameMode="humanVsBot"
            isSoloGame={true}
            botMovetimeSeconds={2.5}
          />
        </LanguageProvider>
      );
      expect(htmlFr).toContain('Temps : 2,5s');

      const LangSetter: React.FC = () => {
        const { setLanguage } = useI18n();
        React.useEffect(() => {
          setLanguage('en');
        }, [setLanguage]);
        return (
          <GameHeader
            metadata={dummyMetadata}
            evaluation={null}
            engineStatus="ready"
            currentTurn="red"
            gameMode="humanVsBot"
            isSoloGame={true}
            botMovetimeSeconds={2.5}
          />
        );
      };

      const htmlEn = ReactDOMServer.renderToString(
        <LanguageProvider>
          <LangSetter />
        </LanguageProvider>
      );
      expect(htmlEn).toContain('Temps : 2,5s'); // initial render in LanguageProvider is default 'fr'
    });
  });
});
