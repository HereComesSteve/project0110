import * as React from 'react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { IconChevronLeft, IconChevronRight, IconDots } from '@tabler/icons-react';

import { getTranslations } from 'next-intl/server';
import { T } from '@/i18n/T';
async function Pagination({ className, ...props }: React.ComponentProps<'nav'>) {
  const t = await getTranslations();
  return (
    <nav
      aria-label='分页'
      data-slot='pagination'
      className={cn('mx-auto flex w-full justify-center', className)}
      {...props}
    />
  );
}

async function PaginationContent({ className, ...props }: React.ComponentProps<'ul'>) {
  const t = await getTranslations();
  return (
    <ul
      data-slot='pagination-content'
      className={cn('flex items-center gap-0.5', className)}
      {...props}
    />
  );
}

async function PaginationItem({ ...props }: React.ComponentProps<'li'>) {
  const t = await getTranslations();
  return <li data-slot='pagination-item' {...props} />;
}

type PaginationLinkProps = {
  isActive?: boolean;
} & Pick<React.ComponentProps<typeof Button>, 'size'> &
  React.ComponentProps<'a'>;

async function PaginationLink({
  className,
  isActive,
  size = 'icon',
  ...props
}: PaginationLinkProps) {
  const t = await getTranslations();
  return (
    <Button
      variant={isActive ? 'outline' : 'ghost'}
      size={size}
      className={cn(className)}
      nativeButton={false}
      render={
        // oxlint-disable-next-line jsx-a11y/anchor-has-content -- link text arrives via props from Button's render composition
        <a
          aria-current={isActive ? 'page' : undefined}
          data-slot='pagination-link'
          data-active={isActive}
          {...props}
        />
      }
    />
  );
}

async function PaginationPrevious({
  className,
  text = '上一页',
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  const t = await getTranslations();
  return (
    <PaginationLink
      aria-label={t('跳到上一页')}
      size='default'
      className={cn('pl-1.5!', className)}
      {...props}
    >
      <IconChevronLeft data-icon='inline-start' />
      <span className='hidden sm:block'>{text}</span>
    </PaginationLink>
  );
}

async function PaginationNext({
  className,
  text = '下一页',
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  const t = await getTranslations();
  return (
    <PaginationLink
      aria-label={t('跳到下一页')}
      size='default'
      className={cn('pr-1.5!', className)}
      {...props}
    >
      <span className='hidden sm:block'>{text}</span>
      <IconChevronRight data-icon='inline-end' />
    </PaginationLink>
  );
}

async function PaginationEllipsis({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      aria-hidden
      data-slot='pagination-ellipsis'
      className={cn(
        "flex size-8 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <IconDots />
      <span className='sr-only'>
        <T>更多页</T>
      </span>
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious
};
