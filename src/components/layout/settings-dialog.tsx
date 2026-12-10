'use client';

import { useTheme } from 'next-themes';

import { Icons } from '@/components/icons';
import { useThemeConfig } from '@/components/themes/active-theme';
import { THEMES, themeSupportsDark } from '@/components/themes/theme.config';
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
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { Switch } from '@/components/ui/switch';
import { startThemeTransition } from '@/lib/theme-transition';
import AiSettingsSection from '@/features/standards/ai-settings-section';
import { useSettingsDialog } from '@/lib/settings-dialog-store';
import { SettingsDialogShittim } from './settings-dialog-shittim';

const THEME_ITEMS = THEMES.map((theme) => ({ value: theme.value, label: theme.name }));

export function SettingsDialog() {
  const open = useSettingsDialog((state) => state.open);
  const setOpen = useSettingsDialog((state) => state.setOpen);
  const { activeTheme, setActiveTheme } = useThemeConfig();
  const { resolvedTheme, setTheme } = useTheme();

  const supportsDark = themeSupportsDark(activeTheme);
  const activeThemeName = THEMES.find((theme) => theme.value === activeTheme)?.name ?? activeTheme;
  const isDark = resolvedTheme === 'dark';

  function handleThemeChange(value: string | null) {
    if (value === null) return;
    setActiveTheme(value);
    if (!themeSupportsDark(value)) setTheme('light');
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton tooltip='设置' onClick={() => setOpen(true)}>
            <Icons.settings />
            <span>设置</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>

      {activeTheme === 'shittim' ? (
        <DialogContent className='stg-dialog' showCloseButton={false}>
          <SettingsDialogShittim />
        </DialogContent>
      ) : (
        <DialogContent className='sm:max-w-md'>
          <DialogHeader>
            <DialogTitle>设置</DialogTitle>
            <DialogDescription>调整界面外观与 AI 问答</DialogDescription>
          </DialogHeader>

          <div className='flex flex-col gap-5 py-2'>
            <div className='flex flex-col gap-2'>
              <Label htmlFor='settings-skin'>皮肤风格</Label>
              <Select items={THEME_ITEMS} value={activeTheme} onValueChange={handleThemeChange}>
                <SelectTrigger id='settings-skin' className='w-full'>
                  <SelectValue placeholder='选择皮肤' />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>
                    <SelectLabel>皮肤风格</SelectLabel>
                    {THEME_ITEMS.map((theme) => (
                      <SelectItem key={theme.value} value={theme.value}>
                        {theme.label}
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
                  {supportsDark ? '切换界面的深浅配色' : `${activeThemeName}皮肤不支持暗色模式`}
                </span>
              </div>
              <Switch
                id='settings-dark'
                checked={supportsDark && isDark}
                disabled={!supportsDark}
                onCheckedChange={(checked) =>
                  startThemeTransition(() => setTheme(checked ? 'dark' : 'light'))
                }
              />
            </div>
          </div>
          <div className='border-border border-t pt-5'>
            <AiSettingsSection />
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
