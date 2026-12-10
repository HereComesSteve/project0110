# PR #2 评审：三级角色权限系统（zcz376 → fiberboard:main）

## Context

- PR：<https://github.com/Kano-u/fiberboard/pull/2>，作者 zcz376，分支 `zcz376/project0110:feat/auth-rbac`
- 7 个 commit，25 文件，+1272 / -13，base = 本地 `main` 的 `b4019ac3`
- 目标：零新增依赖的文件存储认证（`data/auth.json`）+ 三级角色（superadmin / admin / user）+ 登录页 + 用户管理页 + 侧边栏/⌘K 按角色过滤

### 合并可行性（已实测，只读）

- `git merge-tree --write-tree main refs/tmp/pr2` → 干净合并，无冲突
- PR 分支从 `48ef8b9` 分出，落后 main 两个 settings commit（`64172aa`、`b4019ac`）。
  因此 GitHub 网页 diff 会显示 `src/components/layout/settings-dialog.tsx` 等被删除——**这是三点 diff 的假象，合并结果保留设置弹窗**（已核对合并后 `src/components/layout/app-sidebar.tsx` 同时含 `AboutDialog` + `SettingsDialog` + `NavUser`）
- 但建议先让作者 rebase 到 main，否则网页 diff 永远不可读，容易误审

## 结论

架构方向可用（服务端 `getSession()` 为唯一鉴权边界 + proxy 只做乐观跳转），实现质量中等。**不建议原样合并**，下面 5 条是合并前必须处理的。

## 阻断项（合并前必须修）

1. **默认口令 `admin/admin` 硬编码在种子数据里，且登录页明示给人看**
   - `src/lib/auth/store.ts` `seedDb()` → `hashPassword('admin')`
   - `src/features/auth/components/login-form.tsx` 底部提示直接写出 admin/admin
   - 改法：种子密码从 `AUTH_BOOTSTRAP_PASSWORD` 读取（缺省则拒绝启动或生成随机密码打到日志一次），并加「首次登录必须改密」标记（`AccountRecord.mustChangePassword`），登录页不再展示凭据

2. **开放重定向**：`src/features/auth/components/login-form.tsx`
   `window.location.href = next?.startsWith('/') ? next : '/dashboard/standards'`
   `next=//evil.com` 以 `/` 开头，会被跳去外站。改为 `next.startsWith('/') && !next.startsWith('//') && !next.includes('\\')`（或用 `URL` 解析后比对 origin）

3. **改密码不吊销会话**：`src/lib/auth/store.ts` `updateAccount()` 的 password 分支只替换 `passwordHash`，该用户已登录的 token 继续有效。密码被重置后旧 token 必须失效（`db.sessions = db.sessions.filter(s => s.uid !== id)`）

4. **auth.json 非原子写入 + 损坏即重置为种子**
   - `persistDb()` 直接 `writeFile`，进程中途被杀 → JSON 截断
   - `loadDb()` 解析失败 → 直接 `seedDb()` 并覆盖文件 → **所有账号丢失**
   - 改法：写 `auth.json.tmp` + `rename`；解析失败时抛错（或备份坏文件为 `auth.json.corrupt-<ts>`）而不是静默重新播种

5. **`AUTH_COOKIE_SECURE` 未进 `env.example.txt`，且默认 false**
   - 生产 HTTPS 下 `secure` 默认关闭，cookie 可被明文链路截获
   - 改法：`secure: process.env.AUTH_COOKIE_SECURE !== 'false'`（默认开，本地可关）或 `process.env.NODE_ENV === 'production'`，并写入 `env.example.txt`

## 应修（可以合并后跟一个 commit）

6. **登录无限流**：`src/app/api/auth/login/route.ts` 无任何节流，admin/admin 默认账号等于敞开暴力破解。至少做内存级「同 IP + 同用户名 N 次失败锁 M 分钟」
7. **会话 token 明文落盘**：`data/auth.json` 的 `sessions[].token` 是原始 cookie 值。建议存 `sha256(token)`，查找时哈希后比对
8. **过期会话只在 `createSession()` 时清理**：`findAccountByToken()` 读时过滤了过期项但不写回，文件会持续增长（每次登录清一次，可接受但建议顺手 prune）
9. **权限边界只覆盖 `/dashboard/accounts`**：`viewStandards` 从未被校验，普通用户可直达 `/dashboard/product`、`/dashboard/kanban` 等。本次由「超管配置角色可见页面」收口，见下节。
10. **用户管理页绕过项目约定的数据层**：`src/features/accounts/components/accounts-manager.tsx` 用 `useEffect` + 裸 `fetch`，没有 `features/accounts/api/{types,data,service,queries}.ts` + TanStack Query（AGENTS.md 强制）。另外 `load()` 与初始 `useEffect` 是两份重复的同一请求，删掉一份
11. **`window.confirm` 删用户**：项目已有 `src/components/ui/alert-dialog.tsx`，换成受控 AlertDialog
12. **开发备注泄露到正式界面**：`src/features/auth/components/role-banner.tsx` 的「纤维数据编辑界面将在权限系统之后接入」应删
13. **命名冲突**：既有 `/dashboard/users`（mock 用户管理，导航名「用户管理」）与新增 `/dashboard/accounts`（「用户与权限」）并存，客户会混淆
14. **类型重复**：`AuthUser`（`src/lib/auth/session.ts`）与 `SessionUser`（`src/components/layout/auth-provider.tsx`）字段完全相同，收敛成一个

## 建议（nit）

- `src/proxy.ts` 拼 `next` 参数时丢了 query string（`?view=all` 登录后丢失）
- `src/app/api/accounts/route.ts` 用户名重复返回 400，语义上应 409
- 用户名/密码无长度上限（scryptSync 会被超长口令拖慢）
- `src/hooks/use-nav.ts` 的 `meetsRole` / `access.role` 无任何导航项使用，属预留代码
- `role-banner.tsx` 的「· 已授权」是死文案
- 自研 vs 第三方已定：保留自研并加固，不再讨论换库

## 已定决策

- 处理方式：**我们接手修复**，PR #2 只作参考，不从作者分支直接合并
- 认证内核：**保留自研 + 加固**，不引第三方（Auth.js / Better Auth 出局）
- 权限边界：**超管在界面上配置「管理员 / 普通用户各能看到哪些页面」**，数据驱动，不是写死 `access: { permission }`

## 新功能：超管配置角色可见页面

模型：`data/auth.json` 增 `routeAccess: { admin: string[], user: string[] }`（元素为导航 url，如 `/dashboard/product`）。superadmin 恒为全部；`/dashboard/accounts` 恒为超管专属。

单一真源：可配置清单从 `navGroups` 扁平化得到（新增 `src/lib/nav-routes.ts` 的 `flattenRouteGroups(navGroups): RouteDef[]`），不另抄一份页面列表。

服务端强制（不是只隐藏菜单）：
- `src/proxy.ts` 用 `NextResponse.next({ request: { headers } })` 注入 `x-pathname`（顺手修掉 `next` 丢 query 的问题）
- `src/app/dashboard/layout.tsx` 读 `(await headers()).get('x-pathname')`，不在 `getAllowedRoutes(role)` 内 → 渲染统一「无访问权限」页（不 redirect，避免闪跳）
- `/dashboard/accounts` 保留既有 `hasPermission(role, 'manageUsers')` 双保险

客户端同步：root layout 已有 `getSession()`，同时取 `getAllowedRoutes(role)` 传给 `AuthProvider`；`use-nav.ts` 的 `isAllowed` 增加「url ∈ allowedRoutes」判定。改完权限后用户下一次请求即生效（RSC 重渲染）。

API：`src/app/api/access/route.ts` GET / PUT，`hasPermission(role,'manageUsers')` 才放行；走 `src/features/access/api/{types,data,service,queries}.ts` 四件套 + TanStack Query，`data.ts` 只转调 `src/lib/auth/store.ts` 新增的 `getRouteAccess()` / `setRoleRoutes(role, routes)`。

UI：`src/features/access/components/role-access-matrix.tsx` — 两列（管理员 / 普通用户）× 页面复选框，`<Button isLoading>` 保存，`useMutation` + `onSettled` 失效 `accessQueries.all()`，挂在 `/dashboard/accounts` 页底部。

## 待改文件

认证加固：
- `src/lib/auth/store.ts` — 原子写（tmp + rename）、坏文件不重新播种、改密踢会话、`AUTH_BOOTSTRAP_PASSWORD` 种子、过期会话 prune、`getRouteAccess()/setRoleRoutes()`
- `src/lib/auth/constants.ts` — `DEFAULT_ROUTE_ACCESS`、类型
- `src/app/api/auth/login/route.ts` — 失败节流
- `src/features/auth/components/login-form.tsx` — 重定向白名单（拒 `//`）、删除明文凭据提示
- `env.example.txt` — `AUTH_COOKIE_SECURE`、`AUTH_BOOTSTRAP_PASSWORD`

角色可见页面：
- 新增 `src/lib/nav-routes.ts`、`src/app/api/access/route.ts`、`src/features/access/api/{types,data,service,queries}.ts`、`src/features/access/components/role-access-matrix.tsx`
- `src/proxy.ts` — `x-pathname` 头 + 保留 query
- `src/app/dashboard/layout.tsx` — 路径校验
- `src/app/layout.tsx` + `src/components/layout/auth-provider.tsx` — 下发 allowedRoutes，合并 `AuthUser` / `SessionUser`
- `src/hooks/use-nav.ts` — url 判定
- `src/app/dashboard/accounts/page.tsx` — 挂权限矩阵

收尾：`src/features/accounts/components/accounts-manager.tsx` 改四件套 + AlertDialog + 去重复请求；`src/features/auth/components/role-banner.tsx` 删开发备注。

## 步骤

- [x] 从 `origin/main` 切 `feat/auth-rbac`，把 PR 7 个 commit cherry-pick 进来（rebase 掉两个 settings commit 的落后）
- [x] `store.ts`：原子写 + 坏文件备份后报错 + 改密吊销会话 + prune + bootstrap 密码
- [x] `login-form.tsx`：重定向白名单；`login/route.ts`：失败节流；`env.example.txt` 补两项
- [x] `nav-routes.ts`：`flattenRouteGroups`；`constants.ts` 默认 `routeAccess`
- [x] `store.ts` 存取 routeAccess → `features/access/api/*` 四件套 → `/api/access`
- [x] `proxy.ts` 注入 `x-pathname`；`dashboard/layout.tsx` 校验；`app/layout.tsx` + AuthProvider 下发 allowedRoutes
- [x] `use-nav.ts` 接 allowedRoutes；`/dashboard/accounts` 挂 `RoleAccessMatrix`
- [x] `accounts-manager.tsx` 重构到四件套 + AlertDialog；`role-banner.tsx` 删开发备注
- [x] `bun run typecheck && bun run lint && bun run build`
## 验证方式

1. `git merge-tree --write-tree main <pr-head>` 干净（已做）
2. 合并后：`bun run typecheck`、`bun run lint`、`bun run build`
3. 手工回归：
   - 匿名访问 `/dashboard/*` → 302 `/login?next=...`；`/login` 不循环
   - 伪造 `fiber_session=abc` → 页面被 `dashboard/layout.tsx` 打回 `/login`
   - 三个角色登录后侧边栏/⌘K 只显示有权项；非超管直敲 `/dashboard/accounts` → 无权限页
   - 超管新建用户 → 该用户登录 → 改角色 → 其下一次请求权限立即变化
   - 删除用户 → 该用户原 token 立刻失效
   - 内置 admin 不可删、不可降级；最后一个超管不可降级
   - `next=//evil.com` 登录后仍停留站内（第 2 条修复验证）
   - 超管关掉「普通用户 /dashboard/product」→ 该用户菜单里消失，直敲 URL 得到无权限页
   - 超管关掉「管理员 /dashboard/kanban」→ 管理员侧边栏同步消失，⌘K 搜不到
   - 重启进程后 `data/auth.json` 读写正常；手工写坏该文件 → 启动报错并留下 `.corrupt-*` 备份，账号不丢
