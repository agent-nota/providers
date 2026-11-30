# Glossary

本仓库的领域词汇。这里只定义“是什么”，不描述文件格式或 schema 细节。

## Provider

一个可被调用的模型服务集合，由 `id` 唯一标识。一个 Provider 对应一条记录和一个数据文件，可以是官方厂商、中转服务、本地服务或决策型模型服务。

## type

Provider 的单一分类，取值互斥：

- `vendor`：模型厂商的第一方服务，或由该厂商自己运营的模型 API。
- `relay`：托管的中转或聚合服务，以一个入口转售多家厂商的模型。
- `local`：本地或自托管服务，包括本地模型运行时与自托管网关。
- `decision`：决策型模型服务，按请求内容选择模型、路由或参数。

`type` 不表达 API 协议、厂商所属国或服务可用区域。

## capability

Provider 通过已收录接入点对外提供的粗粒度模型能力，一个 Provider 可以同时具备多种能力，受控取值如下：

- `text`：文本对话、推理、代码与多模态输入理解（接受图像、文档或音视频输入并输出文本回复的对话能力归入此类）。
- `image`：图像生成或图像编辑。
- `audio`：语音合成（TTS）、音频转写（STT）或原生音频生成。
- `video`：视频生成或视频编辑。
- `embedding`：文本或多模态向量嵌入。
- `rerank`：检索结果语义重排。
- `decision`：决策路由与模型选择。
- `3d`：3D 模型生成与纹理、骨骼处理。

能力与接入点协议相互正交：能力表达服务“能做什么”，协议表达请求与响应的线格式。

## id

Provider 的稳定标识，使用小写 snake_case，同时是数据文件名，通常也是图标目录名（同品牌、独立平台或地区变体可共用同一图标目录）。`id` 一经发布永不复用；Provider 废弃时归档，不能让新服务复用旧 `id`。

## 地区后缀

同一厂商同时提供中国站与国际站两套独立服务时，`id` 成对以 `_cn` 与 `_global` 结尾。只有一套服务，或按独立产品平台而非地区拆分的服务不加后缀。厂商所属国用 `origin_country` 表达，与地区后缀相互独立；服务可用区域不在本数据集范围内。

## endpoint

Provider 在某种协议下的 API 基地址。按覆盖范围与约束粒度分为三层，彼此独立可选，每条 Provider 记录至少具备其中一层，同一协议在对应层级中只记录一个基地址。基地址可以包含 `{name}` 占位符，由 `endpoint_variables` 说明其取值：

- `endpoints`（核心协议接入点）：面向最广开发者群体与通用基础模型能力的核心主流协议。
- `shared_endpoints`（跨厂商通用接入点）：面向垂直或专长能力、已形成跨厂商共识的通用协议。
- `custom_endpoints`（自定义接入点）：单厂商或单一项目专有的原生协议，不受闭合枚举约束。

## protocol

受控接入点协议描述具体的请求与响应线格式，按层级分为两类：

核心协议（`endpoints`）：

- `anthropic_messages`：Anthropic Messages
- `openai_responses`：OpenAI Responses
- `openai_chat_completions`：OpenAI Chat Completions
- `google_generate_content`：Google Gemini 原生 generateContent
- `google_interactions`：Google Interactions

跨厂商通用协议（`shared_endpoints`）：

- `openai_embeddings`：OpenAI Embeddings
- `openai_images_generations`：OpenAI Images Generations
- `openai_audio_speech`：OpenAI Audio Speech（TTS）
- `openai_audio_transcriptions`：OpenAI Audio Transcriptions（STT）
- `cohere_rerank`：Cohere Rerank
- `system_one`：决策型模型的 System One 协议

不归属上述受控枚举的单厂商或单项目原生协议（例如各厂商自有音视频、图像、3D、工作流或专有重排接口）记录在 `custom_endpoints` 中，键名由对应服务按原生协议体系如实命名。协议与 Provider 的 `type` 无关；普通 Provider 提供附加决策能力时，同样可以在 `shared_endpoints` 中声明 `system_one` 而不改变主类型。

## endpoint variable

`endpoints`、`shared_endpoints`、`custom_endpoints` 与 `models_endpoints` 地址中 `{name}` 占位符的取值说明，用于云资源名、区域、工作区、账号或动态本地端口等因部署环境而异的场景。

## models endpoint

获取模型列表的 HTTP 地址。它按“列表类型”组织，已知类型为 `default`、`embedding`、`image`、`reranker`，类型集合可扩展。没有受支持的模型列表 API 时不记录该信息。

## format

models endpoint 的响应解析格式，与 endpoint 协议相互独立。同一个 Provider 的 endpoint 与 models endpoint 可以使用不同格式。取值：`openai`、`anthropic`、`google`、`ollama`。

## icon variant

Provider 图标的主题变体：`color`（官方图形与官方颜色，官方图形为单色时即为该单色）、`light`（浅色主题下清晰可见的深色版本）、`dark`（深色主题下清晰可见的浅色版本）。`light` 与 `dark` 只使用黑、白与灰阶；缺失时回退到 `color`。

## origin_country

Provider 的可选字段，记录厂商所属国，使用 ISO 3166-1 alpha-2 小写国家码，例如 `cn`、`us`、`de`、`fr`。它与地区后缀、服务可用区域相互独立。

## deprecated

已停止服务的 Provider。归档保存、不参与构建与发布，但 `id` 永不复用。
