import { Suspense } from 'react';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';

import PageContainer from '@/components/layout/page-container';
import { getSession } from '@/lib/auth/session';
import { meetsRole } from '@/lib/auth/constants';
import { DEFAULT_LOCALE, isLocale } from '@/i18n/config';
import messagesZh from '@/i18n/messages/zh.json';
import messagesEn from '@/i18n/messages/en.json';
import messagesJa from '@/i18n/messages/ja.json';
import InstitutionListing from '@/features/institutions/components/institution-listing';
import { InstitutionFormSheetTrigger } from '@/features/institutions/components/institution-form-sheet';
import { InstitutionsTableSkeleton } from '@/features/institutions/components/institutions-table';

const I18N_MESSAGES = { zh: messagesZh, en: messagesEn, ja: messagesJa };

export async function generateMetadata(): Promise<Metadata> {
  const raw = (await cookies()).get('NEXT_LOCALE')?.value;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const key = '检测机构';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function InstitutionsPage() {
  const user = await getSession();
  const canEdit = !!user && meetsRole(user.role, 'admin');

  return (
    <PageContainer
      pageTitle='检测机构'
      pageDescription='维护检测机构档案：名称、联系人、联系电话、地址与启停状态。'
      pageHeaderAction={canEdit ? <InstitutionFormSheetTrigger /> : undefined}
    >
      <Suspense fallback={<InstitutionsTableSkeleton />}>
        <InstitutionListing canEdit={canEdit} />
      </Suspense>
    </PageContainer>
  );
}
