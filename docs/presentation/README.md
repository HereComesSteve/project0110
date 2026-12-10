# 纤检对照台演示

产物：仓库根目录 `主题设计演示.html`（单文件，图片 base64 内联，双击即可放映，2560×1440 舞台自适应缩放）。

- `template.html` — 页面模板，图片位置写 `{{IMG:name}}`
- `assets/raw-*.png` — 1920×1080 截图源文件
- `assets/img/*.webp` — 构建时生成的压缩图

五个模块：主题设计（8 页）、仪表盘（2）、纤检对照台（2）、用户管理（2）、AI 问答（3）。

重新构建：

```bash
node scripts/build-presentation.mjs
```

## 截图来源

| 文件 | 页面 | 说明 |
| --- | --- | --- |
| `raw-<theme>.png` × 11 | `/dashboard/standards?combo=涤/棉` | 每套主题一张，展开侧栏 |
| `raw-claude-dark.png` `raw-discord-dark.png` | 同上，深色 | `localStorage.theme='dark'` |
| `raw-overview.png` | `/dashboard/overview` | 仪表盘 |
| `raw-users.png` | `/dashboard/users` | 用户列表 |
| `raw-accounts.png` | `/dashboard/accounts` | 角色可见页面矩阵 |
| `raw-ai-query.png` | `/dashboard/ai-query` | 真实 DeepSeek 回答 |

重截步骤：用 1920×1080 打开页面，注入 `nextjs-portal,.tsqd-parent-container{display:none!important}`，切主题设 `document.cookie='active_theme=<name>; path=/'` 后刷新，`agent-browser screenshot body "<路径>.png"`。

`scripts/build-presentation.mjs` 里的 `CROPS` 定义从整页截图裁出局部图（`steps`、`answer`），改了截图位置要同步改坐标。

## 操作

- `← →` / 空格 / PageUp·Down：翻页，跨模块自动衔接
- `1`–`5`：切模块；点左下角模块名同样生效
- `Home` / `End`：模块首页 / 末页
- 地址栏 `#m3-1`：模块 3 第 1 页
