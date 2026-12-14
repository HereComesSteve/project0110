'use client';

import { useThemeConfig } from '@/components/themes/active-theme';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

import { Icons } from '../icons';
import { Kbd } from '@/components/ui/kbd';
import { THEMES } from './theme.config';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
export function ThemeSelector() {
  const t = useTranslations();
  const { activeTheme, setActiveTheme } = useThemeConfig();

  return (
    <div className='flex items-center gap-2'>
      <Label htmlFor='theme-selector' className='sr-only'>
        <T>主题</T>
      </Label>
      <Select
        items={THEMES.map((theme) => ({ value: theme.value, label: t(theme.name) }))}
        value={activeTheme}
        onValueChange={(value) => {
          if (value !== null) setActiveTheme(value);
        }}
      >
        <SelectTrigger
          id='theme-selector'
          className='justify-start *:data-[slot=select-value]:w-24'
        >
          <span className='text-muted-foreground hidden sm:block'>
            <Icons.palette />
          </span>
          <span className='text-muted-foreground block sm:hidden'>
            <T>主题</T>
          </span>
          <SelectValue placeholder={t('选择主题')} />
          <Kbd>T T</Kbd>
        </SelectTrigger>
        {/* Always a plain dropdown below the trigger. Aligning the selected item over the
            trigger depends on the trigger sitting 20px+ from the viewport top; the header is
            right at that line, so the popup flipped between modes and, when aligned, opened
            cut short and grew upward on scroll. */}
        <SelectContent align='end' alignItemWithTrigger={false}>
          {THEMES.length > 0 && (
            <>
              <SelectGroup>
                <SelectLabel>
                  <T>主题</T>
                </SelectLabel>
                {THEMES.map((theme) => (
                  <SelectItem key={theme.name} value={theme.value}>
                    {t(theme.name)}
                  </SelectItem>
                ))}
              </SelectGroup>
            </>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
