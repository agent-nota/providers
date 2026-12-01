import { ChevronDown, Filter, Globe, RotateCcw, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePreferences } from '@/components/preferences-provider';
import { SegmentedControl, type SegmentedOption } from '@/components/segmented-control';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  hasActiveCatalogFilters,
  PROVIDER_TYPES,
  type CatalogFacets,
  type CatalogFilters,
  type ProviderType,
  type ProviderTypeFilter,
} from '@/lib/catalog';
import { countryName } from '@/lib/country-names';
import { domainLabel } from '@/lib/i18n-resources';
import type { IconMode } from '@/lib/preferences';
import { cn } from '@/lib/utils';

const SEARCH_DEBOUNCE_MS = 300;

interface CatalogFilterBarProps {
  filters: CatalogFilters;
  typeCounts: Record<ProviderType, number>;
  facets: CatalogFacets;
  onChange: (filters: CatalogFilters) => void;
  onReset: () => void;
}

function TypeOptionContent({ label, count }: { label: string; count: number }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span>{label}</span>
      {/* 计数随筛选升降，预留三位数字宽度，避免个位/十位/百位切换时挤动整条筛选栏。 */}
      <span className="min-w-[3ch] text-end text-[10px] tabular-nums opacity-60">{count}</span>
    </span>
  );
}

export function CatalogFilterBar({ filters, typeCounts, facets, onChange, onReset }: CatalogFilterBarProps) {
  const { t } = useTranslation();
  const { language, iconMode, setIconMode } = usePreferences();

  const [searchDraft, setSearchDraft] = useState(filters.search);
  const committedSearch = useRef(filters.search);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const protocolTriggerRef = useRef<HTMLButtonElement>(null);
  const countryTriggerRef = useRef<HTMLButtonElement>(null);

  // URL 中的搜索词因后退、重置等外部操作变化时回填输入框；防抖提交自身不会覆盖仍在输入的内容。
  useEffect(() => {
    if (filters.search === committedSearch.current) {
      return;
    }

    committedSearch.current = filters.search;
    setSearchDraft(filters.search);
  }, [filters.search]);

  // 输入停顿后再写回筛选条件与地址栏，避免逐字检索和地址栏反复改写。
  useEffect(() => {
    if (searchDraft === committedSearch.current) {
      return;
    }

    const timer = setTimeout(() => {
      committedSearch.current = searchDraft;
      onChange({ ...filters, search: searchDraft });
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchDraft, filters, onChange]);

  const totalCount = PROVIDER_TYPES.reduce((sum, type) => sum + typeCounts[type], 0);
  const hasActiveFilters = hasActiveCatalogFilters(filters);
  const hasProtocols = filters.protocols.length > 0;
  const hasCountry = filters.country !== '';

  const typeOptions: SegmentedOption<ProviderTypeFilter>[] = [
    {
      value: 'all',
      label: `${t('home.typeAll')} (${totalCount})`,
      content: <TypeOptionContent label={t('home.typeAll')} count={totalCount} />,
    },
    ...PROVIDER_TYPES.map((type) => ({
      value: type as ProviderTypeFilter,
      label: `${domainLabel(language, 'type', type)} (${typeCounts[type]})`,
      content: <TypeOptionContent label={domainLabel(language, 'type', type)} count={typeCounts[type]} />,
    })),
  ];

  const iconModeOptions: SegmentedOption<IconMode>[] = [
    { value: 'color', label: t('iconMode.color') },
    { value: 'adaptive', label: t('iconMode.adaptive') },
  ];

  const countryOptions = [
    { value: 'all', label: t('home.countryAll') },
    ...facets.countries.map((code) => ({ value: code, label: countryName(code, language) })),
  ];

  const toggleProtocol = (protocol: string) => {
    const protocols = filters.protocols.includes(protocol)
      ? filters.protocols.filter((selected) => selected !== protocol)
      : [...filters.protocols, protocol];

    onChange({ ...filters, protocols });
  };

  // 清除按钮随输入内容卸载，先把待提交的值置空再清空草稿，避免防抖回写旧搜索词。
  const clearSearch = () => {
    committedSearch.current = '';
    setSearchDraft('');
    onChange({ ...filters, search: '' });
    searchInputRef.current?.focus();
  };

  // 清除按钮随选中状态卸载，先把焦点还给触发器，避免键盘操作后焦点落回页面根节点。
  const clearProtocols = () => {
    onChange({ ...filters, protocols: [] });
    protocolTriggerRef.current?.focus();
  };

  const clearCountry = () => {
    onChange({ ...filters, country: '' });
    countryTriggerRef.current?.focus();
  };

  return (
    <div className="sticky top-0 z-30 border-b border-neutral-200/80 bg-neutral-50 dark:border-neutral-800/80 dark:bg-neutral-950 sm:top-14 sm:z-10">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-2 px-4 py-2 sm:px-6">
        <div className="relative min-w-0 flex-1 basis-56 sm:max-w-xs">
          <label htmlFor="catalog-search" className="sr-only">
            {t('home.searchLabel')}
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 start-2.5 size-3.5 -translate-y-1/2 text-neutral-400"
            aria-hidden="true"
          />
          <Input
            id="catalog-search"
            ref={searchInputRef}
            type="search"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            placeholder={t('home.searchPlaceholder')}
            className={cn('h-8 ps-8 text-xs', searchDraft === '' ? 'pe-2' : 'pe-8')}
          />
          {searchDraft !== '' && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t('home.searchClear')}
              title={t('home.searchClear')}
              onClick={clearSearch}
              className="absolute top-1 end-1.5 text-muted-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>

        <div className="max-w-full overflow-x-auto">
          <SegmentedControl
            groupLabel={t('home.typeGroupLabel')}
            value={filters.type}
            options={typeOptions}
            onChange={(type) => onChange({ ...filters, type })}
          />
        </div>

        {/* 触发器本身是按钮，清除按钮不能嵌套在里面；放在同一容器内绝对定位到展开箭头处。
            选中时箭头隐藏，由清除按钮占据该位置，与 Combobox Clear 的行为一致。 */}
        <div className="relative inline-flex">
          <DropdownMenu>
            <DropdownMenuTrigger
              ref={protocolTriggerRef}
              render={<Button variant="outline" size="sm" className="h-8 gap-1.5 px-2.5 text-xs font-medium" />}
            >
              <Filter className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>{t('home.protocolFilterLabel')}</span>
              <span
                className={cn(
                  'w-5 rounded-full text-center text-[10px] tabular-nums',
                  hasProtocols ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                )}
              >
                {filters.protocols.length}
              </span>
              <ChevronDown
                className={cn('size-3.5 text-muted-foreground', hasProtocols && 'invisible')}
                aria-hidden="true"
              />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="start" className="max-h-72 w-64 overflow-y-auto">
              {facets.protocolGroups.core.length > 0 ? (
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[11px]">{t('home.protocolGroupCore')}</DropdownMenuLabel>
                  {facets.protocolGroups.core.map((protocol) => (
                    <DropdownMenuCheckboxItem
                      key={protocol}
                      checked={filters.protocols.includes(protocol)}
                      onCheckedChange={() => toggleProtocol(protocol)}
                      className="text-xs"
                    >
                      {domainLabel(language, 'protocol', protocol)}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuGroup>
              ) : null}

              {facets.protocolGroups.core.length > 0 && facets.protocolGroups.shared.length > 0 ? (
                <DropdownMenuSeparator />
              ) : null}

              {facets.protocolGroups.shared.length > 0 ? (
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[11px]">{t('home.protocolGroupShared')}</DropdownMenuLabel>
                  {facets.protocolGroups.shared.map((protocol) => (
                    <DropdownMenuCheckboxItem
                      key={protocol}
                      checked={filters.protocols.includes(protocol)}
                      onCheckedChange={() => toggleProtocol(protocol)}
                      className="text-xs"
                    >
                      {domainLabel(language, 'protocol', protocol)}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuGroup>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>

          {hasProtocols && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t('home.protocolClear')}
              title={t('home.protocolClear')}
              onClick={clearProtocols}
              className="absolute top-1 end-1.5 text-muted-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>

        <div className="relative inline-flex">
          <Select
            items={countryOptions}
            value={filters.country === '' ? 'all' : filters.country}
            onValueChange={(country) => {
              if (country !== null) {
                onChange({ ...filters, country: country === 'all' ? '' : country });
              }
            }}
          >
            {/* 不要加 size="sm"：它的 h-7 会压过 h-8，清除按钮按 32px 控件定位，会偏下。 */}
            <SelectTrigger
              ref={countryTriggerRef}
              hideIndicator={hasCountry}
              aria-label={t('home.countryFilterLabel')}
              className="h-8 gap-1.5 border-neutral-200 bg-white text-xs dark:border-neutral-800 dark:bg-neutral-900"
            >
              <Globe className="size-3.5 text-neutral-400" aria-hidden="true" />
              {/* 所有选项叠在同一个网格单元里，触发器宽度取最长标签；切换国家时宽度不变。 */}
              <span className="grid text-start">
                {countryOptions.map((country) => (
                  <span key={country.value} aria-hidden="true" className="invisible col-start-1 row-start-1">
                    {country.label}
                  </span>
                ))}
                <SelectValue className="col-start-1 row-start-1" />
              </span>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className="max-h-72 w-auto min-w-[var(--anchor-width)]">
              {countryOptions.map((country) => (
                <SelectItem key={country.value} value={country.value} className="text-xs">
                  {country.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasCountry && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t('home.countryClear')}
              title={t('home.countryClear')}
              onClick={clearCountry}
              className="absolute top-1 end-1.5 text-muted-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>

        <div className="ms-auto flex flex-wrap items-center gap-2">
          <SegmentedControl
            groupLabel={t('iconMode.groupLabel')}
            value={iconMode}
            options={iconModeOptions}
            onChange={setIconMode}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={!hasActiveFilters}
            className="h-8 px-2.5 text-xs"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            {t('home.resetFilters')}
          </Button>
        </div>
      </div>
    </div>
  );
}
