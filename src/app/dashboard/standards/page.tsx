import PageContainer from '@/components/layout/page-container';
import StandardsWorkbench from '@/features/standards/standards-workbench';
import type { Filters, StandardRow } from '@/features/standards/types';
import rawData from '@/data/standards.mock.json';

export const metadata = {
  title: '纤检对照台 · 数据整理'
};

const pick = (value: string | string[] | undefined) =>
  Array.isArray(value) ? (value[0] ?? '') : (value ?? '');

export default async function Page({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const initial: Filters = {
    combo: pick(params.combo),
    stage: pick(params.stage),
    method: pick(params.method),
    status: pick(params.status),
    q: pick(params.q)
  };

  return (
    <PageContainer
      pageTitle='纤检对照台'
      pageDescription='把成分、检测方法与标准号整理成一张能挑条件的对照表'
    >
      <StandardsWorkbench rows={rawData as unknown as StandardRow[]} initial={initial} />
    </PageContainer>
  );
}
