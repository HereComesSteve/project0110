import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import IconsViewPage from '@/features/elements/components/icons-view-page';
import { T } from '@/i18n/T';
import { cookies } from 'next/headers';
import Link from 'next/link';
import type { Metadata } from 'next';
import { DEFAULT_LOCALE, isLocale } from '@/i18n/config';
import messagesZh from '@/i18n/messages/zh.json';
import messagesEn from '@/i18n/messages/en.json';
import messagesJa from '@/i18n/messages/ja.json';

const I18N_MESSAGES = { zh: messagesZh, en: messagesEn, ja: messagesJa };
const TABLER_ICONS_URL = 'https://tabler.io/icons';

export async function generateMetadata(): Promise<Metadata> {
  const raw = (await cookies()).get('NEXT_LOCALE')?.value;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const key = '图标';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function Page() {
  return (
    <PageContainer
      pageTitle='图标'
      pageHeaderAction={
        <Link
          href={TABLER_ICONS_URL}
          target='_blank'
          rel='noopener noreferrer'
          className={buttonVariants({ variant: 'outline' })}
        >
          <Icons.externalLink className='mr-2 h-4 w-4' />
          <span className='hidden sm:inline'>
            <T>浏览</T>
          </span>{' '}
          <T>Tabler 图标</T>
        </Link>
      }
    >
      <IconsViewPage />
    </PageContainer>
  );
}
