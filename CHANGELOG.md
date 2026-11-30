# @agent-nota/providers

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
