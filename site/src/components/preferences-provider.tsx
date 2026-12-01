import { DirectionProvider } from '@base-ui/react/direction-provider';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import i18n, { initialLanguage } from '@/lib/i18n';
import { readPreference, writePreference } from '@/lib/preference-storage';
import {
  DEFAULT_ICON_MODE,
  DEFAULT_THEME_SETTING,
  PREFERENCE_STORAGE_KEYS,
  languageDirection,
  normalizeIconMode,
  normalizeThemeSetting,
  resolveTheme,
  type IconMode,
  type Language,
  type ResolvedTheme,
  type TextDirection,
  type ThemeSetting,
} from '@/lib/preferences';

interface PreferencesContextValue {
  language: Language;
  direction: TextDirection;
  setLanguage: (language: Language) => void;
  themeSetting: ThemeSetting;
  setThemeSetting: (setting: ThemeSetting) => void;
  resolvedTheme: ResolvedTheme;
  iconMode: IconMode;
  setIconMode: (mode: IconMode) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(undefined);

function systemPrefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);
  const [themeSetting, setThemeSetting] = useState<ThemeSetting>(
    () => normalizeThemeSetting(readPreference(PREFERENCE_STORAGE_KEYS.theme)) ?? DEFAULT_THEME_SETTING
  );
  const [iconMode, setIconMode] = useState<IconMode>(
    () => normalizeIconMode(readPreference(PREFERENCE_STORAGE_KEYS.iconMode)) ?? DEFAULT_ICON_MODE
  );
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveTheme(themeSetting, systemPrefersDark())
  );

  const direction = languageDirection(language);

  // 只有手动切换才写入本地存储，避免首次访问的浏览器探测结果被固化。
  const setLanguage = useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    writePreference(PREFERENCE_STORAGE_KEYS.language, nextLanguage);
  }, []);

  useEffect(() => {
    void i18n.changeLanguage(language);
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [language, direction]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const updateResolvedTheme = () => {
      setResolvedTheme(resolveTheme(themeSetting, mediaQuery.matches));
    };

    updateResolvedTheme();
    mediaQuery.addEventListener('change', updateResolvedTheme);
    return () => {
      mediaQuery.removeEventListener('change', updateResolvedTheme);
    };
  }, [themeSetting]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    writePreference(PREFERENCE_STORAGE_KEYS.theme, themeSetting);
  }, [resolvedTheme, themeSetting]);

  useEffect(() => {
    writePreference(PREFERENCE_STORAGE_KEYS.iconMode, iconMode);
  }, [iconMode]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      language,
      direction,
      setLanguage,
      themeSetting,
      setThemeSetting,
      resolvedTheme,
      iconMode,
      setIconMode,
    }),
    [language, direction, setLanguage, themeSetting, resolvedTheme, iconMode]
  );

  return (
    <PreferencesContext value={value}>
      <DirectionProvider direction={direction}>{children}</DirectionProvider>
    </PreferencesContext>
  );
}

export function usePreferences(): PreferencesContextValue {
  const value = useContext(PreferencesContext);
  if (!value) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }

  return value;
}
