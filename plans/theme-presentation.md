# 主题设计演示（HTML 版 PPT）

## Context

- 项目：**纤检对照台**（纤维成分与检测标准查询助手，Next.js 16 仪表盘）。
- 目标：做一份**替代 PPT 的 HTML 演示**，在本机 2560×1440 全屏放映，面向**产品经理**。第一版只讲**主题风格设计**，后续功能章节再追加。
- 已与用户确认的四个决策：
  1. **真实截图 + 精确色板**（不嵌入 iframe，不纯 CSS 复刻产品界面）。
  2. 重点讲**靛紫（discord）** 和**陶土（claude）** 两套，其余一律小图带过。
  3. **独立单文件**，放仓库根目录，图片内联，双击即放映、可微信直接发。
  4. **中性浅色**主视觉（米白 + 墨黑 + 主题色点缀），不与展示的主题抢视觉。

## 已确认的事实（代码依据）

- 11 套主题注册在 `src/components/themes/theme.config.ts`，中文名：基沃托斯（`shittim`，**默认**）、陶土（`claude`）、靛紫（`discord`）、翠绿（`supabase`）、黑白（`vercel`）、灰阶（`mono`）、笔记本（`notebook`）、浅绿（`light-green`）、禅意（`zen`）、星野（`astro-vista`）、青碧（`whatsapp`）。
- 只有基沃托斯 `supportsDark: false`；其余 10 套支持深色（`themeSupportsDark()` 默认 true）。
- 主题切换：`ActiveThemeProvider` 写 `active_theme` cookie + `documentElement` 的 `data-theme`，同一套组件随 CSS 变量整体换肤；切换即时生效并记忆（`src/components/themes/active-theme.tsx`）。
- 基沃托斯是完整皮肤：`globals.css` 的 `skin-*` 工具类在 `[data-theme='shittim']` 下叠加 `public/ui/shittim/*.png` 贴图（卡片、输入框、标签页、按钮），并使用 `public/fonts/shittim/*.woff2` 中文字体与专属黄色主按钮。
- 用户可见范围：游客（`user` 角色）只能访问 `/dashboard/standards`（`defaultRouteAccess()` 中 `user: ['/dashboard/standards']`），`/login` 有**游客登录**按钮（`/api/auth/guest`），无需密码。
- 关键色板（直接引用原 `oklch` 值，零漂移）：
  - 陶土：背景 `oklch(0.9818 0.0054 95.0986)`、主色 `oklch(0.6171 0.1375 39.0427)`（陶土橙）、前景 `oklch(0.3438 0.0269 95.7226)`、圆角 `0.5rem`、标题衬线 `ui-serif, Georgia`。
  - 靛紫：背景 `oklch(0.994 0 0)`、主色 `oklch(0.5772 0.2129 274)`、强调 `oklch(0.94 0.03 277)`、圆角 `0.75rem`、字体 `Google Sans Flex`。
  - 灰阶：主色 `oklch(0.5555 0 0)`、圆角 `0rem`、字体 `Geist Mono`；浅绿：主色 `oklch(0.8871 0.2122 128.5041)`、圆角 `1rem`。
- 可复用工具：全局 `agent-browser`（支持 `set viewport`、`cookies`、`eval`、`screenshot`、`click`）；项目依赖含 `sharp`（压缩截图）；`.env.local` 已存在，`data/auth.json` 已初始化。

## Approach

**单文件 2560×1440 舞台 + 键盘翻页**，图片全部转 WebP 后 base64 内联；不引用任何网络字体/脚本。主视觉中性浅色（#f7f6f3 米白、#141414 墨黑、12 栏留白），主题页让截图与色板自己说话。

### 页面结构（9 页）

1. **封面** — 标签「主题设计 · Theme System」；大标题「一套界面，十一种气质」；副标题「不换骨架，只换品牌语言」；底部 11 个主题色点 + 日期/汇报人占位（可替换）。
2. **设计主张** — 「主题不是换色，是换一套视觉语言」。三张论点卡：统一骨架（页面/交互不变）、全套令牌（色彩/字体/圆角/阴影/图表色同步）、皮肤可插拔（基沃托斯贴图皮肤 vs 其余令牌主题）。右侧放同一按钮/卡片在 3 套主题下的 CSS 小样（用真实 token 渲染）。
3. **主题全景** — 11 宫格：真实截图 + 中文名 + 5 色色点；基沃托斯加「默认」徽章。脚注「截图来自纤检对照台真实界面，色板取自主题样式」。
4. **陶土 · 纸感与温度**（claude） — 左大截图，右：色板条（底色/主色/前景/图表）、关键词「米色纸感 · 陶土橙 · 衬线标题」、适用场景「长时间阅读、检测报告、偏传统行业」。
5. **靛紫 · 清晰与锐度**（discord） — 左大截图，右：色板 + 「高饱和靛紫 · Google Sans Flex · 0.75rem 圆角 · 深色对比强」、适用场景「科技感、年轻团队、屏幕演示」。
6. **其余主题一览** — 8 张小卡（黑白、灰阶、翠绿、笔记本、浅绿、禅意、星野、青碧）：截图 + 名称 + 一句话 + 色点。
7. **深色模式** — 「同一主题，也有夜晚的一面」：陶土/靛紫两张深色大图对照；说明 10/11 套支持深色，基沃托斯为固定浅色皮肤；快捷键 `⌘⇧D`。
8. **切换体验** — 「换主题，不必离开正在做的事」：CSS 复刻的主题下拉面板小样 + 三点（即时生效无刷新、记住选择、图表色随主题）。附 ⌘⇧D / D D 快捷键。
9. **结尾** — 「下一章：功能」占位三项（纤检对照台 / AI 问答 / 任务看板）+ 谢谢。

## 素材采集（实施阶段，计划期不启动服务）

1. `bun run dev`（端口 3000）。
2. `agent-browser`：
   - `set viewport 2560 1440`；`open http://localhost:3000/login`；点击「游客登录」；等待跳转 `/dashboard/standards`。
   - 打开 `?combo=涤/棉`（首个料子组合，URL 编码），`wait` 稳定后 `window.scrollTo(0,0)`。
   - 对 11 套主题循环：`eval document.cookie='active_theme=<value>; path=/'` → `reload` → `wait 800` → 截图到 `docs/presentation/assets/<value>.png`。
   - 深色：`eval localStorage.theme='dark'` → reload → 截 `claude-dark`、`discord-dark`；结束恢复 `localStorage.theme='light'` 和 `active_theme=shittim`。
   - 截图前确认 AI 浮动面板/弹层不遮挡；必要时点掉或等动画结束。
3. 用 `sharp` 把 2560×1440 PNG 压成 1280×720 WebP（q≈82）；大图（第 4/5/7 页）用 1600×900。目标总体积 ≤ 1.8MB，单文件 base64 后 ≤ 2.5MB。
4. 若 2560 宽布局显得空旷，改用 1920×1080 视口截图（布局更接近真实笔记本）。

## 技术实现要点

- `docs/presentation/assets/` 存 WebP 源文件；`scripts/build-presentation.mjs` 读取模板 + 图片 → 输出根目录 `主题设计演示.html`（图片 base64、一次性生成，后续换图可重跑）。
- 舞台固定 `2560px × 1440px`，`transform: scale(min(vw/2560, vh/1440))` 居中；F11 全屏即 1:1。
- 翻页：`←/→`、`空格`、`PageUp/PageDown`、`Home/End`；右下角页码 + 顶部进度条；URL `#n` 可直达；`O` 键可选缩略图（若时间允许）。
- 排版基线（2560 宽）：页边距 160px，主标题 132px，页标题 84px，正文 34–38px，说明 28px；中文 `Microsoft YaHei`，英文/数字 `Segoe UI`。
- 截图用 `border-radius: 12px` + 细边框 + 柔和阴影，模拟产品窗口；深色页用深底色衬托。
- 颜色一律用主题原 `oklch()` 值（现代 Chromium/Edge 原生支持），不做 hex 转换，避免偏色。
- 动效：页切换 180ms 淡入 + 8px 位移；尊重 `prefers-reduced-motion`。
- 不引入任何依赖/网络资源；`file://` 双击可用。

## Files to modify

- `主题设计演示.html`（新建，交付物）
- `scripts/build-presentation.mjs`（新建，生成脚本）
- `docs/presentation/assets/*.webp`（新建，11 浅色 + 2 深色）
- `docs/presentation/README.md`（可选，一句说明如何重新生成）
- `plans/theme-presentation.md`（本计划）

## Steps

- [ ] 启动 dev server，验证 agent-browser 能游客登录并截 standards 页
- [ ] 批量截取 11 套浅色 + 2 套深色截图，压缩为 WebP
- [ ] 写生成脚本与 HTML 模板（舞台、翻页、字体、色板组件）
- [ ] 填 9 页内容（封面、主张、全景、陶土、靛紫、其余、深色、切换、结尾）
- [ ] 生成单文件并用 2560×1440 逐页截图自查
- [ ] 断网 + 键盘翻页 + 文件体积检查

## Verification

- 2560×1440 全屏逐页截图检查：无滚动条、无裁切、最小字号 ≥ 28px、截图文字可读。
- 断网后 `file://` 打开，11 张截图与色板全部显示，无请求失败。
- 方向键/空格/PageUp/PageDown/Home/End 正常；`#n` 直达正确。
- 单文件大小 ≤ 3MB，微信/邮件可发送。
- 色板与 `src/styles/themes/*.css` 的 `--primary` 等值逐项核对一致。
