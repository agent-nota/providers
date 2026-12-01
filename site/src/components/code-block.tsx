import { useEffect, useState } from 'react';
import { highlightCode, type HighlightLanguage } from '@/lib/highlight';
import { cn } from '@/lib/utils';

interface CodeBlockProps {
  code: string;
  language: HighlightLanguage;
  className?: string;
}

interface HighlightResult {
  code: string;
  language: HighlightLanguage;
  html: string;
}

export function CodeBlock({ code, language, className }: CodeBlockProps) {
  const [result, setResult] = useState<HighlightResult | undefined>(undefined);
  // 异步结果可能晚于下一次输入到达；按来源比对，避免展示上一次的旧高亮。
  const html = result?.code === code && result.language === language ? result.html : undefined;

  useEffect(() => {
    let cancelled = false;

    // 高亮依赖按需加载的语法与主题；加载期间先展示纯文本，失败时保持纯文本，不阻塞阅读与复制。
    highlightCode(code, language).then(
      (nextHtml) => {
        if (!cancelled) {
          setResult({ code, language, html: nextHtml });
        }
      },
      () => {
        // 高亮不可用时纯文本回退已经可见，无需额外处理。
      }
    );

    return () => {
      cancelled = true;
    };
  }, [code, language]);

  return (
    <div dir="ltr" className={cn('code-surface text-left', className)}>
      {html === undefined ? (
        <pre className="bg-white text-neutral-800 dark:bg-[#121212] dark:text-neutral-200">
          <code>{code}</code>
        </pre>
      ) : (
        // Shiki 对代码内容做转义后输出静态 HTML，这里的输入全部来自本仓库数据。
        <div dangerouslySetInnerHTML={{ __html: html }} />
      )}
    </div>
  );
}
