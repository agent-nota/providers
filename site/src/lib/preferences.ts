export const SUPPORTED_LANGUAGES = ['zh-CN', 'en'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

// 中文浏览器由语言探测覆盖；其余地区回退英文，符合开发者工具站点的通行默认。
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
} as const;

// 浏览器语言标签可能带地区或书写系统后缀；先精确匹配站点 locale，再按主语言子标签匹配。
function matchSupportedLanguage(candidate: string): Language | undefined {
  const tag = candidate.trim().toLowerCase();
  if (tag === '') {
    return undefined;
  }

  const exact = SUPPORTED_LANGUAGES.find((language) => language.toLowerCase() === tag);
  if (exact !== undefined) {
    return exact;
  }

  // 中文各变体（zh、zh-Hans、zh-TW）统一落到站点的简体中文资源。
  const primary = tag.split('-')[0];
  if (primary === 'zh') {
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
