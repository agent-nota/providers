import type { ProviderRecord } from './catalog';

// 单条记录文件以 $schema 声明开头；合并入口会剥离该字段，详情页展示与复制时重新放回首部。
export const PROVIDER_SCHEMA_PATH = '../schema/provider.schema.json';

// 与 providers/<id>.json 镜像文件保持相同的两空格缩进与末尾换行，复制结果可直接落盘比对。
export function serializeProviderRecord(record: ProviderRecord): string {
  return `${JSON.stringify({ $schema: PROVIDER_SCHEMA_PATH, ...record }, null, 2)}\n`;
}

export function buildEsmImportSnippet(id: string): string {
  return `import provider from '@agent-nota/providers/providers/${id}.json' with { type: 'json' };`;
}

export function buildStaticFetchSnippet(url: string): string {
  return [`const response = await fetch('${url}');`, 'const provider = await response.json();'].join('\n');
}
