import PageContainer from '@/components/layout/page-container';
import RoleBanner from '@/features/auth/components/role-banner';
import StandardsWorkbench from '@/features/standards/standards-workbench';
import type { StandardRow, View } from '@/features/standards/types';
import rawData from '@/data/standards.mock.json';

export const metadata = {
  title: '纤检对照台'
};

const pick = (value: string | string[] | undefined) =>
  Array.isArray(value) ? (value[0] ?? '') : (value ?? '');

const VIEW_VALUES: View[] = ['fiber', 'standard', 'all'];

export default async function Page({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawView = pick(params.view) as View;
  const initial = {
    view: VIEW_VALUES.includes(rawView) ? rawView : ('fiber' as View),
    combo: pick(params.combo)
  };

  return (
    <PageContainer pageTitle='纤检对照台'>
      <RoleBanner />
      <StandardsWorkbench rows={rawData as unknown as StandardRow[]} initial={initial} />
    </PageContainer>
  );
}
