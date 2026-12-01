import { ArrowLeft, ArrowLeftRight, ExternalLink, Globe2, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useParams } from 'react-router';
import { CapabilityIcon } from '@/components/capability-icon';
import { CopyButton } from '@/components/copy-button';
import { usePreferences } from '@/components/preferences-provider';
import { ProviderCodePanel } from '@/components/provider-code-panel';
import { ProviderIcon } from '@/components/provider-icon';
import { ProviderIconVariants } from '@/components/provider-icon-variants';
import { TopBar } from '@/components/top-bar';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { providerDictionary } from '@/data/providers';
import {
  fillEndpoints,
  fillModelsEndpoints,
  findProvider,
  listModelsEndpoints,
  listProviderCapabilities,
  listProviderEndpointGroups,
  listProviderLinks,
  resolveRegionPairing,
  resolveStaticMirrorUrl,
  type EndpointGroupKey,
  type ProviderEntry,
} from '@/lib/catalog';
import { countryName } from '@/lib/country-names';
import { domainLabel } from '@/lib/i18n-resources';
import { NotFoundPage } from './not-found-page';

const base = import.meta.env.BASE_URL;

export function ProviderPage() {
  const { id } = useParams();
  const entry = findProvider(providerDictionary, id);

  // 归档记录不在活跃字典里，与未知 id 一样落到未找到页面。
  if (!entry) {
    return <NotFoundPage />;
  }

  // 地区互跳只替换路由参数，不会卸载页面。
  // 用 id 作 key，进入配对站点时重置变量输入状态。
  return <ProviderDetail key={entry.id} entry={entry} />;
}

interface EndpointAddressLabels {
  copyAddress: string;
  copyTemplate: string;
  copied: string;
  templateLabel: string;
}

interface EndpointAddressProps {
  value: string;
  template: string;
  labels: EndpointAddressLabels;
}

// 变量填写后同时保留原始模板，让两段地址可以分别复制核对。
function EndpointAddress({ value, template, labels }: EndpointAddressProps) {
  return (
    <div className="min-w-0 flex-1">
      <code dir="ltr" className="block break-all text-left font-mono text-xs text-neutral-700 dark:text-neutral-300">
        {value}
      </code>
      {value !== template ? (
        <p className="mt-1 flex items-center gap-1 text-[11px] text-neutral-400 dark:text-neutral-500">
          <span className="shrink-0">{labels.templateLabel}</span>
          <code dir="ltr" className="break-all font-mono">
            {template}
          </code>
          <CopyButton value={template} label={labels.copyTemplate} copiedLabel={labels.copied} className="size-6" />
        </p>
      ) : null}
    </div>
  );
}

const ENDPOINT_GROUP_LABEL_KEYS: Record<
  EndpointGroupKey,
  'provider.endpointGroupCore' | 'provider.endpointGroupShared' | 'provider.endpointGroupCustom'
> = {
  endpoints: 'provider.endpointGroupCore',
  shared_endpoints: 'provider.endpointGroupShared',
  custom_endpoints: 'provider.endpointGroupCustom',
};

function ProviderDetail({ entry }: { entry: ProviderEntry }) {
  const { t } = useTranslation();
  const { language } = usePreferences();
  const location = useLocation();
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});

  const { record } = entry;
  const variableEntries = Object.entries(record.endpoint_variables ?? {});
  const regionPairing = resolveRegionPairing(providerDictionary, entry.id);
  const capabilities = listProviderCapabilities(record.capabilities);
  const links = listProviderLinks(record.links);
  const endpointGroups = listProviderEndpointGroups(record);
  const filledEndpointsByGroup: Record<EndpointGroupKey, Record<string, string>> = {
    endpoints: fillEndpoints(record.endpoints, variableValues),
    shared_endpoints: fillEndpoints(record.shared_endpoints, variableValues),
    custom_endpoints: fillEndpoints(record.custom_endpoints, variableValues),
  };
  const modelsEndpoints = listModelsEndpoints(record.models_endpoints);
  const filledModelsEndpoints = fillModelsEndpoints(record.models_endpoints, variableValues);
  const hasVariableValues = Object.values(variableValues).some((value) => value.trim() !== '');

  const copyLabels: EndpointAddressLabels = {
    copyAddress: t('provider.copyAddress'),
    copyTemplate: t('provider.copyTemplate'),
    copied: t('common.copied'),
    templateLabel: t('provider.template'),
  };

  const updateVariable = (name: string, value: string) => {
    setVariableValues((current) => ({ ...current, [name]: value }));
  };

  return (
    <div className="min-h-dvh">
      <TopBar />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          to={{ pathname: '/', search: location.search }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
          <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden="true" />
          {t('provider.backToCatalog')}
        </Link>

        <header className="mt-5 flex flex-wrap items-start gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <ProviderIcon icon={record.icon} name={record.name} size="lg" />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                <bdi dir="ltr">{record.name}</bdi>
              </h1>
              <Badge variant={record.type}>{domainLabel(language, 'type', record.type)}</Badge>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span dir="ltr" className="font-mono text-sm text-neutral-500 dark:text-neutral-400">
                {entry.id}
              </span>
              <CopyButton
                value={entry.id}
                label={t('provider.copyId')}
                copiedLabel={t('common.copied')}
                className="size-6"
              />
            </div>

            {record.origin_country || regionPairing ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {record.origin_country ? (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400"
                    title={record.origin_country.toUpperCase()}
                  >
                    <Globe2 className="size-3.5" aria-hidden="true" />
                    <span className="sr-only">{t('provider.originCountry')}: </span>
                    {countryName(record.origin_country, language)}
                  </span>
                ) : null}

                {regionPairing ? (
                  <Link
                    to={{ pathname: `/provider/${regionPairing.partner.id}`, search: location.search }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-300 hover:text-neutral-950 dark:border-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-300 dark:hover:text-neutral-50"
                  >
                    <ArrowLeftRight className="size-3" aria-hidden="true" />
                    {regionPairing.variant === 'cn' ? t('provider.visitGlobal') : t('provider.visitCn')}
                    <span className="font-normal text-neutral-400 dark:text-neutral-500">
                      <bdi dir="ltr">{regionPairing.partner.record.name}</bdi>
                    </span>
                  </Link>
                ) : null}
              </div>
            ) : null}

            {capabilities.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {capabilities.map((capability) => (
                  <Badge key={capability} variant="secondary">
                    <CapabilityIcon capability={capability} className="size-3" />
                    {domainLabel(language, 'capability', capability)}
                  </Badge>
                ))}
              </div>
            ) : null}

            {record.description ? (
              <p dir="auto" className="mt-3 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                {record.description}
              </p>
            ) : null}
          </div>
        </header>

        <section className="mt-8" aria-labelledby="provider-links-heading">
          <h2 id="provider-links-heading" className="text-lg font-semibold tracking-tight">
            {t('provider.linksTitle')}
          </h2>

          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {links.map((link) => (
              <li key={link.key} className="min-w-0">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-full flex-col rounded-lg border border-neutral-200 bg-white px-3 py-2 transition-colors hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700 dark:hover:bg-neutral-800/60"
                >
                  <span className="flex items-center justify-between gap-2 text-xs font-medium text-neutral-800 dark:text-neutral-200">
                    {domainLabel(language, 'link', link.key)}
                    <ExternalLink className="size-3.5 text-neutral-400" aria-hidden="true" />
                  </span>
                  <span
                    dir="ltr"
                    className="mt-1 truncate text-left font-mono text-[11px] text-neutral-400 dark:text-neutral-500"
                  >
                    {link.url}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8" aria-labelledby="provider-endpoints-heading">
          <h2 id="provider-endpoints-heading" className="text-lg font-semibold tracking-tight">
            {t('provider.endpointsTitle')}
          </h2>

          {variableEntries.length > 0 ? (
            <div className="mt-3 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
                    {t('provider.variablesTitle')}
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                    {t('provider.variablesHint')}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setVariableValues({})}
                  disabled={!hasVariableValues}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  {t('provider.clearVariables')}
                </Button>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {variableEntries.map(([name, definition]) => {
                  const example = definition.example;
                  const inputId = `endpoint-variable-${name}`;

                  return (
                    <div
                      key={name}
                      className="min-w-0 rounded-lg border border-neutral-200 p-3 dark:border-neutral-800"
                    >
                      <label htmlFor={inputId} className="block">
                        <span
                          dir="ltr"
                          className="inline-block font-mono text-xs font-medium text-neutral-800 dark:text-neutral-200"
                        >
                          {`{${name}}`}
                        </span>
                        {definition.description ? (
                          <span
                            dir="auto"
                            className="mt-0.5 block text-[11px] leading-4 text-neutral-500 dark:text-neutral-400"
                          >
                            {definition.description}
                          </span>
                        ) : null}
                      </label>

                      <div className="mt-2 flex items-center gap-1.5">
                        <Input
                          id={inputId}
                          type="text"
                          dir="ltr"
                          value={variableValues[name] ?? ''}
                          onChange={(event) => updateVariable(name, event.target.value)}
                          placeholder={example ?? ''}
                          autoComplete="off"
                          spellCheck={false}
                          className="h-8 min-w-0 flex-1 font-mono text-xs"
                        />
                        {example ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => updateVariable(name, example)}
                          >
                            {t('provider.fillExample')}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-3 space-y-4">
            {endpointGroups.map((group) => {
              const filledGroup = filledEndpointsByGroup[group.key];
              const isCustom = group.key === 'custom_endpoints';

              return (
                <div key={group.key}>
                  <h3 className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    {t(ENDPOINT_GROUP_LABEL_KEYS[group.key])}
                  </h3>
                  <ul className="mt-1.5 divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
                    {group.entries.map(({ protocol, url: template }) => {
                      const filled = filledGroup[protocol] ?? template;

                      return (
                        <li key={protocol} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 px-4 py-3">
                          <Badge variant={isCustom ? 'outline' : 'secondary'} className={isCustom ? 'font-mono' : ''}>
                            {isCustom ? protocol : domainLabel(language, 'protocol', protocol)}
                          </Badge>
                          <EndpointAddress value={filled} template={template} labels={copyLabels} />
                          <CopyButton value={filled} label={copyLabels.copyAddress} copiedLabel={copyLabels.copied} />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {modelsEndpoints.length > 0 ? (
          <section className="mt-8" aria-labelledby="provider-models-heading">
            <h2 id="provider-models-heading" className="text-lg font-semibold tracking-tight">
              {t('provider.modelsTitle')}
            </h2>

            <ul className="mt-3 divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
              {modelsEndpoints.map((endpoint) => {
                const filled = filledModelsEndpoints[endpoint.type]?.url ?? endpoint.url;

                return (
                  <li key={endpoint.type} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 px-4 py-3">
                    <Badge variant="secondary">{domainLabel(language, 'modelsEndpointType', endpoint.type)}</Badge>
                    <EndpointAddress value={filled} template={endpoint.url} labels={copyLabels} />
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge variant="secondary" title={t('provider.format')}>
                        {domainLabel(language, 'format', endpoint.format)}
                      </Badge>
                      <CopyButton value={filled} label={copyLabels.copyAddress} copiedLabel={copyLabels.copied} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <ProviderIconVariants id={entry.id} name={record.name} icon={record.icon} />

        <ProviderCodePanel entry={entry} />

        <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-5 dark:border-neutral-800">
          <a
            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            href={resolveStaticMirrorUrl(base, 'schema/provider.schema.json')}
            target="_blank"
            rel="noreferrer"
          >
            {t('provider.schema')}
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </main>
    </div>
  );
}
