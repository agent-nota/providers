import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TopBar } from '@/components/top-bar';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-dvh">
      <TopBar />

      <main className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-24 text-center">
        <p className="font-mono text-xs tracking-[0.35em] text-neutral-400 dark:text-neutral-500">404</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">{t('notFound.title')}</h1>
        <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">{t('notFound.description')}</p>
        <Link to="/" className={cn(buttonVariants(), 'mt-6')}>
          {t('notFound.backToCatalog')}
        </Link>
      </main>
    </div>
  );
}
