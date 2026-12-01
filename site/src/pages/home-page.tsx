import { RotateCcw, SearchX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { CatalogFilterBar } from '@/components/catalog-filter-bar';
import { usePreferences } from '@/components/preferences-provider';
import { ProviderCard } from '@/components/provider-card';
import { TopBar } from '@/components/top-bar';
import { Button } from '@/components/ui/button';
import { providerDictionary } from '@/data/providers';
import { buildCatalog, parseCatalogFilters, serializeCatalogFilters, type CatalogFilters } from '@/lib/catalog';

export function HomePage() {
  const { t } = useTranslation();
  const { pinnedProviders, togglePinnedProvider } = usePreferences();
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedFilters = parseCatalogFilters(searchParams);
  const { filters, entries, typeCounts, facets } = buildCatalog(providerDictionary, parsedFilters, pinnedProviders);
  const pinnedSet = new Set(pinnedProviders);

  // 筛选状态完全由 URL 承载，浏览器前进后退与从详情页返回都会自动恢复。
  const updateFilters = (nextFilters: CatalogFilters) => {
    setSearchParams(serializeCatalogFilters(nextFilters), { replace: true });
  };

  const resetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="min-h-dvh">
      <TopBar />

      <CatalogFilterBar
        filters={filters}
        typeCounts={typeCounts}
        facets={facets}
        onChange={updateFilters}
        onReset={resetFilters}
      />

      <main className="mx-auto w-full max-w-7xl px-4 pt-3 pb-6 sm:px-6 sm:pt-4 sm:pb-8">
        {/* 页面直接进入列表；保留仅屏幕阅读器可见的一级标题，维持文档结构可导航。 */}
        <h1 className="sr-only">{t('home.title')}</h1>

        {entries.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-neutral-300 bg-white/60 px-6 py-14 text-center dark:border-neutral-700 dark:bg-neutral-900/60">
            <SearchX className="size-8 text-neutral-400 dark:text-neutral-500" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              {t('home.emptyTitle')}
            </h2>
            <p className="mt-1 max-w-md text-xs leading-5 text-neutral-500 dark:text-neutral-400">
              {t('home.emptyBody')}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={resetFilters} className="mt-4">
              <RotateCcw className="size-3.5" aria-hidden="true" />
              {t('home.resetFilters')}
            </Button>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {entries.map((entry) => (
              <li key={entry.id} className="min-w-0">
                <ProviderCard
                  entry={entry}
                  pinned={pinnedSet.has(entry.id)}
                  onTogglePin={() => togglePinnedProvider(entry.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
