import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  KNOWN_CAPABILITIES,
  KNOWN_CORE_PROTOCOLS,
  KNOWN_FORMATS,
  KNOWN_LINK_KEYS,
  KNOWN_MODELS_ENDPOINT_TYPES,
  KNOWN_PROTOCOLS,
  KNOWN_SHARED_PROTOCOLS,
  PROVIDER_TYPES,
} from './catalog';
import i18n from './i18n';
import { domainLabel, resources, type DomainLabelNamespace } from './i18n-resources';
import { SUPPORTED_LANGUAGES } from './preferences';

interface ProviderSchemaShape {
  properties: {
    type: { enum: string[] };
    capabilities: { items: { enum: string[] } };
    links: { properties: Record<string, unknown> };
    endpoints: { properties: Record<string, unknown> };
    shared_endpoints: { properties: Record<string, unknown> };
  };
  $defs: {
    model_list_endpoint: {
      properties: { format: { enum: string[] } };
    };
  };
}

// 已知枚举直接对照仓库 schema 校验，避免 catalog 中的副本与 schema 静默分叉。
const schema = JSON.parse(
  readFileSync(new URL('../../../schema/provider.schema.json', import.meta.url), 'utf8')
) as ProviderSchemaShape;

const coverage: Array<{ namespace: DomainLabelNamespace; keys: readonly string[] }> = [
  { namespace: 'type', keys: PROVIDER_TYPES },
  { namespace: 'capability', keys: KNOWN_CAPABILITIES },
  { namespace: 'protocol', keys: KNOWN_PROTOCOLS },
  { namespace: 'format', keys: KNOWN_FORMATS },
  { namespace: 'link', keys: KNOWN_LINK_KEYS },
  { namespace: 'modelsEndpointType', keys: KNOWN_MODELS_ENDPOINT_TYPES },
];

describe('controlled domain labels', () => {
  it.each(coverage)('covers every known $namespace key in every supported language', ({ namespace, keys }) => {
    for (const language of SUPPORTED_LANGUAGES) {
      for (const key of keys) {
        const label = domainLabel(language, namespace, key);
        expect(label, `${language} ${namespace}.${key}`).not.toBe(key);
        expect(label.length).toBeGreaterThan(0);
      }
    }
  });

  it('localizes type, capability, and link labels per language', () => {
    expect(domainLabel('zh-CN', 'type', 'vendor')).toBe('官方厂商');
    expect(domainLabel('en', 'type', 'vendor')).toBe('Vendor');
    expect(domainLabel('zh-CN', 'capability', 'audio')).toBe('音频');
    expect(domainLabel('en', 'capability', 'audio')).toBe('Audio');
    expect(domainLabel('zh-CN', 'link', 'official')).toBe('官网');
    expect(domainLabel('en', 'link', 'official')).toBe('Official');
    expect(domainLabel('zh-CN', 'modelsEndpointType', 'embedding')).toBe('向量嵌入');
    expect(domainLabel('en', 'modelsEndpointType', 'embedding')).toBe('Embeddings');
  });

  it('keeps protocol and format names identical across every supported language', () => {
    for (const language of SUPPORTED_LANGUAGES) {
      for (const protocol of KNOWN_PROTOCOLS) {
        expect(domainLabel(language, 'protocol', protocol), `${language} protocol.${protocol}`).toBe(
          domainLabel('en', 'protocol', protocol)
        );
      }
      for (const format of KNOWN_FORMATS) {
        expect(domainLabel(language, 'format', format), `${language} format.${format}`).toBe(
          domainLabel('en', 'format', format)
        );
      }
    }
  });

  it('shows unknown keys as-is so future schema additions degrade gracefully', () => {
    expect(domainLabel('zh-CN', 'protocol', 'future_protocol')).toBe('future_protocol');
    expect(domainLabel('en', 'modelsEndpointType', 'video')).toBe('video');
  });

  it('falls back for keys that collide with Object prototype members', () => {
    expect(domainLabel('en', 'modelsEndpointType', 'constructor')).toBe('constructor');
    expect(domainLabel('zh-CN', 'protocol', 'toString')).toBe('toString');
  });
});

describe('schema alignment', () => {
  it('keeps the known controlled keys in sync with the provider schema', () => {
    expect([...PROVIDER_TYPES].sort()).toEqual([...schema.properties.type.enum].sort());
    expect([...KNOWN_CAPABILITIES].sort()).toEqual([...schema.properties.capabilities.items.enum].sort());
    expect([...KNOWN_CORE_PROTOCOLS].sort()).toEqual(Object.keys(schema.properties.endpoints.properties).sort());
    expect([...KNOWN_SHARED_PROTOCOLS].sort()).toEqual(
      Object.keys(schema.properties.shared_endpoints.properties).sort()
    );
    expect([...KNOWN_PROTOCOLS].sort()).toEqual(
      [
        ...Object.keys(schema.properties.endpoints.properties),
        ...Object.keys(schema.properties.shared_endpoints.properties),
      ].sort()
    );
    expect([...KNOWN_FORMATS].sort()).toEqual([...schema.$defs.model_list_endpoint.properties.format.enum].sort());
    expect([...KNOWN_LINK_KEYS].sort()).toEqual(Object.keys(schema.properties.links.properties).sort());
  });

  // models_endpoints 的列表类型是术语表约定，schema 只约束键名模式，无法从这里派生。
});

describe('ui resources', () => {
  const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;
  const PLURAL_BASE_KEYS = ['home.activeProviders', 'card.endpoints'] as const;

  const flatten = (value: object, prefix = ''): Array<[string, string]> =>
    Object.entries(value).flatMap(([key, child]) =>
      typeof child === 'string' ? [[`${prefix}${key}`, child]] : flatten(child as object, `${prefix}${key}.`)
    );

  const baseKey = (key: string): string => key.replace(PLURAL_SUFFIX, '');
  const placeholders = (text: string): string[] => [...text.matchAll(/\{\{[^}]+\}\}/g)].map(([token]) => token).sort();

  it('defines the same logical UI keys, required CLDR plural forms, and placeholders in every supported language', () => {
    const englishEntries = flatten(resources.en.translation);
    const englishBaseKeys = [...new Set(englishEntries.map(([key]) => baseKey(key)))].sort();
    const englishPlaceholders = new Map(englishEntries.map(([key, value]) => [baseKey(key), placeholders(value)]));

    for (const language of SUPPORTED_LANGUAGES) {
      const entries = flatten(resources[language].translation);
      const entryMap = new Map(entries);
      const languageBaseKeys = [...new Set(entries.map(([key]) => baseKey(key)))].sort();

      expect(languageBaseKeys, language).toEqual(englishBaseKeys);

      const requiredCategories = new Set([
        ...new Intl.PluralRules(language).resolvedOptions().pluralCategories,
        'other',
      ]);
      for (const prefix of PLURAL_BASE_KEYS) {
        for (const category of requiredCategories) {
          expect(entryMap.has(`${prefix}_${category}`), `${language} ${prefix}_${category}`).toBe(true);
        }
      }

      for (const [key, value] of entries) {
        expect(value.trim().length, `${language} ${key}`).toBeGreaterThan(0);
        expect(placeholders(value), `${language} ${key}`).toEqual(englishPlaceholders.get(baseKey(key)));
      }
    }
  });

  it('resolves translations and CLDR plural forms via i18next for every supported language', async () => {
    const sampleCounts = [0, 1, 2, 3, 5, 11, 21, 100];

    for (const language of SUPPORTED_LANGUAGES) {
      await i18n.changeLanguage(language);
      expect(i18n.t('home.title'), language).toBe(resources[language].translation.home.title);

      for (const count of sampleCounts) {
        expect(i18n.t('card.endpoints', { count }), `${language} count=${count}`).toContain(String(count));
      }
    }

    await i18n.changeLanguage('ru');
    expect(i18n.t('card.endpoints', { count: 1 })).toBe('1 эндпоинт');
    expect(i18n.t('card.endpoints', { count: 2 })).toBe('2 эндпоинта');
    expect(i18n.t('card.endpoints', { count: 5 })).toBe('5 эндпоинтов');
    expect(i18n.t('card.endpoints', { count: 21 })).toBe('21 эндпоинт');

    await i18n.changeLanguage('ar');
    expect(i18n.t('card.endpoints', { count: 0 })).toBe('0 نقطة نهاية');
    expect(i18n.t('card.endpoints', { count: 1 })).toBe('1 نقطة نهاية');
    expect(i18n.t('card.endpoints', { count: 2 })).toBe('نقطتا نهاية (2)');
    expect(i18n.t('card.endpoints', { count: 3 })).toBe('3 نقاط نهاية');
    expect(i18n.t('card.endpoints', { count: 11 })).toBe('11 نقطة نهاية');
    expect(i18n.t('card.endpoints', { count: 100 })).toBe('100 نقطة نهاية');
  });

  it('keeps the inline language map and RTL rule in site/index.html aligned with SUPPORTED_LANGUAGES', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

    for (const language of SUPPORTED_LANGUAGES) {
      expect(html, language).toContain(`'${language}'`);
    }
    expect(html).toContain("'rtl'");
  });
});
