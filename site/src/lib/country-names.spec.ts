import { describe, expect, it } from 'vitest';
import { countryName } from './country-names';

describe('countryName', () => {
  it('localizes ISO 3166-1 alpha-2 codes for each supported language', () => {
    expect(countryName('cn', 'zh-CN')).toBe('中国');
    expect(countryName('us', 'en')).toBe('United States');
    expect(countryName('gb', 'zh-CN')).toBe('英国');
    expect(countryName('de', 'en')).toBe('Germany');
  });

  it('accepts uppercase input', () => {
    expect(countryName('US', 'zh-CN')).toBe('美国');
  });

  it('falls back to the uppercase code for values that are not alpha-2 codes', () => {
    expect(countryName('usa', 'en')).toBe('USA');
    expect(countryName('', 'en')).toBe('');
  });
});
