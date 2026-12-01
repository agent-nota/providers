import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CopyButton } from '@/components/copy-button';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { resolveAbsoluteMirrorUrl, resolveStaticMirrorUrl, type ProviderIcon as ProviderIconData } from '@/lib/catalog';
import { iconDownloadFilename, resolveIconVariants } from '@/lib/icon-variants';
import { cn } from '@/lib/utils';

const base = import.meta.env.BASE_URL;
const actionLinkClass = cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'size-7 px-0');

interface IconPreviewPaneProps {
  backdrop: 'light' | 'dark';
  label: string;
  src: string | undefined;
  placeholder: string;
}

// 同一变体分别放到浅色与深色底板上，直接观察对比度。
function IconPreviewPane({ backdrop, label, src, placeholder }: IconPreviewPaneProps) {
  return (
    <div
      className={cn(
        'relative grid min-h-24 place-items-center rounded-lg border p-3',
        backdrop === 'light' ? 'border-neutral-200 bg-white' : 'border-neutral-800 bg-neutral-950'
      )}
    >
      <span
        className={cn(
          'absolute start-2 top-1.5 text-[10px]',
          backdrop === 'light' ? 'text-neutral-400' : 'text-neutral-500'
        )}
      >
        {label}
      </span>
      {src === undefined ? (
        <span
          aria-hidden="true"
          className={cn('text-lg font-semibold', backdrop === 'light' ? 'text-neutral-500' : 'text-neutral-400')}
        >
          {placeholder}
        </span>
      ) : (
        <img src={src} alt="" decoding="async" className="size-14 object-contain" />
      )}
    </div>
  );
}

interface ProviderIconVariantsProps {
  id: string;
  name: string;
  icon: ProviderIconData | undefined;
}

export function ProviderIconVariants({ id, name, icon }: ProviderIconVariantsProps) {
  const { t } = useTranslation();
  const variants = resolveIconVariants(icon);
  const origin = window.location.origin;

  return (
    <section className="mt-8" aria-labelledby="provider-icons-heading">
      <h2 id="provider-icons-heading" className="text-lg font-semibold tracking-tight">
        {t('provider.iconsTitle')}
      </h2>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {variants.map(({ variant, path, fallback }) => {
          // 回退时 path 指向 color 文件；显示地址、复制地址与下载名都跟随实际文件，避免误导。
          const asset =
            path === undefined
              ? undefined
              : {
                  url: resolveStaticMirrorUrl(base, path),
                  copyUrl: resolveAbsoluteMirrorUrl(origin, base, path),
                  filename: iconDownloadFilename(id, path),
                };

          return (
            <article
              key={variant}
              className="min-w-0 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <code className="font-mono text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                    {variant}
                  </code>
                  {fallback ? <Badge variant="secondary">{t('provider.iconFallback')}</Badge> : null}
                </div>

                {asset === undefined ? null : (
                  <div className="flex shrink-0 items-center gap-1">
                    <CopyButton
                      value={asset.copyUrl}
                      label={t('provider.copyIconUrl')}
                      copiedLabel={t('common.copied')}
                    />
                    <a
                      href={asset.url}
                      download={asset.filename}
                      aria-label={t('provider.downloadIcon')}
                      title={t('provider.downloadIcon')}
                      className={actionLinkClass}
                    >
                      <Download className="size-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <IconPreviewPane
                  backdrop="light"
                  label={t('provider.iconOnLight')}
                  src={asset?.url}
                  placeholder={name.slice(0, 1)}
                />
                <IconPreviewPane
                  backdrop="dark"
                  label={t('provider.iconOnDark')}
                  src={asset?.url}
                  placeholder={name.slice(0, 1)}
                />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
