import { cva } from 'class-variance-authority';
import { usePreferences } from '@/components/preferences-provider';
import type { ProviderIcon as ProviderIconData } from '@/lib/catalog';
import { selectIcon } from '@/lib/icon-variants';
import { resolveStaticMirrorUrl } from '@/lib/catalog';

const iconVariants = cva('shrink-0 object-contain', {
  variants: {
    size: {
      sm: 'size-10 rounded-lg',
      lg: 'size-14 rounded-xl',
    },
  },
  defaultVariants: {
    size: 'sm',
  },
});

const fallbackVariants = cva(
  'grid shrink-0 place-items-center bg-neutral-100 font-semibold text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400',
  {
    variants: {
      size: {
        sm: 'size-10 rounded-lg text-sm',
        lg: 'size-14 rounded-xl text-lg',
      },
    },
    defaultVariants: {
      size: 'sm',
    },
  }
);

interface ProviderIconProps {
  icon: ProviderIconData | undefined;
  name: string;
  size?: 'sm' | 'lg';
}

export function ProviderIcon({ icon, name, size = 'sm' }: ProviderIconProps) {
  const { iconMode, resolvedTheme } = usePreferences();
  const selection = selectIcon(icon, iconMode, resolvedTheme);

  if (!selection.path) {
    return (
      <span aria-hidden="true" className={fallbackVariants({ size })}>
        {name.slice(0, 1)}
      </span>
    );
  }

  return (
    <img
      src={resolveStaticMirrorUrl(import.meta.env.BASE_URL, selection.path)}
      alt=""
      decoding="async"
      className={iconVariants({ size })}
    />
  );
}
