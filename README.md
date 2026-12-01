# Agent Nota Providers

[English](README.md) | [简体中文](README.zh-CN.md)

[![npm version](https://img.shields.io/npm/v/@agent-nota/providers)](https://www.npmjs.com/package/@agent-nota/providers) [![npm downloads](https://img.shields.io/npm/dm/@agent-nota/providers)](https://www.npmjs.com/package/@agent-nota/providers) [![npm unpacked size](https://img.shields.io/npm/unpacked-size/@agent-nota/providers)](https://www.npmjs.com/package/@agent-nota/providers) [![license](https://img.shields.io/npm/l/@agent-nota/providers)](LICENSE)

Model service metadata for AI agents and developer tools. It turns access details scattered across vendor documentation into structured, machine-readable data that CLIs, IDEs, agents, and other tools can consume directly.

## What the data covers

Each provider record describes:

- Identity: id, name, description, type, capabilities (`text`, `image`, `audio`, `video`, `embedding`, `rerank`, `decision`, `3d`), and country of origin
- Endpoints: organized into three tiers: core protocols in `endpoints` (Anthropic Messages, OpenAI Responses, OpenAI Chat Completions, Google generateContent, Google Interactions), cross-vendor protocols in `shared_endpoints` (OpenAI Embeddings, OpenAI Images Generations, OpenAI Audio Speech, OpenAI Audio Transcriptions, Cohere Rerank, System One), and provider-native protocols in `custom_endpoints`. Dynamic addresses support template placeholders and variable descriptions; see [GLOSSARY.md](GLOSSARY.md) for the complete definitions.
- Model lists: model list URLs grouped by list type, plus response parsing formats (`openai`, `anthropic`, `google`, and `ollama`)
- Links: official site, console, developer documentation, API reference, GitHub, API keys, billing, model catalog, and pricing
- Icons: official artwork (`color`) with light and dark theme variants (`light` and `dark`), falling back to `color` when a variant is missing

Providers are grouped by `type` into `vendor` (official vendors), `relay` (relay and aggregation services), `local` (local services), and `decision` (decision-making model services). A regular provider with additional decision capabilities can declare `system_one` in `shared_endpoints` without changing its primary type.

When a vendor operates both a China site and an international site, ids use the paired `_cn` and `_global` suffixes, and names end with `(CN)` and `(Global)` respectively. Services with a single site or split across independent platforms don't use region suffixes. The optional `origin_country` field records the vendor's country (ISO 3166-1 alpha-2), independent of region suffixes. Service availability regions are outside the scope of this dataset.

## Data shape

One JSON file per provider, with the file name matching the provider id. The build merges records into an object keyed by id, sorted by key, strips each file's `$schema`, and leaves all other fields unchanged.

```json
{
  "deepseek": { "...": "..." },
  "ollama": { "...": "..." },
  "openrouter": { "...": "..." },
  "typesafe": { "...": "..." }
}
```

Field definitions are in [provider.schema.json](schema/provider.schema.json) and domain terms are in [GLOSSARY.md](GLOSSARY.md). Use these example records by type:

| Type       | Description                             | Example record                                         |
| :--------- | :-------------------------------------- | :----------------------------------------------------- |
| `vendor`   | Official vendors                        | [providers/deepseek.json](providers/deepseek.json)     |
| `relay`    | Relay and aggregation services          | [providers/openrouter.json](providers/openrouter.json) |
| `local`    | Local runtimes and self-hosted gateways | [providers/ollama.json](providers/ollama.json)         |
| `decision` | Decision-making model services          | [providers/typesafe.json](providers/typesafe.json)     |

## Usage

```bash
npm install @agent-nota/providers
```

```js
import providers from '@agent-nota/providers' with { type: 'json' };
import deepseek from '@agent-nota/providers/providers/deepseek.json' with { type: 'json' };
import schema from '@agent-nota/providers/schema' with { type: 'json' };

const iconUrl = import.meta.resolve('@agent-nota/providers/icons/deepseek/color.svg');
```

You can also read `providers/<id>.json` directly from the repository to use a single vendor's record.

## Repository layout

```
providers/      Active providers
deprecated/     Retired providers, archived only
icons/          Provider icons
schema/         JSON Schema
dist/           Build output
```

## Commitments

- Vendor-neutral, not tied to any agent, model vendor, or relay service.
- Only public access information; no keys, accounts, or other credentials.
- Published ids are never reused. Services that shut down are archived under `deprecated/`.

## License

MIT
