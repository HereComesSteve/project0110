'use client';

import { useSuspenseQuery } from '@tanstack/react-query';

import { DataTable } from '@/components/data-table/data-table';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';
import { useDataTable } from '@/hooks/use-data-table';
import { institutionQueries } from '../../api/queries';
import { useInstitutionColumns } from './columns';

interface InstitutionsTableProps {
  canEdit: boolean;
}

export function InstitutionsTable({ canEdit }: InstitutionsTableProps) {
  const { data } = useSuspenseQuery(institutionQueries.list());
  const columns = useInstitutionColumns(canEdit);

  const { table } = useDataTable({
    data: data.institutions,
    columns,
    mode: 'client',
    initialState: {
      sorting: [{ id: 'name', desc: false }],
      columnPinning: { start: [], end: canEdit ? ['actions'] : [] }
    }
  });

  return (
    <DataTable table={table}>
      <DataTableToolbar table={table} />
    </DataTable>
  );
}

export function InstitutionsTableSkeleton() {
  return (
    <div className='flex flex-1 animate-pulse flex-col gap-4'>
      <div className='bg-muted h-10 w-full rounded' />
      <div className='bg-muted h-96 w-full rounded-lg' />
      <div className='bg-muted h-10 w-full rounded' />
    </div>
  );
}
