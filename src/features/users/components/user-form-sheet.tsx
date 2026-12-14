'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { useAppForm } from '@/lib/form';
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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { userMutations, userQueries } from '../api/queries';
import type { User } from '../api/types';
import { toast } from 'sonner';
import { userSchema, type UserFormValues } from '../schemas/user';
import { ROLE_OPTIONS } from './users-table/options';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
const STATUS_OPTIONS = [
  { value: '启用', label: '启用' },
  { value: '停用', label: '停用' },
  { value: '待邀请', label: '待邀请' }
];

interface UserFormSheetProps {
  user?: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserFormSheet({ user, open, onOpenChange }: UserFormSheetProps) {
  const t = useTranslations();
  const isEdit = !!user;
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    ...userMutations.create(),
    onSuccess: () => {
      toast.success('用户已创建');
      onOpenChange(false);
      form.reset();
    },
    onError: () => toast.error('创建用户失败，请重试。'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: userQueries.all() })
  });

  const updateMutation = useMutation({
    ...userMutations.update(),
    onSuccess: () => {
      toast.success('用户已更新');
      onOpenChange(false);
    },
    onError: () => toast.error('更新用户失败，请重试。'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: userQueries.all() })
  });

  const form = useAppForm({
    defaultValues: {
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      role: user?.role ?? '',
      status: user?.status ?? t('启用')
    } as UserFormValues,
    validators: {
      onSubmit: userSchema
    },
    onSubmit: async ({ value }) => {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: user.id, values: value });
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
          <SheetTitle>{isEdit ? '编辑用户' : t('新增用户')}</SheetTitle>
          <SheetDescription>
            {isEdit ? '在下方修改用户信息。' : '填写下面的信息以创建新用户。'}
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-auto'>
          <form
            id='user-form-sheet'
            className='space-y-4 p-4 md:p-4'
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <div className='grid grid-cols-2 gap-4'>
                <form.AppField
                  name='first_name'
                  children={(field) => <field.TextField label='名' required placeholder='三' />}
                />
                <form.AppField
                  name='last_name'
                  children={(field) => <field.TextField label='姓' required placeholder='张' />}
                />
              </div>

              <form.AppField
                name='email'
                children={(field) => (
                  <field.TextField
                    label={t('邮箱')}
                    required
                    type='email'
                    placeholder='zhangsan@example.com'
                  />
                )}
              />

              <form.AppField
                name='phone'
                children={(field) => (
                  <field.TextField
                    label={t('手机号')}
                    required
                    type='tel'
                    placeholder='138 0000 0000'
                  />
                )}
              />

              <form.AppField
                name='role'
                children={(field) => (
                  <field.SelectField
                    label={t('角色')}
                    required
                    options={ROLE_OPTIONS}
                    placeholder={t('请选择角色')}
                  />
                )}
              />

              <form.AppField
                name='status'
                children={(field) => (
                  <field.SelectField
                    label={t('状态')}
                    required
                    options={STATUS_OPTIONS}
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
          <LoadingButton loading={isPending} type='submit' form='user-form-sheet'>
            {isEdit ? t('保存修改') : t('创建用户')}
          </LoadingButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function UserFormSheetTrigger() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> <T>新增用户</T>
      </Button>
      <UserFormSheet open={open} onOpenChange={setOpen} />
    </>
  );
}
