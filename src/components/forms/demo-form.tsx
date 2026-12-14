'use client';

import * as React from 'react';
import { useSelector } from '@tanstack/react-form';
import * as z from 'zod';
import { useAppForm } from '@/lib/form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ToggleGroupItem } from '@/components/ui/toggle-group';
import type { DateRange } from 'react-day-picker';
import { Icons } from '@/components/icons';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
// Schema — validated on submit, errors display next to each field
const demoFormSchema = z.object({
  name: z.string().min(2, '姓名至少 2 个字符'),
  email: z.email('邮箱格式不正确'),
  age: z.number({ error: '请填写年龄' }).min(18, '年龄需满 18 岁'),
  password: z.string().min(8, '密码至少 8 个字符'),
  phone: z.string().min(10, '手机号至少 10 位'),
  website: z.url('网址格式不正确').or(z.literal('')),
  bio: z.string().min(10, '简介至少 10 个字符'),
  country: z.string().min(1, '请选择国家/地区'),
  framework: z.string().min(1, '请选择技术框架'),
  interests: z.array(z.string()).min(1, '请至少选择一项兴趣'),
  gender: z.string().min(1, '请选择性别'),
  newsletter: z.boolean(),
  rating: z.number().min(0).max(10),
  birthDate: z.date().optional(),
  dateRange: z.any().optional(),
  eventTime: z.string().optional(),
  favoriteColor: z.string().optional(),
  otp: z.string().min(6, '请输入 6 位验证码'),
  formatting: z.array(z.string()).optional(),
  tags: z.array(z.string()).min(1, '请至少添加一个标签'),
  terms: z.boolean().refine((val) => val === true, '请先同意服务条款'),
  avatar: z.array(z.any()).optional()
});

const countryOptions = [
  { value: 'us', label: '美国' },
  { value: 'ca', label: '加拿大' },
  { value: 'uk', label: '英国' },
  { value: 'au', label: '澳大利亚' },
  { value: 'de', label: '德国' },
  { value: 'fr', label: '法国' }
];

const frameworkOptions = [
  { value: 'next', label: 'Next.js' },
  { value: 'remix', label: 'Remix' },
  { value: 'astro', label: 'Astro' },
  { value: 'nuxt', label: 'Nuxt' },
  { value: 'svelte', label: 'SvelteKit' },
  { value: 'angular', label: 'Angular' }
];

const interestOptions = [
  { value: 'technology', label: '科技' },
  { value: 'sports', label: '运动' },
  { value: 'music', label: '音乐' },
  { value: 'travel', label: '旅行' },
  { value: 'cooking', label: '烹饪' },
  { value: 'reading', label: '阅读' }
];

const genderOptions = [
  { value: 'male', label: '男' },
  { value: 'female', label: '女' },
  { value: 'other', label: '其他' },
  { value: 'prefer-not-to-say', label: '不愿透露' }
];

function SectionTitle({ children }: { children: React.ReactNode }) {
  const t = useTranslations();
  return (
    <div className='space-y-1'>
      <Separator />
      <h3 className='text-muted-foreground pt-2 text-sm font-medium tracking-wide uppercase'>
        {children}
      </h3>
    </div>
  );
}

// ─── Form ───

type DemoFormValues = {
  name: string;
  email: string;
  age?: number;
  password: string;
  phone: string;
  website: string;
  bio: string;
  country: string;
  framework: string;
  interests: string[];
  gender: string;
  newsletter: boolean;
  rating: number;
  birthDate?: Date;
  dateRange?: DateRange;
  eventTime?: string;
  favoriteColor?: string;
  otp: string;
  formatting?: string[];
  tags: string[];
  terms: boolean;
  avatar?: File[];
};

export default function DemoForm() {
  const t = useTranslations();
  const form = useAppForm({
    defaultValues: {
      name: '',
      email: '',
      age: undefined,
      password: '',
      phone: '',
      website: '',
      bio: '',
      country: '',
      framework: '',
      interests: [],
      gender: '',
      newsletter: false,
      rating: 5,
      birthDate: undefined,
      dateRange: undefined,
      eventTime: '',
      favoriteColor: '#6366f1',
      otp: '',
      formatting: [],
      tags: [],
      terms: false,
      avatar: []
    } as DemoFormValues,
    validators: {
      onSubmit: demoFormSchema
    },
    onSubmit: () => {
      alert('表单提交成功！');
    }
  });

  const formValues = useSelector(form.store, (s) => s.values);
  const isSubmitting = useSelector(form.store, (s) => s.isSubmitting);

  return (
    <div className='grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]'>
      <Card>
        <CardHeader>
          <CardTitle className='text-2xl font-bold'>
            <T>表单控件总览</T>
          </CardTitle>
          <p className='text-muted-foreground'>
            <T>覆盖常见表单控件 —— 基于 TanStack Form + shadcn/ui</T>
          </p>
        </CardHeader>
        <CardContent>
          <form
            className='space-y-6'
            noValidate
            aria-busy={isSubmitting}
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            {/* ─── TEXT INPUTS ─── */}
            <SectionTitle>
              <T>文本输入</T>
            </SectionTitle>

            <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField label={t('姓名')} required placeholder='张三' />
                )}
              />

              {/* Async validation: simulated server-side email check */}
              <form.AppField
                name='email'
                asyncDebounceMs={500}
                validators={{
                  onChangeAsync: async ({ value }) => {
                    if (!value || value.length < 3) return undefined;
                    await new Promise((r) => setTimeout(r, 500));
                    if (value === 'taken@example.com') {
                      return { message: t('该邮箱已被注册') };
                    }
                    return undefined;
                  }
                }}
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
                name='password'
                children={(field) => (
                  <field.TextField
                    label={t('密码')}
                    required
                    type='password'
                    placeholder={t('至少 8 个字符')}
                  />
                )}
              />

              <form.AppField
                name='age'
                children={(field) => (
                  <field.TextField
                    label={t('年龄')}
                    required
                    type='number'
                    min={18}
                    max={100}
                    placeholder='18'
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
                name='website'
                children={(field) => (
                  <field.TextField
                    label={t('个人网站')}
                    type='url'
                    placeholder='https://example.com'
                  />
                )}
              />
            </FieldGroup>

            {/* ─── TEXTAREA ─── */}
            <form.AppField
              name='bio'
              children={(field) => (
                <field.TextareaField
                  label={t('个人简介')}
                  required
                  placeholder={t('简单介绍一下自己…')}
                  maxLength={500}
                  rows={4}
                  showCount
                />
              )}
            />

            {/* ─── SELECT & COMBOBOX ─── */}
            <SectionTitle>
              <T>下拉选择与组合框</T>
            </SectionTitle>

            <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <form.AppField
                name='country'
                children={(field) => (
                  <field.SelectField
                    label='国家/地区'
                    required
                    options={countryOptions}
                    placeholder={t('请选择国家/地区')}
                  />
                )}
              />

              <form.AppField
                name='framework'
                children={(field) => (
                  <field.ComboboxField
                    label={t('技术框架')}
                    required
                    description={t('支持搜索的下拉框')}
                    options={frameworkOptions}
                    placeholder={t('搜索框架…')}
                  />
                )}
              />
            </FieldGroup>

            {/* ─── CHECKBOX & RADIO ─── */}
            <SectionTitle>
              <T>复选框与单选框</T>
            </SectionTitle>

            <form.AppField
              name='interests'
              mode='array'
              children={(field) => (
                <field.CheckboxGroupField
                  label={t('兴趣')}
                  required
                  description={t('可多选')}
                  options={interestOptions}
                  className='grid grid-cols-2 gap-3 md:grid-cols-3'
                />
              )}
            />
            {formValues.interests.length > 0 && (
              <div className='flex flex-wrap gap-2'>
                {formValues.interests.map((v) => (
                  <Badge key={v} variant='secondary'>
                    {interestOptions.find((o) => o.value === v)?.label || v}
                  </Badge>
                ))}
              </div>
            )}

            <form.AppField
              name='gender'
              children={(field) => (
                <field.RadioGroupField label={t('性别')} required options={genderOptions} />
              )}
            />

            {/* ─── TOGGLE & SWITCH ─── */}
            <SectionTitle>
              <T>开关与切换</T>
            </SectionTitle>

            <form.AppField
              name='newsletter'
              children={(field) => (
                <field.SwitchField
                  label={t('订阅邮件通知')}
                  description={t('接收新功能与产品更新')}
                />
              )}
            />

            <form.AppField
              name='formatting'
              mode='array'
              children={(field) => (
                <field.ToggleGroupField label={t('文本格式')} description={t('可多选的切换组')}>
                  <ToggleGroupItem value='bold' aria-label={t('加粗')}>
                    <Icons.bold className='h-4 w-4' />
                  </ToggleGroupItem>
                  <ToggleGroupItem value='italic' aria-label={t('斜体')}>
                    <Icons.italic className='h-4 w-4' />
                  </ToggleGroupItem>
                  <ToggleGroupItem value='underline' aria-label={t('下划线')}>
                    <Icons.underline className='h-4 w-4' />
                  </ToggleGroupItem>
                </field.ToggleGroupField>
              )}
            />

            <form.AppField
              name='terms'
              children={(field) => (
                <field.CheckboxField label={t('我已阅读并同意服务条款')} required />
              )}
            />

            {/* ─── SLIDER ─── */}
            <SectionTitle>
              <T>滑块</T>
            </SectionTitle>

            <form.AppField
              name='rating'
              children={(field) => (
                <field.SliderField
                  label={t('总体评分')}
                  description='给你的体验打个分（0-10）'
                  min={0}
                  max={10}
                  step={0.5}
                />
              )}
            />

            {/* ─── DATE & TIME ─── */}
            <SectionTitle>
              <T>日期与时间</T>
            </SectionTitle>

            <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <form.AppField
                name='birthDate'
                children={(field) => (
                  <field.DatePickerField
                    label={t('出生日期')}
                    disabledDates={(date) => date > new Date()}
                  />
                )}
              />

              <form.AppField
                name='eventTime'
                children={(field) => <field.TextField label={t('事件时间')} type='time' />}
              />
            </FieldGroup>

            <form.AppField
              name='dateRange'
              children={(field) => <field.DateRangeField label={t('日期范围')} />}
            />

            {/* ─── SPECIAL INPUTS ─── */}
            <SectionTitle>
              <T>特殊输入</T>
            </SectionTitle>

            <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              <form.AppField
                name='otp'
                children={(field) => (
                  <field.OtpField label={t('验证码')} required description={t('6 位数字验证码')} />
                )}
              />

              <form.AppField
                name='favoriteColor'
                children={(field) => (
                  <field.ColorField
                    label={t('喜欢的颜色')}
                    description={t('系统取色器，支持十六进制色值')}
                  />
                )}
              />
            </FieldGroup>

            <form.AppField
              name='tags'
              mode='array'
              children={(field) => (
                <field.TagsField
                  label={t('标签')}
                  required
                  description={t('按回车或点“添加”创建标签')}
                />
              )}
            />

            {/* ─── FILE UPLOAD ─── */}
            <SectionTitle>
              <T>文件上传</T>
            </SectionTitle>

            <form.AppField
              name='avatar'
              children={(field) => (
                <field.FileUploadField
                  label={t('头像')}
                  description={t('拖拽或点击上传（不超过 5MB）')}
                  maxSize={5000000}
                  maxFiles={1}
                />
              )}
            />

            {/* ─── SUBMIT ─── */}
            <Separator />
            <div className='flex gap-4 pt-2'>
              <Button
                type='button'
                variant='outline'
                onClick={() => form.reset()}
                className='flex-1'
              >
                <T>重置</T>
              </Button>
              <form.AppForm>
                <form.SubmitButton className='flex-1'>
                  <T>提交表单</T>
                </form.SubmitButton>
              </form.AppForm>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Form Data Preview - sticky sidebar */}
      <div className='xl:sticky xl:top-0 xl:self-start'>
        <Card>
          <CardHeader>
            <CardTitle>
              <T>表单数据预览</T>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <pre className='bg-muted max-h-[70vh] overflow-auto rounded-lg p-4 text-xs'>
              {JSON.stringify(formValues, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
