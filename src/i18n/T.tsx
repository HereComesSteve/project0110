'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

/**
 * 把界面文案渲染为当前语言的译文。children 必须是字典 key（中文原文）。
 * 字典中不存在的 key 由 next-intl 回退为中文原文，因此可安全地包裹任意文案。
 */
export function T({ children }: { children: string }) {
  const t = useTranslations();
  return <>{t.has(children) ? t(children) : children}</>;
}

/** 供客户端组件内的字符串属性（placeholder / title / aria-label 等）使用。 */
export function useT() {
  return useTranslations();
}

export type { ReactNode };
