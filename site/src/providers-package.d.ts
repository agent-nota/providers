// 包入口指向构建产物 dist/providers.json。直接导入 JSON 会把枚举字段扩宽为 string，
// 无法表达站点依赖的契约；这里声明稳定形状，并与 catalog 中的领域类型保持单一来源。
declare module '@agent-nota/providers' {
  const providers: import('./lib/catalog').ProviderDictionary;
  export default providers;
}
