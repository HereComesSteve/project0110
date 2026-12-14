'use client';

import * as React from 'react';
import { revalidateLogic, useSelector } from '@tanstack/react-form';
import { toast } from 'sonner';
import * as z from 'zod';
import { Icons } from '@/components/icons';
import { FieldDescription, FieldGroup } from '@/components/ui/field';
import { Progress } from '@/components/ui/progress';
import { motion, AnimatePresence } from 'motion/react';
import { useAppForm } from '@/lib/form';
import { useFormStepper } from '@/hooks/use-stepper';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
// --- Schema ---

const productFormSchema = z.object({
  name: z.string().min(2, '商品名称至少 2 个字符'),
  category: z.string().min(1, '请选择分类'),
  price: z.number({ error: '请填写价格' }).min(0.01, '价格必须大于 0'),
  description: z.string().min(10, '商品描述至少 10 个字符')
});

const stepSchemas = [
  // Step 1: Basic Info
  productFormSchema.pick({ name: true, category: true, price: true }),
  // Step 2: Details
  productFormSchema.pick({ description: true }),
  // Step 3: Review (no validation)
  z.object({})
];

const categoryOptions = [
  { value: '电子数码', label: '电子数码' },
  { value: '家居家具', label: '家居家具' },
  { value: '服装鞋帽', label: '服装鞋帽' },
  { value: '食品饮料', label: '食品饮料' }
];

// --- Review summary (reads form values) ---

function ReviewSummary({
  values
}: {
  values: {
    name: string;
    category: string;
    price?: number;
    description: string;
  };
}) {
  const t = useTranslations();
  return (
    <div className='space-y-3'>
      <Separator />
      <div className='grid gap-3'>
        <div>
          <p className='text-muted-foreground text-xs font-medium uppercase'>
            <T>商品名称</T>
          </p>
          <p className='text-sm'>{values.name || '—'}</p>
        </div>
        <div>
          <p className='text-muted-foreground text-xs font-medium uppercase'>
            <T>分类</T>
          </p>
          <p className='text-sm'>{values.category || '—'}</p>
        </div>
        <div>
          <p className='text-muted-foreground text-xs font-medium uppercase'>
            <T>价格</T>
          </p>
          <p className='text-sm'>{values.price != null ? `¥${values.price}` : '—'}</p>
        </div>
        <div>
          <p className='text-muted-foreground text-xs font-medium uppercase'>
            <T>商品描述</T>
          </p>
          <p className='text-sm'>{values.description || '—'}</p>
        </div>
      </div>
    </div>
  );
}

// --- Main Form ---

type ProductFormValues = {
  name: string;
  category: string;
  price: number | undefined;
  description: string;
};

export default function MultiStepProductForm() {
  const t = useTranslations();
  const {
    currentValidator,
    step,
    currentStep,
    isFirstStep,
    handleCancelOrBack,
    handleNextStepOrSubmit
  } = useFormStepper(stepSchemas, { fullSchema: productFormSchema });

  const form = useAppForm({
    defaultValues: {
      name: '',
      category: '',
      price: undefined,
      description: ''
    } as ProductFormValues,
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: currentValidator as typeof productFormSchema,
      onDynamicAsyncDebounceMs: 500
    },
    onSubmit: () => {
      toast.success(t('商品创建成功！'));
    }
  });

  const isDefault = useSelector(form.store, (state) => state.isDefaultValue);
  const formValues = useSelector(form.store, (state) => state.values);

  const handleNext = async () => {
    await handleNextStepOrSubmit(form);
  };

  const totalSteps = 3;

  return (
    /* Every submit (Enter key, the review step's submit button) routes
       through the stepper gate — calling form.handleSubmit directly on a
       non-final step would validate only that step's schema and submit. */
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void handleNext();
      }}
      noValidate
      className='mx-auto flex w-full flex-col gap-2 p-0'
    >
      <div className='flex flex-col gap-2 pt-3'>
        <div className='flex flex-col items-center justify-start gap-1'>
          <span className='text-muted-foreground text-sm'>
            第 {currentStep} 步，共 {totalSteps} 步
          </span>
          <Progress value={(currentStep / totalSteps) * 100} />
        </div>

        <AnimatePresence mode='popLayout'>
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -15 }}
            transition={{ duration: 0.4, type: 'spring' }}
            className='flex flex-col gap-2'
          >
            {currentStep === 1 && (
              <FieldGroup className='space-y-4'>
                <h3 className='text-lg font-semibold'>
                  <T>基本信息</T>
                </h3>
                <FieldDescription>
                  <T>填写商品名称、分类和价格。</T>
                </FieldDescription>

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
                      step={0.01}
                      placeholder='请输入价格'
                    />
                  )}
                />
              </FieldGroup>
            )}

            {currentStep === 2 && (
              <FieldGroup className='space-y-4'>
                <h3 className='text-lg font-semibold'>
                  <T>详细描述</T>
                </h3>
                <FieldDescription>
                  <T>补充商品的具体描述。</T>
                </FieldDescription>

                <form.AppField
                  name='description'
                  children={(field) => (
                    <field.TextareaField
                      label={t('商品描述')}
                      required
                      placeholder={t('请输入商品描述')}
                      maxLength={500}
                      rows={5}
                    />
                  )}
                />
              </FieldGroup>
            )}

            {currentStep === 3 && (
              <div className='space-y-4'>
                <h3 className='text-lg font-semibold'>
                  <T>核对并提交</T>
                </h3>
                <FieldDescription>
                  <T>提交前请核对下面的信息。</T>
                </FieldDescription>
                <ReviewSummary values={formValues} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className='flex w-full items-center justify-between gap-3 pt-3'>
          <Button
            size='sm'
            variant='ghost'
            type='button'
            disabled={isFirstStep}
            onClick={() => handleCancelOrBack({ onBack: () => {} })}
          >
            <Icons.chevronLeft /> <T>上一步</T>
          </Button>
          <div className='flex w-full items-center justify-end gap-3 pt-3'>
            {!isDefault && (
              <Button
                type='button'
                onClick={() => form.reset()}
                className='rounded-lg'
                variant='outline'
                size='sm'
              >
                <T>重置</T>
              </Button>
            )}
            {step.isCompleted ? (
              <Button type='submit'>
                <T>提交</T>
              </Button>
            ) : (
              <Button size='sm' variant='ghost' type='button' onClick={() => void handleNext()}>
                <T>下一步</T> <Icons.chevronRight />
              </Button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
