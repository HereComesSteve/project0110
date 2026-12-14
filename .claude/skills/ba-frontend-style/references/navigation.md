# 导航、图标与小装饰

本节来自用户提供的 BA 底部栏参考图与明确反馈，属于视觉适配规则，不声称已经由 Unity 节点逐项证实。

## 图标学风格，形状服务目标产品

学习蓝白分区、藏青/灰蓝细描边、青蓝渐变亮面、少量高光、轻薄投影和纸片般的厚度。轮廓清晰，细节节制，配圆体藏青文字。根据目标程序的概览、编辑、资源或设置功能重新画图标；不要照抄参考游戏的咖啡杯、招募、商店等造型或凭空添加这些业务。

默认底栏图标见 [bottom-nav-icons.svg](../assets/bottom-nav-icons.svg)：概览、任务、资源、消息、设置、新建六个原创矢量符号。示例的 [navigation.svg](../assets/navigation.svg) 是另一组工作界面/编辑/组件/调节图标；两组都没有从游戏图标描摹轮廓。可用项目原有图标体系做同样配色与层次，避免混搭不同描边厚度。只有需要重绘图标时才替换形状。

## 主功能默认底栏

**主功能选择默认使用底部图标栏** `.ba-bottom-nav`，不再把底栏当成“可选装饰”。它提供：浅色半透明长底板、顶部青色细线、小尺寸矢量图标、藏青圆体标签、黄色选中线和轻快的按下反馈。图标略高于文字，但不做成整块大图；一屏 3–5 个主功能最稳。

何时可以不用：密集编辑器、已有成熟导航（侧栏/顶栏/命令面板）、或单页工具。此时保持原有导航，不为了“像 BA”强塞底栏。

### 可用变体

| 变体 | 类名 | 使用场景 |
|---|---|---|
| 默认 | `.ba-bottom-nav` | 常规应用、3–5 个主功能 |
| 悬浮 | `.ba-bottom-nav--floating` | 移动端、希望内容透出 |
| 纯白 | `.ba-bottom-nav--solid` | 背景复杂、需要稳定对比 |
| 深色 | `.ba-bottom-nav--dark` | 深色内容区、媒体浏览；只改底栏背景 |
| 中央操作 | `.ba-bottom-nav--center` | 4 项 + 一个新建/添加圆钮 |
| 仅图标 | `.ba-bottom-nav--compact` | 5–6 项或窄屏；标签保留给读屏 |

底栏变体只改变栏体背景、间距与图标排布，不改变 3.3.2 的按钮底色规则：可点击按钮仍只用青蓝、浅蓝、白、黄四种。

结构：

```html
<nav class="ba-bottom-nav" aria-label="主功能">
  <a class="ba-bottom-nav__item" href="#overview" aria-current="page">
    <svg class="ba-bottom-nav__icon" aria-hidden="true"><use href="assets/bottom-nav-icons.svg#nav-home"/></svg>
    <span class="ba-bottom-nav__label">概览</span>
  </a>
  <button class="ba-bottom-nav__item" type="button">
    <svg class="ba-bottom-nav__icon" aria-hidden="true"><use href="assets/bottom-nav-icons.svg#nav-action"/></svg>
    <span class="ba-bottom-nav__label">新建</span>
  </button>
  <!-- 其余项 -->
</nav>
```

中央操作把某一项设为 `.ba-bottom-nav__item--action`；角标用 `.ba-bottom-nav__badge`，只在真实未读时出现；时钟/装饰可用 `.ba-bottom-nav__meta`（窄屏隐藏）。

### 行为与布局

- 每项是有名称的链接或按钮，至少 44px 热区；选中用 `aria-current="page"`，不伪造选中态。
- 固定底栏要给正文留出 `--ba-bottom-nav-height` 与 `env(safe-area-inset-bottom)`；可用 `.ba-app-shell` 统一加底部 padding。
- 5 项以内优先保留图标+文字；6 项以上用仅图标或栏内横向滚动，不能把标签压到不可读。
- 通知点、角标只对应真实状态；不要作为每项固定装饰。
- 底栏与页面滚动、弹窗、软键盘的层级由目标项目决定；技能只提供样式与结构，不接管焦点或路由。

### 旧 `.ba-dock`

`.ba-dock` 是“抬高图标 + 斜底板”的展示型 dock，仍可作为首页/工作台的强调导航保留；它不是默认底栏。新项目优先 `.ba-bottom-nav`，需要更明显的“摆件感”时再用 dock。

## △ × ＋ ○ 点睛装饰

这组细线小图案在有限位置有识别感：底栏末端时间上方、设置侧栏底部、少数宽导航的末端留白。小尺寸、低饱和淡蓝、低对比度、保持短横向序列；示例 72×16px、opacity .6 为网页适配值。

**适用范围不广**：不放每个标题/按钮/卡片，不填充正文，不做大面积重复底纹，不用来替代功能图标，不当成光效里的四枚三角。每个独立界面区域至多一处，缺少足够留白时直接省略。底栏里它们只放在末端 meta 槽或时钟上方，不与主功能图标混排；窄屏隐藏，优先保留功能内容。

装饰 SVG 加 aria-hidden、pointer-events:none，没有 hover、点击或 tab 焦点，也不模拟游戏手柄快捷键。小图案本身可通用，**无需从原图截取**；示例以 SVG 几何重新绘制。

程序唯一主标题标志采用指定生成器，见 [主标题标志](brand-logo.md)；本文的原创方法用于功能图标。
