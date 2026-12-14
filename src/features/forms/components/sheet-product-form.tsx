'use client';

import { useAppForm } from '@/lib/form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import { Icons } from '@/components/icons';
import { useState } from 'react';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
const productSchema = z.object({
  name: z.string().min(2, '商品名称至少 2 个字符'),
  category: z.string().min(1, '请选择分类'),
  price: z.number({ error: '请填写价格' }).min(0.01, '价格必须大于 0'),
  description: z.string().min(10, '商品描述至少 10 个字符')
});

const categoryOptions = [
  { value: '电子数码', label: '电子数码' },
  { value: '家居家具', label: '家居家具' },
  { value: '服装鞋帽', label: '服装鞋帽' },
  { value: '食品饮料', label: '食品饮料' }
];

export default function SheetProductForm() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);

  const form = useAppForm({
    defaultValues: {
      name: '',
      category: '',
      price: undefined as number | undefined,
      description: ''
    },
    validators: {
      onSubmit: productSchema
    },
    onSubmit: () => {
      alert('商品创建成功！');
      setOpen(false);
      form.reset();
    }
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button />}>
        <Icons.add className='mr-2 h-4 w-4' />
        <T>新增商品</T>
      </SheetTrigger>
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>
            <T>新增商品</T>
          </SheetTitle>
          <SheetDescription>
            <T>填写下面的信息以创建商品。</T>
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-auto'>
          <form
            id='sheet-product-form'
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
                    label={t('商品名称')}
                    required
                    placeholder={t('请输入商品名称')}
                  />
                )}
              />

              <form.AppField
                name='category'
                children={(field) => (
                  <field.SelectField
                    label={t('分类')}
                    required
                    options={categoryOptions}
                    placeholder={t('请选择分类')}
                  />
                )}
              />

              <form.AppField
                name='price'
                children={(field) => (
                  <field.TextField
                    label={t('价格')}
                    required
                    type='number'
                    min={0}
                    step='0.01'
                    placeholder='请输入价格'
                  />
                )}
              />

              <form.AppField
                name='description'
                children={(field) => (
                  <field.TextareaField
                    label={t('商品描述')}
                    required
                    placeholder={t('请输入商品描述')}
                    maxLength={500}
                    rows={4}
                    showCount
                  />
                )}
              />
            </FieldGroup>
          </form>
        </div>

        <SheetFooter>
          <Button type='button' variant='outline' onClick={() => setOpen(false)}>
            <T>取消</T>
          </Button>
          <Button type='submit' form='sheet-product-form'>
            <T>创建商品</T>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
