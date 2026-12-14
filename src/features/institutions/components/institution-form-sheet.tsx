'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Icons } from '@/components/icons';
import { T } from '@/i18n/T';
import { useAppForm } from '@/lib/form';
import { institutionMutations, institutionQueries } from '../api/queries';
import type { Institution } from '../api/types';
import { institutionSchema, type InstitutionFormValues } from '../schemas/institution';

interface InstitutionFormSheetProps {
  institution?: Institution;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InstitutionFormSheet({
  institution,
  open,
  onOpenChange
}: InstitutionFormSheetProps) {
  const t = useTranslations();
  const isEdit = !!institution;
  const queryClient = useQueryClient();

  const statusOptions = [
    { value: '启用', label: t('启用') },
    { value: '停用', label: t('停用') }
  ];

  const createMutation = useMutation({
    ...institutionMutations.create(),
    onSuccess: () => {
      toast.success(t('检测机构已创建'));
      onOpenChange(false);
      form.reset();
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: institutionQueries.all() })
  });

  const updateMutation = useMutation({
    ...institutionMutations.update(),
    onSuccess: () => {
      toast.success(t('检测机构已更新'));
      onOpenChange(false);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: institutionQueries.all() })
  });

  const form = useAppForm({
    defaultValues: {
      name: institution?.name ?? '',
      contact: institution?.contact ?? '',
      phone: institution?.phone ?? '',
      address: institution?.address ?? '',
      status: institution?.status ?? '启用'
    } as InstitutionFormValues,
    validators: { onSubmit: institutionSchema },
    onSubmit: async ({ value }) => {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: institution.id, payload: value });
      } else {
        await createMutation.mutateAsync(value);
      }
    }
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>{isEdit ? t('编辑检测机构') : t('新增检测机构')}</SheetTitle>
          <SheetDescription>
            {isEdit ? t('在下方修改检测机构信息。') : t('填写下面的信息以创建新的检测机构。')}
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-auto'>
          <form
            id='institution-form-sheet'
            className='space-y-4 p-4 md:p-4'
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField
                    label={t('机构名称')}
                    required
                    maxLength={60}
                    placeholder={t('如：华东纤检检测中心')}
                  />
                )}
              />
              <div className='grid grid-cols-2 gap-4'>
                <form.AppField
                  name='contact'
                  children={(field) => (
                    <field.TextField
                      label={t('联系人')}
                      required
                      maxLength={20}
                      placeholder={t('张工')}
                    />
                  )}
                />
                <form.AppField
                  name='phone'
                  children={(field) => (
                    <field.TextField
                      label={t('联系电话')}
                      required
                      type='tel'
                      placeholder='021 5000 0000'
                    />
                  )}
                />
              </div>
              <form.AppField
                name='address'
                children={(field) => (
                  <field.TextareaField
                    label={t('地址')}
                    maxLength={200}
                    showCount
                    rows={2}
                    placeholder={t('省 / 市 / 区 / 详细地址')}
                  />
                )}
              />
              <form.AppField
                name='status'
                children={(field) => (
                  <field.SelectField
                    label={t('状态')}
                    required
                    options={statusOptions}
                    placeholder={t('请选择状态')}
                  />
                )}
              />
            </FieldGroup>
          </form>
        </div>

        <SheetFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            <T>取消</T>
          </Button>
          <LoadingButton loading={isPending} type='submit' form='institution-form-sheet'>
            {isEdit ? t('保存修改') : t('创建检测机构')}
          </LoadingButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function InstitutionFormSheetTrigger() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> <T>新增检测机构</T>
      </Button>
      <InstitutionFormSheet open={open} onOpenChange={setOpen} />
    </>
  );
}
