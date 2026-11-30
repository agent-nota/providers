---
status: accepted
---

# 三层接入点结构与受控能力元数据

原有数据模型将全部协议接入点平铺在必填对象 `endpoints` 中，并引入 `generative_media` 作为语音、音频、图像、视频及多模态媒体服务的统一入口键。这一设计把能力分类和线格式协议混入同一受控枚举：一方面 `generative_media` 掩盖了各厂商互不兼容的接口形状，另一方面单厂商专有协议（如 `voyage_rerank`、`comfyui_prompt`）也会持续拉长主协议枚举。为此，将接入点拆分为三个独立可选属性，并新增必填的受控能力数组 `capabilities`。

三层接入点按覆盖范围与约束粒度分工：

- `endpoints` 仅收录面向最广开发者群体与通用基础模型能力的核心主流协议（`anthropic_messages`、`openai_responses`、`openai_chat_completions`、`google_generate_content`、`google_interactions`），保持闭合枚举。
- `shared_endpoints` 收录面向垂直或专长能力、但已形成跨厂商共识的通用协议（`openai_embeddings`、`openai_images_generations`、`openai_audio_speech`、`openai_audio_transcriptions`、`cohere_rerank`、`system_one`），保持闭合枚举。
- `custom_endpoints` 收录单厂商或单一项目专有的原生协议，不做闭合枚举，仅校验小写 `snake_case` 键名、URL 格式以及不与前两层受控键重名。同一基地址下按原生协议体系记录单一键，存在不同基地址或独立专有协议体系时再拆键。

Schema 顶层通过 `anyOf` 要求每条记录至少声明上述三层接入点之一，同时新增必填字段 `capabilities`（受控取值：`text`、`image`、`audio`、`video`、`embedding`、`rerank`、`decision`、`3d`）。`text` 覆盖对话、推理、代码与多模态输入理解，`image`、`audio`、`video` 严格对应生成或专用处理能力，使目录展示与能力表达不再依赖协议键反推。

## 备选方案

- 继续沿用单一 `endpoints` 并保留 `generative_media`：消费者无法根据 `generative_media` 判断真实线格式，也难以表达同一厂商的多个独立非通用入口。
- 拆为两层字段（受控 `endpoints` 与自由 `custom_endpoints`）：无法在数据结构层将核心主力基础模型协议与跨厂商垂直通用协议物理分离，轻量消费者难以直接读取核心主力接入点集合。
- 不引入 `capabilities` 字段，直接由协议键推导展示能力：多模态通用协议与自由命名的私有协议键均无法可靠映射出图像、音频、视频或 3D 能力。

## 影响

- 本决策取代 ADR-0001、ADR-0002 与 ADR-0005。
- `scripts/build.ts` 的模板占位符校验扩展至 `endpoints`、`shared_endpoints`、`custom_endpoints` 与 `models_endpoints`；数据集完整性测试校验 `capabilities` 与受控协议之间的一致性不变量。
- 站点协议筛选器仅纳入 `endpoints` 与 `shared_endpoints`，不增设能力筛选；目录卡片改为展示 `capabilities` 图标（含 Tooltip 提示）与三层接入点总计数；详情页展示全部三层接入点，其中 `custom_endpoints` 按原始键名展示且不维护受控标签与双语翻译。
- `GLOSSARY.md`、`CONTRIBUTING.md`、`CONTRIBUTING.zh-CN.md`、`README.md`、`README.zh-CN.md`、站点文案与 Issue #19 同步更新。
