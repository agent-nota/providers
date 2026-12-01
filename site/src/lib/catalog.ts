export const PROVIDER_TYPES = ['vendor', 'relay', 'local', 'decision'] as const;
export type ProviderType = (typeof PROVIDER_TYPES)[number];

export const KNOWN_CAPABILITIES = ['text', 'image', 'audio', 'video', 'embedding', 'rerank', 'decision', '3d'] as const;
export type ProviderCapability = (typeof KNOWN_CAPABILITIES)[number];

// 核心主流协议与跨厂商通用协议均与 Schema 保持同步；只有这两层参与目录协议筛选。
export const KNOWN_CORE_PROTOCOLS = [
  'anthropic_messages',
  'openai_responses',
  'openai_chat_completions',
  'google_generate_content',
  'google_interactions',
] as const;

export const KNOWN_SHARED_PROTOCOLS = [
  'openai_embeddings',
  'openai_images_generations',
  'openai_audio_speech',
  'openai_audio_transcriptions',
  'cohere_rerank',
  'system_one',
] as const;

export const KNOWN_PROTOCOLS = [...KNOWN_CORE_PROTOCOLS, ...KNOWN_SHARED_PROTOCOLS] as const;

export const KNOWN_FORMATS = ['openai', 'anthropic', 'google', 'ollama'] as const;

export const KNOWN_LINK_KEYS = [
  'official',
  'console',
  'docs',
  'api_reference',
  'github',
  'api_keys',
  'billing',
  'models',
  'pricing',
] as const;

export type ProviderLinkKey = (typeof KNOWN_LINK_KEYS)[number];

export const KNOWN_MODELS_ENDPOINT_TYPES = ['default', 'embedding', 'image', 'reranker'] as const;

export interface ProviderIcon {
  color?: string;
  light?: string;
  dark?: string;
}

export interface ModelsEndpoint {
  url: string;
  format: string;
}

// 变量名由三层接入点与模型列表地址中的 `{name}` 占位符引用。
// 说明与示例均为可选纯文本。
export interface EndpointVariable {
  description?: string;
  example?: string;
}

// 记录类型只描述站点实际访问的字段；协议、能力、链接与格式键由 Schema 演进，
// 保持为字符串或字符串映射，未知键可以平滑透传而不让站点类型检查失败。
export interface ProviderRecord {
  id: string;
  name: string;
  description?: string;
  type: ProviderType;
  capabilities: string[];
  origin_country?: string;
  icon?: ProviderIcon;
  links: Record<string, string> & { official: string };
  endpoints?: Record<string, string>;
  shared_endpoints?: Record<string, string>;
  custom_endpoints?: Record<string, string>;
  endpoint_variables?: Record<string, EndpointVariable>;
  models_endpoints?: Record<string, ModelsEndpoint>;
}

export type ProviderDictionary = Record<string, ProviderRecord>;

export interface ProviderEntry {
  id: string;
  record: ProviderRecord;
}

// 输入是包入口的活跃 Provider 字典，deprecated 归档记录不在构建产物中。
// 包入口的键就是规范 id；按它排序，保证界面顺序与静态 providers.json 一致。
export function normalizeProviders(providers: ProviderDictionary): ProviderEntry[] {
  return Object.entries(providers)
    .map(([id, record]) => ({ id, record }))
    .sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
}

export type ProviderTypeFilter = ProviderType | 'all';

export interface CatalogFilters {
  search: string;
  type: ProviderTypeFilter;
  protocols: string[];
  country: string;
}

export const EMPTY_CATALOG_FILTERS: CatalogFilters = {
  search: '',
  type: 'all',
  protocols: [],
  country: '',
};

export interface ProtocolFacetGroups {
  core: string[];
  shared: string[];
}

export interface CatalogFacets {
  protocols: string[];
  protocolGroups: ProtocolFacetGroups;
  countries: string[];
}

export interface CatalogResult {
  // 数据校验后的有效条件；URL 中不存在于数据集的取值会被回退，供界面直接使用。
  filters: CatalogFilters;
  entries: ProviderEntry[];
  typeCounts: Record<ProviderType, number>;
  facets: CatalogFacets;
}

function emptyTypeCounts(): Record<ProviderType, number> {
  return { vendor: 0, relay: 0, local: 0, decision: 0 };
}

// 查询串与手写状态都可能带空白或重复协议；统一小写去重后再参与匹配和编码。
function normalizeProtocolSelections(protocols: readonly string[]): string[] {
  const normalized: string[] = [];
  const seen = new Set<string>();

  for (const protocol of protocols) {
    const value = protocol.trim().toLowerCase();
    if (value === '' || seen.has(value)) {
      continue;
    }

    seen.add(value);
    normalized.push(value);
  }

  return normalized;
}

// 多选协议是 OR：命中任一选中协议的 Provider 都保留；未选协议时不过滤。
// 仅匹配受控的 endpoints 与 shared_endpoints，custom_endpoints 不参与协议筛选。
function matchesProtocols(entry: ProviderEntry, protocols: readonly string[]): boolean {
  if (protocols.length === 0) {
    return true;
  }

  const coreEndpoints = entry.record.endpoints ?? {};
  const sharedEndpoints = entry.record.shared_endpoints ?? {};
  return protocols.some(
    (protocol) => Object.hasOwn(coreEndpoints, protocol) || Object.hasOwn(sharedEndpoints, protocol)
  );
}

function sortByKnownOrder(present: ReadonlySet<string>, knownKeys: readonly string[]): string[] {
  const known = knownKeys.filter((key) => present.has(key));
  const knownSet = new Set<string>(knownKeys);
  const unknown = [...present].filter((key) => !knownSet.has(key)).sort();

  return [...known, ...unknown];
}

// 筛选面覆盖全部活跃记录，不随当前条件收窄，避免输入过程中选项消失；
// 仅收集 endpoints 与 shared_endpoints，custom_endpoints 不进入筛选下拉列表。
function collectProtocolFacets(entries: readonly ProviderEntry[]): ProtocolFacetGroups {
  const corePresent = new Set<string>();
  const sharedPresent = new Set<string>();

  for (const entry of entries) {
    for (const protocol of Object.keys(entry.record.endpoints ?? {})) {
      corePresent.add(protocol);
    }
    for (const protocol of Object.keys(entry.record.shared_endpoints ?? {})) {
      sharedPresent.add(protocol);
    }
  }

  for (const protocol of corePresent) {
    sharedPresent.delete(protocol);
  }

  return {
    core: sortByKnownOrder(corePresent, KNOWN_CORE_PROTOCOLS),
    shared: sortByKnownOrder(sharedPresent, KNOWN_SHARED_PROTOCOLS),
  };
}

// 国家码来自记录本身，只有符合 ISO 3166-1 alpha-2 形状的值才参与筛选与筛选面。
function normalizeCountryCode(value: string | null | undefined): string {
  const normalized = value?.trim().toLowerCase() ?? '';
  return /^[a-z]{2}$/.test(normalized) ? normalized : '';
}

function matchesCountry(entry: ProviderEntry, country: string): boolean {
  if (country === '') {
    return true;
  }

  return normalizeCountryCode(entry.record.origin_country) === country;
}

// 与协议筛选面一致：国家选项来自全部活跃记录，保证筛选过程中的可选项稳定。
function collectCountryFacets(entries: readonly ProviderEntry[]): string[] {
  const countries = new Set<string>();
  for (const entry of entries) {
    const country = normalizeCountryCode(entry.record.origin_country);
    if (country !== '') {
      countries.add(country);
    }
  }

  return [...countries].sort();
}

// 只匹配名称与标识：描述和接入点地址会产生大量难以预期的命中，搜索范围收窄后结果更可控。
function matchesSearch(entry: ProviderEntry, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (needle === '') {
    return true;
  }

  const { record } = entry;
  return [record.name, entry.id].some((value) => value.toLowerCase().includes(needle));
}

// 已置顶项排在前面并保持置顶的先后顺序；未置顶项维持原有顺序。
// 不在当前结果集中的置顶标识（含已归档记录或被筛选排除的记录）会被自然忽略。
export function prioritizePinnedProviders(
  entries: readonly ProviderEntry[],
  pinnedIds: readonly string[]
): ProviderEntry[] {
  if (entries.length <= 1 || pinnedIds.length === 0) {
    return [...entries];
  }

  const pinRank = new Map<string, number>();
  for (const rawId of pinnedIds) {
    const id = rawId.trim();
    if (id !== '' && !pinRank.has(id)) {
      pinRank.set(id, pinRank.size);
    }
  }

  if (pinRank.size === 0) {
    return [...entries];
  }

  const pinned: ProviderEntry[] = [];
  const rest: ProviderEntry[] = [];

  for (const entry of entries) {
    if (pinRank.has(entry.id)) {
      pinned.push(entry);
    } else {
      rest.push(entry);
    }
  }

  if (pinned.length === 0) {
    return rest;
  }

  pinned.sort((left, right) => (pinRank.get(left.id) ?? 0) - (pinRank.get(right.id) ?? 0));
  return [...pinned, ...rest];
}

// 目录查询以内存字典为输入，内部复用 normalizeProviders 的排序，保证结果与构建产物顺序一致。
// 置顶仅作用于筛选后的最终结果顺序，不绕过任何筛选条件，也不改变分类计数与筛选面。
export function buildCatalog(
  providers: ProviderDictionary,
  filters: CatalogFilters,
  pinnedIds: readonly string[] = []
): CatalogResult {
  const allEntries = normalizeProviders(providers);
  const protocolGroups = collectProtocolFacets(allEntries);
  const facets: CatalogFacets = {
    protocols: [...protocolGroups.core, ...protocolGroups.shared],
    protocolGroups,
    countries: collectCountryFacets(allEntries),
  };

  // 形状合法但数据集里不存在的国家码（如过期分享链接）回退为“全部国家”，
  // 避免选择一个界面上无法表示、只能得到空结果的筛选值。
  const requestedCountry = normalizeCountryCode(filters.country);
  const selectedCountry = facets.countries.includes(requestedCountry) ? requestedCountry : '';

  const effectiveFilters: CatalogFilters = {
    search: filters.search,
    type: normalizeTypeFilter(filters.type),
    protocols: normalizeProtocolSelections(filters.protocols),
    country: selectedCountry,
  };

  // 分类计数忽略 type 自身，只跟随搜索、协议、国家等其余条件，切换分类时各选项数量保持稳定参考。
  const matching = allEntries.filter(
    (entry) =>
      matchesSearch(entry, effectiveFilters.search) &&
      matchesProtocols(entry, effectiveFilters.protocols) &&
      matchesCountry(entry, effectiveFilters.country)
  );

  const typeCounts = emptyTypeCounts();
  for (const entry of matching) {
    typeCounts[entry.record.type] += 1;
  }

  const filteredEntries =
    effectiveFilters.type === 'all'
      ? matching
      : matching.filter((entry) => entry.record.type === effectiveFilters.type);

  const entries = prioritizePinnedProviders(filteredEntries, pinnedIds);

  return { filters: effectiveFilters, entries, typeCounts, facets };
}

// URL 参数名刻意保持简短，同时避开常见应用会征用的 `search` 之类通用键。
export const CATALOG_QUERY_PARAMS = {
  search: 'q',
  type: 'type',
  protocol: 'protocol',
  country: 'country',
} as const;

function normalizeTypeFilter(value: string | null | undefined): ProviderTypeFilter {
  const normalized = value?.trim().toLowerCase();
  return PROVIDER_TYPES.find((type) => type === normalized) ?? 'all';
}

// 搜索词保持原样：受控输入直接回写 URL，若在解析时 trim，用户将无法输入词间空格。
export function parseCatalogFilters(params: URLSearchParams): CatalogFilters {
  return {
    search: params.get(CATALOG_QUERY_PARAMS.search) ?? '',
    type: normalizeTypeFilter(params.get(CATALOG_QUERY_PARAMS.type)),
    protocols: normalizeProtocolSelections(params.getAll(CATALOG_QUERY_PARAMS.protocol)),
    country: normalizeCountryCode(params.get(CATALOG_QUERY_PARAMS.country)),
  };
}

// 编码与“是否有筛选”共用同一套归一结果，避免两处默认值判断漂移。
function normalizeCatalogFilters(filters: CatalogFilters): CatalogFilters {
  return {
    search: filters.search.trim() === '' ? '' : filters.search,
    type: normalizeTypeFilter(filters.type),
    protocols: normalizeProtocolSelections(filters.protocols),
    country: normalizeCountryCode(filters.country),
  };
}

// 默认值不写入 URL，分享链接只保留真正生效的条件；协议用重复参数承载多选。
export function serializeCatalogFilters(filters: CatalogFilters): URLSearchParams {
  const normalized = normalizeCatalogFilters(filters);
  const params = new URLSearchParams();

  if (normalized.search !== '') {
    params.set(CATALOG_QUERY_PARAMS.search, normalized.search);
  }

  if (normalized.type !== 'all') {
    params.set(CATALOG_QUERY_PARAMS.type, normalized.type);
  }

  for (const protocol of normalized.protocols) {
    params.append(CATALOG_QUERY_PARAMS.protocol, protocol);
  }

  if (normalized.country !== '') {
    params.set(CATALOG_QUERY_PARAMS.country, normalized.country);
  }

  return params;
}

// 有筛选等价于编码后存在任一参数；复用编码结果，重置按钮状态与分享链接不会分叉。
export function hasActiveCatalogFilters(filters: CatalogFilters): boolean {
  return serializeCatalogFilters(filters).toString() !== '';
}

// 汇总三层接入点的总数量，供卡片展示接入点计数。
export function countProviderEndpoints(record: ProviderRecord): number {
  return (
    Object.keys(record.endpoints ?? {}).length +
    Object.keys(record.shared_endpoints ?? {}).length +
    Object.keys(record.custom_endpoints ?? {}).length
  );
}

// 能力顺序与 Schema 受控枚举保持一致；未知能力值排在后面并按字典序稳定排列。
export function listProviderCapabilities(capabilities: readonly string[] | undefined): string[] {
  const present = new Set<string>();
  for (const capability of capabilities ?? []) {
    const value = capability.trim().toLowerCase();
    if (value !== '') {
      present.add(value);
    }
  }

  return sortByKnownOrder(present, KNOWN_CAPABILITIES);
}

export type EndpointGroupKey = 'endpoints' | 'shared_endpoints' | 'custom_endpoints';

export interface EndpointEntry {
  protocol: string;
  url: string;
}

export interface EndpointGroup {
  key: EndpointGroupKey;
  entries: EndpointEntry[];
}

// 详情页按三层结构展示全部接入点：前两层按 Schema 顺序排列，自定义接入点保持原记录声明顺序。
export function listProviderEndpointGroups(record: ProviderRecord): EndpointGroup[] {
  const groups: EndpointGroup[] = [];

  if (record.endpoints && Object.keys(record.endpoints).length > 0) {
    const entries = Object.entries(record.endpoints)
      .map(([protocol, url]) => ({ protocol, url }))
      .sort((left, right) => compareByKnownOrder(KNOWN_CORE_PROTOCOLS, left.protocol, right.protocol));
    groups.push({ key: 'endpoints', entries });
  }

  if (record.shared_endpoints && Object.keys(record.shared_endpoints).length > 0) {
    const entries = Object.entries(record.shared_endpoints)
      .map(([protocol, url]) => ({ protocol, url }))
      .sort((left, right) => compareByKnownOrder(KNOWN_SHARED_PROTOCOLS, left.protocol, right.protocol));
    groups.push({ key: 'shared_endpoints', entries });
  }

  if (record.custom_endpoints && Object.keys(record.custom_endpoints).length > 0) {
    const entries = Object.entries(record.custom_endpoints).map(([protocol, url]) => ({ protocol, url }));
    groups.push({ key: 'custom_endpoints', entries });
  }

  return groups;
}

export interface QuickLink {
  key: ProviderLinkKey;
  url: string;
}

// 卡片空间有限，只展示最常用的外链；docs 缺失时由 api_reference 顶替其位置。
// api_keys 只在详情页展示，卡片列表不再重复出现。
const QUICK_LINK_PRIORITY = ['official', 'console', 'docs', 'pricing', 'github', 'models', 'billing'] as const;

export const MAX_CARD_QUICK_LINKS = 4;

function usableLink(links: Record<string, string>, key: ProviderLinkKey): string | undefined {
  const url = links[key]?.trim();
  return url === undefined || url === '' ? undefined : url;
}

export function selectQuickLinks(links: Record<string, string>): QuickLink[] {
  const selected: QuickLink[] = [];

  for (const key of QUICK_LINK_PRIORITY) {
    if (key === 'docs') {
      const docs = usableLink(links, 'docs');
      const url = docs ?? usableLink(links, 'api_reference');
      if (url !== undefined) {
        selected.push({ key: docs === undefined ? 'api_reference' : 'docs', url });
      }
    } else {
      const url = usableLink(links, key);
      if (url !== undefined) {
        selected.push({ key, url });
      }
    }

    if (selected.length === MAX_CARD_QUICK_LINKS) {
      break;
    }
  }

  return selected;
}

// Vite 的 BASE_URL 与记录里的图标相对路径格式不同，统一补全两侧斜杠后再拼接。
export function normalizeBasePath(base: string): string {
  const trimmed = base.trim();
  if (trimmed === '') {
    return '/';
  }

  const isAbsoluteUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  const withLeadingSlash = trimmed.startsWith('/') || isAbsoluteUrl ? trimmed : `/${trimmed}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

export function resolveStaticMirrorUrl(base: string, relativePath: string): string {
  const normalizedBase = normalizeBasePath(base);
  const normalizedPath = relativePath.replace(/^\/+/, '').replace(/\/+$/, '');

  return normalizedPath === '' ? normalizedBase : `${normalizedBase}${normalizedPath}`;
}

// 复制给外部工具的地址需要在任何页面直接可用；用站点 origin 补全镜像路径。
// base 支持绝对地址时保持原样，不强行挂到当前站点下。
export function resolveAbsoluteMirrorUrl(origin: string, base: string, relativePath: string): string {
  return new URL(resolveStaticMirrorUrl(base, relativePath), origin).href;
}

export type RegionSuffix = 'cn' | 'global';

export interface RegionPairing {
  // 当前记录自身所在的地区侧。
  variant: RegionSuffix;
  // 对侧站点的活跃记录。
  partner: ProviderEntry;
}

export interface ProviderLink {
  key: string;
  url: string;
}

export interface ModelsEndpointEntry {
  type: string;
  url: string;
  format: string;
}

// 归档记录不在构建产物里，未知 id 与原型链键都返回 undefined。
// 缺少记录的回退由调用方渲染未找到页面。
export function findProvider(providers: ProviderDictionary, id: string | undefined): ProviderEntry | undefined {
  if (id === undefined || id === '' || !Object.hasOwn(providers, id)) {
    return undefined;
  }

  const record = providers[id];
  return record === undefined ? undefined : { id, record };
}

const REGION_SUFFIXES: Record<RegionSuffix, string> = { cn: '_cn', global: '_global' };
const PARTNER_REGION: Record<RegionSuffix, RegionSuffix> = { cn: 'global', global: 'cn' };

function regionSuffixOf(id: string): RegionSuffix | undefined {
  if (id.endsWith(REGION_SUFFIXES.cn)) {
    return 'cn';
  }

  return id.endsWith(REGION_SUFFIXES.global) ? 'global' : undefined;
}

// 只有对侧 id 也存在于活跃字典时才提供互跳。
// 已归档的一方不生成链接。
export function resolveRegionPairing(providers: ProviderDictionary, id: string): RegionPairing | undefined {
  const variant = regionSuffixOf(id);
  if (variant === undefined) {
    return undefined;
  }

  const base = id.slice(0, -REGION_SUFFIXES[variant].length);
  if (base === '') {
    return undefined;
  }

  const partner = findProvider(providers, `${base}${REGION_SUFFIXES[PARTNER_REGION[variant]]}`);

  return partner === undefined ? undefined : { variant, partner };
}

// 占位符遵循 Schema 的小写 snake_case 约定。
// 用函数替换，避免替换值中的 `$&` 等模式被解释。
const ENDPOINT_PLACEHOLDER_PATTERN = /\{([a-z][a-z0-9]*(?:_[a-z0-9]+)*)\}/g;

// 空值与纯空白视为“尚未填写”，保留占位符作为模板提示，符合表单重置时的预期。
export function fillEndpointTemplate(template: string, values: Readonly<Record<string, string>>): string {
  return template.replace(ENDPOINT_PLACEHOLDER_PATTERN, (placeholder, name: string) => {
    const value = values[name]?.trim() ?? '';
    return value === '' ? placeholder : value;
  });
}

function mapValues<T>(entries: Record<string, T>, transform: (value: T) => T): Record<string, T> {
  return Object.fromEntries(Object.entries(entries).map(([key, value]) => [key, transform(value)]));
}

export function fillEndpoints(
  endpoints: Record<string, string> | undefined,
  values: Readonly<Record<string, string>>
): Record<string, string> {
  return mapValues(endpoints ?? {}, (template) => fillEndpointTemplate(template, values));
}

// 返回新的地址对象，原始模板保持不变，界面可以同时展示并复制两者。
export function fillModelsEndpoints(
  modelsEndpoints: Record<string, ModelsEndpoint> | undefined,
  values: Readonly<Record<string, string>>
): Record<string, ModelsEndpoint> {
  return mapValues(modelsEndpoints ?? {}, (endpoint) => ({
    url: fillEndpointTemplate(endpoint.url, values),
    format: endpoint.format,
  }));
}

// 已知键按 Schema 顺序排列。
// Schema 扩展的未知键排在后面，并按名称保持稳定顺序。
function compareByKnownOrder(knownKeys: readonly string[], left: string, right: string): number {
  const leftOrder = knownKeys.indexOf(left);
  const rightOrder = knownKeys.indexOf(right);

  if (leftOrder !== -1 && rightOrder !== -1) {
    return leftOrder - rightOrder;
  }
  if (leftOrder !== -1) {
    return -1;
  }
  if (rightOrder !== -1) {
    return 1;
  }

  return left < right ? -1 : left > right ? 1 : 0;
}

// 详情页展示全部外链，不像卡片快捷外链那样截断。
export function listProviderLinks(links: Record<string, string>): ProviderLink[] {
  return Object.entries(links)
    .filter(([, url]) => url.trim() !== '')
    .map(([key, url]) => ({ key, url: url.trim() }))
    .sort((left, right) => compareByKnownOrder(KNOWN_LINK_KEYS, left.key, right.key));
}

// 未知列表类型的标签由 domainLabel 原样展示。
// 这里只负责稳定排序。
export function listModelsEndpoints(
  modelsEndpoints: Record<string, ModelsEndpoint> | undefined
): ModelsEndpointEntry[] {
  if (modelsEndpoints === undefined) {
    return [];
  }

  return Object.entries(modelsEndpoints)
    .map(([type, endpoint]) => ({ type, url: endpoint.url, format: endpoint.format }))
    .sort((left, right) => compareByKnownOrder(KNOWN_MODELS_ENDPOINT_TYPES, left.type, right.type));
}
