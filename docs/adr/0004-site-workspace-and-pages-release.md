---
status: accepted
---

# 站点工作空间、静态镜像与发布联动

站点需要在不污染 `@agent-nota/providers` npm 包的前提下提供在线浏览与免安装的静态数据镜像。为此将站点实现为私有 pnpm 工作空间子包 `@agent-nota/providers-site`，并在 `pnpm-workspace.yaml` 中同时声明根包 `.` 与 `site`，让站点直接通过工作空间依赖消费根包的合并数据、Schema 与图标，同时让工作空间发布工具（如 Changesets）能够发现位于仓库根目录的可发布包。站点不维护第二份 Provider 数据，并在 `.changeset/config.json` 中忽略发包。

发布侧要求对外托管的静态镜像与 npm 包版本一致，同时允许纯界面修复不提升数据包版本。根包通过 Changesets 管理版本与发布（`.github/workflows/release.yml`）；由于仓库采用 pnpm 工作空间布局，Changesets 原生生成的 Git 标签格式为 `@agent-nota/providers@<version>`。GitHub Actions 使用默认 `GITHUB_TOKEN` 推送的标签不会级联触发其他工作流的 `push` 事件，因此 Pages 工作流（`.github/workflows/pages.yml`）支持以下触发方式：由 `release.yml` 在 npm 发布成功后通过 `workflow_call` 直接调用、响应 `@agent-nota/providers@*` 标签推送（覆盖本地手工发布），以及保留手动触发（覆盖纯界面修复）。发布通过官方 GitHub Actions Pages 机制上传并部署静态产物，不维护 `gh-pages` 分支。根包 CI 与站点 CI 相互独立，根 CI 不承担前端构建。

站点构建输出在发布根目录镜像 npm 包导出路径：`providers.json`、`providers/<id>.json`、`schema/provider.schema.json` 与 `icons/<brand>/<variant>.svg`。这样单条记录内的相对 `$schema` 与 `icon` 路径在 HTTP 访问下无需改写即可自洽，外部脚本也能按与包导出相同的相对路径消费数据与图标。路由采用 React Router 的 `HashRouter`：GitHub Pages 纯静态托管无法为任意路径回退到入口文件，哈希路由让刷新与直链始终返回同一入口，同时避免回退页与根目录镜像路径冲突。

国际化只覆盖界面文案、受控枚举标签与 `origin_country` 国家名。Provider 记录的 `name`、`description` 与 `endpoint_variables` 描述保持英文原值，维持单一事实来源，避免自由文本出现双份翻译。

## 备选方案

- 站点与根包同包：前端依赖会进入根包依赖与发布物，违背包只含数据、Schema 与图标的契约，站点构建也会与数据包发布节奏耦合。
- 使用 `BrowserRouter` 并在托管侧配置 404 回退：需要额外的回退文件或路径规则，且回退页会与根目录静态镜像路径产生歧义；哈希路由以 URL 中的 `#` 为代价换取零服务端配置。
- 维护 `gh-pages` 分支：需要长期保留构建产物分支并处理历史膨胀；官方 Pages artifact 部署由 Actions 直接上传产物，无需持久分支。
- 每次推送默认分支即发布：无法表达公开镜像对应的数据包版本，界面修复也会覆盖已发布数据；通过发布工作流成功后的 `workflow_call` 联动与 `@agent-nota/providers@*` 标签触发使镜像与 npm 包版本对齐，手动触发补足纯界面修复。
- 自定义 `v*` 标签替代 Changesets 原生工作空间标签：需要在 Changesets 之外另行维护打标签与 GitHub Release 脚本，增加发布链路定制成本，且使用默认 `GITHUB_TOKEN` 推送标签仍无法自动触发 `pages.yml`。采用 Changesets 原生标签配合 `workflow_call` 可避免双份脚本与重复部署。
- 全量双语数据：需要维护 `name`、`description` 与变量描述的两份翻译，并随数据变更同步，增加贡献成本且容易与英文原值漂移。

## 影响

- 根包不引入任何前端依赖，`files` 与发布物保持不变；站点通过工作空间依赖自举验证包消费。
- 与站点无关的文档变更不会触发前端构建；涉及站点或影响站点构建的上游数据资产（如 `providers/`、`icons/`、`schema/` 与构建脚本）的变更由独立站点工作流检查。
- Pages 发布要求仓库将 Pages 来源设为 GitHub Actions。`release.yml` 在默认分支合并版本 PR 后通过 `workflow_call` 触发部署，满足 `github-pages` 环境默认的默认分支放行规则；若需支持本地手工推送标签触发部署，还应在 `github-pages` 环境规则中显式放行 `@agent-nota/providers@*` 标签。
- 静态镜像路径成为面向外部消费者的公开契约，调整镜像布局属于破坏性变更。
- 哈希路由的 URL 形态不利于搜索引擎收录；站点定位为浏览与接入辅助工具，接受该限制。绑定自定义域名时用 `SITE_BASE=/` 切换到根路径构建。
