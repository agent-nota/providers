import { Braces, ExternalLink, FileJson, Languages, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import githubIcon from '@/assets/github-fill.svg';
import { usePreferences } from '@/components/preferences-provider';
import { SegmentedControl, type SegmentedOption } from '@/components/segmented-control';
import { buttonVariants } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { resolveStaticMirrorUrl } from '@/lib/catalog';
import { LANGUAGE_LABELS, SUPPORTED_LANGUAGES, type ThemeSetting } from '@/lib/preferences';

const base = import.meta.env.BASE_URL;
const navLinkClass = buttonVariants({ variant: 'ghost', size: 'sm' });

export function TopBar() {
  const { t } = useTranslation();
  const { language, setLanguage, themeSetting, setThemeSetting } = usePreferences();

  // 语言名统一以各自母语名称展示，切错语言时也能直接辨认。
  const languageOptions = SUPPORTED_LANGUAGES.map((code) => ({
    value: code,
    label: LANGUAGE_LABELS[code],
  }));

  const themeOptions: SegmentedOption<ThemeSetting>[] = [
    { value: 'light', label: t('theme.light'), content: <Sun className="size-3.5" aria-hidden="true" /> },
    { value: 'dark', label: t('theme.dark'), content: <Moon className="size-3.5" aria-hidden="true" /> },
    { value: 'system', label: t('theme.system'), content: <Monitor className="size-3.5" aria-hidden="true" /> },
  ];

  return (
    <header className="sticky top-0 z-20 border-b border-neutral-200/80 bg-neutral-50/85 backdrop-blur dark:border-neutral-800/80 dark:bg-neutral-950/85">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:h-14 sm:flex-nowrap sm:px-6 sm:py-0">
        <Link to="/" aria-label="Agent Nota \ Providers" className="flex items-center gap-2.5">
          <img
            src={resolveStaticMirrorUrl(base, 'icon.svg')}
            alt=""
            width={28}
            height={28}
            className="size-7 rounded-md ring-1 ring-black/10 dark:ring-white/15"
          />
          <span dir="ltr" className="hidden text-sm font-semibold tracking-tight md:inline">
            Agent Nota \ Providers
          </span>
        </Link>

        <nav className="ms-auto flex flex-wrap items-center justify-end gap-1.5">
          <div className="flex items-center gap-1">
            <a
              className={navLinkClass}
              aria-label={t('common.providersJson')}
              title={t('common.providersJson')}
              href={resolveStaticMirrorUrl(base, 'providers.json')}
              target="_blank"
              rel="noreferrer"
            >
              <FileJson className="size-3.5 sm:hidden" aria-hidden="true" />
              <span className="hidden sm:inline">{t('common.providersJson')}</span>
              <ExternalLink className="hidden size-3.5 sm:block" aria-hidden="true" />
            </a>
            <a
              className={navLinkClass}
              aria-label={t('common.schema')}
              title={t('common.schema')}
              href={resolveStaticMirrorUrl(base, 'schema/provider.schema.json')}
              target="_blank"
              rel="noreferrer"
            >
              <Braces className="size-3.5 sm:hidden" aria-hidden="true" />
              <span className="hidden sm:inline">{t('common.schema')}</span>
              <ExternalLink className="hidden size-3.5 sm:block" aria-hidden="true" />
            </a>
            <a
              className={navLinkClass}
              aria-label={t('common.repository')}
              title={t('common.repository')}
              href="https://github.com/agent-nota/providers"
              target="_blank"
              rel="noreferrer"
            >
              {/* 资源用 currentColor 填色，以 img 引用时固定为黑色，深色主题下需要反色。 */}
              <img src={githubIcon} alt="" className="size-3.5 dark:invert" />
              <span className="hidden sm:inline">{t('common.repository')}</span>
              <ExternalLink className="hidden size-3.5 sm:block" aria-hidden="true" />
            </a>
          </div>

          <span className="hidden h-5 w-px bg-neutral-200 sm:block dark:bg-neutral-800" aria-hidden="true" />

          <Select
            items={languageOptions}
            value={language}
            onValueChange={(nextLanguage) => {
              if (nextLanguage !== null) {
                setLanguage(nextLanguage);
              }
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label={t('language.groupLabel')}
              className="h-8 gap-1.5 border-neutral-200 bg-white text-xs dark:border-neutral-800 dark:bg-neutral-900"
            >
              <Languages className="size-3.5 text-neutral-400" aria-hidden="true" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className="w-auto min-w-[var(--anchor-width)]">
              {languageOptions.map((option) => (
                <SelectItem key={option.value} value={option.value} className="text-xs">
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <SegmentedControl
            groupLabel={t('theme.groupLabel')}
            value={themeSetting}
            options={themeOptions}
            onChange={setThemeSetting}
          />
        </nav>
      </div>
    </header>
  );
}
