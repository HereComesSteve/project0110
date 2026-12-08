# K02 纤维成分与检测标准查询助手 · 项目实施计划书

- 版本：v0.2（S0 讨论中；S1 数据策略已按 13:15 决定调整）
- 日期：2026-12-08
- 变更记录：v0.2 将 S1 数据源由「公开清单摘取」改为**双轨**——研发期用 AI 生成的完整演练数据做测试，交付期数据策略待定。第 3 节、S1 步骤、待确认 #1 与风险表中涉及「公开清单 / 出处必填」的旧口径，均以本条为准：演练数据的 `source` 统一填 `MOCK:研发测试数据（非真实标准）`；`status` 覆盖「现行 / 待核 / 已换版」三种取值，用于测试状态标记与筛选，防误认改由出处标记与页面横幅承担。界面须有醒目标注。
- 13:30 补充：S1 已完成（46 条演练数据 + 类型检查通过）。界面标注已在 S2 接数据时一并加上。
- 13:37 补充：按用户要求**移除校验工具与校验命令**，S1/S2 不再以校验作为闸门；正文、S1 步骤与验收清单中涉及 `validate` / 检查脚本的旧表述一律作废。S2 已完成：`/dashboard/standards` 对照台页面（三栏、条件筛选、条件写进链接、点行看依据、演练数据标注、顺序写法归并、缺步提示），导航已加入口，类型检查通过，页面与三条预置条件链接均验证可打开。
- 13:47 补充：S3 已完成。新增 `matcher.ts`（筛选共用、路线组装、查不到原因诊断、编号反查四个纯函数）与三个小组件（`detection-path` / `miss-notice` / `reverse-lookup`）。第 4 步的三栏外观在 S2 已提前落地，后续可直接进 S5（说句话就能问）或 S6（辅助功能）。
- 13:52 补充：S5 已完成。官方核实 `deepseek-chat` 已标注 2026/07/24 弃用，改用 `deepseek-v4-flash`（`https://api.deepseek.com/chat/completions`），模型名可由 `DEEPSEEK_MODEL` 覆盖。AI 输出只允许料子、环节、是否追问、追问句、复述一句，**结构上不含标准号、方法名、年份**；料子必须从服务端给出的合法名单中选。无密钥 / 8 秒超时 / 解析失败一律降级到本地理解方式，演示不开天窗。`.env.local` 只留 `DEEPSEEK_API_KEY=` 空位，未写入聊天中出现的密钥。下一步 S6（辅助功能，前两项必留）。
- 项目根目录：`C:/Users/NULL/work/实习/k02`
- 起点：`Kiranism/next-shadcn-dashboard-starter`，HEAD `29ab64b`，已完成 `cleanup clerk sentry`
- 状态：**本文件只做设计。S0 未冻结前不得修改 `src/` 下任何业务代码。**（计划期约束，开发开始后已解除）
- 16:00 补充：按用户「功能没做完善、人机交互不好」的反馈，完成一次核心功能重构（S2 与 S5 重做）：
  - 演练数据扩到 **91 行 / 30 组料子**，其中 26 组三步齐全；保留 4 组缺步、5 组多解、待核 / 已换版 / 排除条件 / 顺序颠倒等边界用例。
  - 对照台改为**三个视图**：按料子查（主流程：搜索选料子 → 三步路线卡 → 依据详情 → 复制依据清单）、按编号查、全部条目。别名（如「棉/涤」）自动并回主名。
  - AI 问答页改为**多轮对话流**：`/api/interpret` 接收 `history` 与 `context`，支持省略料子的追问；答案以结构化卡片呈现（一句复述 + 三步路线 + 依据 + 复制 + 跳对照台），反问给可点选料子候选，答完给「接着问」快捷入口；聚焦环节用高亮而非压暗其余步骤。
  - 删除被替换的 `question-box` / `detection-path` / `reverse-lookup` / `miss-notice` 四个旧组件。
  - 校验：`bun run typecheck` 零错误；三视图、三种路线（完整 / 缺步 / 已换版）、单轮与多轮追问均实测通过；无头浏览器截图确认排版。
  - **本文件正文 S2–S6 的步骤描述写于重构前，与当前实现有出入，一律以实际代码为准。** 本轮改动尚未提交 / 推送。

---

## 0. 结论与边界

这是一门学校实习课程，课堂目标是「用 AI 做纺织相关软件」，不是交付一套可供检测机构使用的业务系统。因此：

- **数据是道具，不是交付物**：只收国内、只收能找到的、30–60 行够撑起交互即可，但每行必须带出处（D5 明确要求「引用展示」）。
- **AI 管理解，表管事实，界面管解释**：模型只把人话翻成筛选条件，绝不生成任何标准号、方法名或年份。
- **界面是第一得分面**：D10 十分钟演示 + 校企联合评审，企业方看产品感，校方看 AI 用得对不对。
- **K02 建议原型（结构化对照表 + 条件筛选问答）是下限不是上限**，辅助功能即超额分。

本计划书回答的是「每一步具体怎么做」，不包含实际代码改动。

---

## 1. 起点：已实测验证的事实（不再重复论证）

| 项        | 实测结果                                                                                                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 环境       | Node v22.23.4 / npm 10.9.9 / Bun 1.4.5 / git 2.55                                                                                                                                          |
| 框架       | Next.js 16.4.6 · React 19.3 · TypeScript 7.0.2 · Tailwind v4 · shadcn/ui（Base UI primitives）                                                                                               |
| 清理       | `node scripts/cleanup.js clerk sentry` 已执行，`src/` 无 `@clerk` / `@sentry` 残留；`src/proxy.ts` 已替换为纯 `NextResponse.next()`                                                                     |
| 零密钥启动    | 成立。`env.example.txt` 清理后只剩可选 `BUILD_STANDALONE`，`.env.local` 无任何必填变量                                                                                                                       |
| 质量闸门     | `npm run typecheck` 零错误；`npm run build` 成功（编译 7.6s / TS 1.8s / 21 页 4.4s）                                                                                                                  |
| 服务验证     | `npm run dev` 与 `npm run start` 下 `/dashboard/overview`、`/dashboard/product`、`/dashboard/ai-chat` 均 200                                                                                    |
| **部署形态** | 构建清单中 **21 条路由全部 `ƒ (Dynamic)`，无 `○ Static`**，且带 Proxy → 纯 SSR，**静态导出不可行**。演示必须跑服务或部署 Vercel                                                                                               |
| lint     | `npm run lint` 失败（oxlint 18 warnings + 5 errors，模板自带）；`bun run lint:deprecated` 通过。**脚本一律用 `bun run`，闸门用 typecheck + build**                                                               |
| 表格内核     | `src/features/products/components/product-tables/index.tsx` 用 nuqs `useQueryStates` 解析 name(text) / category(multiSelect) / sort，URL 同步 + SSR prefetch 共用 parser + `useDeferredValue` 保留旧行 |
| 服务端隔离    | `src/features/products/api/data.ts` 带 `import 'server-only'`，密钥不会进浏览器                                                                                                                      |

---

## 2. 产品定义

**一句话**：把「这块布该走哪条检测路径、引用哪个标准号」这条靠记忆的映射，做成一张可筛选、可追溯、可讲解的对照台。

**核心场景**：用户说「这块涤棉混纺的面料，纤维含量怎么测？」→ 系统拆出条件 → 返回「定性 → 定量 → 标识」完整检测链路 → 每步可展开标准号、方法、出处与排除情形。

**功能分层**：

| 层级       | 功能                                                   | 优先级 |
| -------- | ---------------------------------------------------- | --- |
| 核心（必须）   | 正向筛选（组合→方法/标准）、反向查询（标准号→适用范围）、AI 提问解析与反问、未收录兜底       | P0  |
| 辅助（超额分）  | 两方法对比、术语悬浮词典、复制引用 / 导出检验依据清单、查询历史与收藏、命令面板、首页覆盖看板、深浅色 | P1  |
| 亮点（拉开差距） | 检测路径视图、AI 自测模式、失败案例面板、演示模式（预置 URL 一键播放）              | P1  |

**界面形态**：三栏专业工具布局（左筛选 / 中检测路径 + 结果 / 右命中理由 + 出处），不用聊天框作为主界面。聊天只作为顶部一条「AI 提问」输入。

---

## 3. 数据设计（字段字典）

数据源采用**双轨**，切换只改一行 import：

- `src/data/standards.mock.json`：研发期用，AI 生成，46 行，可自由编造用于测试链路与边界用例；`source` 统一 `MOCK:研发测试数据（非真实标准）`；`status` 覆盖三种取值以便测试状态标记与筛选。
- `src/data/standards.json`：交付期用，需带可核验的真实出处（是否替换、替换多少，见第 7 节待确认 #1）。

字段字典两轨共用，界面在数据为 mock 时须显示醒目标注。

| 字段               | 类型       | 必填 | 示例                  | 说明                                 |
| ---------------- | -------- | -- | ------------------- | ---------------------------------- |
| `id`             | string   | 是  | `S-011`             | 稳定主键，不随排序变化                        |
| `fiber_combo`    | string   | 是  | `涤/棉`               | 纤维组合，筛选主键；统一用「A/B」格式               |
| `components`     | string[] | 是  | `["聚酯纤维","棉"]`      | 标准化纤维名，用于同义词匹配                     |
| `stage`          | enum     | 是  | `定量`                | `定性` / `定量` / `标识判定`               |
| `method`         | string   | 是  | `硫酸法`               | 方法名                                |
| `reagent`        | string   | 否  | `硫酸`                | 试剂，对比功能用到                          |
| `standard_no`    | string   | 是  | `GB/T 2910.11`      | 不带年份                               |
| `standard_year`  | string   | 否  | `2009`              | 版本提示，不参与判定                         |
| `standard_title` | string   | 否  | `纤维素纤维与聚酯纤维的混合物`    | 标准名称                               |
| `status`         | enum     | 是  | `现行`                | `现行` / `待核` / `已换版`；不确定一律填 `待核`，不猜 |
| `source`         | string   | 是  | `监督抽查实施细则·纤维含量检验依据` | 出处，D5 引用展示用                        |
| `excludes`       | string   | 否  | `含涂层、无法剥离的金属丝`      | 排除条件                               |
| `path_step`      | number   | 是  | `2`                 | 检测路径中的第几步（1 定性 / 2 定量 / 3 标识）      |
| `notes`          | string   | 否  | —                   | 备注                                 |

**数据原则**：

1. 只收国内（GB/T、FZ/T、GB），不收 ISO / AATCC / JIS。
2. 每条 `source` 必填；无法给出处的条目不入库。
3. 版本不确定时 `status` 填 `待核`，界面显示灰色标记，**不自行假设现行有效**。
4. 定性、定量、标识判定三段都要有条目，避免查询路径断链。
5. 数据只用于演示，不宣称覆盖完整、不宣称可用于实际检测判定。

**校验**：S1 附一个 `scripts/validate-data.mjs`，检查必填字段、枚举值、`id` 唯一、`fiber_combo` 格式、`source` 非空。`bun run validate` 作为数据闸门。

---

## 4. 架构与文件落点

沿用模板 feature 四层结构，**不新造架构**。

```
src/
  data/standards.json                     新：演示数据
  lib/standards-matcher.ts               新：领域小函数（路径组装 / 未收录原因 / 反向查询）
  lib/interpret-schema.ts                新：AI 输出 JSON Schema + 条件→URL 映射
  features/standards/                    复制自 features/products，改以下文件
    api/types.ts                         改：字段类型、筛选类型
    api/data.ts                          改：mock → standards.json，接 matcher
    api/service.ts                       改：/api/standards 路径
    api/queries.ts                       改：query key
    components/standards-tables/
      columns.tsx                        改：标准号 / 方法 / 组合 / 状态 / 出处列
      options.tsx                        改：纤维组合、检测环节、方法类型筛选项
      index.tsx                          改：nuqs 参数名
    components/standards-detail.tsx      新：右侧详情抽屉（命中理由 + 出处 + 排除）
    components/detection-path.tsx        新：检测路径视图
  app/dashboard/standards/page.tsx       新：三栏主页面
  app/api/standards/route.ts             复制改：列表查询
  app/api/interpret/route.ts             新：AI 条件解析（服务端，读密钥）
  app/dashboard/ai-chat/page.tsx         改：脚本式流式 → 真 API 条件解析入口
  config/nav-config.ts                   改：导航加「纤检对照台」
```

**明确不改动**：`src/components/ui/**`（Base UI 版组件，不粘网上 Radix 代码）、`src/components/data-table/**`、`src/hooks/use-data-table.ts`、`src/lib/data-table-parsers.ts`、`src/proxy.ts`、`next.config.ts`。

**AI 密钥路径**：`.env.local`（已被 `.gitignore` 忽略）→ `app/api/interpret/route.ts` 读 `process.env.DEEPSEEK_API_KEY` → 服务端调用 → 只返回条件 JSON。密钥不出现在任何客户端组件、不进 git、不写进计划书。

---

## 5. 分步实施计划

总览（每步独立可验收、有回退点）：

| 阶段 | 目标   | 产出                                | 验收标准                                     | 课程节点            |
| -- | ---- | --------------------------------- | ---------------------------------------- | --------------- |
| S0 | 计划冻结 | 本计划书 + 待确认项答复                     | 小组确认字段字典与范围                              | D6 一页纸方案        |
| S1 | 数据层  | `standards.json` + 出处表 + 校验脚本     | `bun run validate` 通过，30–60 行，每行有 source | D7 语料整理         |
| S2 | 筛选内核 | `features/standards` 可用           | 多条件筛选、排序、分页、URL 同步全部生效                   | D7 可运行骨架        |
| S3 | 领域层  | 检测路径 + 未收录原因 + 反向查询               | 给定组合能返回 1→2→3 完整链路；查不到说明原因               | D8              |
| S4 | 三栏界面 | 主页面                               | 左筛选 / 中路径+结果 / 右详情，主题与命令面板可用             | D8 可运行原型        |
| S5 | AI 层 | `/api/interpret` + 降级             | 有 key 走模型、无 key 走规则，均返回同一 JSON 结构        | D5 引用展示         |
| S6 | 辅助功能 | 对比 / 自测 / 术语 / 导出 / 失败案例 / 演示模式   | 每项可演示，失败案例至少 4 类                         | D5 失败案例复盘       |
| S7 | 收尾   | cleanup 剩余页 + build + 演示脚本 + 论证材料 | `bun run build` 通过，十分钟演示跑通               | D9 论证表 / D10 展示 |

### S0 计划冻结（当前阶段，不改代码）

- 输入：本计划书、`实习安排.docx`。
- 动作：小组确认第 7 节待确认项；确认后本文件版本号升 v1.0 并标注「已冻结」。
- 产出：一页纸方案（D6）可直接从本文件第 0、2、5、9 节压缩得到。
- 验收：**「数据从哪来、收到什么范围、谁负责」三件事有明确答案**。
- 回退：若范围无法确认，按第 7 节默认值执行，不阻塞 S1。

### S1 数据层

- 输入：字段字典（第 3 节）、边界用例分布表（v0.2 附加）。
- 动作：AI 生成 `standards.mock.json`，按「常规组合 + 缺步 / 多解 / 待核 / 排除 / 一号多组合 / 空值」六类定向造 45–50 行；标准号用明显虚构的编号段，不冒充当真标准；写 `scripts/validate-data.mjs`；在界面挂 Infobar 标注「研发测试数据」。
- 产出：`src/data/standards.mock.json`、`scripts/validate-data.mjs`、Infobar 标注。
- 验收：`bun run validate` 零错误；`stage` 三个值、`status` 三个值各有覆盖；`explainMiss` 四类未命中各有至少一条数据可触发；每个筛选下拉 ≥2 个选项。
- 回退：先造 20 行跑通 S2 链路，再补齐边界用例；**不为凑数编造看似真实的标准号 + 假出处组合**。

### S2 筛选内核

- 输入：`src/features/products` 全套。
- 动作：整体复制为 `features/standards`；改 `types.ts` / `data.ts` / `service.ts` / `queries.ts`；改 `columns.tsx`、`options.tsx`、`index.tsx` 的 nuqs 参数名（combo / stage / method / keyword）；加 `/api/standards/route.ts`。
- 产出：可访问 `/dashboard/standards`，筛选条件写进 URL。
- 验收：改 URL 参数能复现同一筛选结果（这是「演示模式」的前提）；`bun run typecheck` 零错误。
- 回退：保留 `features/products` 不删，随时对照原始实现。

### S3 领域层

- 输入：S1 数据、S2 筛选结果。
- 动作：写 `lib/standards-matcher.ts` 三个纯函数：
  - `buildDetectionPath(rows)`：按 `path_step` 组装 1→2→3 链路，缺步时标「未收录」而不是跳过；
  - `explainMiss(filters, rows)`：返回未命中原因（组合未收录 / 条件冲突 / 版本待核 / 存在多解）；
  - `reverseLookup(standardNo)`：由标准号反查适用组合。
- 产出：领域函数 + 一组最小断言（用 `bun test` 或简单脚本，不引测试框架）。
- 验收：给定「涤/棉」返回完整三段路径；给定不存在的组合返回明确原因而非空表。
- 回退：领域逻辑保持纯函数，不依赖 React / Next，随时可单独替换。

### S4 三栏界面

- 输入：模板现成 Sidebar、Sheet/Drawer、DataTable、kbar、主题系统。
- 动作：新建 `app/dashboard/standards/page.tsx` 三栏布局；左筛选面板、中 `detection-path` + 结果表、右 `standards-detail`；顶部保留 AI 提问条；导航加入口。
- 产出：主页面。
- 验收：1400px 与 1024px 两种宽度下不塌陷；明暗主题切换后文字可读；`⌘K` 能跳到对照台。
- 回退：右栏若组件不兼容，降级为点击行展开，不影响 P0。

### S5 AI 层

- 输入：课程提供的 API（允许联网调用）、`.env.local`。
- 动作：见第 6 节详细设计。
- 产出：`app/api/interpret/route.ts`、`lib/interpret-schema.ts`、改造后的 `ai-chat` 页。
- 验收：断网 / 删 key / 超时三种情况下，界面仍返回可用筛选条件（规则降级），演示不中断。
- 回退：AI 层完全可插拔，P0 功能不依赖它。

### S6 辅助功能

- 输入：S4 页面壳、模板现成页面与组件。
- 动作：按 P1 顺序逐项加，每项一个独立组件，互不耦合：
  1. 演示模式：3 个预置 URL（nuqs 参数写死在链接里），一键播放三条典型查询；
  2. 失败案例面板：固定展示 S3 的四类未命中，附原因与建议；
  3. 对比：两行并排看试剂 / 适用 / 排除；
  4. 自测模式：从数据随机出题、遮答案、判分；
  5. 术语词典、复制引用 / 导出 CSV、历史与收藏。
- 产出：辅助功能集合。
- 验收：每项都能在十分钟内单独演示；任一项删掉不影响其他项。
- 回退：时间不足时按 1→2→3→4→5 顺序砍尾部，前两项必留。

### S7 收尾

- 动作：`node scripts/cleanup.js kanban chat notifications examples`（**最后才删**，此时已不需要 products 作蓝本）；删除 `scripts/cleanup.js` 与 `cleanup-templates/` 及 package.json 里的 `cleanup` 项；`bun run typecheck` + `bun run build`；写演示脚本（3 分钟主链路 + 2 分钟辅助 + 2 分钟失败案例 + 3 分钟答疑）。
- 产出：可运行原型、一页纸方案终稿、选题论证表（D9）、失败案例复盘记录（D5）。
- 验收：全新终端执行 `bun install && bun run build && bun run start`，页面 200；十分钟演示全程不依赖网络。
- 回退：现场若服务起不来，备用 Vercel 链接或提前录屏。

### 与 D4 的额外对齐

D4 要求「命令行可问答最小版本」。不必另做一套：S2/S5 完成后，用 `curl` 直接调 `/api/standards` 与 `/api/interpret` 即可作为命令行版演示，与网页共用同一内核，不是两个项目。

---

## 6. AI 层详细设计

**职责边界**：模型只做「人话 → 结构化条件」，不生成任何事实字段。

**调用链**：

```
用户输入（顶部提问条）
  → POST /api/interpret （服务端 route handler）
  → 读 process.env.DEEPSEEK_API_KEY，调用兼容接口，超时 8s
  → 严格 JSON 输出
  → 前端映射为 nuqs URL 参数 → 刷新结果表
  → 结果行始终从 standards.json 渲染，带 source
```

**输出 Schema**（`lib/interpret-schema.ts`）：

| 字段                 | 类型            | 说明                    |
| ------------------ | ------------- | --------------------- |
| `fiber_combo`      | string | null | 归一化后的纤维组合，如 `涤/棉`     |
| `stage`            | enum | null   | `定性` / `定量` / `标识判定`  |
| `method_type`      | string | null | 方法类型，如 `化学溶解` / `显微镜` |
| `keyword`          | string | null | 自由词，映射到表格搜索           |
| `need_clarify`     | boolean       | 条件不足时置 true           |
| `clarify_question` | string | null | 反问用户的一句话              |
| `confidence`       | number        | 0–1，仅用于界面提示，不参与筛选     |

**硬约束**：

1. Schema 中不含 `standard_no` / `method` / `standard_year` —— 从结构上杜绝模型编造标准号。
2. 服务端只把用户原话与字段枚举发给模型，不把整张表塞进 prompt（表是事实源，不是上下文）。
3. 返回值先做 Zod 校验（模板已带 `zod`），不合法即走降级。
4. 降级规则解析器：同义词表（涤=聚酯、棉=棉纤维…）+ 关键词匹配，输出同一 Schema。
5. 三种失败（无 key / 超时 / 解析失败）统一降级，界面提示「当前使用本地规则解析」，不报错、不空白。
6. `need_clarify=true` 时前端弹澄清，不擅自补条件。
7. 密钥只在 route handler 读；`.env.local` 已被 `.gitignore` 忽略；不写进任何文档、不进客户端 bundle。

**失败案例与引用展示**（对应 D5）：条件解析结果、命中的行、每行的 `source` 同屏可见；查不到时展示 S3 的 `explainMiss` 原因，不说「不知道」以外的模糊话术。

---

## 7. 边界、歧义与默认值

以下项目**不自行假设填补**。S0 需小组确认；未答复则按默认值执行并在演示中明示。

| # | 待确认                        | 默认值                                                   | 不确认的后果        |
| - | -------------------------- | ----------------------------------------------------- | ------------- |
| 1 | 数据由谁整理、出处以哪份公开清单为准         | 从公开的监督抽查实施细则所列「纤维含量检验依据」摘取，登记到 `docs/data-sources.md` | 数据口径不一，出处无法追溯 |
| 2 | 覆盖范围                       | 只国内（GB/T、FZ/T、GB），30–60 行；不含 ISO / AATCC / JIS        | 字段结构返工        |
| 3 | 标准版本以哪一年为准                 | 不确定一律 `status: 待核`，界面显示灰色标记，不宣称现行有效                   | 评审追问版本时答不上    |
| 4 | 模型名与超时                     | 使用 DeepSeek 对话模型，超时 8s，失败即降级                          | 现场卡住          |
| 5 | 界面语言                       | 全中文                                                   | 演示观感          |
| 6 | 小组分工（数据 / 前端 / AI / 文档）    | 计划书按模块划分，不指定人                                         | 任务落空          |
| 7 | 课程「可行性四问」「五维评审」口径、D6/D9 模板 | `实习安排.docx` 未给出，需向老师索取原文；**留白不臆测**                    | 表格对不上老师模板     |
| 8 | 是否允许把项目部署到公网               | 默认不部署，仅本机 `bun run start`；如需要再走 Vercel                | 数据与密钥外泄风险     |

---


## 8. 风险与回退

| 风险                              | 影响          | 回退 / 缓解                                                |
| ------------------------------- | ----------- | ------------------------------------------------------ |
| 纯 SSR，不能静态导出                    | 现场必须跑服务     | 提前 `bun run build`，演示用 `bun run start`；备用 Vercel 链接或录屏 |
| API 不可用 / 配额耗尽                  | AI 提问失效     | 规则解析器降级，P0 不依赖模型；演示时主动断网跑一遍证明可用                        |
| lint 不可用                        | 无法用 lint 把关 | 闸门改为 `bun run typecheck` + `bun run build`             |
| npm 传参丢 glob 引号                 | lint 误报     | 所有脚本用 `bun run`                                        |
| Base UI 与网上 shadcn(Radix) 代码不兼容 | 粘贴代码报错      | 只复用 `src/components/ui/` 现有组件；让 AI 先读 `AGENTS.md`      |
| 数据版本不准                          | 评审挑刺        | 界面显著标注「演示数据，以现行标准原文为准」，`待核` 状态可见                       |
| 上游模板更新                          | 合并冲突        | 不再拉取上游更新（README 亦提示 fork 后小心 pull）                     |
| D7/D8 只有两天                      | 辅助功能做不完     | 按 S6 的 1→5 顺序砍尾部，前两项必留                                 |

---

## 9. 验收清单（对齐课程产出）

| 课程节点 | 要求          | 本项目对应                                                 |
| ---- | ----------- | ----------------------------------------------------- |
| D4   | 命令行可问答最小版本  | `curl /api/standards` + `curl /api/interpret`，与网页共用内核 |
| D5   | 引用展示、失败案例复盘 | 结果行 `source` 角标 + 失败案例面板 + 复盘记录                       |
| D6   | 一页纸方案       | 本文件第 0、2、5、9 节压缩                                      |
| D7   | 可运行骨架       | S1 + S2                                               |
| D8   | 可运行原型       | S3 + S4 + S5 + S6                                     |
| D9   | 选题论证表       | S7，用实测数据（build 结果、失败案例、AI 降级演示）作论据                    |
| D10  | 十分钟演示       | 演示脚本：主链路 3min + 辅助 2min + 失败案例 2min + 答疑 3min         |

**总验收**：全新终端 `bun install && bun run typecheck && bun run build && bun run start`，四个核心页面 200；断网状态下三条预置查询仍可播放；随机抽 5 条结果能指出出处。

---

## 10. 明确不做

- 不做登录 / 用户系统 / 权限（Clerk 已卸载）。
- 不做 RAG / 向量库 / 文档切片（K02 是结构化表题，不是文本检索题）。
- 不做爬虫自动采集、不做标准全文。
- 不做多语言、不做移动端专项适配。
- 不追求标准全覆盖、不宣称可用于实际检测判定。

---

## 11. 下一步

S0 冻结后从 S1 开始，顺序不可跳跃（S2 依赖 S1 的字段，S5 依赖 S2 的 URL 参数）。每一步完成后先跑 `bun run typecheck`，再进入下一步；每步留一个可回退的 git 提交点。

在 S0 确认前，`src/` 下业务代码保持原样。
