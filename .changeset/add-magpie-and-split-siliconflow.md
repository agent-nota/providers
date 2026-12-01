---
'@agent-nota/providers': patch
---

feat: add Magpie local gateway and split SiliconFlow into CN and Global records

- **Magpie local gateway**: add `magpie` (`type: "local"`) with OpenAI, Anthropic, Google, retrieval, media, and System One endpoints, categorized model list endpoints, and normalized SVG icon variants.
- **SiliconFlow regional split**: replace the single `siliconflow` record with paired `siliconflow_cn` (`SiliconFlow (CN)`) and `siliconflow_global` (`SiliconFlow (Global)`) records sharing `icons/siliconflow/`, covering both independent China and international platforms.
- **Migration note**: consumers referencing the `siliconflow` provider id should switch to `siliconflow_cn` for the China platform or `siliconflow_global` for the international platform.
