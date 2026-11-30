---
status: superseded by ADR-0006
---

# 新增生成式媒体接入点协议键

数据集需要收录语音合成、音频转写、图像生成、视频生成及多模态媒体推理服务，同时继续保持 `endpoints` 必填且协议键受显式枚举约束。为避免按厂商或子能力拆分导致协议枚举持续膨胀，在 `schema/provider.schema.json` 的 `endpoints` 中统一新增单一协议键 `generative_media`。

`generative_media` 作为生成式媒体与音视频推理服务的统一入口键，用来记录对应服务的 API 基地址，不再区分各媒体厂商各自的原生线格式或 OpenAI 音视频、图像子路径。运行时如需区分底层调用协议，依据 Provider 标识匹配对应适配器；若后续确实需要显式表达媒体底层协议，可另行引入独立的可选属性承载，而不拆分 `endpoints` 协议键。

## 备选方案

- 按跨厂商子接口与第一方原生接口逐项拆键（例如分别声明 `openai_audio_speech`、`openai_images_generations` 及各厂商私有键）：绝大多数原生键只对应单一厂商，会显著拉长协议筛选列表，且每次新增语音、图像或视频厂商都要同步修改 Schema、ADR 与站点标签，演进成本过高。
- 按粗粒度模态拆分为 `audio`、`image`、`video`：多家媒体厂商与多模态推理平台在同一个基地址下同时提供图像、视频或音频能力，按模态拆键会引入重复基地址与归属歧义。
- 放宽 `endpoints` 允许自由协议键：失去 Schema 对拼写错误与协议漂移的拦截能力，消费者无法依托受控枚举构建可靠的协议发现与界面筛选。

## 影响

- `endpoints` 继续要求至少存在一个已声明协议键，未知协议键仍由 Schema 拒绝。
- 专职语音、图像、视频与多模态媒体推理厂商统一通过 `endpoints.generative_media` 声明 API 基地址；已有对话或中转型 Provider 提供官方音频、图像或视频接口时，也可同步声明该键。
- `GLOSSARY.md`、`README.md`、`README.zh-CN.md` 以及站点的受控协议列表与双语标签（`site/src/lib/catalog.ts`、`site/src/locales/en.json`、`site/src/locales/zh-CN.json`）同步更新，与 Schema 保持一致。
