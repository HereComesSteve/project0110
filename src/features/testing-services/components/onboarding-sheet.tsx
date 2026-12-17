'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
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
import { T, useT } from '@/i18n/T';
import { useAppForm } from '@/lib/form';
import {
  ACCREDITATIONS,
  CAPABILITIES,
  onboardingSchema,
  type OnboardingFormValues
} from '../schemas/onboarding';
import { submitApplication } from '../api/service';

interface OnboardingSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OnboardingSheet({ open, onOpenChange }: OnboardingSheetProps) {
  const t = useT();
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: submitApplication,
    onSuccess: () => {
      setSubmitted(true);
      form.reset();
    },
    onError: (error) => toast.error(error.message)
  });

  const form = useAppForm({
    defaultValues: {
      name: '',
      contact: '',
      phone: '',
      address: '',
      status: '启用',
      accreditation: [],
      capabilities: []
    } as OnboardingFormValues,
    validators: { onSubmit: onboardingSchema },
    onSubmit: async ({ value }) => {
      await mutation.mutateAsync(value);
    }
  });

  const close = (next: boolean) => {
    if (!next) setSubmitted(false);
    onOpenChange(next);
  };

  return (
    <Sheet open={open} onOpenChange={close}>
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle className='flex items-center gap-2'>
            <span className='bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg'>
              <Icons.building className='size-4' />
            </span>
            <T>第三方检测机构入驻申请</T>
          </SheetTitle>
          <SheetDescription>
            <T>填写机构基本信息，提交后平台将在 1-2 个工作日内完成资质审核。</T>
          </SheetDescription>
        </SheetHeader>

        {submitted ? (
          <div className='flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center'>
            <div className='bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex size-14 items-center justify-center rounded-full'>
              <Icons.circleCheck className='size-7' />
            </div>
            <div className='space-y-1'>
              <h3 className='text-lg font-semibold'>
                <T>申请已提交</T>
              </h3>
              <p className='text-muted-foreground text-sm'>
                <T>我们已收到你的入驻申请，审核结果将通过预留联系方式通知。</T>
              </p>
            </div>
            <Button variant='outline' onClick={() => close(false)}>
              <T>完成</T>
            </Button>
          </div>
        ) : (
          <>
            <div className='flex-1 overflow-auto'>
              <form
                id='onboarding-form'
                className='space-y-4 p-4'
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
                        label={t('机构地址')}
                        maxLength={200}
                        showCount
                        rows={2}
                        placeholder={t('省 / 市 / 区 / 详细地址')}
                      />
                    )}
                  />
                  <form.AppField
                    name='accreditation'
                    mode='array'
                    children={(field) => (
                      <field.CheckboxGroupField
                        label={t('检测资质')}
                        required
                        description={t('请选择机构已取得的检测资质，可多选')}
                        options={ACCREDITATIONS.map((a) => ({ value: a, label: a }))}
                        className='grid grid-cols-2 gap-x-4 gap-y-2'
                      />
                    )}
                  />
                  <form.AppField
                    name='capabilities'
                    mode='array'
                    children={(field) => (
                      <field.CheckboxGroupField
                        label={t('能力范围')}
                        required
                        description={t('请选择机构可承接的检测领域，可多选')}
                        options={CAPABILITIES.map((c) => ({ value: c, label: t(c) }))}
                        className='grid grid-cols-2 gap-x-4 gap-y-2'
                      />
                    )}
                  />
                </FieldGroup>
                <div className='bg-muted/50 rounded-lg border p-3 text-xs leading-relaxed text-muted-foreground'>
                  <T>
                    提交即表示同意平台的服务规范。申请进入待审核队列，审核通过后才会在广场展示。
                  </T>
                </div>
              </form>
            </div>
            <SheetFooter>
              <Button type='button' variant='outline' onClick={() => close(false)}>
                <T>取消</T>
              </Button>
              <LoadingButton loading={mutation.isPending} type='submit' form='onboarding-form'>
                <T>提交入驻申请</T>
              </LoadingButton>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
