'use client';

import { useState } from 'react';
import { useAppForm } from '@/lib/form';
import * as z from 'zod';
import { toast } from 'sonner';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const sheetFormSchema = z.object({
  name: z.string().min(2, '商品名称至少 2 个字符'),
  category: z.string().min(1, '请选择分类'),
  price: z.number({ error: '请填写价格' }).min(0.01, '价格必须大于 0'),
  description: z.string().min(10, '商品描述至少 10 个字符')
});

const dialogFormSchema = z.object({
  rating: z.number().min(0).max(10),
  feedback: z.string().min(5, '意见至少 5 个字符')
});

const categoryOptions = [
  { value: '电子数码', label: '电子数码' },
  { value: '家居家具', label: '家居家具' },
  { value: '服装鞋帽', label: '服装鞋帽' },
  { value: '食品饮料', label: '食品饮料' }
];

// ---------------------------------------------------------------------------
// Sheet Form
// ---------------------------------------------------------------------------

function SheetFormSection() {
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
      onSubmit: sheetFormSchema
    },
    onSubmit: ({ value }) => {
      toast.success(t('商品创建成功！'), {
        description: `「${value.name}」已加入商品列表。`
      });
      setOpen(false);
      form.reset();
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <T>抽屉表单</T>
        </CardTitle>
        <CardDescription>
          把新建商品的表单放进抽屉，提交按钮放在抽屉底部的 SheetFooter 里，通过表单的{' '}
          <code className='bg-muted rounded px-1 text-sm'>form</code> <T>属性与表单关联。</T>
        </CardDescription>
      </CardHeader>
      <CardContent>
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

            <form
              id='sheet-form-id'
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
                      placeholder='0.00'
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
                    />
                  )}
                />
              </FieldGroup>
            </form>

            <SheetFooter className='pt-4'>
              <Button type='button' variant='outline' onClick={() => setOpen(false)}>
                <T>取消</T>
              </Button>
              <Button type='submit' form='sheet-form-id'>
                <T>创建商品</T>
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Dialog Form
// ---------------------------------------------------------------------------

function DialogFormSection() {
  const [open, setOpen] = useState(false);

  const form = useAppForm({
    defaultValues: {
      rating: 5,
      feedback: ''
    },
    validators: {
      onSubmit: dialogFormSchema
    },
    onSubmit: ({ value }) => {
      toast.success('意见已提交！', {
        description: `评分 ${value.rating}/10，谢谢！`
      });
      setOpen(false);
      form.reset();
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <T>弹窗表单</T>
        </CardTitle>
        <CardDescription>
          <T>把简短的意见表单放进弹窗，提交按钮放在弹窗底部。</T>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button variant='outline' />}>
            <Icons.send className='mr-2 h-4 w-4' />
            <T>提交意见</T>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                <T>快速反馈</T>
              </DialogTitle>
              <DialogDescription>
                <T>给个评分，再留一句话。</T>
              </DialogDescription>
            </DialogHeader>

            <form
              id='dialog-form-id'
              className='space-y-4 py-2'
              onSubmit={(e) => {
                e.preventDefault();
                form.handleSubmit();
              }}
            >
              <FieldGroup>
                <form.AppField
                  name='rating'
                  children={(field) => (
                    <field.SliderField
                      label='评分'
                      description='给你的体验打个分（0-10）'
                      min={0}
                      max={10}
                      step={1}
                    />
                  )}
                />

                <form.AppField
                  name='feedback'
                  children={(field) => (
                    <field.TextareaField
                      label='意见'
                      required
                      placeholder='说说你的想法…'
                      maxLength={300}
                      rows={3}
                    />
                  )}
                />
              </FieldGroup>
            </form>

            <DialogFooter>
              <Button type='button' variant='outline' onClick={() => setOpen(false)}>
                <T>取消</T>
              </Button>
              <Button type='submit' form='dialog-form-id'>
                <T>提交意见</T>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Toast Demo
// ---------------------------------------------------------------------------

function ToastDemoSection() {
  const t = useTranslations();
  return (
    <Card className='md:col-span-2'>
      <CardHeader>
        <CardTitle>
          <T>轻提示</T>
        </CardTitle>
        <CardDescription>
          <T>点一下就能看到各种提示样式。</T>
        </CardDescription>
      </CardHeader>
      <CardContent className='flex flex-wrap gap-2'>
        <Button variant='outline' onClick={() => toast('这是一条普通提示')}>
          <T>普通</T>
        </Button>
        <Button variant='outline' onClick={() => toast.success('操作已成功完成！')}>
          <Icons.circleCheck className='mr-2 h-4 w-4' />
          <T>成功</T>
        </Button>
        <Button variant='outline' onClick={() => toast.error('出了点问题。')}>
          <Icons.circleX className='mr-2 h-4 w-4' />
          <T>错误</T>
        </Button>
        <Button variant='outline' onClick={() => toast.warning('继续之前请先确认。')}>
          <Icons.warning className='mr-2 h-4 w-4' />
          <T>警告</T>
        </Button>
        <Button variant='outline' onClick={() => toast.info('这是一条有用信息。')}>
          <Icons.info className='mr-2 h-4 w-4' />
          <T>信息</T>
        </Button>
        <Button
          variant='outline'
          onClick={() =>
            toast.promise(new Promise((resolve) => setTimeout(resolve, 2000)), {
              loading: t('加载中…'),
              success: '数据已加载！',
              error: '加载失败。'
            })
          }
        >
          <Icons.spinner className='mr-2 h-4 w-4' />
          <T>异步任务</T>
        </Button>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main Demo
// ---------------------------------------------------------------------------

export default function SheetFormDemo() {
  return (
    <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
      <SheetFormSection />
      <DialogFormSection />
      <ToastDemoSection />
    </div>
  );
}
