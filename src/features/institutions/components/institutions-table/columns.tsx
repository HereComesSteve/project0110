'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import type { ColumnDef } from '@tanstack/react-table';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { Icons } from '@/components/icons';
import { T } from '@/i18n/T';
import type { Institution } from '../../api/types';
import { CellAction } from './cell-action';

export function useInstitutionColumns(
  canEdit: boolean
): ColumnDef<DataTableFeatures, Institution>[] {
  const t = useTranslations();

  return useMemo(() => {
    const columns: ColumnDef<DataTableFeatures, Institution>[] = [
      {
        accessorKey: 'name',
        header: ({ column }) => <DataTableColumnHeader column={column} label={t('机构名称')} />,
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <span className='font-medium'>
              <T>{row.original.name}</T>
            </span>
            {row.original.address && (
              <span className='text-muted-foreground text-xs'>
                <T>{row.original.address}</T>
              </span>
            )}
          </div>
        ),
        meta: {
          label: t('机构名称'),
          placeholder: t('搜索机构…'),
          variant: 'text' as const,
          icon: Icons.text
        },
        enableColumnFilter: true
      },
      {
        accessorKey: 'contact',
        header: ({ column }) => <DataTableColumnHeader column={column} label={t('联系人')} />,
        enableSorting: false
      },
      {
        accessorKey: 'phone',
        header: t('联系电话'),
        enableSorting: false
      },
      {
        accessorKey: 'status',
        header: t('状态'),
        enableSorting: false,
        cell: ({ cell }) => {
          const status = cell.getValue<Institution['status']>();
          return (
            <Badge variant={status === '启用' ? 'default' : 'secondary'}>
              <T>{status}</T>
            </Badge>
          );
        },
        enableColumnFilter: true,
        meta: {
          label: t('状态'),
          variant: 'multiSelect' as const,
          options: [
            { value: '启用', label: t('启用') },
            { value: '停用', label: t('停用') }
          ]
        }
      }
    ];

    if (canEdit) {
      columns.push({
        id: 'actions',
        cell: ({ row }) => <CellAction data={row.original} />
      });
    }

    return columns;
  }, [canEdit, t]);
}
