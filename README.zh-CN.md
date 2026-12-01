# Agent Nota Providers

[English](README.md) | [简体中文](README.zh-CN.md)

[![npm 版本](https://img.shields.io/npm/v/@agent-nota/providers)](https://www.npmjs.com/package/@agent-nota/providers) [![npm 月下载量](https://img.shields.io/npm/dm/@agent-nota/providers)](https://www.npmjs.com/package/@agent-nota/providers) [![npm 解包体积](https://img.shields.io/npm/unpacked-size/@agent-nota/providers)](https://www.npmjs.com/package/@agent-nota/providers) [![许可](https://img.shields.io/npm/l/@agent-nota/providers)](LICENSE)

面向 AI Agent 与开发者工具的模型服务元数据。把分散在各厂商文档里的接入信息整理成结构化、机器可读的数据，供 CLI、IDE、Agent 和其他工具直接消费。

## 数据内容

每个 Provider 描述：

- 身份与能力：标识、名称、简介、类型、能力列表（`text`、`image`、`audio`、`video`、`embedding`、`rerank`、`decision`、`3d`）与厂商所属国
- 接入点：按三层组织，包括核心主流协议 `endpoints`（Anthropic Messages、OpenAI Responses、OpenAI Chat Completions、Google generateContent、Google Interactions）、跨厂商通用协议 `shared_endpoints`（OpenAI Embeddings、OpenAI Images Generations、OpenAI Audio Speech、OpenAI Audio Transcriptions、Cohere Rerank、System One）以及厂商原生专有协议 `custom_endpoints`；动态地址支持模板占位符与变量说明，完整定义见 [GLOSSARY.md](GLOSSARY.md)
- 模型列表：按列表类型组织的模型列表地址与响应解析格式（支持 `openai`、`anthropic`、`google`、`ollama`）
- 链接：官网、控制台、开发者文档、API 参考、GitHub、获取 API Key、账单、模型目录与定价
- 图标：官方图形（`color`）与明暗主题（`light`、`dark`）变体，缺省明暗变体时回退到 `color`

Provider 按 `type` 分为 `vendor`（官方厂商）、`relay`（中转服务）、`local`（本地服务）与 `decision`（决策型模型服务）。普通 Provider 提供附加决策能力时，同样可在 `shared_endpoints` 中声明 `system_one` 接入点而不改变主类型。

同一厂商同时运营中国站与国际站时，标识成对使用 `_cn` 与 `_global` 后缀，名称末尾分别标注 `(CN)` 与 `(Global)`；单站点或按独立平台拆分的服务不加地区后缀。厂商所属国通过可选的 `origin_country` 表达（ISO 3166-1 alpha-2），与地区后缀相互独立；服务可用区域不在本数据集范围内。

## 数据形态

一个 Provider 一个 JSON 文件，文件名等于 Provider 标识。构建后按键排序合并为以标识为键的对象，剥离逐文件的 `$schema`，其余字段保持原样。

```json
{
  "deepseek": { "...": "..." },
  "ollama": { "...": "..." },
  "openrouter": { "...": "..." },
  "typesafe": { "...": "..." }
}
```

字段定义见 [provider.schema.json](schema/provider.schema.json)，领域术语见 [GLOSSARY.md](GLOSSARY.md)。各类型的示例记录可直接参考：

| 类型       | 说明                   | 示例记录                                               |
| :--------- | :--------------------- | :----------------------------------------------------- |
| `vendor`   | 官方厂商               | [providers/deepseek.json](providers/deepseek.json)     |
| `relay`    | 中转与聚合服务         | [providers/openrouter.json](providers/openrouter.json) |
| `local`    | 本地运行时与自托管网关 | [providers/ollama.json](providers/ollama.json)         |
| `decision` | 决策型模型服务         | [providers/typesafe.json](providers/typesafe.json)     |

## 使用

```bash
npm install @agent-nota/providers
```

```js
import providers from '@agent-nota/providers' with { type: 'json' };
import deepseek from '@agent-nota/providers/providers/deepseek.json' with { type: 'json' };
import schema from '@agent-nota/providers/schema' with { type: 'json' };

const iconUrl = import.meta.resolve('@agent-nota/providers/icons/deepseek/color.svg');
```

也可以直接读取仓库中的 `providers/<id>.json`，按需取用单个厂商的数据。

## 目录

```
providers/      活跃 Provider
deprecated/     已停止服务的 Provider，只存档
icons/          Provider 图标
schema/         JSON Schema
dist/           构建产物
```

## 承诺

- 厂商中立，不绑定任何 Agent、模型厂商或中转服务商。
- 只描述公开的接入信息，不包含密钥、账号或其他凭据。
- 已发布标识不复用；服务停止后归档到 `deprecated/`。

## 许可

MIT
