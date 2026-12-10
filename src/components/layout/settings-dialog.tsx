'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';

import { useThemeConfig } from '@/components/themes/active-theme';
import { THEMES } from '@/components/themes/theme.config';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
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
import { Switch } from '@/components/ui/switch';

export function SettingsDialog({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { activeTheme, setActiveTheme } = useThemeConfig();
  const { resolvedTheme, setTheme } = useTheme();

  // 基沃托斯皮肤只有浅色贴图，进入该皮肤时强制回到浅色，避免开关已禁用却仍是暗色
  const isShittim = activeTheme === 'shittim';
  const isDark = resolvedTheme === 'dark';

  React.useEffect(() => {
    if (isShittim && isDark) setTheme('light');
  }, [isShittim, isDark, setTheme]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>设置</DialogTitle>
          <DialogDescription>调整界面外观，改动立即生效</DialogDescription>
        </DialogHeader>

        <div className='flex flex-col gap-5 py-2'>
          <div className='flex flex-col gap-2'>
            <Label htmlFor='settings-skin'>皮肤风格</Label>
            <Select
              items={THEMES.map((theme) => ({ value: theme.value, label: theme.name }))}
              value={activeTheme}
              onValueChange={(value) => {
                if (value === null) return;
                setActiveTheme(value);
                if (value === 'shittim') setTheme('light');
              }}
            >
              <SelectTrigger id='settings-skin' className='w-full'>
                <SelectValue placeholder='选择皮肤' />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectGroup>
                  <SelectLabel>皮肤风格</SelectLabel>
                  {THEMES.map((theme) => (
                    <SelectItem key={theme.value} value={theme.value}>
                      {theme.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div className='border-border flex items-center justify-between gap-4 rounded-lg border p-3'>
            <div className='flex flex-col gap-1'>
              <Label htmlFor='settings-dark'>暗色模式</Label>
              <span className='text-muted-foreground text-xs'>
                {isShittim ? '基沃托斯风格不支持暗色模式' : '切换界面的深浅配色'}
              </span>
            </div>
            <Switch
              id='settings-dark'
              checked={!isShittim && isDark}
              disabled={isShittim}
              onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
