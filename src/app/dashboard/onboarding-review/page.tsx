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
import {
  OnboardingReview,
  OnboardingReviewSkeleton
} from '@/features/testing-services/components/onboarding-review';

const I18N_MESSAGES = { zh: messagesZh, en: messagesEn, ja: messagesJa };

export async function generateMetadata(): Promise<Metadata> {
  const raw = (await cookies()).get('NEXT_LOCALE')?.value;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const key = '入驻申请审核';
  return { title: (I18N_MESSAGES[locale] as Record<string, string>)[key] ?? key };
}

export default async function OnboardingReviewPage() {
  const user = await getSession();
  const canReview = !!user && meetsRole(user.role, 'superadmin');

  return (
    <PageContainer
      pageTitle='入驻申请审核'
      pageDescription='审核第三方检测机构的入驻申请，通过后自动上线至检测服务广场。'
      access={canReview}
    >
      {canReview && (
        <Suspense fallback={<OnboardingReviewSkeleton />}>
          <OnboardingReview />
        </Suspense>
      )}
    </PageContainer>
  );
}
