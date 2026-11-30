---
status: superseded by ADR-0006
---

# 新增 ComfyUI 工作流接入点协议键

`comfyui` 原生只提供本地工作流 HTTP 与 WebSocket 接口（如 `POST /prompt`、`/queue`、`/history`、`/object_info` 与 `/ws`），不提供对话、向量嵌入或重排协议。为在保持 `endpoints` 必填且协议键受显式枚举约束的前提下准确记录本地接入基地址，在 `schema/provider.schema.json` 的 `endpoints` 中新增 `comfyui_prompt`。

## 备选方案

- 放宽 `endpoints` 为可选或允许空对象：ComfyUI 将失去唯一的本地 API 基地址字段，无法满足消费者按协议键发现服务入口的契约。
- 使用泛化的 `comfyui_api` 或直接以 `comfyui` 命名：偏离现有 `<协议体系>_<核心接口>` 的命名约定（如 `anthropic_messages`、`google_generate_content`、`cohere_rerank`），且无法明确该协议键对应原生工作流提交接口。

## 影响

- `endpoints` 继续要求至少存在一个已声明协议键，未知协议键仍由 schema 拦截。
- 消费者可通过 `endpoints.comfyui_prompt` 获取 ComfyUI 本地服务基地址，按原生工作流协议发起调用。
