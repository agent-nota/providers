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

  it('keeps protocol names readable in both languages', () => {
    expect(domainLabel('zh-CN', 'protocol', 'openai_chat_completions')).toBe('OpenAI Chat Completions');
    expect(domainLabel('en', 'protocol', 'openai_chat_completions')).toBe('OpenAI Chat Completions');
    expect(domainLabel('zh-CN', 'protocol', 'google_generate_content')).toBe('Google generateContent');
    expect(domainLabel('en', 'protocol', 'google_interactions')).toBe('Google Interactions');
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
  it('defines the same UI key paths in every supported language', () => {
    const paths = (value: object, prefix = ''): string[] =>
      Object.entries(value).flatMap(([key, child]) =>
        typeof child === 'string' ? [`${prefix}${key}`] : paths(child as object, `${prefix}${key}.`)
      );

    const englishKeys = paths(resources.en.translation).sort();
    for (const language of SUPPORTED_LANGUAGES) {
      expect(paths(resources[language].translation).sort(), language).toEqual(englishKeys);
    }
  });
});
