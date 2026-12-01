import { describe, expect, it } from 'vitest';
import { countryName } from './country-names';
import { SUPPORTED_LANGUAGES } from './preferences';

describe('countryName', () => {
  it('localizes ISO 3166-1 alpha-2 codes for each supported language', () => {
    expect(countryName('cn', 'zh-CN')).toBe('中国');
    expect(countryName('cn', 'zh-Hant')).toBe('中國');
    expect(countryName('us', 'en')).toBe('United States');
    expect(countryName('us', 'ja')).toBe('アメリカ合衆国');
    expect(countryName('us', 'ko')).toBe('미국');
    expect(countryName('us', 'de')).toBe('Vereinigte Staaten');
    expect(countryName('us', 'fr')).toBe('États-Unis');
    expect(countryName('us', 'it')).toBe('Stati Uniti');
    expect(countryName('us', 'es')).toBe('Estados Unidos');
    expect(countryName('us', 'pt')).toBe('Estados Unidos');
    expect(countryName('us', 'ru')).toBe('Соединенные Штаты');
    expect(countryName('us', 'ar')).toBe('الولايات المتحدة');
    expect(countryName('gb', 'zh-CN')).toBe('英国');
    expect(countryName('de', 'en')).toBe('Germany');

    for (const language of SUPPORTED_LANGUAGES) {
      expect(countryName('jp', language), language).not.toBe('JP');
    }
  });

  it('accepts uppercase input', () => {
    expect(countryName('US', 'zh-CN')).toBe('美国');
  });

  it('falls back to the uppercase code for values that are not alpha-2 codes', () => {
    expect(countryName('usa', 'en')).toBe('USA');
    expect(countryName('', 'en')).toBe('');
  });
});
