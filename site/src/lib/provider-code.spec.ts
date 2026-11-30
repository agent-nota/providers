import { describe, expect, it } from 'vitest';
import type { ProviderRecord } from './catalog';
import { buildEsmImportSnippet, buildStaticFetchSnippet, serializeProviderRecord } from './provider-code';

function makeProvider(overrides: Partial<ProviderRecord> = {}): ProviderRecord {
  return {
    id: 'deepseek',
    name: 'DeepSeek',
    type: 'vendor',
    capabilities: ['text'],
    icon: {
      color: 'icons/deepseek/color.svg',
      light: 'icons/deepseek/light.svg',
      dark: 'icons/deepseek/dark.svg',
    },
    links: { official: 'https://example.com' },
    endpoints: { openai_chat_completions: 'https://api.example.com/v1' },
    ...overrides,
  };
}

describe('serializeProviderRecord', () => {
  it('restores the per-file $schema ahead of the merged record fields', () => {
    const record = makeProvider();

    expect(JSON.parse(serializeProviderRecord(record))).toEqual({
      $schema: '../schema/provider.schema.json',
      ...record,
    });
  });

  it('formats like the single-record mirror files with two-space indentation and a trailing newline', () => {
    const record = makeProvider({
      id: 'demo',
      name: 'Demo',
      type: 'local',
      icon: undefined,
      links: { official: 'https://example.com' },
      endpoints: { openai_chat_completions: 'https://example.com/v1' },
    });

    expect(serializeProviderRecord(record)).toBe(
      [
        '{',
        '  "$schema": "../schema/provider.schema.json",',
        '  "id": "demo",',
        '  "name": "Demo",',
        '  "type": "local",',
        '  "capabilities": [',
        '    "text"',
        '  ],',
        '  "links": {',
        '    "official": "https://example.com"',
        '  },',
        '  "endpoints": {',
        '    "openai_chat_completions": "https://example.com/v1"',
        '  }',
        '}',
        '',
      ].join('\n')
    );
  });
});

describe('buildEsmImportSnippet', () => {
  it('imports the single Provider record from the package subpath export', () => {
    expect(buildEsmImportSnippet('deepseek')).toBe(
      "import provider from '@agent-nota/providers/providers/deepseek.json' with { type: 'json' };"
    );
  });
});

describe('buildStaticFetchSnippet', () => {
  it('fetches the given static mirror URL as JSON', () => {
    expect(buildStaticFetchSnippet('https://example.com/providers/providers/deepseek.json')).toBe(
      [
        "const response = await fetch('https://example.com/providers/providers/deepseek.json');",
        'const provider = await response.json();',
      ].join('\n')
    );
  });
});
