import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  detectLanguage,
  languageDirection,
  normalizeIconMode,
  normalizeLanguage,
  normalizePinnedProviders,
  normalizeThemeSetting,
  parsePinnedProviders,
  resolveInitialLanguage,
  resolveTheme,
  serializePinnedProviders,
  togglePinnedProvider,
} from './preferences';

describe('supported languages', () => {
  it('exposes the expected order and native labels for every supported locale', () => {
    expect(SUPPORTED_LANGUAGES).toEqual([
      'en',
      'zh-CN',
      'zh-Hant',
      'ja',
      'ko',
      'de',
      'fr',
      'it',
      'es',
      'pt',
      'ru',
      'ar',
    ]);
    expect(LANGUAGE_LABELS).toEqual({
      en: 'English',
      'zh-CN': '简体中文',
      'zh-Hant': '繁體中文',
      ja: '日本語',
      ko: '한국어',
      de: 'Deutsch',
      fr: 'Français',
      it: 'Italiano',
      es: 'Español',
      pt: 'Português',
      ru: 'Русский',
      ar: 'العربية',
    });
  });

  it('resolves RTL direction for Arabic and LTR for every other supported locale', () => {
    expect(languageDirection('ar')).toBe('rtl');
    for (const language of SUPPORTED_LANGUAGES) {
      if (language !== 'ar') {
        expect(languageDirection(language), language).toBe('ltr');
      }
    }
  });
});

describe('detectLanguage', () => {
  it('prefers the first browser language that the site supports', () => {
    expect(detectLanguage(['zh-Hans-CN', 'en-US'])).toBe('zh-CN');
    expect(detectLanguage(['en-GB', 'zh-CN'])).toBe('en');
    expect(detectLanguage(['tr-TR', 'ja-JP', 'en-US'])).toBe('ja');
  });

  it('distinguishes Simplified and Traditional Chinese tags by script or region', () => {
    expect(detectLanguage(['ZH-cn'])).toBe('zh-CN');
    expect(detectLanguage(['zh'])).toBe('zh-CN');
    expect(detectLanguage(['zh-SG'])).toBe('zh-CN');
    expect(detectLanguage(['zh-Hans-HK'])).toBe('zh-CN');
    expect(detectLanguage(['zh-Hant'])).toBe('zh-Hant');
    expect(detectLanguage(['zh-Hant-TW'])).toBe('zh-Hant');
    expect(detectLanguage(['zh-TW'])).toBe('zh-Hant');
    expect(detectLanguage(['zh-HK'])).toBe('zh-Hant');
    expect(detectLanguage(['zh-MO'])).toBe('zh-Hant');
  });

  it('maps regional variants of every other supported language by primary subtag', () => {
    expect(detectLanguage(['en'])).toBe('en');
    expect(detectLanguage(['ja-JP'])).toBe('ja');
    expect(detectLanguage(['ko-KR'])).toBe('ko');
    expect(detectLanguage(['de-DE'])).toBe('de');
    expect(detectLanguage(['fr-CA'])).toBe('fr');
    expect(detectLanguage(['it-CH'])).toBe('it');
    expect(detectLanguage(['es-MX'])).toBe('es');
    expect(detectLanguage(['pt-BR'])).toBe('pt');
    expect(detectLanguage(['ru-RU'])).toBe('ru');
    expect(detectLanguage(['ar-SA'])).toBe('ar');
    expect(detectLanguage(['ar-EG'])).toBe('ar');
  });

  it('falls back to the default language when no candidate is supported', () => {
    expect(detectLanguage(['tr-TR', 'pl-PL'])).toBe(DEFAULT_LANGUAGE);
    expect(detectLanguage([])).toBe(DEFAULT_LANGUAGE);
  });
});

describe('normalizeLanguage', () => {
  it('accepts only the exact supported locales, case-insensitively', () => {
    expect(normalizeLanguage('zh-CN')).toBe('zh-CN');
    expect(normalizeLanguage('zh-cn')).toBe('zh-CN');
    expect(normalizeLanguage('zh-hant')).toBe('zh-Hant');
    expect(normalizeLanguage('EN')).toBe('en');
    expect(normalizeLanguage('JA')).toBe('ja');
    expect(normalizeLanguage('fr')).toBe('fr');
    expect(normalizeLanguage('pt')).toBe('pt');
    expect(normalizeLanguage('ru')).toBe('ru');
    expect(normalizeLanguage('AR')).toBe('ar');
  });

  it('rejects unsupported or empty stored values', () => {
    expect(normalizeLanguage('tr')).toBeUndefined();
    expect(normalizeLanguage('zh-TW')).toBeUndefined();
    expect(normalizeLanguage('pt-BR')).toBeUndefined();
    expect(normalizeLanguage('ar-SA')).toBeUndefined();
    expect(normalizeLanguage('')).toBeUndefined();
    expect(normalizeLanguage(null)).toBeUndefined();
  });
});

describe('resolveInitialLanguage', () => {
  it('lets a valid stored preference win over browser detection', () => {
    expect(resolveInitialLanguage('zh-CN', ['en-US'])).toBe('zh-CN');
    expect(resolveInitialLanguage('zh-Hant', ['zh-CN'])).toBe('zh-Hant');
    expect(resolveInitialLanguage('ar', ['en-US'])).toBe('ar');
    expect(resolveInitialLanguage('en', ['zh-CN'])).toBe('en');
  });

  it('detects from the browser when the stored value is missing or invalid', () => {
    expect(resolveInitialLanguage(null, ['zh-CN'])).toBe('zh-CN');
    expect(resolveInitialLanguage(null, ['zh-TW'])).toBe('zh-Hant');
    expect(resolveInitialLanguage(null, ['ru-RU'])).toBe('ru');
    expect(resolveInitialLanguage(null, ['ar-AE'])).toBe('ar');
    expect(resolveInitialLanguage('tr', ['en-GB'])).toBe('en');
  });
});

describe('theme preferences', () => {
  it('accepts only the three known theme settings', () => {
    expect(normalizeThemeSetting('light')).toBe('light');
    expect(normalizeThemeSetting('dark')).toBe('dark');
    expect(normalizeThemeSetting('system')).toBe('system');
    expect(normalizeThemeSetting('auto')).toBeUndefined();
    expect(normalizeThemeSetting(null)).toBeUndefined();
  });

  it('resolves the system setting from the media preference and keeps explicit settings fixed', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('normalizeIconMode', () => {
  it('accepts only color and adaptive icon modes', () => {
    expect(normalizeIconMode('color')).toBe('color');
    expect(normalizeIconMode('adaptive')).toBe('adaptive');
    expect(normalizeIconMode('mono')).toBeUndefined();
    expect(normalizeIconMode(null)).toBeUndefined();
  });
});

describe('pinned provider preferences', () => {
  it('normalizes pinned ids by trimming, dropping blanks and non-strings, and preserving first-seen order', () => {
    expect(
      normalizePinnedProviders([' openrouter ', '', '  ', 123, null, 'deepseek', 'openrouter', 'anthropic'])
    ).toEqual(['openrouter', 'deepseek', 'anthropic']);
  });

  it('parses valid JSON arrays and falls back to an empty list for missing or corrupted storage values', () => {
    expect(parsePinnedProviders('["openrouter","deepseek","openrouter"]')).toEqual(['openrouter', 'deepseek']);
    expect(parsePinnedProviders('[" deepseek ", 42, "", null]')).toEqual(['deepseek']);
    expect(parsePinnedProviders(null)).toEqual([]);
    expect(parsePinnedProviders(undefined)).toEqual([]);
    expect(parsePinnedProviders('')).toEqual([]);
    expect(parsePinnedProviders('not-json')).toEqual([]);
    expect(parsePinnedProviders('{"id":"deepseek"}')).toEqual([]);
    expect(parsePinnedProviders('"deepseek"')).toEqual([]);
  });

  it('round-trips normalized pinned ids through serialization', () => {
    const serialized = serializePinnedProviders([' openrouter ', 'deepseek', 'openrouter', '']);

    expect(serialized).toBe('["openrouter","deepseek"]');
    expect(parsePinnedProviders(serialized)).toEqual(['openrouter', 'deepseek']);
  });

  it('toggles pins in FIFO order without mutating the input list', () => {
    const initial = ['deepseek', 'openrouter'];

    const afterPin = togglePinnedProvider(initial, 'anthropic');
    expect(afterPin).toEqual(['deepseek', 'openrouter', 'anthropic']);
    expect(initial).toEqual(['deepseek', 'openrouter']);

    const afterUnpin = togglePinnedProvider(afterPin, 'openrouter');
    expect(afterUnpin).toEqual(['deepseek', 'anthropic']);

    const afterRepin = togglePinnedProvider(afterUnpin, 'openrouter');
    expect(afterRepin).toEqual(['deepseek', 'anthropic', 'openrouter']);

    expect(togglePinnedProvider(afterRepin, '   ')).toEqual(['deepseek', 'anthropic', 'openrouter']);
  });
});
