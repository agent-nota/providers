import { Braces, ExternalLink, List } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { usePreferences } from '@/components/preferences-provider';
import { selectQuickLinks, type ProviderEntry } from '@/lib/catalog';
import { countryName } from '@/lib/country-names';
import { domainLabel } from '@/lib/i18n-resources';
import { ProviderIcon } from './provider-icon';
import { Badge } from './ui/badge';

const CARD_PROTOCOL_LIMIT = 3;

interface ProviderCardProps {
  entry: ProviderEntry;
}

function CardIndicator({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span
      role="img"
      aria-label={label}
      className="inline-flex size-5 items-center justify-center rounded-full bg-neutral-100 text-neutral-500 ring-1 ring-neutral-200 ring-inset dark:bg-neutral-800/80 dark:text-neutral-400 dark:ring-neutral-700"
    >
      {children}
    </span>
  );
}

export function ProviderCard({ entry }: ProviderCardProps) {
  const { t } = useTranslation();
  const { language } = usePreferences();
  const location = useLocation();
  const { record } = entry;

  const protocols = Object.keys(record.endpoints);
  const visibleProtocols = protocols.slice(0, CARD_PROTOCOL_LIMIT);
  const hiddenProtocolCount = protocols.length - visibleProtocols.length;
  const quickLinks = selectQuickLinks(record.links);
  const hasVariables = Object.keys(record.endpoint_variables ?? {}).length > 0;
  const hasModelLists = Object.keys(record.models_endpoints ?? {}).length > 0;

  return (
    <article className="group relative isolate flex h-full flex-col rounded-xl border border-neutral-200 bg-white p-4 shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700">
      {/* 覆盖整张卡片的详情入口；快捷外链作为并列元素浮在它上方，避免嵌套链接。 */}
      <Link
        to={{ pathname: `/provider/${entry.id}`, search: location.search }}
        aria-label={record.name}
        className="absolute inset-0 z-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100"
      />

      <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-3">
          <ProviderIcon icon={record.icon} name={record.name} />

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold text-neutral-900 dark:text-neutral-100">{record.name}</h2>
            <p className="mt-0.5 truncate font-mono text-xs text-neutral-500 dark:text-neutral-400">{entry.id}</p>
          </div>

          <Badge variant={record.type}>{domainLabel(language, 'type', record.type)}</Badge>
        </div>

        {record.description ? (
          <p className="mt-3 line-clamp-2 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
            {record.description}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-1">
          {visibleProtocols.map((protocol) => (
            <Badge key={protocol} variant="secondary">
              {domainLabel(language, 'protocol', protocol)}
            </Badge>
          ))}
          {hiddenProtocolCount > 0 ? <Badge variant="secondary">+{hiddenProtocolCount}</Badge> : null}

          {hasVariables ? (
            <CardIndicator label={t('card.variables')}>
              <Braces className="size-3" aria-hidden="true" />
            </CardIndicator>
          ) : null}
          {hasModelLists ? (
            <CardIndicator label={t('card.models')}>
              <List className="size-3" aria-hidden="true" />
            </CardIndicator>
          ) : null}
        </div>

        <div className="mt-auto pt-3 text-[11px] text-neutral-400 dark:text-neutral-500">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="font-mono">{t('card.endpoints', { count: protocols.length })}</span>
            {record.origin_country ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{countryName(record.origin_country, language)}</span>
              </>
            ) : null}
          </div>

          {quickLinks.length > 0 ? (
            <div className="-ml-1.5 mt-1 flex flex-wrap items-center gap-1">
              {quickLinks.map((link) => (
                <a
                  key={link.key}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="pointer-events-auto inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                >
                  {domainLabel(language, 'link', link.key)}
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
