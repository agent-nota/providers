import { describe, expect, it } from 'vitest';
import { normalizeProviders, resolveAbsoluteMirrorUrl, resolveStaticMirrorUrl, type ProviderRecord } from './catalog';

function makeProvider(id: string, overrides: Partial<ProviderRecord> = {}): ProviderRecord {
  return {
    id,
    name: `Provider ${id}`,
    type: 'vendor',
    capabilities: ['text'],
    icon: { color: `icons/${id}/color.svg` },
    links: { official: `https://${id}.example.com` },
    endpoints: { openai_chat_completions: `https://api.${id}.example.com/v1` },
    ...overrides,
  };
}

describe('normalizeProviders', () => {
  it('orders active providers by id regardless of dictionary insertion order', () => {
    const entries = normalizeProviders({
      zeta: makeProvider('zeta'),
      '302ai': makeProvider('302ai'),
      deepseek: makeProvider('deepseek'),
    });

    expect(entries.map((entry) => entry.id)).toEqual(['302ai', 'deepseek', 'zeta']);
    expect(entries.map((entry) => entry.record.name)).toEqual(['Provider 302ai', 'Provider deepseek', 'Provider zeta']);
  });

  it('returns an empty list for an empty provider dictionary', () => {
    expect(normalizeProviders({})).toEqual([]);
  });

  it('does not mutate the input dictionary', () => {
    const providers = {
      zeta: makeProvider('zeta'),
      alpha: makeProvider('alpha'),
    };

    normalizeProviders(providers);

    expect(Object.keys(providers)).toEqual(['zeta', 'alpha']);
  });
});

describe('resolveStaticMirrorUrl', () => {
  it('resolves mirror paths under the default project base path', () => {
    expect(resolveStaticMirrorUrl('/providers/', 'providers.json')).toBe('/providers/providers.json');
    expect(resolveStaticMirrorUrl('/providers/', 'providers/deepseek.json')).toBe('/providers/providers/deepseek.json');
    expect(resolveStaticMirrorUrl('/providers/', 'schema/provider.schema.json')).toBe(
      '/providers/schema/provider.schema.json'
    );
    expect(resolveStaticMirrorUrl('/providers/', 'icons/deepseek/color.svg')).toBe(
      '/providers/icons/deepseek/color.svg'
    );
  });

  it('resolves mirror paths at the root base path', () => {
    expect(resolveStaticMirrorUrl('/', 'providers.json')).toBe('/providers.json');
    expect(resolveStaticMirrorUrl('/', 'schema/provider.schema.json')).toBe('/schema/provider.schema.json');
  });

  it('normalizes bases without a trailing slash and paths with a leading slash', () => {
    expect(resolveStaticMirrorUrl('/providers', '/providers.json')).toBe('/providers/providers.json');
    expect(resolveStaticMirrorUrl('providers/', 'providers.json')).toBe('/providers/providers.json');
  });
});

describe('resolveAbsoluteMirrorUrl', () => {
  it('joins the site origin with the mirror path under the project base', () => {
    expect(resolveAbsoluteMirrorUrl('https://example.com', '/providers/', 'icons/deepseek/color.svg')).toBe(
      'https://example.com/providers/icons/deepseek/color.svg'
    );
    expect(resolveAbsoluteMirrorUrl('http://localhost:5173', '/providers/', 'providers/deepseek.json')).toBe(
      'http://localhost:5173/providers/providers/deepseek.json'
    );
  });

  it('handles root bases and origins with a trailing slash', () => {
    expect(resolveAbsoluteMirrorUrl('https://example.com/', '/', 'providers.json')).toBe(
      'https://example.com/providers.json'
    );
  });

  it('keeps an absolute base URL instead of rebasing it onto the origin', () => {
    expect(
      resolveAbsoluteMirrorUrl('https://example.com', 'https://cdn.example.com/assets/', 'icons/demo/color.svg')
    ).toBe('https://cdn.example.com/assets/icons/demo/color.svg');
  });
});
