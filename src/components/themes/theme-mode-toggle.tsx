'use client';

import { Icons } from '@/components/icons';
import { useThemeConfig } from '@/components/themes/active-theme';
import { themeSupportsDark } from '@/components/themes/theme.config';
import { useTheme } from 'next-themes';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Kbd } from '@/components/ui/kbd';
import { startThemeTransition } from '@/lib/theme-transition';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
export function ThemeModeToggle() {
  const t = useTranslations();
  const { setTheme, resolvedTheme } = useTheme();
  const { activeTheme } = useThemeConfig();
  const supportsDark = themeSupportsDark(activeTheme);

  const handleThemeToggle = React.useCallback(
    (e?: React.MouseEvent) => {
      if (!supportsDark) return;
      const newMode = resolvedTheme === 'dark' ? 'light' : 'dark';
      // Circular reveal from the click point (falls back to center for the
      // keyboard shortcut, which passes no event).
      startThemeTransition(() => setTheme(newMode), e);
    },
    [resolvedTheme, setTheme, supportsDark]
  );

  // Cmd/Ctrl+Shift+D toggles the theme; kbar separately handles the 'D D' sequence
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'd' || !e.shiftKey || !(e.metaKey || e.ctrlKey)) return;
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      handleThemeToggle();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleThemeToggle]);

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='ghost'
            size='icon'
            className='group/toggle text-muted-foreground hover:text-foreground'
            disabled={!supportsDark}
            onClick={handleThemeToggle}
          />
        }
      >
        <Icons.brightness />
        <span className='sr-only'>
          <T>切换深色模式</T>
        </span>
      </TooltipTrigger>
      <TooltipContent>
        {supportsDark ? (
          <>
            <T>切换主题</T> <Kbd>⌘⇧D</Kbd> <Kbd>D D</Kbd>
          </>
        ) : (
          t('当前皮肤不支持暗色模式')
        )}
      </TooltipContent>
    </Tooltip>
  );
}
