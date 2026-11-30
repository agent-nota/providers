import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

const repoRoot = path.resolve(import.meta.dirname, '..');
const providersDir = path.join(repoRoot, 'providers');
const iconsDir = path.join(repoRoot, 'icons');

interface ProviderRecord {
  id: string;
  type: 'vendor' | 'relay' | 'local' | 'decision';
  origin_country?: string;
  icon?: Record<string, string>;
  endpoints: Record<string, string>;
}

function isAscii(value: string): boolean {
  return [...value].every((char) => char.charCodeAt(0) <= 0x7f);
}

// JSON 里的 \uXXXX 转义本身是 ASCII 字节，但解析后是非 ASCII 值；
// 因此按解析后的结构检查字符串，而不是只扫描原始文件。
function assertAsciiStrings(value: unknown, location: string): void {
  if (typeof value === 'string') {
    assert.ok(isAscii(value), `${location} should use ASCII/English values`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertAsciiStrings(item, `${location}[${index}]`));
    return;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      assert.ok(isAscii(key), `${location}.${key} key should use ASCII`);
      assertAsciiStrings(item, `${location}.${key}`);
    }
  }
}

// 只断言跨记录的数据集不变量；规范清单在 Issue #1 维护，
// 新增或删除 Provider 时需要人工对照，这里刻意不写死 86 个 id。
test('active provider records keep dataset invariants without pinning the provider list', async () => {
  const entries = (await readdir(providersDir)).sort();
  assert.deepEqual(
    entries.filter((entry) => !entry.endsWith('.json')),
    [],
    'providers/ must only contain JSON files'
  );

  const referencedIcons = new Set<string>();

  for (const file of entries) {
    const raw = await readFile(path.join(providersDir, file), 'utf8');
    const record = JSON.parse(raw) as ProviderRecord;
    assertAsciiStrings(record, file);

    assert.equal(record.id, file.slice(0, -'.json'.length), `${file} id must match filename`);
    if (record.origin_country !== undefined) {
      assert.match(
        record.origin_country,
        /^[a-z]{2}$/,
        `${record.id} origin_country must be an ISO 3166-1 alpha-2 code`
      );
    }
    assert.ok(record.icon?.color, `${record.id} should define icon.color`);

    for (const iconPath of Object.values(record.icon ?? {})) {
      const normalizedIconPath = path.posix.normalize(iconPath);
      assert.ok(normalizedIconPath.startsWith('icons/'), `${record.id} icon path must live under icons/: ${iconPath}`);
      referencedIcons.add(normalizedIconPath);
    }

    if (record.type === 'decision') {
      assert.ok(record.endpoints.system_one, `${record.id} decision provider should define endpoints.system_one`);
    }
  }

  const iconFiles: string[] = [];
  const iconEntries = (await readdir(iconsDir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of iconEntries) {
    assert.ok(entry.isDirectory(), `icons/${entry.name} must be a directory`);
    for (const file of (await readdir(path.join(iconsDir, entry.name))).sort()) {
      iconFiles.push(`icons/${entry.name}/${file}`);
    }
  }

  assert.deepEqual(
    iconFiles.filter((file) => !referencedIcons.has(file)),
    [],
    'icons/ must not contain unreferenced icon assets'
  );
});
