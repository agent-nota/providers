import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { parseArgs } from 'node:util';
import type { ValidateFunction } from 'ajv';

// Ajv 8 以 CommonJS 发布；ESM 脚本通过 createRequire 加载，避免默认导入的互操作差异。
const require = createRequire(import.meta.url);
const Ajv2020 = require('ajv/dist/2020') as new (options?: Record<string, unknown>) => {
  compile(schema: object): ValidateFunction;
};
const addFormats = require('ajv-formats') as (ajv: unknown) => void;

// 只声明构建逻辑直接使用的字段；完整结构由 JSON Schema 校验。
interface Provider {
  $schema?: string;
  id: string;
  name: string;
  type: 'vendor' | 'relay' | 'local' | 'decision';
  capabilities?: string[];
  origin_country?: string;
  icon?: Record<string, string>;
  endpoints?: Record<string, string>;
  shared_endpoints?: Record<string, string>;
  custom_endpoints?: Record<string, string>;
  endpoint_variables?: Record<string, unknown>;
  models_endpoints?: Record<string, { url: string; format: string }>;
  [key: string]: unknown;
}

// 默认以仓库根为输入根；--root 让测试与其他数据集在临时目录中复现同一套检查。
function parseCliArgs(argv: string[]): { checkOnly: boolean; root: string } {
  try {
    const { values } = parseArgs({
      args: argv,
      options: {
        check: { type: 'boolean', default: false },
        root: { type: 'string' },
      },
      strict: true,
      allowPositionals: false,
    });

    if (values.root !== undefined && values.root.trim() === '') {
      throw new Error('--root requires a non-empty directory path');
    }

    return {
      checkOnly: values.check,
      root: values.root ? path.resolve(values.root) : path.resolve(import.meta.dirname, '..'),
    };
  } catch (error) {
    console.error(`invalid arguments: ${(error as Error).message}`);
    process.exit(1);
  }
}

// 地区后缀只在同一厂商同时运营中国站与国际站时成对出现；
// 名称必须带对应地区标记，且配对记录必须存在于活跃或归档目录。
const REGIONAL_SUFFIXES = [
  { suffix: '_cn', label: ' (CN)', partnerSuffix: '_global' },
  { suffix: '_global', label: ' (Global)', partnerSuffix: '_cn' },
] as const;

const { checkOnly, root } = parseCliArgs(process.argv.slice(2));
const providersDir = path.join(root, 'providers');
const deprecatedDir = path.join(root, 'deprecated');
const iconsDir = path.join(root, 'icons');
const schemaPath = path.join(root, 'schema', 'provider.schema.json');
const distDir = path.join(root, 'dist');
const distPath = path.join(distDir, 'providers.json');

const schema = JSON.parse(await readFile(schemaPath, 'utf8')) as object;
// strict 让 schema 拼写或关键字错误在构建时暴露；ajv-formats 提供 uri 校验。
const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const validate = ajv.compile(schema);

const files = (await readdir(providersDir)).filter((file) => file.endsWith('.json')).sort();
const activeIds = new Set(files.map((file) => file.slice(0, -'.json'.length)));

// deprecated/ 只保留已发布标识；归档记录不参与 schema 校验，但活跃记录不能复用其 id。
let archivedIds = new Set<string>();
try {
  const archivedFiles = await readdir(deprecatedDir);
  archivedIds = new Set(
    archivedFiles.filter((file) => file.endsWith('.json')).map((file) => file.slice(0, -'.json'.length))
  );
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
    throw error;
  }
}

const merged: Record<string, unknown> = {};
let failures = 0;

for (const file of files) {
  const fullPath = path.join(providersDir, file);
  const id = file.slice(0, -'.json'.length);

  let data: Provider;
  try {
    data = JSON.parse(await readFile(fullPath, 'utf8')) as Provider;
  } catch (error) {
    console.error(`${file}: invalid JSON: ${(error as Error).message}`);
    failures++;
    continue;
  }

  if (!validate(data)) {
    console.error(`${file}: schema validation failed`);
    for (const error of validate.errors ?? []) {
      const detail =
        error.keyword === 'additionalProperties' && typeof error.params.additionalProperty === 'string'
          ? ` (${error.params.additionalProperty})`
          : error.keyword === 'propertyNames' && typeof error.params.propertyName === 'string'
            ? ` (${error.params.propertyName})`
            : '';
      console.error(`  ${error.instancePath || '/'} ${error.message ?? ''}${detail}`);
    }
    failures++;
    continue;
  }

  // 文件名即标识，保证消费者按 id 查找始终可靠。
  if (data.id !== id) {
    console.error(`${file}: id "${data.id}" does not match the filename`);
    failures++;
    continue;
  }

  if (archivedIds.has(id)) {
    console.error(`${file}: id "${id}" is already archived in deprecated/${file} and cannot be reused`);
    failures++;
  }

  const regionalRule = REGIONAL_SUFFIXES.find(({ suffix }) => id.endsWith(suffix));
  if (regionalRule) {
    if (!data.name.endsWith(regionalRule.label)) {
      console.error(
        `${file}: regional id "${id}" requires name to end with "${regionalRule.label}" (got "${data.name}")`
      );
      failures++;
    }
    const partner = `${id.slice(0, -regionalRule.suffix.length)}${regionalRule.partnerSuffix}`;
    if (!activeIds.has(partner) && !archivedIds.has(partner)) {
      console.error(`${file}: regional id "${id}" is missing paired provider "${partner}"`);
      failures++;
    }
  } else if (/\((cn|global)\)/i.test(data.name)) {
    console.error(`${file}: non-regional id "${id}" must not include "(CN)" or "(Global)" in name "${data.name}"`);
    failures++;
  }

  // 图标路径必须是 icons/ 下的相对路径；规范化后再判断包含关系，阻止 ../ 逃逸。
  for (const [variant, relativePath] of Object.entries(data.icon ?? {})) {
    const iconPath = path.resolve(root, relativePath);
    if (path.isAbsolute(relativePath) || !iconPath.startsWith(iconsDir + path.sep)) {
      console.error(`${file}: icon "${variant}" must stay under icons/: ${relativePath}`);
      failures++;
      continue;
    }
    try {
      const iconStat = await stat(iconPath);
      if (!iconStat.isFile()) {
        console.error(`${file}: icon "${variant}" must point to a file: ${relativePath}`);
        failures++;
      }
    } catch {
      console.error(`${file}: icon "${variant}" not found or unreadable: ${relativePath}`);
      failures++;
    }
  }

  // 占位符先做花括号配对检查，再提取 {name}；只允许单层，嵌套或落单都判错。
  const declaredVariables = new Set(Object.keys(data.endpoint_variables ?? {}));
  const usedVariables = new Set<string>();
  const urls = [
    ...Object.values(data.endpoints ?? {}),
    ...Object.values(data.shared_endpoints ?? {}),
    ...Object.values(data.custom_endpoints ?? {}),
    ...Object.values(data.models_endpoints ?? {}).map((endpoint) => endpoint.url),
  ];

  const validVariableName = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;
  for (const url of urls) {
    let depth = 0;
    let hasMalformedBrace = false;
    for (const ch of url) {
      if (ch === '{') {
        depth++;
        if (depth > 1) {
          hasMalformedBrace = true;
          break;
        }
      } else if (ch === '}') {
        depth--;
        if (depth < 0) {
          hasMalformedBrace = true;
          break;
        }
      }
    }
    if (hasMalformedBrace || depth !== 0) {
      console.error(`${file}: endpoint URL has malformed variable braces: ${url}`);
      failures++;
      continue;
    }

    for (const match of url.matchAll(/\{([^}]*)\}/g)) {
      const name = match[1];
      if (!validVariableName.test(name)) {
        console.error(`${file}: endpoint variable {${name}} has an invalid name`);
        failures++;
        continue;
      }
      usedVariables.add(name);
      if (!declaredVariables.has(name)) {
        console.error(`${file}: endpoint variable {${name}} is not declared in endpoint_variables`);
        failures++;
      }
    }
  }

  // 未声明的占位符是错误；声明但未使用只告警，便于模板演化时保留变量说明。
  for (const name of declaredVariables) {
    if (!usedVariables.has(name)) {
      console.warn(`${file}: endpoint_variables.${name} is declared but unused`);
    }
  }

  // 合并产物剥离逐文件的 $schema；deprecated/ 已在读取阶段排除。
  const { $schema: _schema, ...record } = data;
  merged[id] = record;
}

if (failures > 0) {
  console.error(`\n${failures} problem(s) found`);
  process.exit(1);
}

if (checkOnly) {
  // --check 只校验，不创建或修改 dist；构建与检查共用同一套校验路径。
  console.log(`checked ${files.length} provider file(s)`);
} else {
  await mkdir(distDir, { recursive: true });
  const sorted = Object.fromEntries(
    Object.keys(merged)
      .sort()
      .map((id) => [id, merged[id]])
  );
  await writeFile(distPath, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`built ${files.length} provider(s) -> ${path.relative(root, distPath)}`);
}
