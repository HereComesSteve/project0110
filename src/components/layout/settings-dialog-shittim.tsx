'use client';

import { useState } from 'react';
import { useTheme } from 'next-themes';
import Image from 'next/image';
import { IconBrandGithub, IconExternalLink, IconPalette } from '@tabler/icons-react';
import pkg from '../../../package.json';

import { useThemeConfig } from '@/components/themes/active-theme';
import { THEMES, themeSupportsDark } from '@/components/themes/theme.config';
import { DialogClose, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { startThemeTransition } from '@/lib/theme-transition';
import { useSettingsDialog, type SettingsSection } from '@/lib/settings-dialog-store';
import AiSettingsSection from '@/features/standards/ai-settings-section';
import { StgCard, StgSectionTitle, StgYesNo } from './settings-shittim-parts';
import { SettingsManageSection } from './settings-manage-section';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
const THEME_ITEMS = THEMES.map((theme) => ({ value: theme.value, label: theme.name }));

const REPO_URL = 'https://github.com/Kano-u/fiberboard';

type SettingsTab = 'general' | 'ai' | 'manage' | 'about';

const TABS: { value: SettingsTab; label: string }[] = [
  { value: 'general', label: '通用' },
  { value: 'ai', label: 'AI 问答' },
  { value: 'manage', label: '管理' }
];

/** 打开设置时定位到的页签：AI / 管理直接对应，其余回落到通用。 */
function tabForSection(section: SettingsSection): SettingsTab {
  return section === 'ai' || section === 'manage' ? section : 'general';
}

/** 基沃托斯风格设置弹窗内容，渲染在 .stg-dialog 面板内 */
export function SettingsDialogShittim() {
  const t = useTranslations();
  const section = useSettingsDialog((state) => state.section);
  const [tab, setTab] = useState<SettingsTab>(tabForSection(section));
  const { activeTheme, setActiveTheme } = useThemeConfig();
  const { resolvedTheme, setTheme } = useTheme();

  // 聊天窗「配置模型」按钮会带 section='ai' 打开，自动定位到 AI 页签
  const [prevSection, setPrevSection] = useState(section);
  if (section !== prevSection) {
    setPrevSection(section);
    setTab(tabForSection(section));
  }

  const supportsDark = themeSupportsDark(activeTheme);
  const activeThemeName = THEMES.find((theme) => theme.value === activeTheme)?.name ?? activeTheme;
  const isDark = resolvedTheme === 'dark';

  function handleThemeChange(value: string | null) {
    if (value === null) return;
    setActiveTheme(value);
    if (!themeSupportsDark(value)) setTheme('light');
  }

  return (
    <>
      <header className='stg-header'>
        <Image
          src='/ui/shittim/settings-gears.png'
          alt=''
          width={256}
          height={256}
          className='stg-header-gears'
        />
        <DialogTitle className='stg-title'>
          <T>设置</T>
        </DialogTitle>
        <DialogClose
          render={<button type='button' className='stg-close' aria-label={t('关闭')} />}
        />
      </header>
      <DialogDescription className='sr-only'>
        <T>调整界面外观与 AI 问答</T>
      </DialogDescription>

      <div className='stg-body'>
        <nav className='stg-rail' aria-label='设置分类'>
          {TABS.map(({ value, label }) => (
            <button
              key={value}
              type='button'
              className='stg-tab'
              data-active={tab === value}
              onClick={() => setTab(value)}
            >
              <T>{label}</T>
            </button>
          ))}
          <button
            type='button'
            className='stg-tab stg-tab-about'
            data-active={tab === 'about'}
            onClick={() => setTab('about')}
          >
            <T>关于</T>
          </button>
        </nav>

        <div className='stg-content'>
          {tab === 'general' && (
            <>
              <StgSectionTitle>
                <T>界面外观</T>
              </StgSectionTitle>
              <StgCard
                title={t('皮肤风格')}
                description='选择纤检对照台的界面皮肤'
                row
                watermark={<IconPalette />}
              >
                <Select items={THEME_ITEMS} value={activeTheme} onValueChange={handleThemeChange}>
                  <SelectTrigger className='stg-select' aria-label={t('皮肤风格')}>
                    <SelectValue placeholder={t('选择皮肤')} />
                  </SelectTrigger>
                  <SelectContent className='stg-select-content' alignItemWithTrigger={false}>
                    <SelectGroup>
                      <SelectLabel>
                        <T>皮肤风格</T>
                      </SelectLabel>
                      {THEME_ITEMS.map((theme) => (
                        <SelectItem key={theme.value} value={theme.value}>
                          {theme.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </StgCard>

              <StgCard
                title={t('暗色模式')}
                description={
                  supportsDark ? '切换界面的深浅配色' : `${activeThemeName}皮肤不支持暗色模式`
                }
              >
                <StgYesNo
                  label={t('暗色模式')}
                  value={supportsDark && isDark}
                  disabled={!supportsDark}
                  onChange={(checked) =>
                    startThemeTransition(() => setTheme(checked ? 'dark' : 'light'))
                  }
                />
              </StgCard>
            </>
          )}

          {tab === 'ai' && (
            <>
              <StgSectionTitle>
                <T>AI 问答</T>
              </StgSectionTitle>
              <AiSettingsSection variant='shittim' />
            </>
          )}

          {tab === 'manage' && (
            <>
              <StgSectionTitle>
                <T>管理</T>
              </StgSectionTitle>
              <SettingsManageSection />
            </>
          )}

          {tab === 'about' && (
            <>
              <StgSectionTitle>
                <T>关于本软件</T>
              </StgSectionTitle>
              <StgCard title={t('纤检对照台')} description={t('纤维成分与检测标准查询助手')}>
                <div className='stg-about-row'>
                  <span className='skin-chip stg-version'>v{pkg.version}</span>
                  <a className='stg-link' href={REPO_URL} target='_blank' rel='noreferrer'>
                    <IconBrandGithub />
                    github.com/Kano-u/fiberboard
                    <IconExternalLink />
                  </a>
                </div>
              </StgCard>
              <StgCard
                title={t('数据说明')}
                description={t(
                  '收录的是研发演练数据，不是真实检测标准，仅用于课程演示与产品验证，请勿作为检测依据。'
                )}
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}
