import type { ProviderIcon } from './catalog';
import type { IconMode, ResolvedTheme } from './preferences';

export const ICON_VARIANTS = ['color', 'light', 'dark'] as const;
export type IconVariant = (typeof ICON_VARIANTS)[number];

export interface IconVariantResolution {
  variant: IconVariant;
  path: string | undefined;
  // 请求的变体缺失、实际使用了 color 路径时为 true。
  fallback: boolean;
}

// 判定只依据记录里的 icon 字段映射，不读取或校验 SVG 文件本身。
export function resolveIconVariant(icon: ProviderIcon | undefined, variant: IconVariant): IconVariantResolution {
  const requestedPath = icon?.[variant];
  if (requestedPath !== undefined) {
    return { variant, path: requestedPath, fallback: false };
  }

  const colorPath = icon?.color;
  if (colorPath !== undefined) {
    return { variant, path: colorPath, fallback: variant !== 'color' };
  }

  // 连 color 都没有时没有可回退的目标，交由调用方渲染字母占位。
  return { variant, path: undefined, fallback: false };
}

export function resolveIconVariants(icon: ProviderIcon | undefined): IconVariantResolution[] {
  return ICON_VARIANTS.map((variant) => resolveIconVariant(icon, variant));
}

// 下载名带 Provider 前缀，落到同一目录时不会互相覆盖。
// 使用解析后的实际文件名，回退到 color 的变体不会被命名成 light 或 dark。
export function iconDownloadFilename(id: string, path: string): string {
  return `${id}-${path.slice(path.lastIndexOf('/') + 1)}`;
}

export function preferredIconVariant(mode: IconMode, theme: ResolvedTheme): IconVariant {
  return mode === 'color' ? 'color' : theme;
}

export function selectIcon(
  icon: ProviderIcon | undefined,
  mode: IconMode,
  theme: ResolvedTheme
): IconVariantResolution {
  return resolveIconVariant(icon, preferredIconVariant(mode, theme));
}
