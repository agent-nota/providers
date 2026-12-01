export const SUPPORTED_LANGUAGES = [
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
] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export type TextDirection = 'ltr' | 'rtl';

export const LANGUAGE_LABELS = {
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
} as const satisfies Record<Language, string>;

const RTL_LANGUAGES: ReadonlySet<Language> = new Set(['ar']);

export function languageDirection(language: Language): TextDirection {
  return RTL_LANGUAGES.has(language) ? 'rtl' : 'ltr';
}

// 浏览器语言由语言探测覆盖；未命中受支持语言时回退英文，符合开发者工具站点的通行默认。
export const DEFAULT_LANGUAGE: Language = 'en';

export const THEME_SETTINGS = ['light', 'dark', 'system'] as const;
export type ThemeSetting = (typeof THEME_SETTINGS)[number];
export const DEFAULT_THEME_SETTING: ThemeSetting = 'system';

// color 始终展示官方彩色图标；adaptive 跟随主题选择单色变体，缺失时回退 color。
export const ICON_MODES = ['color', 'adaptive'] as const;
export type IconMode = (typeof ICON_MODES)[number];
export const DEFAULT_ICON_MODE: IconMode = 'color';

export type ResolvedTheme = 'light' | 'dark';

// 主题与语言存储键同时被 site/index.html 的首屏脚本引用，修改时必须两处同步。
export const PREFERENCE_STORAGE_KEYS = {
  language: 'agent-nota-providers:language',
  theme: 'agent-nota-providers:theme',
  iconMode: 'agent-nota-providers:icon-mode',
  pinnedProviders: 'agent-nota-providers:pinned-providers',
} as const;

// 浏览器语言标签可能带地区或书写系统后缀；先精确匹配站点 locale，再按中文书写系统/地区或主语言子标签匹配。
function matchSupportedLanguage(candidate: string): Language | undefined {
  const tag = candidate.trim().toLowerCase();
  if (tag === '') {
    return undefined;
  }

  const exact = SUPPORTED_LANGUAGES.find((language) => language.toLowerCase() === tag);
  if (exact !== undefined) {
    return exact;
  }

  const subtags = tag.split('-');
  const primary = subtags[0];
  if (primary === 'zh') {
    // 显式书写系统优先于地区后缀；未指定书写系统时，台湾、香港、澳门归入繁体中文，其余中文变体归入简体中文。
    if (subtags.includes('hans')) {
      return 'zh-CN';
    }
    if (subtags.includes('hant') || subtags.includes('tw') || subtags.includes('hk') || subtags.includes('mo')) {
      return 'zh-Hant';
    }
    return 'zh-CN';
  }

  return SUPPORTED_LANGUAGES.find((language) => language.toLowerCase().split('-')[0] === primary);
}

export function detectLanguage(candidates: readonly string[]): Language {
  for (const candidate of candidates) {
    const matched = matchSupportedLanguage(candidate);
    if (matched !== undefined) {
      return matched;
    }
  }

  return DEFAULT_LANGUAGE;
}

// 本地存储可能被手工改写；只有站点支持的精确 locale 才视为有效偏好。
export function normalizeLanguage(value: string | null | undefined): Language | undefined {
  const tag = value?.trim().toLowerCase();
  if (tag === undefined || tag === '') {
    return undefined;
  }

  return SUPPORTED_LANGUAGES.find((language) => language.toLowerCase() === tag);
}

export function resolveInitialLanguage(
  storedValue: string | null | undefined,
  browserLanguages: readonly string[]
): Language {
  return normalizeLanguage(storedValue) ?? detectLanguage(browserLanguages);
}

// 主题与图标模式共用同一套“忽略大小写、只接受已知值”的归一规则。
function normalizeSetting<T extends string>(value: string | null | undefined, settings: readonly T[]): T | undefined {
  const normalized = value?.trim().toLowerCase();
  return settings.find((setting) => setting === normalized);
}

export function normalizeThemeSetting(value: string | null | undefined): ThemeSetting | undefined {
  return normalizeSetting(value, THEME_SETTINGS);
}

export function normalizeIconMode(value: string | null | undefined): IconMode | undefined {
  return normalizeSetting(value, ICON_MODES);
}

export function resolveTheme(setting: ThemeSetting, systemPrefersDark: boolean): ResolvedTheme {
  if (setting === 'system') {
    return systemPrefersDark ? 'dark' : 'light';
  }

  return setting;
}

// 置顶列表按首次出现的先后顺序去重，过滤空白和非字符串脏值，保持用户的偏好优先级。
export function normalizePinnedProviders(values: readonly unknown[]): string[] {
  const normalized: string[] = [];
  const seen = new Set<string>();

  for (const value of values) {
    if (typeof value !== 'string') {
      continue;
    }

    const id = value.trim();
    if (id === '' || seen.has(id)) {
      continue;
    }

    seen.add(id);
    normalized.push(id);
  }

  return normalized;
}

// 本地存储可能被手工改写或损坏；非 JSON 数组时安全回退为空列表。
export function parsePinnedProviders(raw: string | null | undefined): string[] {
  if (raw === null || raw === undefined || raw.trim() === '') {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? normalizePinnedProviders(parsed) : [];
  } catch {
    return [];
  }
}

export function serializePinnedProviders(ids: readonly string[]): string {
  return JSON.stringify(normalizePinnedProviders(ids));
}

// 取消置顶只移除目标项，保留其余置顶项的原有顺序；新置顶项追加到末尾（先 Pin 的排前面）。
export function togglePinnedProvider(pinnedIds: readonly string[], id: string): string[] {
  const normalized = normalizePinnedProviders(pinnedIds);
  const target = id.trim();
  if (target === '') {
    return normalized;
  }

  if (normalized.includes(target)) {
    return normalized.filter((pinnedId) => pinnedId !== target);
  }

  return [...normalized, target];
}
