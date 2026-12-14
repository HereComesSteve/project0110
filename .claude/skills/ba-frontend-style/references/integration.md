# 在现有程序中接入

> v3.1默认使用未修改的ba-click-fx原版及其全部视觉默认参数。本文2.5–3.0.2的500/1100ms与渐变等校准仅为历史记录，已不驱动当前demo或新项目；接入请读 [原版点击引擎与来源](homepage-study.md)。

## Web / Electron

1. 从主题层接入 `--ba-*`，在目标根挂 `.ba-theme`。示例 CSS 不修改全局 body，不强制固定画布，不需要 UI 框架依赖。
2. 保留路由、表单校验、事件处理与状态来源。把已有按钮/卡片组件的视觉层映射到 `.ba-button`、`.ba-card`、`.ba-panel` 等，或将规则迁入 CSS Modules、Tailwind theme、组件库 token。
3. `.ba-button--card` 选择30°列表动作，默认按钮10°；`.ba-button--secondary` 是次操作；`.ba-button--accent` 是少量黄色强调。它们是本包新契约，旧包 `.ba-btn/.ba-stage` 不是同一个实现。旧项目无需盲目批量改类名，应逐组件迁移。
4. 仅背景伪元素 skew，保留按钮自身的正常文本流。预留斜切外延的空间，不能用 overflow:hidden 切掉焦点轮廓。
5. 通过正常开发服务器检查字体、PNG 请求与 CSP。相对 PNG URL 并非一概不能用；`file://` 下外部 SVG `<use>`、ES 模块、mask 和字体都可能受浏览器安全规则影响，推荐 localhost，不要因此默认内联所有素材。

### file:// 静态预览的限制

`file://` 文档是不透明源（null origin）：外部 `<use href="...svg#id">` 与 `<script type="module">` 会被 CORS 拦截，`@font-face` 常回退，`localStorage` 不可用。需要图标、点击光效、自定义字体或本机保存时用 localhost/HTTP 打开；只要求图标时把所需 `<symbol>` 内联进页面。点击光效在 `file://` 下不会初始化，这是协议限制，不是 Edge 特例。
6. 以项目的实际支持范围检查宽桌面、窄窗口、长中文/英文、200%缩放、键盘焦点和减少动态效果。示例断点760px与最小44px按钮高度是适配选择。

完整换皮还需接入 [原版点击引擎](homepage-study.md) 的ba-effects-upstream.js及完整vendor目录。纯原生项目用自身的非交互overlay/粒子层移植原版算法、曲线和贴图，并转换鼠标坐标；保证模态弹窗上的层级。迁移时复制assets/fx与assets/background，勿删除看似黑底的发光纹理。`.ba-shell`提供网格和几何背景，两层反相透明度动画只用于装饰。

HTML 参考：

```html
<main class="ba-theme">
  <header class="ba-topbar"><h1 class="ba-heading">原程序名称</h1></header>
  <section class="ba-card">
    <div class="ba-card__content"><h2>原业务标题</h2><p>原有内容</p></div>
    <button class="ba-button ba-button--card">原有动作</button>
  </section>
</main>
```

局部主题使用原项目的 Portal 容器设置，确保弹窗/菜单也得到 token；示例 dialog 显式挂 `.ba-theme`。不要为了风格丢掉 dialog 的焦点管理、Esc、返回触发按钮等现有行为。

弹出窗口使用 `.ba-dialog__header`、`.ba-dialog__body` 和可选 `.ba-dialog__footer` 三层；只让body滚动。标题带居中黄线、透明关闭叉与右下拼片应用到创建/编辑/确认等所有窗口。大设置窗加 `.ba-dialog--wide`。完整骨架、控件与迁移细节见 [popups.md](popups.md)。

## 纯原生设计的适用范围

本技能提供跨平台设计规范和实现依据，当前完整可运行demo是网页。对纯原生程序仍可正常设计和修改前端，但应按该程序技术栈实施、编译和运行验证；没有已验证的Qt/WPF等完整成品模板，不承诺复制资源即可跨框架工作。

| 目标 | 直接复用的设计/素材 | 在目标项目实现的部分 |
| --- | --- | --- |
| Qt Widgets | 配色、字体、PNG/SVG、容器与状态规范 | QSS/Palette与控件委托；斜面QPainter；动效overlay或已有GPU绘制层 |
| Qt Quick | 同上，九宫格与几何分层 | QML背景项/Shape/BorderImage、现有动画与输入层；需要时shader |
| WPF / WinUI | 同上，图标和生成的主标题PNG | ResourceDictionary、Template/VisualState、Path背景；WPF Adorner或框架非交互覆盖层 |
| Unity | 原曲线/资源证据、贴图、九宫格、布局规范 | 项目已有NGUI/UGUI/UI Toolkit、材质和粒子/网格绘制 |
| Flutter / Avalonia / GTK等 | 设计token、容器/控件状态、字体和图像 | Theme/Style、原组件模板和CustomPainter/绘制层；根据实际版本查API |
| 基础Tkinter等有限绘制框架 | 静态主题、素材、内容分层与控件用途 | ttk主题/Canvas近似；无法还原原shader时明确范围，保留业务功能 |

唯一主标题标志可使用生成后的透明PNG；SVG按目标实际支持情况使用或导出，字体/位图按原许可随包。不要以引入点击特效为由替换整套原生框架，也不要把桌面覆盖层应用当作目标应用的前端。

纯原生点击动效以未修改上游1.3.9为依据：迁移原配置的Hermite/颜色/alpha曲线、Circle RGB纹理、Ring网格/溶解及Triangle图集帧，不沿用已撤销的500/1100ms校准。RGB和alpha分开保留，辉光与线性/sRGB合成需要框架对应绘制支持。目标只能2D近似时应说明视觉差异，不称为原样shader移植。

输入先从客户端/场景坐标换算到覆盖层逻辑坐标，处理DPI与滚动；每个顶级弹窗可能需要自己的覆盖层。装饰层不命中测试、不夺焦点；按下/松开/取消、失焦和销毁均正确释放。只在活跃粒子期间调度，减少动态效果时停用；不要增加全局鼠标钩子来模拟应用内反馈。验收包含真实连续点击、弹窗层级、缩放、像素非透明与寿命/旋转/缺口，不能只用编译成功或截图验收动态效果。

## Qt Widgets / Qt Quick

- Qt Widgets 的 QSS 负责字体、配色、普通边框和状态；QSS 不能完整表达 CSS skew/clip-path。斜底使用 QPainter 自绘或已有绘制组件，正文用原控件文本绘制；保留原命中区域和键盘行为。
- Qt Quick 用独立 Shape/Canvas/背景项与 BorderImage 九宫格，Text 和交互区域保持未变换。把动画放在视觉容器，避免改变布局分配尺寸。
- 不为换皮将整个 Qt 工程替换成浏览器页面。

## WPF / WinUI

- 提取 ResourceDictionary 的颜色、字体、间距和控件模板。几何背景与 ContentPresenter 分层；仅背景使用 SkewTransform/Path。
- 使用现有 VisualState/Trigger 表达状态，保留验证提示、系统缩放、高对比模式、AutomationProperties 和焦点。
- 内置边框无法重现 tint×纹理时，用合适的 ImageBrush 或九宫格方案；普通应用可选择纯绘制近似并说明。

## Unity

- 若项目已有 NGUI，使用现有 UISprite/UITexture/UILabel、NGUIAtlas 与锚点体系；先确认该项目是否有 AzureArchive 的 inclineAngle 扩展，标准库不能假定存在这个字段。
- UGUI 可用 Sliced Image、单独文字层和自定义网格修改器做 shear；UI Toolkit 使用现有样式系统与自绘背景。不要倾斜含文字的整棵层级。
- CanvasScaler、anchoring 和文本布局要依据目标项目确定，2960×1440只是这份参考程序的多数场景配置。

其他技术栈沿用相同的分层、状态与主题变量思路，在现有绘制机制内实现。
