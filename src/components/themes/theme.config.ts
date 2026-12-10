/**
 * Default theme that loads when no user preference is set
 * Change this value to set a different default theme
 */
export const DEFAULT_THEME = 'shittim';

// `name` 是下拉里显示的中文名，`value` 对应 styles/themes/*.css 里的 data-theme，不要跟着改
export const THEMES = [
  {
    name: '基沃托斯',
    value: 'shittim'
  },
  {
    name: '陶土',
    value: 'claude'
  },
  {
    name: '靛紫',
    value: 'discord'
  },
  {
    name: '翠绿',
    value: 'supabase'
  },
  {
    name: '黑白',
    value: 'vercel'
  },
  {
    name: '灰阶',
    value: 'mono'
  },
  {
    name: '笔记本',
    value: 'notebook'
  },
  {
    name: '浅绿',
    value: 'light-green'
  },
  {
    name: '禅意',
    value: 'zen'
  },
  {
    name: '星野',
    value: 'astro-vista'
  },
  {
    name: '青碧',
    value: 'whatsapp'
  }
];
