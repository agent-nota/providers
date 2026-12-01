import { describe, expect, it } from 'vitest';
import {
  buildCatalog,
  EMPTY_CATALOG_FILTERS,
  hasActiveCatalogFilters,
  parseCatalogFilters,
  prioritizePinnedProviders,
  selectQuickLinks,
  serializeCatalogFilters,
  type CatalogFilters,
  type ProviderDictionary,
  type ProviderRecord,
} from './catalog';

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

function makeDictionary(...records: ProviderRecord[]): ProviderDictionary {
  return Object.fromEntries(records.map((record) => [record.id, record]));
}

function filters(overrides: Partial<CatalogFilters> = {}): CatalogFilters {
  return { ...EMPTY_CATALOG_FILTERS, ...overrides };
}

function catalogIds(providers: ProviderDictionary, query: CatalogFilters): string[] {
  return buildCatalog(providers, query).entries.map((entry) => entry.id);
}

describe('buildCatalog keyword search', () => {
  const providers = makeDictionary(
    makeProvider('openai', {
      name: 'OpenAI',
      description: 'Official model API from OpenAI.',
      endpoints: { openai_chat_completions: 'https://api.openai.com/v1' },
    }),
    makeProvider('deepseek', {
      name: 'DeepSeek',
      type: 'relay',
      description: 'Aggregated models from DeepSeek.',
      endpoints: { openai_chat_completions: 'https://api.deepseek.com/v1' },
    })
  );

  it('matches name and id case-insensitively and ignores description or endpoint addresses', () => {
    expect(catalogIds(providers, filters({ search: 'OPENAI' }))).toEqual(['openai']);
    expect(catalogIds(providers, filters({ search: 'deepseek' }))).toEqual(['deepseek']);
    expect(catalogIds(providers, filters({ search: 'Aggregated models' }))).toEqual([]);
    expect(catalogIds(providers, filters({ search: 'api.deepseek.com' }))).toEqual([]);
  });

  it('returns every provider for a blank search, sorted by id', () => {
    const unsorted = makeDictionary(makeProvider('zeta'), makeProvider('302ai'), makeProvider('deepseek'));

    expect(catalogIds(unsorted, filters({ search: '   ' }))).toEqual(['302ai', 'deepseek', 'zeta']);
  });

  it('returns an empty list when no provider matches', () => {
    expect(catalogIds(providers, filters({ search: 'missing-provider' }))).toEqual([]);
  });
});

describe('buildCatalog type filter and counts', () => {
  const providers = makeDictionary(
    makeProvider('alpha', { name: 'Alpha Search', type: 'vendor' }),
    makeProvider('beta', { type: 'vendor' }),
    makeProvider('gamma', { type: 'relay' }),
    makeProvider('delta', { type: 'local' })
  );

  it('filters by a single type and keeps id order', () => {
    expect(catalogIds(providers, filters({ type: 'vendor' }))).toEqual(['alpha', 'beta']);
    expect(catalogIds(providers, filters({ type: 'decision' }))).toEqual([]);
  });

  it('counts each type across every other active filter, ignoring the type filter itself', () => {
    const result = buildCatalog(providers, filters({ search: 'alpha', type: 'relay' }));

    expect(result.typeCounts).toEqual({ vendor: 1, relay: 0, local: 0, decision: 0 });
    expect(result.entries).toEqual([]);
  });
});

describe('buildCatalog protocol filter', () => {
  const providers = makeDictionary(
    makeProvider('both', {
      endpoints: {
        openai_chat_completions: 'https://api.example.com/v1',
        anthropic_messages: 'https://api.example.com',
      },
      shared_endpoints: {
        openai_embeddings: 'https://api.example.com/v1',
      },
    }),
    makeProvider('chat-only', { endpoints: { openai_chat_completions: 'https://api.example.com/v1' } }),
    makeProvider('messages-only', { endpoints: { anthropic_messages: 'https://api.example.com' } }),
    makeProvider('shared-only', {
      capabilities: ['decision'],
      endpoints: undefined,
      shared_endpoints: { system_one: 'https://api.example.com/v1' },
    }),
    makeProvider('custom-only', {
      capabilities: ['audio'],
      endpoints: undefined,
      custom_endpoints: { elevenlabs: 'https://api.elevenlabs.io/v1' },
    }),
    makeProvider('future', {
      endpoints: { zeta_protocol: 'https://api.example.com', alpha_protocol: 'https://api.example.com' },
    })
  );

  it('matches any selected protocol across endpoints and shared_endpoints with OR semantics', () => {
    expect(catalogIds(providers, filters({ protocols: ['openai_chat_completions', 'anthropic_messages'] }))).toEqual([
      'both',
      'chat-only',
      'messages-only',
    ]);
    expect(catalogIds(providers, filters({ protocols: ['openai_chat_completions'] }))).toEqual(['both', 'chat-only']);
    expect(catalogIds(providers, filters({ protocols: ['openai_embeddings', 'system_one'] }))).toEqual([
      'both',
      'shared-only',
    ]);
  });

  it('never exposes or matches custom_endpoints in protocol filtering', () => {
    const result = buildCatalog(providers, EMPTY_CATALOG_FILTERS);

    expect(result.facets.protocols).not.toContain('elevenlabs');
    expect(catalogIds(providers, filters({ protocols: ['elevenlabs'] }))).toEqual([]);
  });

  it('ignores blank, duplicate, and differently cased selections', () => {
    expect(
      catalogIds(providers, filters({ protocols: ['', '  ', 'ANTHROPIC_MESSAGES', 'anthropic_messages'] }))
    ).toEqual(['both', 'messages-only']);
  });

  it('groups declared core and shared protocols separately in known order, then unknown keys sorted', () => {
    const result = buildCatalog(providers, EMPTY_CATALOG_FILTERS);

    expect(result.facets.protocolGroups).toEqual({
      core: ['anthropic_messages', 'openai_chat_completions', 'alpha_protocol', 'zeta_protocol'],
      shared: ['openai_embeddings', 'system_one'],
    });
    expect(result.facets.protocols).toEqual([
      'anthropic_messages',
      'openai_chat_completions',
      'alpha_protocol',
      'zeta_protocol',
      'openai_embeddings',
      'system_one',
    ]);
  });

  it('recomputes type counts with the protocol filter applied', () => {
    const result = buildCatalog(providers, filters({ protocols: ['anthropic_messages'] }));

    expect(result.typeCounts).toEqual({ vendor: 2, relay: 0, local: 0, decision: 0 });
  });
});

describe('buildCatalog origin country filter', () => {
  const providers = makeDictionary(
    makeProvider('openai', { origin_country: 'us' }),
    makeProvider('qwen_cn', { name: 'Qwen (CN)', origin_country: 'cn' }),
    makeProvider('qwen_global', { name: 'Qwen (Global)', origin_country: 'cn' }),
    makeProvider('ollama', { type: 'local' })
  );

  it('filters by origin country case-insensitively while keeping region records separate', () => {
    expect(catalogIds(providers, filters({ country: 'CN' }))).toEqual(['qwen_cn', 'qwen_global']);
  });

  it('keeps records without origin_country when no country is selected', () => {
    expect(catalogIds(providers, filters({ country: '' }))).toEqual(['ollama', 'openai', 'qwen_cn', 'qwen_global']);
  });

  it('excludes records without origin_country once a present country is selected', () => {
    expect(catalogIds(providers, filters({ country: 'us' }))).toEqual(['openai']);
  });

  it('exposes sorted unique country facets', () => {
    expect(buildCatalog(providers, EMPTY_CATALOG_FILTERS).facets.countries).toEqual(['cn', 'us']);
  });

  it('recomputes type counts with the country filter applied', () => {
    const result = buildCatalog(providers, filters({ country: 'cn' }));

    expect(result.typeCounts).toEqual({ vendor: 2, relay: 0, local: 0, decision: 0 });
  });

  it('falls a well-formed country code missing from the dataset back to unselected', () => {
    const result = buildCatalog(providers, filters({ country: 'zz' }));

    expect(result.filters.country).toBe('');
    expect(result.entries.map((entry) => entry.id)).toEqual(['ollama', 'openai', 'qwen_cn', 'qwen_global']);
  });
});

describe('buildCatalog pinned ordering', () => {
  const providers = makeDictionary(
    makeProvider('alpha', { type: 'vendor', origin_country: 'us' }),
    makeProvider('beta', { type: 'relay', origin_country: 'cn' }),
    makeProvider('gamma', { type: 'vendor', origin_country: 'cn' }),
    makeProvider('delta', { type: 'local' })
  );

  it('orders pinned providers first in FIFO pin order and keeps unpinned providers sorted by id', () => {
    const result = buildCatalog(providers, EMPTY_CATALOG_FILTERS, ['gamma', 'beta']);

    expect(result.entries.map((entry) => entry.id)).toEqual(['gamma', 'beta', 'alpha', 'delta']);
  });

  it('ignores archived, duplicate, blank, and prototype-named pinned ids', () => {
    const result = buildCatalog(providers, EMPTY_CATALOG_FILTERS, [
      'archived_provider',
      '',
      'constructor',
      '__proto__',
      'delta',
      'alpha',
      'delta',
    ]);

    expect(result.entries.map((entry) => entry.id)).toEqual(['delta', 'alpha', 'beta', 'gamma']);
  });

  it('keeps active filters authoritative so excluded pinned providers do not bypass filtering or alter counts', () => {
    const result = buildCatalog(providers, filters({ type: 'vendor', country: 'cn' }), ['beta', 'gamma', 'alpha']);

    expect(result.entries.map((entry) => entry.id)).toEqual(['gamma']);
    expect(result.typeCounts).toEqual({ vendor: 1, relay: 1, local: 0, decision: 0 });
  });

  it('returns a fresh array without mutating the input entries in prioritizePinnedProviders', () => {
    const original = buildCatalog(providers, EMPTY_CATALOG_FILTERS).entries;
    const reordered = prioritizePinnedProviders(original, ['delta']);

    expect(reordered.map((entry) => entry.id)).toEqual(['delta', 'alpha', 'beta', 'gamma']);
    expect(original.map((entry) => entry.id)).toEqual(['alpha', 'beta', 'delta', 'gamma']);
  });
});

describe('catalog filter URL encoding', () => {
  it('round-trips a non-default filter state through the query string', () => {
    const state = filters({
      search: 'openai api',
      type: 'relay',
      protocols: ['anthropic_messages', 'openai_chat_completions'],
      country: 'cn',
    });

    expect(parseCatalogFilters(serializeCatalogFilters(state))).toEqual(state);
  });

  it('omits default and whitespace-only values so the bare catalog URL stays clean', () => {
    expect(serializeCatalogFilters(EMPTY_CATALOG_FILTERS).toString()).toBe('');
    expect(serializeCatalogFilters(filters({ search: '   ' })).toString()).toBe('');
  });

  it('normalizes protocol and country values when encoding', () => {
    const params = serializeCatalogFilters(
      filters({ protocols: [' ANTHROPIC_MESSAGES ', 'anthropic_messages'], country: 'CN' })
    );

    expect(params.getAll('protocol')).toEqual(['anthropic_messages']);
    expect(params.get('country')).toBe('cn');
  });

  it('falls back to defaults for missing or invalid parameters', () => {
    expect(parseCatalogFilters(new URLSearchParams())).toEqual(EMPTY_CATALOG_FILTERS);
    expect(parseCatalogFilters(new URLSearchParams('type=bogus&country=CHN&protocol=&q='))).toEqual(
      EMPTY_CATALOG_FILTERS
    );
  });

  it('drops blank and duplicate protocols while preserving selection order', () => {
    const parsed = parseCatalogFilters(
      new URLSearchParams('protocol=openai_responses&protocol=&protocol=openai_responses&protocol=anthropic_messages')
    );

    expect(parsed.protocols).toEqual(['openai_responses', 'anthropic_messages']);
  });

  it('reports whether any filter deviates from the default', () => {
    expect(hasActiveCatalogFilters(EMPTY_CATALOG_FILTERS)).toBe(false);
    expect(hasActiveCatalogFilters(filters({ search: '   ' }))).toBe(false);
    expect(hasActiveCatalogFilters(filters({ search: 'x' }))).toBe(true);
    expect(hasActiveCatalogFilters(filters({ type: 'local' }))).toBe(true);
    expect(hasActiveCatalogFilters(filters({ protocols: ['system_one'] }))).toBe(true);
    expect(hasActiveCatalogFilters(filters({ country: 'cn' }))).toBe(true);
  });
});

describe('selectQuickLinks', () => {
  it('keeps the documented priority, skips api_keys, and truncates to four links', () => {
    const links = {
      official: 'https://example.com',
      console: 'https://example.com/console',
      docs: 'https://example.com/docs',
      api_reference: 'https://example.com/reference',
      api_keys: 'https://example.com/keys',
      pricing: 'https://example.com/pricing',
      github: 'https://github.com/example',
      models: 'https://example.com/models',
      billing: 'https://example.com/billing',
    };

    expect(selectQuickLinks(links).map((link) => link.key)).toEqual(['official', 'console', 'docs', 'pricing']);
  });

  it('falls back to api_reference in the docs slot when docs is absent', () => {
    const links = {
      official: 'https://example.com',
      console: 'https://example.com/console',
      api_reference: 'https://example.com/reference',
      api_keys: 'https://example.com/keys',
    };

    expect(selectQuickLinks(links)).toEqual([
      { key: 'official', url: 'https://example.com' },
      { key: 'console', url: 'https://example.com/console' },
      { key: 'api_reference', url: 'https://example.com/reference' },
    ]);
  });

  it('prefers docs over api_reference when both are declared', () => {
    const links = {
      official: 'https://example.com',
      docs: 'https://example.com/docs',
      api_reference: 'https://example.com/reference',
    };

    expect(selectQuickLinks(links).map((link) => link.key)).toEqual(['official', 'docs']);
  });

  it('orders pricing, github, models, and billing after docs', () => {
    const links = {
      official: 'https://example.com',
      pricing: 'https://example.com/pricing',
      github: 'https://github.com/example',
      models: 'https://example.com/models',
      billing: 'https://example.com/billing',
    };

    expect(selectQuickLinks(links).map((link) => link.key)).toEqual(['official', 'pricing', 'github', 'models']);
  });

  it('skips blank values and returns fewer links when records lack them', () => {
    expect(
      selectQuickLinks({
        official: '  https://example.com  ',
        console: '',
        docs: '   ',
      })
    ).toEqual([{ key: 'official', url: 'https://example.com' }]);
  });

  it('returns an empty list when no named link is usable', () => {
    expect(selectQuickLinks({})).toEqual([]);
  });
});
