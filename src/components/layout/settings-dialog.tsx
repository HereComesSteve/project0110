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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSettingsDialog, type SettingsSection } from '@/lib/settings-dialog-store';
import { startThemeTransition } from '@/lib/theme-transition';
import AiSettingsSection from '@/features/standards/ai-settings-section';
import { SettingsDialogShittim } from './settings-dialog-shittim';
import { SettingsManageSection } from './settings-manage-section';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
const THEME_ITEMS = THEMES.map((theme) => ({ value: theme.value, label: theme.name }));

const SECTIONS: { value: SettingsSection; label: string; icon: typeof Icons.palette }[] = [
  { value: 'theme', label: '主题', icon: Icons.palette },
  { value: 'ai', label: 'AI', icon: Icons.sparkles },
  { value: 'manage', label: '管理', icon: Icons.userPen }
];

export function SettingsDialog() {
  const t = useTranslations();
  const open = useSettingsDialog((state) => state.open);
  const section = useSettingsDialog((state) => state.section);
  const openSettings = useSettingsDialog((state) => state.openSettings);
  const setOpen = useSettingsDialog((state) => state.setOpen);
  const setSection = useSettingsDialog((state) => state.setSection);
  const { activeTheme } = useThemeConfig();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton tooltip={t('设置')} onClick={() => openSettings('theme')}>
            <Icons.settings />
            <span>
              <T>设置</T>
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>

      {activeTheme === 'shittim' ? (
        <DialogContent className='stg-dialog' showCloseButton={false}>
          <SettingsDialogShittim key={section} />
        </DialogContent>
      ) : (
        <DialogContent className='flex h-[80dvh] flex-col gap-0 overflow-hidden p-0 sm:h-[32rem] sm:max-w-2xl'>
          <DialogHeader className='px-4 pt-4 pb-3 pr-12'>
            <DialogTitle>
              <T>设置</T>
            </DialogTitle>
            <DialogDescription>
              <T>调整界面外观与 AI 问答</T>
            </DialogDescription>
          </DialogHeader>

          <Tabs
            orientation='vertical'
            value={section}
            onValueChange={(value) => setSection(value as SettingsSection)}
            className='min-h-0 min-w-0 flex-1 flex-row gap-0 overflow-hidden border-t'
          >
            <TabsList
              variant='line'
              className='h-auto w-28 shrink-0 self-stretch flex-col gap-1 border-r p-2 sm:w-32'
              aria-label={t('设置分区')}
            >
              {SECTIONS.map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className='w-full justify-start gap-2 px-2 py-1.5'
                >
                  <Icon />
                  <span>
                    <T>{label}</T>
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent
              value='theme'
              keepMounted
              className='min-w-0 min-h-0 flex-1 overflow-y-auto p-4'
            >
              <ThemeSettingsForm />
            </TabsContent>

            <TabsContent
              value='ai'
              keepMounted
              className='min-w-0 min-h-0 flex-1 overflow-y-auto p-4'
            >
              <AiSettingsSection />
            </TabsContent>

            <TabsContent
              value='manage'
              keepMounted
              className='min-w-0 min-h-0 flex-1 overflow-y-auto p-4'
            >
              <SettingsManageSection />
            </TabsContent>
          </Tabs>
        </DialogContent>
      )}
    </Dialog>
  );
}

function ThemeSettingsForm() {
  const t = useTranslations();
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
    <div className='flex flex-col gap-4'>
      <div className='flex flex-col gap-1'>
        <span className='text-sm font-medium'>
          <T>主题</T>
        </span>
        <span className='text-muted-foreground text-xs'>
          <T>选择界面皮肤与深浅配色</T>
        </span>
      </div>

      <div className='flex flex-col gap-2'>
        <Label htmlFor='settings-skin'>
          <T>皮肤风格</T>
        </Label>
        <Select
          items={THEME_ITEMS.map((item) => ({ ...item, label: t(item.label) }))}
          value={activeTheme}
          onValueChange={handleThemeChange}
        >
          <SelectTrigger id='settings-skin' className='w-full'>
            <SelectValue placeholder={t('选择皮肤')} />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectGroup>
              <SelectLabel>
                <T>皮肤风格</T>
              </SelectLabel>
              {THEME_ITEMS.map((theme) => (
                <SelectItem key={theme.value} value={theme.value}>
                  {t(theme.label)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className='border-border flex items-center justify-between gap-4 rounded-lg border p-3'>
        <div className='flex flex-col gap-1'>
          <Label htmlFor='settings-dark'>
            <T>暗色模式</T>
          </Label>
          <span className='text-muted-foreground text-xs'>
            {supportsDark ? '切换界面的深浅配色' : `${t('当前主题不支持暗色模式')}`}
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
  );
}
