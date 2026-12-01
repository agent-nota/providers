# Contributing

[English](CONTRIBUTING.md) | [简体中文](CONTRIBUTING.zh-CN.md)

## 数据约定

### 文件与命名

- 一个 Provider 一个文件：`providers/<id>.json`，文件名必须等于 `id`。
- `id` 使用小写 snake_case（仅含小写字母、数字与下划线）；字段名使用 snake_case，枚举值与协议键保持小写。
- 结构化字段值使用英文（ASCII）；README 与 CONTRIBUTING 同时维护英文与简体中文两个版本，其余仓库文档保持简体中文。
- 废弃的 Provider 移入 `deprecated/<id>.json`，不参与构建与发布，标识永不复用。
- 不记录密钥、账号、认证凭据、套餐或计划变体，也不记录参考项目名称或外部来源信息。平台或服务形态不同（含计费模式不同）的独立服务仍拆分为独立记录，不因套餐形态合并。

### 类型、能力与协议

- `type` 互斥取值及定义见 [GLOSSARY.md](GLOSSARY.md)（`vendor`、`relay`、`local`、`decision`）。归类按主要形态确定：第一方模型或厂商自营 API 归 `vendor`；聚合多家厂商模型归 `relay`；本地或自托管部署归 `local`；决策路由服务归 `decision`。
- 每条记录必须声明 `capabilities`（受 [provider.schema.json](schema/provider.schema.json) 枚举约束：`text`、`image`、`audio`、`video`、`embedding`、`rerank`、`decision`、`3d`）。对话、推理、代码与多模态输入理解归入 `text`；`image`、`audio`、`video` 严格对应生成或专用媒体处理能力。
- 普通 Provider 提供附加决策能力时，在 `shared_endpoints` 中补充 `system_one` 并在 `capabilities` 中加入 `decision`，不改变其主类型。
- 接入点按三层可选属性组织，每条记录至少声明其中一层：
  - `endpoints`：面向最广开发者群体与通用基础模型的核心主流协议受控枚举（`anthropic_messages`、`openai_responses`、`openai_chat_completions`、`google_generate_content`、`google_interactions`）。
  - `shared_endpoints`：面向垂直或专长能力的跨厂商通用协议受控枚举（`openai_embeddings`、`openai_images_generations`、`openai_audio_speech`、`openai_audio_transcriptions`、`cohere_rerank`、`system_one`）。
  - `custom_endpoints`：单厂商或单一项目专有的原生协议，不做闭合枚举。键名须为字母开头的小写 `snake_case`，且不得与 `endpoints` 或 `shared_endpoints` 中的任何受控协议键重名。同一原生协议基地址只写一个键（如 `elevenlabs`、`runway`、`dashscope_native`、`comfyui_prompt`）；存在不同基地址或独立原生协议体系时再拆键。
- 向 `endpoints`、`shared_endpoints` 新增受控协议键，或扩展 `capabilities` 枚举时，需同步更新 schema、术语表、[README.md](README.md) 与 [README.zh-CN.md](README.zh-CN.md)、站点受控列表（`site/src/lib/catalog.ts`）以及 `site/src/locales/*.json` 中各语言文件的 `domain` 受控标签，并在存在权衡时记录 ADR。

### 地区与平台规则

- 地区后缀只在厂商同时提供中国站与国际站时成对使用，取值为 `_cn` 与 `_global`（例如 `qwen_cn` 与 `qwen_global`）；其中一方已归档在 `deprecated/` 时，另一方仍保留对应后缀。
- `_cn` 记录的 `name` 必须以 ` (CN)` 结尾（含前导空格），`_global` 记录的 `name` 必须以 ` (Global)` 结尾（含前导空格）；非地区记录的 `name` 不得包含 `(CN)` 或 `(Global)`。
- 只有一套服务，或按独立平台拆分的服务不加地区后缀，例如 `qianwen` 与 `qwencloud`、`google` 与 `google_vertex`、`aws_bedrock` 与 `aws_bedrock_mantle`、`ollama` 与 `ollama_cloud`。
- `origin_country` 记录厂商所属国，使用 ISO 3166-1 alpha-2 小写国家码（如 `cn`、`us`、`de`、`fr`），与地区后缀相互独立；无法确定时省略。服务可用区域不在 Provider 记录范围内。

### 字段、占位符与图标

- 必填字段：`$schema`（固定为 `"../schema/provider.schema.json"`）、`id`、`name`、`type`、`capabilities`（非空受控数组）、`links`（至少包含 `official`），以及 `endpoints`、`shared_endpoints`、`custom_endpoints` 三者至少其一（出现时均须至少包含一个键）；未知字段会被 schema 拒绝。
- 可选字段：`description`、`origin_country`、`icon`、`endpoints`、`shared_endpoints`、`custom_endpoints`、`endpoint_variables`、`models_endpoints`。`links` 支持的其余可选键以 [provider.schema.json](schema/provider.schema.json) 为准。
- `models_endpoints` 按可扩展的小写 snake_case 列表类型组织，每项必填 `url` 与 `format`（具体取值见 [GLOSSARY.md](GLOSSARY.md)）；没有受支持的模型列表接口时省略整个字段。
- `endpoints`、`shared_endpoints`、`custom_endpoints` 与 `models_endpoints` 中的 `{name}` 占位符必须符合小写 snake_case 且以字母开头，并在 `endpoint_variables` 中声明；声明但未使用的变量会产生警告。
- `icon` 在 schema 中为可选字段，但当前仓库的数据集完整性测试要求每条活跃记录提供 `icon.color`（`light` 与 `dark` 可选，缺省时回退到 `color`）。路径必须位于仓库内的 `icons/<brand>/`，同品牌、独立平台或地区变体可共用同一图标目录；`icons/` 下不得保留未被引用的图标文件。
- 图标统一使用 SVG，采用 [Apple App Icon Template](https://developer.apple.com/design/resources/)：画布 1024×1024，`viewBox="0 0 1024 1024"`，图形居中，外接框控制在 820×820 安全区内；正方形与正三角形图形控制在 710×710 以内，让视觉更平衡。不额外添加整块画布背景，官方 lockup 自带的底板可以保留。
- `color` 使用官方图形与官方颜色（mark 或 wordmark）；官方图形本身为黑色或白色单色时直接采用，不另造彩色版本。没有官方彩色资产、但图形可上色时，可用官方品牌色为单色图上色，并在本地清单记录推导依据。
- `light` 用于浅色主题，整体呈深色；`dark` 用于深色主题，整体呈浅色。两者只使用黑、白与必要的灰阶，可以采用官方 lockup 的明暗自适应版本（例如浅色版黑底白图、深色版白底黑图）；判断标准是在目标背景上清晰可见，不要用白色图形叠品牌色块伪造反色版本。

## 示例记录

新增或修改记录时，可直接参考以下代表性文件：

| 场景                                 | 示例文件                                                                                                       |
| :----------------------------------- | :------------------------------------------------------------------------------------------------------------- |
| 官方厂商（`vendor`）                 | [providers/deepseek.json](providers/deepseek.json)                                                             |
| 地区变体（`_cn` 与 `_global`）       | [providers/zhipu_cn.json](providers/zhipu_cn.json)、[providers/zhipu_global.json](providers/zhipu_global.json) |
| 云资源占位符（`endpoint_variables`） | [providers/azure_openai.json](providers/azure_openai.json)                                                     |
| 中转服务与多模型列表（`relay`）      | [providers/openrouter.json](providers/openrouter.json)                                                         |
| 本地运行时（`local`）                | [providers/ollama.json](providers/ollama.json)                                                                 |
| 本地动态端口（`local`，含占位符）    | [providers/ovms.json](providers/ovms.json)                                                                     |
| 决策型服务（`decision`）             | [providers/typesafe.json](providers/typesafe.json)                                                             |

## 本地校验

```bash
pnpm install
pnpm exec tsc --noEmit
pnpm run lint
pnpm run format:check
pnpm run check
pnpm test
pnpm run build
```

- `pnpm exec tsc --noEmit`：校验 `scripts/` 与 `tests/` 的 TypeScript 类型。
- `pnpm run lint`：用 oxlint 检查 `scripts/` 与 `tests/` 的静态问题。
- `pnpm run format:check`：用 oxfmt 检查仓库格式；`pnpm run format` 可直接写入。
- `pnpm run check`：校验 JSON Schema、文件名与 `id` 一致性、已归档 `id` 复用、地区后缀与显示名称配对、图标路径可读性，以及 `endpoints`、`shared_endpoints`、`custom_endpoints` 和 `models_endpoints` 的占位符声明。支持传入 `--root <dir>` 检查其他根目录。
- `pnpm test`：运行构建 CLI 行为测试、数据集完整性测试与 npm 打包导出冒烟测试。
- `pnpm run build`：生成 `dist/providers.json`（按键排序、剥离逐文件的 `$schema`、排除 `deprecated/`），该目录不提交到仓库。

### 站点

站点位于 `site/`，是消费根包的 pnpm 工作空间私有子包。以下命令均在仓库根目录执行：

```bash
pnpm --filter @agent-nota/providers-site run dev
pnpm --filter @agent-nota/providers-site run typecheck
pnpm --filter @agent-nota/providers-site run lint
pnpm --filter @agent-nota/providers-site run format:check
pnpm --filter @agent-nota/providers-site test
pnpm --filter @agent-nota/providers-site run build
```

- `dev` 与 `build` 会先构建根包的 `dist/providers.json`，再把包导出的 `providers.json`、单条 `providers/<id>.json`、Schema 与图标同步到 `site/public/`。镜像路径不提交到仓库，生产构建时复制到 `site/dist/` 根目录。
- `build` 在镜像后运行 `tsc --noEmit`，再由 Vite 输出生产构建到 `site/dist/`。
- `site/public/` 根目录可放站点自有静态资源（如 favicon 与应用图标），这些文件提交到仓库；镜像脚本只清理并重写 `providers.json`、`providers/`、`schema/` 与 `icons/`，不会删除它们。
- 站点默认使用 `/providers/` 作为基路径；以 `SITE_BASE=/` 运行 `dev` 或 `build` 可切换到根路径。
- `test` 通过 Vitest 在纯 Node 环境运行 `site/src/lib/` 下纯逻辑模块的单测。

根目录另提供快捷脚本：`pnpm run site:dev`、`pnpm run site:build` 与 `pnpm run site:test`。

### 站点 CI 与发布

站点校验与发布分别由独立工作流承担，与根包 CI 解耦；每个工作流只在自身输入变化时运行：

- [ci.yml](.github/workflows/ci.yml)：运行根包 lint、全仓库格式检查、类型校验、数据校验、测试与构建。仅在推送或拉取请求改动根包输入与配置时运行，包括 `providers/`、`deprecated/`、`icons/`、`schema/`、`scripts/`、`tests/`、根清单、依赖锁、工作空间与工具链配置、`.changeset/` 与 workflow 文件。纯站点或纯文档改动不会触发；改动文档前请在本地运行 `pnpm run format:check`。
- [site-ci.yml](.github/workflows/site-ci.yml)：在涉及 `site/` 或影响站点构建的输入（`providers/`、`icons/`、`schema/`、构建脚本、依赖锁、工作空间与工具链配置）的推送与拉取请求中，运行站点 lint、格式检查、类型校验、Vitest 单测与生产构建。推送 `changeset-release/main` 时由发布拉取请求事件负责校验，避免同一提交重复运行；推送 `@agent-nota/providers@*` 标签只会触发 [pages.yml](.github/workflows/pages.yml)。
- [pages.yml](.github/workflows/pages.yml)：先构建根包数据集，再以当前 Pages 基路径构建站点，通过官方 GitHub Actions Pages 机制发布 `site/dist`，不维护 `gh-pages` 分支。工作流由 [release.yml](.github/workflows/release.yml) 在 npm 发布成功后通过 `workflow_call` 自动调用，也可在推送 `@agent-nota/providers@*` 标签时触发（覆盖手工发布），或通过 `workflow_dispatch` 手动触发（用于纯界面修复，使用所选分支的提交）。

发布站点前需在仓库完成以下设置：

- Settings → Pages：将站点来源设为 GitHub Actions。
- Settings → Environments → `github-pages`：默认规则放行 `main`，已覆盖 [release.yml](.github/workflows/release.yml) 通过 `workflow_call` 发起的自动部署及 `main` 上的手动触发；若需支持本地手工推送发布标签触发部署，还应在部署分支与标签规则中显式放行 `@agent-nota/providers@*` 标签。

相关架构取舍记录在 [docs/adr/0004-site-workspace-and-pages-release.md](docs/adr/0004-site-workspace-and-pages-release.md)。

## 版本与发布

根包 `@agent-nota/providers` 使用 [Changesets](https://changesets.dev) 与 `@changesets/changelog-github` 管理版本号、`CHANGELOG.md` 与发包流程。私有站点子包 `@agent-nota/providers-site` 已在 [.changeset/config.json](.changeset/config.json) 中忽略，纯界面改动不会提升数据包版本。

拉取请求若改动已发布数据、图标、Schema 或包导出，应在合并前添加一条 changeset：

```bash
pnpm run changeset
```

本地常用脚本：

- `pnpm run changeset`：交互式在 `.changeset/` 下生成变更记录文件。
- `pnpm run version-packages`：消费待发布 changeset，更新 `package.json` 版本号并写入 `CHANGELOG.md`。
- `pnpm run release`：在本地构建数据集并执行 `changeset publish`。

自动发布由 [release.yml](.github/workflows/release.yml) 在推送到 `main` 且改动 `.changeset/`、`package.json` 或 `CHANGELOG.md` 时运行，基于 `changesets/action@v2`；其他 `main` 推送不会启动该工作流：

1. `main` 存在未消费的 changeset 时，工作流自动创建或更新 `Version Packages` 拉取请求，包含版本升级与 `@changesets/changelog-github` 生成的变更日志。
2. 合并 `Version Packages` 拉取请求后，工作流执行 `pnpm run check`、`pnpm test` 与 `pnpm run build`，打包 tarball 并通过 npm Trusted Publishing（OIDC）发布 `@agent-nota/providers`，同时创建 `@agent-nota/providers@<version>` 标签与 GitHub Release，并在发布成功后调用 [pages.yml](.github/workflows/pages.yml) 部署站点。
3. 自动发布逻辑会跳过占位版本 `0.0.0`，避免首次正式定版前向 `main` 推送时误发 `0.0.0`。

若发布运行未触发，可在 `main` 上手动执行 `gh workflow run release.yml --ref main` 补跑。工作流仍会判断 `version`、`publish` 或 `none`；存在待发布内容时手动运行不是 dry run。

首次自动发布前需完成以下仓库与 npm 设置：

- GitHub Settings → Actions → General → Workflow permissions：启用 **Allow GitHub Actions to create and approve pull requests**。
- npm 中 `@agent-nota/providers` 的包设置 → Trusted Publisher：绑定 GitHub 仓库 `agent-nota/providers` 与工作流文件名 `release.yml`。npm 要求目标包已存在后才可配置 Trusted Publisher，因此首次建包需先完成一次初始发布。

## 新增 Provider

1. 按类型与场景参考上方示例文件，复制一份到 `providers/<id>.json`。
2. 填写必填字段 `$schema`、`id`、`name`、`type`、`capabilities`、`links` 以及至少一组接入点（`endpoints`、`shared_endpoints` 或 `custom_endpoints`），并配置 `icon.color`（新增图标放在 `icons/<brand>/` 下）。
3. 按需补充 `description`、`origin_country`、`endpoint_variables` 与 `models_endpoints`。
4. 运行 `pnpm exec tsc --noEmit`、`pnpm run lint`、`pnpm run format:check`、`pnpm run check`、`pnpm test` 与 `pnpm run build`，确认全部通过且无警告。
5. 运行 `pnpm run changeset`，为 `@agent-nota/providers` 添加一条 changeset。
