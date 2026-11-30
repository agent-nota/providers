import { describe, expect, it } from 'vitest';
import { iconDownloadFilename, resolveIconVariant, resolveIconVariants, selectIcon } from './icon-variants';

const completeIcon = {
  color: 'icons/demo/color.svg',
  light: 'icons/demo/light.svg',
  dark: 'icons/demo/dark.svg',
};

describe('resolveIconVariants', () => {
  it('resolves every declared variant to its own path without fallback', () => {
    expect(resolveIconVariants(completeIcon)).toEqual([
      { variant: 'color', path: 'icons/demo/color.svg', fallback: false },
      { variant: 'light', path: 'icons/demo/light.svg', fallback: false },
      { variant: 'dark', path: 'icons/demo/dark.svg', fallback: false },
    ]);
  });

  it('reports no path and no fallback when the icon field is absent', () => {
    expect(resolveIconVariants(undefined)).toEqual([
      { variant: 'color', path: undefined, fallback: false },
      { variant: 'light', path: undefined, fallback: false },
      { variant: 'dark', path: undefined, fallback: false },
    ]);
  });

  it('reports no path and no fallback when color is absent', () => {
    expect(resolveIconVariants({ light: 'icons/demo/light.svg' })).toEqual([
      { variant: 'color', path: undefined, fallback: false },
      { variant: 'light', path: 'icons/demo/light.svg', fallback: false },
      { variant: 'dark', path: undefined, fallback: false },
    ]);
  });
});

describe('resolveIconVariant', () => {
  it('falls the missing mono variants back to color and marks the fallback', () => {
    const icon = { color: 'icons/demo/color.svg' };

    expect(resolveIconVariant(icon, 'light')).toEqual({
      variant: 'light',
      path: 'icons/demo/color.svg',
      fallback: true,
    });
    expect(resolveIconVariant(icon, 'dark')).toEqual({
      variant: 'dark',
      path: 'icons/demo/color.svg',
      fallback: true,
    });
    expect(resolveIconVariant(icon, 'color')).toEqual({
      variant: 'color',
      path: 'icons/demo/color.svg',
      fallback: false,
    });
  });

  it('falls back only the missing mono variant when the other is declared', () => {
    const icon = { color: 'icons/demo/color.svg', light: 'icons/demo/light.svg' };

    expect(resolveIconVariant(icon, 'light')).toEqual({
      variant: 'light',
      path: 'icons/demo/light.svg',
      fallback: false,
    });
    expect(resolveIconVariant(icon, 'dark')).toEqual({
      variant: 'dark',
      path: 'icons/demo/color.svg',
      fallback: true,
    });
  });
});

describe('iconDownloadFilename', () => {
  // 回退变体下载的是 color 文件；用实际文件名而非请求的变体名，避免把 color 文件标成 light 或 dark。
  it('prefixes the resolved asset filename with the provider id', () => {
    expect(iconDownloadFilename('deepseek', 'icons/deepseek/color.svg')).toBe('deepseek-color.svg');
    expect(iconDownloadFilename('deepseek', 'icons/deepseek/dark.svg')).toBe('deepseek-dark.svg');
  });

  it('keeps a bare filename usable when the path has no directory', () => {
    expect(iconDownloadFilename('demo', 'color.svg')).toBe('demo-color.svg');
  });
});

describe('selectIcon', () => {
  it('keeps color icons in color mode regardless of the resolved theme', () => {
    expect(selectIcon(completeIcon, 'color', 'light')).toEqual({
      variant: 'color',
      path: 'icons/demo/color.svg',
      fallback: false,
    });
    expect(selectIcon(completeIcon, 'color', 'dark')).toEqual({
      variant: 'color',
      path: 'icons/demo/color.svg',
      fallback: false,
    });
  });

  it('selects the theme-adaptive mono variant per resolved theme', () => {
    expect(selectIcon(completeIcon, 'adaptive', 'light')).toEqual({
      variant: 'light',
      path: 'icons/demo/light.svg',
      fallback: false,
    });
    expect(selectIcon(completeIcon, 'adaptive', 'dark')).toEqual({
      variant: 'dark',
      path: 'icons/demo/dark.svg',
      fallback: false,
    });
  });

  it('falls the adaptive selection back to color when the theme variant is missing', () => {
    expect(selectIcon({ color: 'icons/demo/color.svg' }, 'adaptive', 'dark')).toEqual({
      variant: 'dark',
      path: 'icons/demo/color.svg',
      fallback: true,
    });
  });
});
