import { describe, expect, it } from 'vitest';
import {
  countProviderEndpoints,
  fillEndpoints,
  fillEndpointTemplate,
  fillModelsEndpoints,
  findProvider,
  listModelsEndpoints,
  listProviderCapabilities,
  listProviderEndpointGroups,
  listProviderLinks,
  resolveRegionPairing,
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

describe('findProvider', () => {
  const providers = makeDictionary(makeProvider('alpha'), makeProvider('beta'));

  it('returns the matching entry and its record for an active id', () => {
    const entry = findProvider(providers, 'beta');

    expect(entry?.id).toBe('beta');
    expect(entry?.record.name).toBe('Provider beta');
  });

  it('returns undefined for an unknown, empty, or missing id', () => {
    expect(findProvider(providers, 'archived')).toBeUndefined();
    expect(findProvider(providers, '')).toBeUndefined();
    expect(findProvider(providers, undefined)).toBeUndefined();
  });

  it('matches ids exactly and never resolves prototype members', () => {
    expect(findProvider(providers, 'ALPHA')).toBeUndefined();
    expect(findProvider(providers, 'constructor')).toBeUndefined();
  });
});

describe('resolveRegionPairing', () => {
  const providers = makeDictionary(
    makeProvider('alpha_cn', { name: 'Alpha (CN)' }),
    makeProvider('alpha_global', { name: 'Alpha (Global)' }),
    makeProvider('beta_cn', { name: 'Beta (CN)' }),
    makeProvider('standalone', { name: 'Standalone' })
  );

  it('pairs a _cn record with its active _global counterpart', () => {
    const pairing = resolveRegionPairing(providers, 'alpha_cn');

    expect(pairing?.variant).toBe('cn');
    expect(pairing?.partner.id).toBe('alpha_global');
  });

  it('pairs a _global record with its active _cn counterpart', () => {
    const pairing = resolveRegionPairing(providers, 'alpha_global');

    expect(pairing?.variant).toBe('global');
    expect(pairing?.partner.id).toBe('alpha_cn');
  });

  it('returns undefined for records without a region suffix', () => {
    expect(resolveRegionPairing(providers, 'standalone')).toBeUndefined();
  });

  it('returns undefined when the counterpart is not active', () => {
    expect(resolveRegionPairing(providers, 'beta_cn')).toBeUndefined();
  });

  it('does not pair different bases that merely share a region suffix', () => {
    expect(resolveRegionPairing(providers, 'gamma_cn')).toBeUndefined();
  });
});

describe('fillEndpointTemplate', () => {
  const template = 'https://{region}.example.com/{account}/v1/{resource}';

  it('replaces every filled placeholder, including repeated ones', () => {
    expect(fillEndpointTemplate('https://{host}.example.com/{host}/v1', { host: 'api' })).toBe(
      'https://api.example.com/api/v1'
    );
  });

  it('replaces only the placeholders that have values', () => {
    expect(fillEndpointTemplate(template, { region: 'eu', resource: 'models' })).toBe(
      'https://eu.example.com/{account}/v1/models'
    );
  });

  it('keeps placeholders for empty and whitespace-only values', () => {
    expect(fillEndpointTemplate(template, { region: '', account: '   ', resource: 'models' })).toBe(
      'https://{region}.example.com/{account}/v1/models'
    );
  });

  it('returns the original template when every value is reset', () => {
    expect(fillEndpointTemplate(template, {})).toBe(template);
    expect(fillEndpointTemplate(template, { region: '', account: '', resource: '' })).toBe(template);
  });

  it('trims surrounding whitespace from filled values', () => {
    expect(fillEndpointTemplate('https://{region}.example.com', { region: ' eu ' })).toBe('https://eu.example.com');
  });

  it('ignores values that the template does not reference', () => {
    expect(fillEndpointTemplate(template, { region: 'eu', unused: 'value' })).toBe(
      'https://eu.example.com/{account}/v1/{resource}'
    );
  });

  it('inserts replacement values literally', () => {
    expect(fillEndpointTemplate('https://example.com/{token}', { token: '$&' })).toBe('https://example.com/$&');
  });

  it('leaves brace expressions that are not endpoint variables untouched', () => {
    expect(fillEndpointTemplate('https://example.com/{Region}/{region-name}', { region: 'eu' })).toBe(
      'https://example.com/{Region}/{region-name}'
    );
  });
});

describe('fillEndpoints', () => {
  const endpoints = {
    openai_responses: 'https://{resource}.example.com/openai/v1',
    openai_chat_completions: 'https://{resource}.example.com/openai/v1',
    anthropic_messages: 'https://fixed.example.com',
  };

  it('fills every address with the current values', () => {
    expect(fillEndpoints(endpoints, { resource: 'demo' })).toEqual({
      openai_responses: 'https://demo.example.com/openai/v1',
      openai_chat_completions: 'https://demo.example.com/openai/v1',
      anthropic_messages: 'https://fixed.example.com',
    });
  });

  it('supports partial, empty, and reset values', () => {
    expect(fillEndpoints({ endpoint: 'https://{region}.example.com/{account}' }, { region: 'eu' })).toEqual({
      endpoint: 'https://eu.example.com/{account}',
    });
    expect(fillEndpoints({ endpoint: 'https://{region}.example.com' }, {})).toEqual({
      endpoint: 'https://{region}.example.com',
    });
    expect(fillEndpoints({ endpoint: 'https://{region}.example.com' }, { region: '' })).toEqual({
      endpoint: 'https://{region}.example.com',
    });
  });

  it('returns a new object without mutating the original templates', () => {
    const filled = fillEndpoints(endpoints, { resource: 'demo' });

    expect(filled).not.toBe(endpoints);
    expect(endpoints.openai_responses).toBe('https://{resource}.example.com/openai/v1');
  });
});

describe('fillModelsEndpoints', () => {
  const modelsEndpoints = {
    default: { url: 'https://{resource}.example.com/v1/models', format: 'openai' },
    embedding: { url: 'https://{resource}.example.com/v1/embeddings/models', format: 'openai' },
  };

  it('fills urls while keeping the declared format', () => {
    expect(fillModelsEndpoints(modelsEndpoints, { resource: 'demo' })).toEqual({
      default: { url: 'https://demo.example.com/v1/models', format: 'openai' },
      embedding: { url: 'https://demo.example.com/v1/embeddings/models', format: 'openai' },
    });
  });

  it('supports partial and reset values in model list urls', () => {
    expect(
      fillModelsEndpoints(
        { default: { url: 'https://{region}.example.com/{account}/models', format: 'openai' } },
        { region: 'eu' }
      )
    ).toEqual({ default: { url: 'https://eu.example.com/{account}/models', format: 'openai' } });
    expect(
      fillModelsEndpoints({ default: { url: 'https://{region}.example.com/models', format: 'openai' } }, { region: '' })
    ).toEqual({ default: { url: 'https://{region}.example.com/models', format: 'openai' } });
  });

  it('does not mutate the original endpoint definitions', () => {
    fillModelsEndpoints(modelsEndpoints, { resource: 'demo' });

    expect(modelsEndpoints.default).toEqual({
      url: 'https://{resource}.example.com/v1/models',
      format: 'openai',
    });
  });

  it('returns an empty object when no model list endpoints are declared', () => {
    expect(fillModelsEndpoints(undefined, { resource: 'demo' })).toEqual({});
  });
});

describe('listProviderLinks', () => {
  it('lists every declared link in known order, then unknown keys sorted', () => {
    const links = listProviderLinks({
      pricing: 'https://example.com/pricing',
      official: 'https://example.com',
      future_link: 'https://example.com/future',
      docs: 'https://example.com/docs',
      console: 'https://example.com/console',
    });

    expect(links.map((link) => link.key)).toEqual(['official', 'console', 'docs', 'pricing', 'future_link']);
    expect(links[0]).toEqual({ key: 'official', url: 'https://example.com' });
  });

  it('keeps every declared link instead of truncating like the card list', () => {
    const links = listProviderLinks({
      official: 'https://example.com',
      console: 'https://example.com/console',
      docs: 'https://example.com/docs',
      api_reference: 'https://example.com/reference',
      github: 'https://code.example.com',
      api_keys: 'https://example.com/keys',
      billing: 'https://example.com/billing',
      models: 'https://example.com/models',
      pricing: 'https://example.com/pricing',
    });

    expect(links).toHaveLength(9);
  });

  it('skips blank urls', () => {
    expect(
      listProviderLinks({
        official: '  https://example.com  ',
        console: '   ',
      })
    ).toEqual([{ key: 'official', url: 'https://example.com' }]);
  });
});

describe('listModelsEndpoints', () => {
  it('lists known list types in glossary order, then unknown types sorted', () => {
    const endpoints = listModelsEndpoints({
      video: { url: 'https://example.com/video', format: 'openai' },
      embedding: { url: 'https://example.com/embeddings', format: 'openai' },
      default: { url: 'https://example.com/models', format: 'openai' },
      audio: { url: 'https://example.com/audio', format: 'openai' },
    });

    expect(endpoints.map((endpoint) => endpoint.type)).toEqual(['default', 'embedding', 'audio', 'video']);
  });

  it('keeps the url and format for each entry', () => {
    expect(
      listModelsEndpoints({
        default: { url: 'https://example.com/models', format: 'anthropic' },
      })
    ).toEqual([{ type: 'default', url: 'https://example.com/models', format: 'anthropic' }]);
  });

  it('returns an empty list when no model list endpoints are declared', () => {
    expect(listModelsEndpoints(undefined)).toEqual([]);
  });
});

describe('tiered endpoints and capabilities helpers', () => {
  it('counts endpoints across core, shared, and custom tiers', () => {
    const provider = makeProvider('multi', {
      capabilities: ['text', 'embedding', 'video'],
      endpoints: { openai_chat_completions: 'https://api.example.com/v1' },
      shared_endpoints: {
        openai_embeddings: 'https://api.example.com/v1',
        cohere_rerank: 'https://api.example.com/v1',
      },
      custom_endpoints: {
        vendor_video: 'https://video.example.com/v1',
      },
    });

    expect(countProviderEndpoints(provider)).toBe(4);
  });

  it('orders capabilities by schema order then unknown keys sorted', () => {
    expect(listProviderCapabilities(['video', 'custom_cap', 'text', 'VIDEO', '3d', 'audio'])).toEqual([
      'text',
      'audio',
      'video',
      '3d',
      'custom_cap',
    ]);
  });

  it('lists non-empty endpoint groups in tier order while preserving custom declaration order', () => {
    const provider = makeProvider('tiered', {
      endpoints: {
        openai_chat_completions: 'https://api.example.com/v1',
        anthropic_messages: 'https://api.example.com',
      },
      shared_endpoints: {
        system_one: 'https://api.example.com/v1',
        openai_embeddings: 'https://api.example.com/v1',
      },
      custom_endpoints: {
        zeta_native: 'https://api.example.com/zeta',
        alpha_native: 'https://api.example.com/alpha',
      },
    });

    expect(listProviderEndpointGroups(provider)).toEqual([
      {
        key: 'endpoints',
        entries: [
          { protocol: 'anthropic_messages', url: 'https://api.example.com' },
          { protocol: 'openai_chat_completions', url: 'https://api.example.com/v1' },
        ],
      },
      {
        key: 'shared_endpoints',
        entries: [
          { protocol: 'openai_embeddings', url: 'https://api.example.com/v1' },
          { protocol: 'system_one', url: 'https://api.example.com/v1' },
        ],
      },
      {
        key: 'custom_endpoints',
        entries: [
          { protocol: 'zeta_native', url: 'https://api.example.com/zeta' },
          { protocol: 'alpha_native', url: 'https://api.example.com/alpha' },
        ],
      },
    ]);
  });
});
