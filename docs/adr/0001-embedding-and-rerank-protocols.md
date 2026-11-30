---
status: superseded by ADR-0006
---

# 新增向量嵌入与重排接入点协议键

`voyage` 与 `jina` 等厂商以向量嵌入和重排能力为主，不提供对话接口或主接口并非对话协议。为在保持 `endpoints` 必填且协议键受显式枚举约束的前提下准确描述这类服务，在 `schema/provider.schema.json` 的 `endpoints` 中新增 `openai_embeddings`、`cohere_rerank` 与 `voyage_rerank`。

## 备选方案

- 放宽 `endpoints` 为可选或允许空对象：不提供模型列表接口的纯向量厂商（如 Voyage AI）将失去唯一的 API 基地址字段，无法满足消费者按协议获取接入点的需求。
- 复用 `openai_chat_completions` 存放 `/v1` 基地址：破坏“通过接入点键是否存在判断协议支持”的契约，会误导运行时向不支持对话接口的厂商发起对话请求。
- 合并为单一 `rerank` 协议键：Jina 沿用 Cohere Rerank 请求与响应形状（`top_n` 与 `results`），而 Voyage Rerank 使用独立形状（`top_k` 与 `data`），合并会掩盖不兼容的线格式差异。

## 影响

- `endpoints` 继续要求至少存在一个已声明协议键，未知协议键仍由 schema 拦截。
- 支持标准 OpenAI 向量嵌入或对应重排协议的对话型厂商，也可同步声明这些协议键。
