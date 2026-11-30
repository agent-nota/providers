import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { access, copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const repoRoot = path.resolve(import.meta.dirname, '..');
const buildScriptPath = path.join(repoRoot, 'scripts', 'build.ts');
const repoSchemaPath = path.join(repoRoot, 'schema', 'provider.schema.json');
const sampleSvg = '<svg xmlns="http://www.w3.org/2000/svg"/>';

interface CliResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

async function runBuildCli(args: string[]): Promise<CliResult> {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, [buildScriptPath, ...args], {
      cwd: repoRoot,
    });
    return { exitCode: 0, stdout, stderr };
  } catch (error) {
    const execError = error as NodeJS.ErrnoException & {
      code?: number | string;
      stdout?: string;
      stderr?: string;
    };
    return {
      exitCode: typeof execError.code === 'number' ? execError.code : 1,
      stdout: execError.stdout ?? '',
      stderr: execError.stderr ?? '',
    };
  }
}

interface FixtureOptions {
  providers: Record<string, unknown>;
  icons?: Record<string, string>;
  deprecated?: Record<string, unknown>;
  schema?: object;
}

async function writeJsonFiles(dir: string, entries: Record<string, unknown>): Promise<void> {
  await mkdir(dir, { recursive: true });
  for (const [filename, content] of Object.entries(entries)) {
    await writeFile(path.join(dir, filename), `${JSON.stringify(content, null, 2)}\n`);
  }
}

// 每个用例在独立临时根上运行，避免测试修改真实数据集；
// 自定义 schema 时也写入该根，用来验证 --root 不会回退到仓库根。
async function withFixtureRoot(options: FixtureOptions, fn: (rootDir: string) => Promise<void>): Promise<void> {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), 'providers-cli-test-'));
  try {
    await mkdir(path.join(rootDir, 'schema'), { recursive: true });

    if (options.schema) {
      await writeJsonFiles(path.join(rootDir, 'schema'), {
        'provider.schema.json': options.schema,
      });
    } else {
      await copyFile(repoSchemaPath, path.join(rootDir, 'schema', 'provider.schema.json'));
    }

    await writeJsonFiles(path.join(rootDir, 'providers'), options.providers);

    for (const [relativePath, content] of Object.entries(options.icons ?? {})) {
      const targetPath = path.join(rootDir, relativePath);
      await mkdir(path.dirname(targetPath), { recursive: true });
      await writeFile(targetPath, content);
    }

    if (options.deprecated) {
      await writeJsonFiles(path.join(rootDir, 'deprecated'), options.deprecated);
    }

    await fn(rootDir);
  } finally {
    await rm(rootDir, { recursive: true, force: true });
  }
}

function makeProvider(id: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    $schema: '../schema/provider.schema.json',
    id,
    name: `Provider ${id}`,
    type: 'vendor',
    icon: {
      color: `icons/${id}/color.svg`,
    },
    links: {
      official: `https://${id}.example.com`,
    },
    endpoints: {
      openai_chat_completions: `https://api.${id}.example.com/v1`,
    },
    ...overrides,
  };
}

test('checks a valid fixture root via --root and reports the checked provider count', async () => {
  await withFixtureRoot(
    {
      providers: {
        'acme.json': makeProvider('acme'),
      },
      icons: {
        'icons/acme/color.svg': sampleSvg,
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.equal(result.exitCode, 0, result.stderr);
      assert.match(result.stdout, /checked 1 provider file\(s\)/);
      assert.equal(result.stderr, '');
      await assert.rejects(() => access(path.join(rootDir, 'dist')));
    }
  );
});

test('fails with locatable stderr when a provider contains an unknown field', async () => {
  await withFixtureRoot(
    {
      providers: {
        'acme.json': makeProvider('acme', { extra_field: true }),
      },
      icons: {
        'icons/acme/color.svg': sampleSvg,
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.notEqual(result.exitCode, 0);
      assert.match(result.stderr, /acme\.json/);
      assert.match(result.stderr, /additional properties/i);
      assert.match(result.stderr, /extra_field/);
    }
  );
});

test('reads the schema from the --root directory rather than the repository root', async () => {
  const baseSchema = JSON.parse(await readFile(repoSchemaPath, 'utf8')) as {
    required: string[];
  };
  const stricterSchema = {
    ...baseSchema,
    required: [...baseSchema.required, 'description'],
  };

  await withFixtureRoot(
    {
      schema: stricterSchema,
      providers: {
        'acme.json': makeProvider('acme'),
      },
      icons: {
        'icons/acme/color.svg': sampleSvg,
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.notEqual(result.exitCode, 0);
      assert.match(result.stderr, /acme\.json/);
      assert.match(result.stderr, /description/);
    }
  );
});

test('fails with locatable stderr when a provider field has the wrong type', async () => {
  await withFixtureRoot(
    {
      providers: {
        'acme.json': makeProvider('acme', { origin_country: ['cn'] }),
      },
      icons: {
        'icons/acme/color.svg': sampleSvg,
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.notEqual(result.exitCode, 0);
      assert.match(result.stderr, /acme\.json/);
      assert.match(result.stderr, /\/origin_country/);
      assert.match(result.stderr, /string/i);
    }
  );
});

test('fails with locatable stderr when filename does not match provider id', async () => {
  await withFixtureRoot(
    {
      providers: {
        'beta.json': makeProvider('alpha'),
      },
      icons: {
        'icons/alpha/color.svg': sampleSvg,
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.notEqual(result.exitCode, 0);
      assert.match(result.stderr, /beta\.json/);
      assert.match(result.stderr, /alpha/);
      assert.match(result.stderr, /filename/i);
    }
  );
});

test('fails with locatable stderr when an icon variant path does not exist', async () => {
  await withFixtureRoot(
    {
      providers: {
        'acme.json': makeProvider('acme', {
          icon: {
            color: 'icons/acme/missing.svg',
          },
        }),
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.notEqual(result.exitCode, 0);
      assert.match(result.stderr, /acme\.json/);
      assert.match(result.stderr, /color/);
      assert.match(result.stderr, /icons\/acme\/missing\.svg/);
    }
  );
});

test('rejects an icon path that escapes icons/ even when it resolves inside the root', async () => {
  await withFixtureRoot(
    {
      providers: {
        'acme.json': makeProvider('acme', {
          icon: {
            color: 'icons/../outside.svg',
          },
        }),
      },
      icons: {
        'outside.svg': sampleSvg,
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.notEqual(result.exitCode, 0);
      assert.match(result.stderr, /acme\.json/);
      assert.match(result.stderr, /must stay under icons\//);
    }
  );
});

test('fails with locatable stderr when an endpoint uses an undeclared endpoint variable', async () => {
  await withFixtureRoot(
    {
      providers: {
        'acme.json': makeProvider('acme', {
          endpoints: {
            openai_chat_completions: 'https://{region}.acme.example.com/v1',
          },
        }),
      },
      icons: {
        'icons/acme/color.svg': sampleSvg,
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.notEqual(result.exitCode, 0);
      assert.match(result.stderr, /acme\.json/);
      assert.match(result.stderr, /\{region\}/);
    }
  );
});

test('warns on stderr and still exits 0 when a declared endpoint variable is unused', async () => {
  await withFixtureRoot(
    {
      providers: {
        'acme.json': makeProvider('acme', {
          endpoint_variables: {
            region: {
              description: 'Cloud region identifier',
              example: 'us-east-1',
            },
          },
        }),
      },
      icons: {
        'icons/acme/color.svg': sampleSvg,
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.equal(result.exitCode, 0, result.stderr);
      assert.match(result.stderr, /acme\.json/);
      assert.match(result.stderr, /region/);
      assert.match(result.stderr, /unused/i);
    }
  );
});

test('builds dist/providers.json keyed by id, sorted by key, without $schema, and excluding deprecated providers', async () => {
  await withFixtureRoot(
    {
      providers: {
        'zeta.json': makeProvider('zeta'),
        'alpha.json': makeProvider('alpha'),
      },
      icons: {
        'icons/zeta/color.svg': sampleSvg,
        'icons/alpha/color.svg': sampleSvg,
      },
      deprecated: {
        'legacy.json': {
          id: 'legacy',
          note: 'archived provider should neither fail validation nor appear in dist',
        },
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--root', rootDir]);

      assert.equal(result.exitCode, 0, result.stderr);

      const built = JSON.parse(await readFile(path.join(rootDir, 'dist', 'providers.json'), 'utf8')) as Record<
        string,
        Record<string, unknown>
      >;

      assert.deepEqual(Object.keys(built), ['alpha', 'zeta']);
      assert.equal('$schema' in built.alpha, false);
      assert.equal('$schema' in built.zeta, false);
      assert.equal('legacy' in built, false);
      assert.equal(built.alpha.id, 'alpha');
      assert.equal(built.alpha.name, 'Provider alpha');
      assert.equal(built.zeta.id, 'zeta');
    }
  );
});

async function checkProviderRecord(id: string, overrides: Record<string, unknown>): Promise<CliResult> {
  let result!: CliResult;
  await withFixtureRoot(
    {
      providers: {
        [`${id}.json`]: makeProvider(id, overrides),
      },
      icons: {
        [`icons/${id}/color.svg`]: sampleSvg,
      },
    },
    async (rootDir) => {
      result = await runBuildCli(['--check', '--root', rootDir]);
    }
  );
  return result;
}

test('accepts embedding, rerank, generative_media, and comfyui_prompt protocol keys while still rejecting unknown protocol keys', async () => {
  const validCases: Array<{ id: string; overrides: Record<string, unknown> }> = [
    {
      id: 'embedder',
      overrides: {
        endpoints: {
          openai_embeddings: 'https://api.embedder.example.com/v1',
          cohere_rerank: 'https://api.embedder.example.com/v1',
          voyage_rerank: 'https://api.embedder.example.com/v1',
        },
      },
    },
    {
      id: 'media',
      overrides: {
        endpoints: {
          generative_media: 'https://api.media.example.com/v1',
        },
      },
    },
    {
      id: 'workflow',
      overrides: {
        type: 'local',
        endpoints: {
          comfyui_prompt: 'http://localhost:8188',
        },
      },
    },
  ];

  for (const { id, overrides } of validCases) {
    const validResult = await checkProviderRecord(id, overrides);

    assert.equal(validResult.exitCode, 0, validResult.stderr);
    assert.match(validResult.stdout, /checked 1 provider file\(s\)/);
  }

  const invalidResult = await checkProviderRecord('embedder', {
    endpoints: {
      unknown_protocol: 'https://api.embedder.example.com/v1',
    },
  });

  assert.notEqual(invalidResult.exitCode, 0);
  assert.match(invalidResult.stderr, /embedder\.json/);
  assert.match(invalidResult.stderr, /unknown_protocol/);
});

test('accepts endpoints.system_one on decision, relay, and local providers', async () => {
  const validCases: Array<{ id: string; overrides: Record<string, unknown> }> = [
    {
      id: 'decider',
      overrides: {
        type: 'decision',
        endpoints: {
          system_one: 'https://api.decider.example.com/v1',
        },
      },
    },
    {
      id: 'router',
      overrides: {
        type: 'relay',
        endpoints: {
          openai_chat_completions: 'https://api.router.example.com/v1',
          system_one: 'https://api.router.example.com/v1',
        },
      },
    },
    {
      id: 'local_runner',
      overrides: {
        type: 'local',
        endpoints: {
          openai_chat_completions: 'http://localhost:8000/v1',
          system_one: 'http://localhost:8000/v1',
        },
      },
    },
  ];

  for (const { id, overrides } of validCases) {
    const result = await checkProviderRecord(id, overrides);

    assert.equal(result.exitCode, 0, result.stderr);
    assert.match(result.stdout, /checked 1 provider file\(s\)/);
  }
});

test('enforces regional id suffix, display name, and partner pairing rules', async () => {
  const mismatchCases: Array<Pick<FixtureOptions, 'providers' | 'icons'> & { expectedStderr: RegExp[] }> = [
    {
      providers: {
        'acme_cn.json': makeProvider('acme_cn', { name: 'Acme' }),
        'acme_global.json': makeProvider('acme_global', { name: 'Acme (Global)' }),
      },
      icons: {
        'icons/acme_cn/color.svg': sampleSvg,
        'icons/acme_global/color.svg': sampleSvg,
      },
      expectedStderr: [/acme_cn\.json/, /\(CN\)/],
    },
    {
      providers: {
        'acme_cn.json': makeProvider('acme_cn', { name: 'Acme (CN)' }),
        'acme_global.json': makeProvider('acme_global', { name: 'Acme International' }),
      },
      icons: {
        'icons/acme_cn/color.svg': sampleSvg,
        'icons/acme_global/color.svg': sampleSvg,
      },
      expectedStderr: [/acme_global\.json/, /\(Global\)/],
    },
    {
      providers: {
        'acme.json': makeProvider('acme', { name: 'Acme (CN)' }),
      },
      icons: {
        'icons/acme/color.svg': sampleSvg,
      },
      expectedStderr: [/acme\.json/, /\(CN\)/],
    },
    {
      providers: {
        'acme_cn.json': makeProvider('acme_cn', { name: 'Acme (CN)' }),
      },
      icons: {
        'icons/acme_cn/color.svg': sampleSvg,
      },
      expectedStderr: [/acme_cn\.json/, /acme_global/],
    },
  ];

  for (const { providers, icons, expectedStderr } of mismatchCases) {
    await withFixtureRoot({ providers, icons }, async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.notEqual(result.exitCode, 0);
      for (const pattern of expectedStderr) {
        assert.match(result.stderr, pattern);
      }
    });
  }

  await withFixtureRoot(
    {
      providers: {
        'acme_cn.json': makeProvider('acme_cn', { name: 'Acme (CN)' }),
      },
      icons: {
        'icons/acme_cn/color.svg': sampleSvg,
      },
      deprecated: {
        'acme_global.json': { id: 'acme_global' },
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.equal(result.exitCode, 0, result.stderr);
      assert.match(result.stdout, /checked 1 provider file\(s\)/);
    }
  );
});

test('fails with locatable stderr when an active provider reuses an archived deprecated id', async () => {
  await withFixtureRoot(
    {
      providers: {
        'legacy.json': makeProvider('legacy'),
      },
      icons: {
        'icons/legacy/color.svg': sampleSvg,
      },
      deprecated: {
        'legacy.json': {
          id: 'legacy',
          note: 'archived provider id must never be reused',
        },
      },
    },
    async (rootDir) => {
      const result = await runBuildCli(['--check', '--root', rootDir]);

      assert.notEqual(result.exitCode, 0);
      assert.match(result.stderr, /legacy\.json/);
      assert.match(result.stderr, /deprecated/i);
    }
  );
});

test('fails with locatable stderr when an endpoint URL has malformed or invalid variable placeholders', async () => {
  const invalidUrls = [
    'https://{Region}.acme.example.com/v1',
    'https://{}.acme.example.com/v1',
    'https://{region_}.acme.example.com/v1',
    'https://{region.acme.example.com/v1',
  ];

  for (const url of invalidUrls) {
    const result = await checkProviderRecord('acme', {
      endpoints: {
        openai_chat_completions: url,
      },
    });

    assert.notEqual(result.exitCode, 0, `expected failure for ${url}`);
    assert.match(result.stderr, /acme\.json/);
  }
});

test('passes --check on the real repository dataset with zero warnings', async () => {
  const result = await runBuildCli(['--check']);

  assert.equal(result.exitCode, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /checked [1-9]\d* provider file\(s\)/);
});
