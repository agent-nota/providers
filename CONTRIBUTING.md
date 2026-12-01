# Contributing

[English](CONTRIBUTING.md) | [简体中文](CONTRIBUTING.zh-CN.md)

## Data conventions

### Files and naming

- One file per provider: `providers/<id>.json`, where the file name must match `id`.
- Use lowercase snake_case for `id` (lowercase letters, digits, and underscores only). Field names use snake_case; enum values and protocol keys stay lowercase.
- Use English (ASCII) for structured field values. README and CONTRIBUTING are maintained in both English and Simplified Chinese; other repository documentation stays in Simplified Chinese.
- Move retired providers to `deprecated/<id>.json`. They are excluded from builds and releases, and their ids are never reused.
- Don't record keys, accounts, authentication credentials, plan or tier variants, reference project names, or external source information. Keep independent services with different platforms or service forms (including different billing models) as separate records; don't merge them based on plan shape.

### Types, capabilities, and protocols

- See [GLOSSARY.md](GLOSSARY.md) for the mutually exclusive `type` values (`vendor`, `relay`, `local`, and `decision`). Classify by the primary service form: first-party models or vendor-operated APIs are `vendor`; services that aggregate models from multiple vendors are `relay`; local or self-hosted deployments are `local`; decision-routing services are `decision`.
- Every record must declare `capabilities` using the controlled array in [provider.schema.json](schema/provider.schema.json) (`text`, `image`, `audio`, `video`, `embedding`, `rerank`, `decision`, `3d`). Put text chat, reasoning, code, and multimodal-input understanding under `text`; reserve `image`, `audio`, and `video` for dedicated generation or media processing capabilities.
- When a regular provider offers additional decision capabilities, add `system_one` to `shared_endpoints` and include `decision` in `capabilities` without changing its primary `type`.
- Endpoint addresses are organized into three optional tiers, and every record must declare at least one tier:
  - `endpoints`: controlled core protocols covering the broadest developer base and general foundation models (`anthropic_messages`, `openai_responses`, `openai_chat_completions`, `google_generate_content`, `google_interactions`).
  - `shared_endpoints`: controlled cross-vendor protocols for specialized capabilities (`openai_embeddings`, `openai_images_generations`, `openai_audio_speech`, `openai_audio_transcriptions`, `cohere_rerank`, `system_one`).
  - `custom_endpoints`: provider-native or single-project protocols without a closed enumeration. Keys must use lowercase `snake_case` starting with a letter and must not collide with any controlled key in `endpoints` or `shared_endpoints`. Use one key per native protocol base URL (for example, `elevenlabs`, `runway`, `dashscope_native`, `comfyui_prompt`); split keys only when a provider exposes distinct base URLs or independent native protocol families.
- When adding a controlled protocol key to `endpoints` or `shared_endpoints`, or a new `capabilities` value, update [provider.schema.json](schema/provider.schema.json), [GLOSSARY.md](GLOSSARY.md), both READMEs ([README.md](README.md) and [README.zh-CN.md](README.zh-CN.md)), the site's controlled lists (`site/src/lib/catalog.ts`), and the controlled labels in all locale files under `site/src/locales/*.json` (`domain` section). Record an ADR when there is a trade-off.

### Region and platform rules

- Use region suffixes in pairs only when a vendor offers both a China site and an international site. The values are `_cn` and `_global` (for example, `qwen_cn` and `qwen_global`). If one side is archived under `deprecated/`, keep the suffix on the other side.
- The `name` of a `_cn` record must end with ` (CN)` (including the leading space), and the `name` of a `_global` record must end with ` (Global)` (including the leading space). Records without a region suffix must not contain `(CN)` or `(Global)` in their names.
- Don't add region suffixes to services with a single site or services split by independent platform, such as `qianwen` and `qwencloud`, `google` and `google_vertex`, `aws_bedrock` and `aws_bedrock_mantle`, and `ollama` and `ollama_cloud`.
- `origin_country` records the vendor's country using a lowercase ISO 3166-1 alpha-2 code (for example, `cn`, `us`, `de`, or `fr`), independent of region suffixes. Omit it when the country can't be determined. Service availability regions are outside the scope of provider records.

### Fields, placeholders, and icons

- Required fields: `$schema` (always `"../schema/provider.schema.json"`), `id`, `name`, `type`, `capabilities` (non-empty controlled array), `links` (must include at least `official`), and at least one of `endpoints`, `shared_endpoints`, or `custom_endpoints` (each non-empty when present). The schema rejects unknown fields.
- Optional fields: `description`, `origin_country`, `icon`, `endpoints`, `shared_endpoints`, `custom_endpoints`, `endpoint_variables`, and `models_endpoints`. For other optional `links` keys, see [provider.schema.json](schema/provider.schema.json).
- Organize `models_endpoints` by extensible lowercase snake_case list types. Each entry requires `url` and `format` (see [GLOSSARY.md](GLOSSARY.md) for the values). Omit the entire field when no supported model list endpoint exists.
- `{name}` placeholders in `endpoints`, `shared_endpoints`, `custom_endpoints`, and `models_endpoints` must use lowercase snake_case, start with a letter, and be declared in `endpoint_variables`. Declared but unused variables produce a warning.
- `icon` is optional in the schema, but the current dataset integrity tests require every active record to provide `icon.color` (`light` and `dark` are optional and fall back to `color` when missing). Paths must point to `icons/<brand>/` inside the repository. Brands with independent platforms or region variants can share one icon directory. Don't keep unreferenced icon files under `icons/`.
- Use SVG icons that follow the [Apple App Icon Template](https://developer.apple.com/design/resources/): a 1024×1024 canvas with `viewBox="0 0 1024 1024"`, centered artwork, and a bounding box within the 820×820 safe area. Keep square and equilateral triangle artwork within 710×710 for visual balance. Don't add a full-canvas background; keep the backplate that ships with official lockups.
- For `color`, use the official artwork and official colors (mark or wordmark). If the official artwork is monochrome black or white, use it as-is; don't fabricate a color version. If there is no official color asset but the artwork can be tinted, apply the official brand color to the monochrome image and record the rationale in a local note.
- `light` is for light themes and is overall dark; `dark` is for dark themes and is overall light. Use only black, white, and necessary grays. You can use official light and dark adaptive lockups (for example, a black background with white artwork for the light version and a white background with black artwork for the dark version). Judge by clear visibility on the target background; don't fake an inverted version by placing white artwork over a brand-colored block.

## Example records

When adding or modifying records, use these representative files as references:

| Scenario                                           | Example file                                                                                                   |
| :------------------------------------------------- | :------------------------------------------------------------------------------------------------------------- |
| Official vendor (`vendor`)                         | [providers/deepseek.json](providers/deepseek.json)                                                             |
| Region variants (`_cn` and `_global`)              | [providers/zhipu_cn.json](providers/zhipu_cn.json), [providers/zhipu_global.json](providers/zhipu_global.json) |
| Cloud resource placeholders (`endpoint_variables`) | [providers/azure_openai.json](providers/azure_openai.json)                                                     |
| Relay services with multiple model lists (`relay`) | [providers/openrouter.json](providers/openrouter.json)                                                         |
| Local runtime (`local`)                            | [providers/ollama.json](providers/ollama.json)                                                                 |
| Local dynamic ports (`local`, with placeholders)   | [providers/ovms.json](providers/ovms.json)                                                                     |
| Decision services (`decision`)                     | [providers/typesafe.json](providers/typesafe.json)                                                             |

## Local checks

```bash
pnpm install
pnpm exec tsc --noEmit
pnpm run lint
pnpm run format:check
pnpm run check
pnpm test
pnpm run build
```

- `pnpm exec tsc --noEmit`: type-check the TypeScript in `scripts/` and `tests/`.
- `pnpm run lint`: run oxlint on `scripts/` and `tests/`.
- `pnpm run format:check`: check repository formatting with oxfmt. `pnpm run format` writes the fixes.
- `pnpm run check`: validate the JSON Schema, file names against `id`, archived id reuse, region suffix and display name pairs, icon path readability, and placeholder declarations across `endpoints`, `shared_endpoints`, `custom_endpoints`, and `models_endpoints`. Pass `--root <dir>` to check a different root.
- `pnpm test`: run build CLI behavior tests, dataset integrity tests, and npm packaging export smoke tests.
- `pnpm run build`: generate `dist/providers.json` (sorted by key, with each file's `$schema` stripped and `deprecated/` excluded). Don't commit this directory.

### Site

The site lives in `site/` as a private pnpm workspace package that consumes the root package. Run these commands from the repository root:

```bash
pnpm --filter @agent-nota/providers-site run dev
pnpm --filter @agent-nota/providers-site run typecheck
pnpm --filter @agent-nota/providers-site run lint
pnpm --filter @agent-nota/providers-site run format:check
pnpm --filter @agent-nota/providers-site test
pnpm --filter @agent-nota/providers-site run build
```

- `dev` and `build` first build the root package's `dist/providers.json`, then sync the package's exported `providers.json`, individual `providers/<id>.json` files, Schema, and icons to `site/public/`. The mirror paths aren't committed; production builds copy them to the root of `site/dist/`.
- `build` runs `tsc --noEmit` after mirroring, then Vite writes the production build to `site/dist/`.
- You can place site-owned static assets (such as the favicon and app icons) at the root of `site/public/`; commit these files. The mirror script only cleans and rewrites `providers.json`, `providers/`, `schema/`, and `icons/`, so it won't delete them.
- The site uses `/providers/` as its base path by default. Run `dev` or `build` with `SITE_BASE=/` to switch to the root path.
- `test` runs Vitest unit tests for pure logic modules under `site/src/lib/` in a Node-only environment.

The repository root also provides shortcut scripts: `pnpm run site:dev`, `pnpm run site:build`, and `pnpm run site:test`.

### Site CI and release

Site validation and release run in separate workflows, decoupled from the root package CI. Each workflow only runs when its own inputs change:

- [ci.yml](.github/workflows/ci.yml): runs root package lint, repository-wide format check, type check, data checks, tests, and build. It only runs on pushes and pull requests that touch root package inputs and configs (`providers/`, `deprecated/`, `icons/`, `schema/`, `scripts/`, `tests/`, root manifests, lockfile, workspace and toolchain config, `.changeset/`, and workflow files). Pure site or documentation changes don't trigger it; run `pnpm run format:check` locally before changing docs.
- [site-ci.yml](.github/workflows/site-ci.yml): runs site lint, format check, type check, Vitest unit tests, and the production build on pushes and pull requests that touch `site/` or inputs that affect the site build (`providers/`, `icons/`, `schema/`, build scripts, the dependency lockfile, and workspace and toolchain config). Pushes to `changeset-release/main` are covered by the release pull request event instead, so the same commit isn't validated twice; pushes of `@agent-nota/providers@*` tags only trigger [pages.yml](.github/workflows/pages.yml).
- [pages.yml](.github/workflows/pages.yml): builds the root package dataset first, then builds the site with the current Pages base path and publishes `site/dist` through the official GitHub Actions Pages mechanism without maintaining a `gh-pages` branch. It runs automatically via `workflow_call` from [release.yml](.github/workflows/release.yml) after a successful npm publish, on pushes of `@agent-nota/providers@*` tags (for manual releases), or via manual `workflow_dispatch` runs (for pure UI fixes on the selected branch commit).

Complete these repository settings before releasing the site:

- Settings → Pages: set the site source to GitHub Actions.
- Settings → Environments → `github-pages`: default rules allow `main`, which covers automated deployments invoked from [release.yml](.github/workflows/release.yml) and manual runs on `main`. If you also push release tags manually, explicitly allow `@agent-nota/providers@*` tags in the deployment branch and tag rules.

Related architecture trade-offs are recorded in [docs/adr/0004-site-workspace-and-pages-release.md](docs/adr/0004-site-workspace-and-pages-release.md).

## Versioning and release

The root package `@agent-nota/providers` uses [Changesets](https://changesets.dev) with `@changesets/changelog-github` to manage versions, `CHANGELOG.md`, and releases. The private site package `@agent-nota/providers-site` is ignored in [.changeset/config.json](.changeset/config.json) so pure UI changes don't bump the data package version.

When your pull request changes published data, icons, schema, or package exports, add a changeset before merging:

```bash
pnpm run changeset
```

Local release helper scripts:

- `pnpm run changeset`: interactively create a changeset file under `.changeset/`.
- `pnpm run version-packages`: consume pending changesets, bump `package.json`, and update `CHANGELOG.md`.
- `pnpm run release`: build the dataset and run `changeset publish` locally.

Automated releases run in [release.yml](.github/workflows/release.yml) on `main` pushes that change `.changeset/`, `package.json`, or `CHANGELOG.md`, using `changesets/action@v2`. Other `main` pushes don't start the workflow:

1. When pending changesets exist on `main`, the workflow creates or updates a release pull request titled `chore(release): version packages` with the version bump and generated `CHANGELOG.md` entries. The release branch commit uses the same message. Squash-merging the pull request keeps the commit subject on `main` in Conventional Commits form.
2. When you merge the release pull request, the workflow runs `pnpm run check`, `pnpm test`, and `pnpm run build`, packs the package tarball, publishes `@agent-nota/providers` to npm via Trusted Publishing (OIDC), creates the `@agent-nota/providers@<version>` tag and GitHub Release, and calls [pages.yml](.github/workflows/pages.yml) to deploy the site.
3. Placeholder version `0.0.0` is skipped by automated publishing so pushes to `main` before the first versioned release don't publish `0.0.0`.

If a release run is missed, start it manually on `main` with `gh workflow run release.yml --ref main`. The workflow still selects `version`, `publish`, or `none`; a manual run with pending publish work is not a dry run.

Complete these settings before the first automated release:

- GitHub organization and personal settings: create a fine-grained personal access token with resource owner `agent-nota`, repository access **All repositories**, and permissions `contents: write` and `pull-requests: write`. Store it as the `CHANGESETS_TOKEN` organization secret under Organization settings → Secrets and variables → Actions with visibility **All repositories**. The version job creates the release pull request with this token, because pull requests created with the default `GITHUB_TOKEN` do not trigger workflows.
- GitHub Settings → Actions → General → Workflow permissions: enable **Allow GitHub Actions to create and approve pull requests**.
- npm package settings for `@agent-nota/providers` → Trusted Publisher: link GitHub repository `agent-nota/providers` and workflow filename `release.yml`. Because npm requires a package to exist before you configure a Trusted Publisher, perform the initial publish to create the package on npm first.

## Adding a provider

1. Pick the matching example file above for the type and scenario, and copy it to `providers/<id>.json`.
2. Fill in the required fields `$schema`, `id`, `name`, `type`, `capabilities`, `links`, and at least one endpoint group (`endpoints`, `shared_endpoints`, or `custom_endpoints`), and configure `icon.color` (place new icons under `icons/<brand>/`).
3. Add `description`, `origin_country`, `endpoint_variables`, and `models_endpoints` as needed.
4. Run `pnpm exec tsc --noEmit`, `pnpm run lint`, `pnpm run format:check`, `pnpm run check`, `pnpm test`, and `pnpm run build`. Make sure everything passes with no warnings.
5. Run `pnpm run changeset` to record a changeset for `@agent-nota/providers`.
