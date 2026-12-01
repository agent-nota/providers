import { transformerRenderLineNumber } from '@shikijs/transformers';
import { createHighlighterCore, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

export type HighlightLanguage = 'json' | 'typescript';

export interface HighlightOptions {
  lineNumbers?: boolean;
}

// 详情页只需要 JSON 与 TypeScript 两种语法；动态导入让其余语言与主题不进入首屏产物。
// 单例 Promise 让多个代码块共用同一次初始化。
let highlighterPromise: Promise<HighlighterCore> | undefined;

function createHighlighter(): Promise<HighlighterCore> {
  return createHighlighterCore({
    themes: [import('@shikijs/themes/vitesse-light'), import('@shikijs/themes/vitesse-dark')],
    langs: [import('@shikijs/langs/json'), import('@shikijs/langs/typescript')],
    // JavaScript 正则引擎避免额外加载 Oniguruma WASM；json 与 typescript 语法可直接运行。
    engine: createJavaScriptRegexEngine(),
  });
}

function loadHighlighter(): Promise<HighlighterCore> {
  highlighterPromise ??= createHighlighter().catch((error: unknown) => {
    // 初始化失败不缓存拒绝态，后续挂载可以重试。
    highlighterPromise = undefined;
    throw error;
  });

  return highlighterPromise;
}

// defaultColor 关闭后行内样式只剩 CSS 变量，明暗切换交给站点 .dark 类，不需要重新高亮。
export function highlightCode(code: string, lang: HighlightLanguage, options: HighlightOptions = {}): Promise<string> {
  return loadHighlighter().then((highlighter) =>
    highlighter.codeToHtml(code, {
      lang,
      themes: { light: 'vitesse-light', dark: 'vitesse-dark' },
      defaultColor: false,
      transformers: options.lineNumbers ? [transformerRenderLineNumber()] : undefined,
    })
  );
}
