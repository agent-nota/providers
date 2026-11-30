import { copyFile, mkdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 静态镜像必须与 npm 包导出一致，因此所有源文件都经包名解析，而不是读仓库相对路径。
// 这样镜像脚本本身也验证了工作空间依赖的导出契约。
function resolvePackageFile(specifier: string): string {
  return fileURLToPath(import.meta.resolve(specifier));
}

const siteRoot = path.resolve(import.meta.dirname, '..');
const publicDir = path.join(siteRoot, 'public');

interface MirrorProviderRecord {
  icon?: Record<string, string>;
}

async function copyInto(publicRelativePath: string, sourcePath: string): Promise<void> {
  const targetPath = path.resolve(publicDir, publicRelativePath);
  if (!targetPath.startsWith(publicDir + path.sep)) {
    throw new Error(`refusing to write outside the public directory: ${publicRelativePath}`);
  }

  await mkdir(path.dirname(targetPath), { recursive: true });
  await copyFile(sourcePath, targetPath);
}

const mergedSource = resolvePackageFile('@agent-nota/providers');
const providers = JSON.parse(await readFile(mergedSource, 'utf8')) as Record<string, MirrorProviderRecord>;

// site/public 根目录还放着提交到仓库的站点自有资源（favicon 与应用图标）；
// 只清理镜像负责的路径，避免构建时删除这些文件。
const generatedPaths = ['providers.json', 'providers', 'schema', 'icons'] as const;
await Promise.all(
  generatedPaths.map((relativePath) => rm(path.join(publicDir, relativePath), { recursive: true, force: true }))
);
await copyInto('providers.json', mergedSource);

// deprecated 不参与构建，包入口里本来就没有归档记录；这里只按活跃 id 复制单条文件。
// 数据集校验禁止未被活跃记录引用的图标，因此按记录收集的路径覆盖包内全部图标导出。
const iconPaths = new Set<string>();
for (const id of Object.keys(providers)) {
  const providerSource = resolvePackageFile(`@agent-nota/providers/providers/${id}.json`);
  await copyInto(path.posix.join('providers', `${id}.json`), providerSource);

  for (const iconPath of Object.values(providers[id]?.icon ?? {})) {
    const normalizedIconPath = path.posix.normalize(iconPath);
    if (!normalizedIconPath.startsWith('icons/')) {
      throw new Error(`icon path must stay under icons/: ${iconPath}`);
    }
    iconPaths.add(normalizedIconPath);
  }
}

for (const iconPath of iconPaths) {
  await copyInto(iconPath, resolvePackageFile(`@agent-nota/providers/${iconPath}`));
}

await copyInto('schema/provider.schema.json', resolvePackageFile('@agent-nota/providers/schema'));

console.log(
  `synced static mirror for ${Object.keys(providers).length} provider(s) -> ${path.relative(siteRoot, publicDir)}`
);
