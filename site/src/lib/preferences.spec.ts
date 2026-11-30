import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  detectLanguage,
  normalizeIconMode,
  normalizeLanguage,
  normalizeThemeSetting,
  resolveInitialLanguage,
  resolveTheme,
} from './preferences';

describe('detectLanguage', () => {
  it('prefers the first browser language that the site supports', () => {
    expect(detectLanguage(['zh-Hans-CN', 'en-US'])).toBe('zh-CN');
    expect(detectLanguage(['en-GB', 'zh-CN'])).toBe('en');
  });

  it('maps any Chinese or English tag to its supported locale without case sensitivity', () => {
    expect(detectLanguage(['ZH-cn'])).toBe('zh-CN');
    expect(detectLanguage(['zh'])).toBe('zh-CN');
    expect(detectLanguage(['en'])).toBe('en');
  });

  it('falls back to the default language when no candidate is supported', () => {
    expect(detectLanguage(['de-DE', 'fr-FR'])).toBe(DEFAULT_LANGUAGE);
    expect(detectLanguage([])).toBe(DEFAULT_LANGUAGE);
  });
});

describe('normalizeLanguage', () => {
  it('accepts only the exact supported locales, case-insensitively', () => {
    expect(normalizeLanguage('zh-CN')).toBe('zh-CN');
    expect(normalizeLanguage('zh-cn')).toBe('zh-CN');
    expect(normalizeLanguage('EN')).toBe('en');
  });

  it('rejects unsupported or empty stored values', () => {
    expect(normalizeLanguage('fr')).toBeUndefined();
    expect(normalizeLanguage('zh-TW')).toBeUndefined();
    expect(normalizeLanguage('')).toBeUndefined();
    expect(normalizeLanguage(null)).toBeUndefined();
  });
});

describe('resolveInitialLanguage', () => {
  it('lets a valid stored preference win over browser detection', () => {
    expect(resolveInitialLanguage('zh-CN', ['en-US'])).toBe('zh-CN');
    expect(resolveInitialLanguage('en', ['zh-CN'])).toBe('en');
  });

  it('detects from the browser when the stored value is missing or invalid', () => {
    expect(resolveInitialLanguage(null, ['zh-CN'])).toBe('zh-CN');
    expect(resolveInitialLanguage('fr', ['en-GB'])).toBe('en');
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
