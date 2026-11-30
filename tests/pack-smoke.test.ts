import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const repoRoot = path.resolve(import.meta.dirname, '..');

// 在临时 consumer 中按 npm 包入口导入，验证发布形态而不是仓库内路径。
const consumerVerifyScript = `
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import allProviders from '@agent-nota/providers' with { type: 'json' }
import schema from '@agent-nota/providers/schema' with { type: 'json' }

assert.equal(typeof allProviders, 'object')
assert.ok(allProviders !== null)
const ids = Object.keys(allProviders)
const expectedCount = Number(process.env.EXPECTED_PROVIDER_COUNT)
assert.equal(ids.length, expectedCount)
assert.deepEqual(ids, [...ids].sort())

for (const id of ids) {
  const record = allProviders[id]
  assert.equal(record.id, id)
  assert.equal('$schema' in record, false)
  assert.ok(Array.isArray(record.capabilities) && record.capabilities.length > 0)
  assert.ok(record.links?.official)
  const endpointCount =
    Object.keys(record.endpoints ?? {}).length +
    Object.keys(record.shared_endpoints ?? {}).length +
    Object.keys(record.custom_endpoints ?? {}).length
  assert.ok(endpointCount > 0)
}

const firstId = ids[0]
const firstProvider = await import(
  \`@agent-nota/providers/providers/\${firstId}.json\`,
  { with: { type: 'json' } },
).then((module) => module.default)
assert.equal(firstProvider.id, firstId)
assert.equal(firstProvider.type, allProviders[firstId].type)

assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema')
assert.equal(schema.title, 'Provider')

// 验证图标子路径导出；SVG 额外检查内容，其他格式只要求文件非空。
const iconProviderId = ids.find((id) => allProviders[id].icon?.color)
assert.ok(iconProviderId, 'dataset should include at least one icon')
const iconPath = allProviders[iconProviderId].icon.color
const iconUrl = import.meta.resolve(\`@agent-nota/providers/\${iconPath}\`)
const iconContent = await readFile(fileURLToPath(iconUrl))
assert.ok(iconContent.length > 0)
if (iconPath.endsWith('.svg')) {
  assert.match(iconContent.toString('utf8'), /<svg[\\s>]/i)
}
`;

test('packed tarball resolves full data, single provider JSON, schema, and icon exports', async () => {
  const workDir = await mkdtemp(path.join(os.tmpdir(), 'providers-pack-smoke-'));
  try {
    const packDir = path.join(workDir, 'pack');
    const consumerDir = path.join(workDir, 'consumer');
    const installedPackageDir = path.join(consumerDir, 'node_modules', '@agent-nota', 'providers');

    await mkdir(packDir, { recursive: true });
    await mkdir(installedPackageDir, { recursive: true });

    // pnpm pack 会触发 prepack 构建 dist；随后把 tarball 解包到临时 consumer。
    await execFileAsync('pnpm', ['pack', '--pack-destination', packDir], { cwd: repoRoot });

    const tarballs = (await readdir(packDir)).filter((entry) => entry.endsWith('.tgz'));
    assert.equal(tarballs.length, 1, `expected 1 packed tarball, found ${tarballs.length}`);
    const tarballPath = path.join(packDir, tarballs[0]);

    await execFileAsync('tar', ['-xzf', tarballPath, '-C', installedPackageDir, '--strip-components=1']);

    await writeFile(
      path.join(consumerDir, 'package.json'),
      `${JSON.stringify({ name: 'pack-smoke-consumer', private: true, type: 'module' }, null, 2)}\n`
    );
    const verifyScriptPath = path.join(consumerDir, 'verify.mjs');
    await writeFile(verifyScriptPath, consumerVerifyScript);

    const providerFiles = (await readdir(path.join(repoRoot, 'providers'))).filter((entry) => entry.endsWith('.json'));

    await execFileAsync(process.execPath, [verifyScriptPath], {
      cwd: consumerDir,
      env: {
        ...process.env,
        EXPECTED_PROVIDER_COUNT: String(providerFiles.length),
      },
    });
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
});
