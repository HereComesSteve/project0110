import { useRegisterActions } from 'kbar';
import { useTheme } from 'next-themes';
import { useThemeConfig } from '@/components/themes/active-theme';
import { THEMES, themeSupportsDark } from '@/components/themes/theme.config';

import { useTranslations } from 'next-intl';
const useThemeSwitching = () => {
  const t = useTranslations();
  const { theme, setTheme } = useTheme();
  const { activeTheme, setActiveTheme } = useThemeConfig();
  const supportsDark = themeSupportsDark(activeTheme);

  const toggleDarkLight = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const cycleTheme = () => {
    const currentIndex = THEMES.findIndex((t) => t.value === activeTheme);
    const nextIndex = (currentIndex + 1) % THEMES.length;
    setActiveTheme(THEMES[nextIndex].value);
  };

  const themeActions = [
    {
      id: 'cycleTheme',
      name: t('切换主题'),
      shortcut: ['t', 't'],
      section: t('主题'),
      perform: cycleTheme
    },
    {
      id: 'setLightTheme',
      name: t('使用浅色主题'),
      section: t('主题'),
      perform: () => setTheme('light')
    },
    ...(supportsDark
      ? [
          {
            id: 'toggleDarkLight',
            name: t('切换深色/浅色模式'),
            shortcut: ['d', 'd'],
            section: t('主题'),
            perform: toggleDarkLight
          },
          {
            id: 'setDarkTheme',
            name: t('使用深色主题'),
            section: t('主题'),
            perform: () => setTheme('dark')
          }
        ]
      : [])
  ];

  useRegisterActions(themeActions, [theme, activeTheme, supportsDark]);
};

export default useThemeSwitching;
