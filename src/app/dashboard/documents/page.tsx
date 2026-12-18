import PageContainer from '@/components/layout/page-container';
import DocumentsBrowser from '@/features/documents/documents-browser';
import { listDocuments } from '@/features/documents/api/data';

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
  const key = '文档管理';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

const pick = (value: string | string[] | undefined) =>
  Array.isArray(value) ? (value[0] ?? '') : (value ?? '');

export default async function Page({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const documents = await listDocuments();

  return (
    <PageContainer pageTitle='文档管理' pageDescription='查看、搜索和下载国家标准原文（OCR 版）'>
      <DocumentsBrowser
        documents={documents}
        initialQuery={pick(params.q)}
        initialDocumentId={pick(params.doc)}
      />
    </PageContainer>
  );
}
