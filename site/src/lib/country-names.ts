import type { Language } from './preferences';

const displayNamesCache = new Map<Language, Intl.DisplayNames>();

// Intl.DisplayNames 覆盖全部 ISO 3166-1 国家码，避免在站点里维护第二份国家名清单。
function getDisplayNames(language: Language): Intl.DisplayNames | undefined {
  const cached = displayNamesCache.get(language);
  if (cached) {
    return cached;
  }

  if (typeof Intl.DisplayNames !== 'function') {
    return undefined;
  }

  try {
    const displayNames = new Intl.DisplayNames([language], { type: 'region' });
    displayNamesCache.set(language, displayNames);
    return displayNames;
  } catch {
    return undefined;
  }
}

export function countryName(code: string, language: Language): string {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    return normalized;
  }

  const displayNames = getDisplayNames(language);
  if (!displayNames) {
    return normalized;
  }

  try {
    return displayNames.of(normalized) ?? normalized;
  } catch {
    return normalized;
  }
}
