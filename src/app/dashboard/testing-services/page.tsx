import { Suspense } from 'react';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';

import PageContainer from '@/components/layout/page-container';
import { HydrationBoundary, dehydrate, noop } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { DEFAULT_LOCALE, isLocale } from '@/i18n/config';
import messagesZh from '@/i18n/messages/zh.json';
import messagesEn from '@/i18n/messages/en.json';
import messagesJa from '@/i18n/messages/ja.json';
import { getInstitutions } from '@/features/institutions/api/data';
import { institutionQueries } from '@/features/institutions/api/queries';
import {
  ServiceMarketplace,
  ServiceMarketplaceSkeleton
} from '@/features/testing-services/components/service-marketplace';

const I18N_MESSAGES = { zh: messagesZh, en: messagesEn, ja: messagesJa };

export async function generateMetadata(): Promise<Metadata> {
  const raw = (await cookies()).get('NEXT_LOCALE')?.value;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const key = '检测服务广场';
  return { title: (I18N_MESSAGES[locale] as Record<string, string>)[key] ?? key };
}

export default function TestingServicesPage() {
  const queryClient = getQueryClient();
  void queryClient
    .query({ ...institutionQueries.list(), queryFn: () => getInstitutions() })
    .catch(noop);

  return (
    <PageContainer>
      <Suspense fallback={<ServiceMarketplaceSkeleton />}>
        <HydrationBoundary state={dehydrate(queryClient)}>
          <ServiceMarketplace />
        </HydrationBoundary>
      </Suspense>
    </PageContainer>
  );
}
