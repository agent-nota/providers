import type { ReactNode } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  content?: ReactNode;
}

interface SegmentedControlProps<T extends string> {
  groupLabel: string;
  value: T;
  options: ReadonlyArray<SegmentedOption<T>>;
  onChange: (value: T) => void;
  className?: string;
  itemClassName?: string;
}

// 分段控制器切换的是设置项而不是同页内容面板，因此用 shadcn ToggleGroup 而不是 Tabs，避免无对应 tabpanel 的错误语义。
export function SegmentedControl<T extends string>({
  groupLabel,
  value,
  options,
  onChange,
  className,
  itemClassName,
}: SegmentedControlProps<T>) {
  return (
    <ToggleGroup
      aria-label={groupLabel}
      value={[value]}
      onValueChange={(groupValue) => {
        const [next] = groupValue;
        if (next !== undefined) {
          onChange(next as T);
        }
      }}
      spacing={0}
      className={cn('h-8 rounded-lg border border-input', className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          aria-label={option.label}
          title={option.label}
          className={cn(
            'h-8 min-w-8 gap-1 px-2 text-xs aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary',
            itemClassName
          )}
        >
          {option.content ?? option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
