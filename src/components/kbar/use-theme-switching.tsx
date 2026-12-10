import { useRegisterActions } from 'kbar';
import { useTheme } from 'next-themes';
import { useThemeConfig } from '@/components/themes/active-theme';
import { THEMES, themeSupportsDark } from '@/components/themes/theme.config';

const useThemeSwitching = () => {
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
      name: '切换主题',
      shortcut: ['t', 't'],
      section: '主题',
      perform: cycleTheme
    },
    {
      id: 'setLightTheme',
      name: '使用浅色主题',
      section: '主题',
      perform: () => setTheme('light')
    },
    ...(supportsDark
      ? [
          {
            id: 'toggleDarkLight',
            name: '切换深色/浅色模式',
            shortcut: ['d', 'd'],
            section: '主题',
            perform: toggleDarkLight
          },
          {
            id: 'setDarkTheme',
            name: '使用深色主题',
            section: '主题',
            perform: () => setTheme('dark')
          }
        ]
      : [])
  ];

  useRegisterActions(themeActions, [theme, activeTheme, supportsDark]);
};

export default useThemeSwitching;
