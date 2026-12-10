# 演示扩展为 5 个模块

## Context

第一版只讲主题设计（9 页，已完成）。现在要覆盖产品四大功能：仪表盘、纤检对照台、用户管理、AI 问答，与主题设计组成 5 个模块。仍是单文件 HTML，面向产品经理，讲「有什么、怎么用」，不讲实现。用户指定：**模块切换放在左下角，点击切换**。

已确认（用户答复）：

- 每个功能模块 **2 页**（功能总览 + 细节），总 9 + 8 = **17 页**。
- 顺序：**主题设计第一**，其余按 仪表盘 → 纤检对照台 → 用户管理 → AI 问答。
- 截图用 **admin（超级管理员）** 登录，拿到完整侧栏与用户表格。
- AI 问答用**用户提供的 DeepSeek key** 在浏览器端配置，截真实问答。

## 现状（代码事实）

- 产物 `主题设计演示.html`（1.0 MB），由 `docs/presentation/template.html` + `scripts/build-presentation.mjs` 生成，图片内联 WebP。
- 现有导航：左下 `‹ ›` 按钮 + 提示，右下页码，底部进度条。JS 单页切换 `show(n)`。
- 路由与内容：
  - `/dashboard/overview`：卡片「收录料子 / 标准现行率 / 常用方法 / 成分占比」，数据 `src/features/overview/fiber-data.ts`。实测：91 条、现行 82（90%）、33 种组合、15 种方法；方法 TOP5 = 含量标识核对 26、显微镜法 17、硫酸法 8、甲酸/氯化锌法 7、次氯酸盐法 4；状态 现行 82 / 待核 6 / 已换版 3。
  - `/dashboard/standards`：左侧组合列表 + 三步卡片 + 标准详情（已有截图 raw-discord.png）。
  - `/dashboard/users`：表格 + `UserFormSheetTrigger` 新增抽屉 + 角色。
  - `/dashboard/accounts`：`RoleAccessMatrix`（角色可见页面矩阵）+ `AccountsManager`，仅 superadmin。
  - `/dashboard/ai-query`：`src/features/standards/ai-query-panel.tsx`；答案结构 = 摘要 + 「共 N 步 · M 条依据」+ 组合/阶段/解析来源标签 + 3 张 StepCard + 追问 chip（看完整路线 / 定性 / 定量 / 标识合规）；支持 `?q=` 预填与浏览器端密钥配置（`useAiConfigStore`）。
- 登录：`POST /api/auth/login`（用户名+密码），`data/auth.json` 里 admin 为 superadmin。只有 superadmin 有 `manageUsers`。
- 角色：superadmin（全部能力）/ admin（查看+修改纤维数据）/ user（只看对照台）；`defaultRouteAccess` 普通用户仅 standards。

## 导航改造

```
左下角  [01 主题设计] [02 仪表盘] [03 纤检对照台] [04 用户管理] [05 AI 问答]
右下角  ‹  ›   03 纤检对照台 · 2/2
底部    模块内进度条
```

- tab 小字 20px，当前项 accent 文字 + 2px accent 下划线；未选中 `--ink-3`，hover `--ink`。
- 深色页（主题模块第 7 页）沿用现有 `body.dark-chrome` 反色机制，tab 一并反色。
- 交互：点击 tab 切模块（回到该模块上次停留页）；`←`/`→`/空格 在模块内翻页，到边界自动进入相邻模块；`1`–`5` 直切模块；`Home`/`End` 到模块首尾。
- hash 改为 `#m<模块>-<页>`，如 `#m3-2`；打开时解析。
- 页码文案 `03 纤检对照台 · 2/2`；进度条按模块内页数。
- 实现：slide 加 `data-mod`，JS 分组为 `modules = [{key,name,slides}]`，`show(m,p)` 统一处理 active、chrome 反色、hash、进度条。

## 新页面内容

### 模块 2 · 仪表盘（2 页）

- **D1 一屏看清这一批数据**：左侧全页截图，右侧 4 条
  - 检测条目总量与成分趋势（91 条，按纤维成分拆分折线）
  - 常用方法分布（15 种，TOP5 条形）
  - 收录料子与现行率（33 种组合，90% 现行环形）
  - 成分占比（饼图）
- **D2 数字都从对照台来**：4 个数字卡（91 条 / 82 现行 / 33 种组合 / 15 种方法）+ 状态分布条（现行 82 · 待核 6 · 已换版 3）+ 一句「指标全部实时统计对照台数据，不需要二次录入」。

### 模块 3 · 纤检对照台（2 页）

- **S1 按纤维组合，查标准做法**：复用 raw-discord.png 大图，4 条：33 种组合快速检索、三步方法路线、标准详情（编号/年份/状态/适用范围）、状态与「不适用」提示。
- **S2 一次查清三步**：三步卡片局部裁切 + 定性 → 定量 → 标识核对说明 + 场景标签（新员工培训 / 客户问询 / 抽检复核）。

### 模块 4 · 用户管理（2 页）

- **U1 账号、角色、权限一处管**：/dashboard/users 全页截图 + 4 条：用户列表与搜索、新增用户抽屉、三级角色、内置账号保护。
- **U2 谁能看哪一页**：/dashboard/accounts 截图（账号管理 + 角色可见页面矩阵）+ 说明：按角色勾选页面，保存即生效；普通用户默认只看对照台。

### 模块 5 · AI 问答（2 页）

- **A1 用大白话问，给出可核对的答案**：问「涤棉混纺的含量怎么测」后的完整对话截图 + 4 条：自然语言提问、结构化答案（结论 + 三步 + 依据条数）、引用标准与年份、一键在对照台打开。
- **A2 答案是怎么组织的**：拆解卡片（摘要 / 三步 / 依据条数 / 追问 chip）+ 本地解析 vs AI 解析说明 + 可配置自己的模型密钥。

## 截图清单（1920×1080，admin 登录，隐藏 nextjs-portal 与 .tsqd-parent-container）

| 文件 | 页面 | 备注 |
| --- | --- | --- |
| `raw-overview.png` | `/dashboard/overview` | 等并行路由图表加载完 |
| `raw-users.png` | `/dashboard/users` | 列表页 |
| `raw-users-sheet.png` | 同上 + 新增抽屉 | 可选，U1 用 |
| `raw-accounts.png` | `/dashboard/accounts` | 权限矩阵 |
| `raw-ai-query.png` | `/dashboard/ai-query?q=涤棉混纺的含量怎么测` | 先配置 key，等答案渲染完 |

局部图由构建脚本用 sharp `extract` 从 raw 裁出（S2 三步卡片、A2 答案区），避免额外截图步骤。

## 文件改动

- `docs/presentation/template.html`：5 个模块容器（slide 加 `data-mod`）、左下 tab、右下翻页与页码、JS 重写（分组/切模块/hash/键盘）、新增 8 页。
- `scripts/build-presentation.mjs`：`NAMES` 增加 5 张新图；新增 `CROPS`（raw → 局部裁剪，输出到 assets/img）。
- `docs/presentation/assets/raw-*.png`：新增上述截图。
- `主题设计演示.html`：重新构建。
- `docs/presentation/README.md`：补模块导航与新增截图的说明。

## 验证

1. `node scripts/build-presentation.mjs` 无缺图报错，体积记录。
2. 2560×1440 逐页截图目检 17 页（重点：新 8 页、tab 与页码位置、深色页 tab 反色）。
3. 1920×1080 抽查封面与一页功能页（缩放 0.75 满屏）。
4. 交互：点击 5 个 tab、`1`–`5`、`←`/`→` 跨模块、`Home`/`End`、`#m4-2` 直达。
5. 断网打开；grep 确认无 http 外链。
