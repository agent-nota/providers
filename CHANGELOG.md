# @agent-nota/providers

## 1.0.3

### Patch Changes

- feat: add 8 provider records across enterprise platforms, regional vendors, and media APIs

  - **Enterprise and cloud**: add SAP AI Core, Vultr Serverless Inference, RunPod Serverless, and JD Cloud JoyMaaS.
  - **Regional vendors**: add NAVER CLOVA Studio and Yandex AI Studio.
  - **Media APIs**: add Adobe Firefly and Synthesia.
  - **Metadata**: records use three-tier endpoints and controlled capabilities, with model list endpoints where the response format is supported.

## 1.0.2

### Patch Changes

- [`ff02d3d`](https://github.com/agent-nota/providers/commit/ff02d3d77a1d3747957c9da733f9153fb61fc8fa) Thanks [@xianghongai](https://github.com/xianghongai)! - feat: add Magpie local gateway and split SiliconFlow into CN and Global records

  - **Magpie local gateway**: add `magpie` (`type: "local"`) with OpenAI, Anthropic, Google, retrieval, media, and System One endpoints, categorized model list endpoints, and normalized SVG icon variants.
  - **SiliconFlow regional split**: replace the single `siliconflow` record with paired `siliconflow_cn` (`SiliconFlow (CN)`) and `siliconflow_global` (`SiliconFlow (Global)`) records sharing `icons/siliconflow/`, covering both independent China and international platforms.
  - **Migration note**: consumers referencing the `siliconflow` provider id should switch to `siliconflow_cn` for the China platform or `siliconflow_global` for the international platform.

## 1.0.1

### Patch Changes

- [`27aa10c`](https://github.com/agent-nota/providers/commit/27aa10c631c7395e792fc2fd02ff3f3316b2f5eb) Thanks [@xianghongai](https://github.com/xianghongai)! - feat: split provider endpoints into three tiers, add capabilities, and expand provider catalog

  - **Three-tier endpoints**: separate provider endpoints into core foundation-model protocols (`endpoints`), cross-vendor specialized protocols (`shared_endpoints`), and provider-native protocols (`custom_endpoints`), replacing the umbrella `generative_media` key and requiring at least one endpoint group per record.
  - **Cross-vendor media protocols**: add `openai_images_generations`, `openai_audio_speech`, and `openai_audio_transcriptions` under `shared_endpoints`, and move single-provider protocols (`voyage_rerank`, `comfyui_prompt`) and vendor-native media APIs into `custom_endpoints`.
  - **Controlled capabilities**: require a `capabilities` array (`text`, `image`, `audio`, `video`, `embedding`, `rerank`, `decision`, `3d`) on every active provider record so capability discovery is decoupled from wire protocols.
  - **New providers and icons**: add 25 active provider records with matching SVG icon sets across cloud platforms, generative media vendors, and local runtimes (including Microsoft Foundry, FriendliAI, Gladia, HeyGen, Hume AI, IBM watsonx, iFlytek, Leonardo.Ai, llama.cpp, LocalAI, Meshy, Mixedbread, OVHcloud, PixVerse, Reka AI, Scaleway, SGLang, Speechmatics, Tripo3D, Vidu, vLLM, and Xinference).
  - **Schema changes**: consumers reading `openai_embeddings`, `cohere_rerank`, or `system_one` should read from `shared_endpoints`, and consumers reading provider-native endpoints should read from `custom_endpoints`.

## 1.0.0

### Major Changes

- Initial release.
