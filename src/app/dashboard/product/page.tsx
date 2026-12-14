import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import ProductListingPage from '@/features/products/components/product-listing';
import { searchParamsCache } from '@/lib/searchparams';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';
import Link from 'next/link';
import { SearchParams } from 'nuqs/server';
import { productInfoContent } from '@/config/infoconfig';

import { T } from '@/i18n/T';
import { getTranslations } from 'next-intl/server';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { DEFAULT_LOCALE, isLocale } from '@/i18n/config';
import messagesZh from '@/i18n/messages/zh.json';
import messagesEn from '@/i18n/messages/en.json';
import messagesJa from '@/i18n/messages/ja.json';
const I18N_MESSAGES = { zh: messagesZh, en: messagesEn, ja: messagesJa };

export async function generateMetadata(): Promise<Metadata> {
  const raw = (await cookies()).get('NEXT_LOCALE')?.value;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const key = '商品管理';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

type pageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: pageProps) {
  const t = await getTranslations();
  const searchParams = await props.searchParams;
  searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle={t('商品管理')}
      pageDescription={t('维护商品台账（React Query + nuqs 表格示例）。')}
      infoContent={productInfoContent}
      pageHeaderAction={
        <Link href='/dashboard/product/new' className={cn(buttonVariants(), 'text-xs md:text-sm')}>
          <Icons.add className='mr-2 h-4 w-4' /> <T>新增商品</T>
        </Link>
      }
    >
      <ProductListingPage />
    </PageContainer>
  );
}
