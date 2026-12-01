import ar from '../locales/ar.json';
import de from '../locales/de.json';
import en from '../locales/en.json';
import es from '../locales/es.json';
import fr from '../locales/fr.json';
import it from '../locales/it.json';
import ja from '../locales/ja.json';
import ko from '../locales/ko.json';
import pt from '../locales/pt.json';
import ru from '../locales/ru.json';
import zhCN from '../locales/zh-CN.json';
import zhHant from '../locales/zh-Hant.json';
import type { Language } from './preferences';

// 受控领域标签按 Schema 的枚举分组；未知键由 domainLabel 原样展示，保证 Schema 扩展时界面不中断。
export type DomainLabelNamespace = 'type' | 'capability' | 'protocol' | 'format' | 'link' | 'modelsEndpointType';

type PluralSuffix = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';
type PluralizedFields<Prefix extends string> = { [K in `${Prefix}_other`]: string } & Partial<
  Record<`${Prefix}_${Exclude<PluralSuffix, 'other'>}`, string>
>;

// 英文文案是结构基准：新增语言缺键或值类型不符会在编译期报错；
// 复数键按 CLDR 规则允许各语言声明自身所需的复数后缀（如俄语 few/many、阿拉伯语 zero/two/few/many）。
export type TranslationResource = Omit<typeof en, 'home' | 'card'> & {
  home: Omit<typeof en.home, 'activeProviders_one' | 'activeProviders_other'> & PluralizedFields<'activeProviders'>;
  card: Omit<typeof en.card, 'endpoints_one' | 'endpoints_other'> & PluralizedFields<'endpoints'>;
};

// 语言文案放在 src/locales 下随构建打包，保持同步初始化，避免首帧闪现翻译键。
// 新增语言：添加与语言代码同名的 JSON 并补进 resources、SUPPORTED_LANGUAGES、LANGUAGE_LABELS 与 site/index.html。
// 协议与格式名属于技术专名，各语言保持同一英文写法，修改时需同步所有 locale。
export const resources = {
  en: { translation: en },
  'zh-CN': { translation: zhCN },
  'zh-Hant': { translation: zhHant },
  ja: { translation: ja },
  ko: { translation: ko },
  de: { translation: de },
  fr: { translation: fr },
  it: { translation: it },
  es: { translation: es },
  pt: { translation: pt },
  ru: { translation: ru },
  ar: { translation: ar },
} satisfies Record<Language, { translation: TranslationResource }>;

// 协议、格式、链接类别与列表类型标签供后续目录与详情视图消费；未知键原样展示，Schema 扩展时界面不中断。
export function domainLabel(language: Language, namespace: DomainLabelNamespace, key: string): string {
  const labels: Record<string, string> = resources[language].translation.domain[namespace];
  // 标签表是普通对象，constructor、toString 等原型成员也会被索引到；只有字符串才是标签。
  const label = labels[key];
  return typeof label === 'string' ? label : key;
}
