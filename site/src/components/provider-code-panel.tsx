import { Download, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CodeBlock } from '@/components/code-block';
import { CopyButton } from '@/components/copy-button';
import { buttonVariants } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { resolveAbsoluteMirrorUrl, resolveStaticMirrorUrl, type ProviderEntry } from '@/lib/catalog';
import { buildEsmImportSnippet, buildStaticFetchSnippet, serializeProviderRecord } from '@/lib/provider-code';
import { cn } from '@/lib/utils';

const base = import.meta.env.BASE_URL;
const actionLinkClass = cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'size-7 px-0');

type CodeTab = 'json' | 'integration';

export function ProviderCodePanel({ entry }: { entry: ProviderEntry }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<CodeTab>('json');
  const json = serializeProviderRecord(entry.record);
  const jsonPath = `providers/${entry.id}.json`;
  const jsonUrl = resolveStaticMirrorUrl(base, jsonPath);
  const absoluteJsonUrl = resolveAbsoluteMirrorUrl(window.location.origin, base, jsonPath);

  const snippets = [
    { key: 'esm', label: t('provider.esmImport'), code: buildEsmImportSnippet(entry.id) },
    { key: 'fetch', label: t('provider.staticFetch'), code: buildStaticFetchSnippet(absoluteJsonUrl) },
  ];

  return (
    <section className="mt-8" aria-labelledby="provider-code-heading">
      <h2 id="provider-code-heading" className="text-lg font-semibold tracking-tight">
        {t('provider.codeTitle')}
      </h2>

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value === 'integration' ? 'integration' : 'json')}
        className="mt-3"
      >
        <TabsList aria-label={t('provider.codeTitle')}>
          <TabsTrigger value="json" className="px-2.5 text-xs">
            {t('provider.rawJson')}
          </TabsTrigger>
          <TabsTrigger value="integration" className="px-2.5 text-xs">
            {t('provider.integrationTab')}
          </TabsTrigger>
        </TabsList>

        {/* 只挂载当前面板：切换立即生效，同时让非当前标签的语法包保持按需加载。 */}
        {tab === 'json' ? (
          <TabsContent value="json" className="mt-2">
            <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900">
                <code dir="ltr" className="truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                  {jsonPath}
                </code>
                <div className="flex shrink-0 items-center gap-1">
                  <CopyButton value={json} label={t('provider.copyJson')} copiedLabel={t('common.copied')} />
                  <a
                    href={jsonUrl}
                    download={`${entry.id}.json`}
                    aria-label={t('provider.downloadJson')}
                    title={t('provider.downloadJson')}
                    className={actionLinkClass}
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={jsonUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t('provider.openJson')}
                    title={t('provider.openJson')}
                    className={actionLinkClass}
                  >
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
              <CodeBlock code={json.trimEnd()} language="json" lineNumbers />
            </div>
          </TabsContent>
        ) : null}

        {tab === 'integration' ? (
          <TabsContent value="integration" className="mt-2 space-y-3">
            {snippets.map((snippet) => (
              <div
                key={snippet.key}
                className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800"
              >
                <div className="flex items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900">
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">{snippet.label}</span>
                  <CopyButton value={snippet.code} label={t('provider.copyCode')} copiedLabel={t('common.copied')} />
                </div>
                <CodeBlock code={snippet.code} language="typescript" />
              </div>
            ))}
          </TabsContent>
        ) : null}
      </Tabs>
    </section>
  );
}
