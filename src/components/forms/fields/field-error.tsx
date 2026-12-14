'use client';

import type { ComponentProps } from 'react';
import { useTranslations } from 'next-intl';
import { FieldError as BaseFieldError } from '@/components/ui/field';

type FieldErrorProps = ComponentProps<typeof BaseFieldError>;

/** shadcn FieldError that translates validator messages before rendering them. */
export function FieldError({ errors, ...props }: FieldErrorProps) {
  const t = useTranslations();

  return (
    <BaseFieldError
      {...props}
      errors={errors?.map((error) =>
        error?.message && t.has(error.message) ? { ...error, message: t(error.message) } : error
      )}
    />
  );
}
