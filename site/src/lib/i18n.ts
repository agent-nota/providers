import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resources } from './i18n-resources';
import { readPreference } from './preference-storage';
import { DEFAULT_LANGUAGE, PREFERENCE_STORAGE_KEYS, resolveInitialLanguage, SUPPORTED_LANGUAGES } from './preferences';

function browserLanguages(): string[] {
  if (typeof navigator === 'undefined') {
    return [];
  }

  return navigator.languages.length > 0 ? [...navigator.languages] : [navigator.language];
}

// 偏好提供者与 i18next 共用同一初始语言，避免首帧状态不一致。
export const initialLanguage = resolveInitialLanguage(
  readPreference(PREFERENCE_STORAGE_KEYS.language),
  browserLanguages()
);

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: [...SUPPORTED_LANGUAGES],
  // 资源已内联，同步初始化可以避免首帧闪现翻译键。
  initAsync: false,
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
