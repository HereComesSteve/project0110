'use client';

import * as React from 'react';
import { useSelector } from '@tanstack/react-form';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup } from '@/components/ui/field';
import { FieldError } from '@/components/forms/fields/field-error';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useAppForm } from '@/lib/form';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type AdvancedFormValues = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  team: {
    name: string;
    size: number;
  };
  members: Array<{ name: string; role: string }>;
  country: string;
  state: string;
};

// ---------------------------------------------------------------------------
// Country / State data
// ---------------------------------------------------------------------------

const countryStateMap: Record<string, { value: string; label: string }[]> = {
  cn: [
    { value: 'bj', label: '北京' },
    { value: 'sh', label: '上海' },
    { value: 'gd', label: '广东' }
  ],
  us: [
    { value: 'ca', label: '加利福尼亚' },
    { value: 'ny', label: '纽约' },
    { value: 'tx', label: '得克萨斯' }
  ],
  uk: [
    { value: 'ldn', label: '伦敦' },
    { value: 'mnc', label: '曼彻斯特' },
    { value: 'brm', label: '伯明翰' }
  ]
};

const countryOptions = [
  { value: 'cn', label: '中国' },
  { value: 'us', label: '美国' },
  { value: 'uk', label: '英国' }
];

// ---------------------------------------------------------------------------
// Form-level Zod schema (cross-field validation on submit)
// ---------------------------------------------------------------------------

const advancedSchema = z.object({
  username: z.string().min(3, '用户名至少 3 个字符'),
  email: z.email('邮箱格式不正确'),
  password: z.string().min(8, '密码至少 8 个字符'),
  confirmPassword: z.string().min(1, '请再次输入密码'),
  team: z.object({
    name: z.string().min(2, '团队名称至少 2 个字符'),
    size: z.number().min(1, '至少 1 人').max(100, '最多 100 人')
  }),
  members: z
    .array(
      z.object({
        name: z.string().min(1, '请填写成员姓名'),
        role: z.string().min(1, '请填写成员角色')
      })
    )
    .min(1, '请至少添加一位成员'),
  country: z.string().min(1, '请选择国家/地区'),
  state: z.string().min(1, '请选择省份/地区')
});

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AdvancedFormPatterns() {
  const t = useTranslations();
  const form = useAppForm({
    defaultValues: {
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      team: {
        name: '',
        size: 1
      },
      members: [{ name: '', role: '' }],
      country: '',
      state: ''
    } as AdvancedFormValues,
    validators: {
      onSubmit: advancedSchema
    },
    onSubmit: () => {
      toast.success('团队登记成功！');
    }
  });

  // Read current country reactively for dependent state field
  const selectedCountry = useSelector(form.store, (s) => s.values.country);
  const stateOptions = countryStateMap[selectedCountry] ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-2xl font-bold'>
          <T>团队登记</T>
        </CardTitle>
        <p className='text-muted-foreground'>
          <T>演示异步校验、字段联动、嵌套对象、动态数组和监听副作用。</T>
        </p>
      </CardHeader>
      <CardContent>
        <form
          className='space-y-6'
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          {/* ─── Section 1: Account ─── */}
          <div className='space-y-1'>
            <h3 className='text-lg font-semibold'>
              <T>账号</T>
            </h3>
            <p className='text-muted-foreground text-sm'>
              <T>异步校验、字段联动</T>
            </p>
          </div>

          <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            {/* Username — async validation (spinner built into TextField) */}
            <form.AppField
              name='username'
              asyncDebounceMs={500}
              validators={{
                onChangeAsync: async ({ value }) => {
                  if (!value || value.length < 3) return undefined;
                  await new Promise((r) => setTimeout(r, 500));
                  if (value === 'admin' || value === 'test') {
                    return { message: '该用户名已被占用' };
                  }
                  return undefined;
                }
              }}
              children={(field) => (
                <field.TextField label={t('用户名')} required placeholder='起一个用户名' />
              )}
            />

            <form.AppField
              name='email'
              children={(field) => (
                <field.TextField
                  label={t('邮箱')}
                  required
                  type='email'
                  placeholder='you@example.com'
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

            {/* Confirm Password — linked validation via onChangeListenTo */}
            <form.AppField
              name='confirmPassword'
              validators={{
                onChangeListenTo: ['password'],
                onChange: ({ value, fieldApi }) => {
                  const password = fieldApi.form.getFieldValue('password');
                  if (value && value !== password) {
                    return { message: '两次输入的密码不一致' };
                  }
                  return undefined;
                }
              }}
              children={(field) => (
                <field.TextField
                  label='确认密码'
                  required
                  type='password'
                  placeholder='再次输入密码'
                />
              )}
            />
          </FieldGroup>

          <Separator />

          {/* ─── Section 2: Team Info (nested objects) ─── */}
          <div className='space-y-1'>
            <h3 className='text-lg font-semibold'>
              <T>团队信息</T>
            </h3>
            <p className='text-muted-foreground text-sm'>
              <T>用点号路径访问的嵌套对象</T>
            </p>
          </div>

          <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <form.AppField
              name='team.name'
              children={(field) => (
                <field.TextField label='团队名称' required placeholder='例如：纤维一队' />
              )}
            />
            <form.AppField
              name='team.size'
              children={(field) => (
                <field.TextField
                  label='团队人数'
                  required
                  type='number'
                  min={1}
                  max={100}
                  placeholder='1-100'
                />
              )}
            />
          </FieldGroup>

          <Separator />

          {/* ─── Section 3: Members (dynamic array rows — raw form.Field) ─── */}
          <div className='space-y-1'>
            <h3 className='text-lg font-semibold'>
              <T>成员</T>
            </h3>
            <p className='text-muted-foreground text-sm'>
              <T>可随时增删的行</T>
            </p>
          </div>

          <form.Field
            name='members'
            mode='array'
            children={(field) => (
              <div className='space-y-3'>
                {field.state.value.map((_, i) => (
                  <div key={i} className='flex items-start gap-2'>
                    <form.Field
                      name={`members[${i}].name`}
                      children={(subField) => {
                        const isSubInvalid =
                          subField.state.meta.isTouched && !subField.state.meta.isValid;
                        return (
                          <Field className='flex-1' data-invalid={isSubInvalid}>
                            <Input
                              id={`member-name-${i}`}
                              name={subField.name}
                              placeholder='成员姓名'
                              value={subField.state.value}
                              onChange={(e) => subField.handleChange(e.target.value)}
                              onBlur={subField.handleBlur}
                              aria-label={`第 ${i + 1} 位成员的姓名`}
                              aria-invalid={isSubInvalid}
                              aria-describedby={isSubInvalid ? `member-name-${i}-error` : undefined}
                            />
                            {isSubInvalid && (
                              <FieldError
                                id={`member-name-${i}-error`}
                                errors={subField.state.meta.errors}
                              />
                            )}
                          </Field>
                        );
                      }}
                    />
                    <form.Field
                      name={`members[${i}].role`}
                      children={(subField) => {
                        const isSubInvalid =
                          subField.state.meta.isTouched && !subField.state.meta.isValid;
                        return (
                          <Field className='flex-1' data-invalid={isSubInvalid}>
                            <Input
                              id={`member-role-${i}`}
                              name={subField.name}
                              placeholder={t('角色')}
                              value={subField.state.value}
                              onChange={(e) => subField.handleChange(e.target.value)}
                              onBlur={subField.handleBlur}
                              aria-label={`第 ${i + 1} 位成员的角色`}
                              aria-invalid={isSubInvalid}
                              aria-describedby={isSubInvalid ? `member-role-${i}-error` : undefined}
                            />
                            {isSubInvalid && (
                              <FieldError
                                id={`member-role-${i}-error`}
                                errors={subField.state.meta.errors}
                              />
                            )}
                          </Field>
                        );
                      }}
                    />
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      onClick={() => field.removeValue(i)}
                      aria-label={`移除第 ${i + 1} 位成员`}
                    >
                      <Icons.close className='h-4 w-4' />
                    </Button>
                  </div>
                ))}
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => field.pushValue({ name: '', role: '' })}
                >
                  <Icons.add className='mr-2 h-4 w-4' /> <T>添加成员</T>
                </Button>
                {field.state.value.length > 0 && (
                  <div className='flex flex-wrap gap-1'>
                    {field.state.value
                      .filter((m) => m.name)
                      .map((m, idx) => (
                        <Badge key={idx} variant='secondary'>
                          {m.name}
                          {m.role ? ` (${m.role})` : ''}
                        </Badge>
                      ))}
                  </div>
                )}
              </div>
            )}
          />

          <Separator />

          {/* ─── Section 4: Preferences (listeners / side effects) ─── */}
          <div className='space-y-1'>
            <h3 className='text-lg font-semibold'>
              <T>偏好设置</T>
            </h3>
            <p className='text-muted-foreground text-sm'>
              <T>监听副作用 —— 改国家会清空省份</T>
            </p>
          </div>

          <FieldGroup className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            <form.AppField
              name='country'
              listeners={{
                onChange: ({ fieldApi }) => {
                  fieldApi.form.setFieldValue('state', '');
                }
              }}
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
              name='state'
              children={(field) => (
                <field.SelectField
                  label='省份/地区'
                  required
                  options={stateOptions}
                  placeholder={selectedCountry ? t('请选择省份/地区') : '请先选择国家/地区'}
                />
              )}
            />
          </FieldGroup>

          <Separator />

          {/* ─── Submit ─── */}
          <div className='flex gap-4 pt-2'>
            <Button type='button' variant='outline' onClick={() => form.reset()} className='flex-1'>
              <T>重置</T>
            </Button>
            <form.AppForm>
              <form.SubmitButton className='flex-1'>
                <T>登记团队</T>
              </form.SubmitButton>
            </form.AppForm>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
