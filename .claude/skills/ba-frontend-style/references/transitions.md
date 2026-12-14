# 什亭之匣启动转场与关卡扫荡动画（v3.3 / 动效包 v0.8.0）

本轮补齐两段与「启动工作区 / 关卡扫荡」直接相关的界面动效。它们不是剧情过场，而是界面自身的系统演出：启动转场用碎片三角合成整块屏幕并压扁揭开业务区；扫荡用平板内六边形载入屏转为 COMPLETE 光门。

实现采用用户提供并验收的 **BA-Motion v0.8.0** 帧追踪套件（`assets/ba-motion.js`）。它逐帧拟合了参考片的三角轨迹、扫荡外圈格子与平板瓦片，并包含完整徽记幕板与角色小动画；早期 CSS/DOM 近似版本已被替换，技能不再并行维护两套转场引擎。v0.8 新增宿主可传入的 `mascotImage` 角色位，技能不打包任何角色图。

## 来源与可复核数据

| 用途 | 来源 | 观测 | SHA-256 |
|---|---|---|---|
| 启动转场原片 | [sf-yuzifu/BA-style-homepage](https://github.com/sf-yuzifu/BA-style-homepage) 分支 `ba`，提交 `a3114805539701597882ad1ad2b017c04521d9ba`，`public/transfrom.webm` | VP9，1920×1080，25fps，18 帧，0.720s；同目录 HEVC `.mov` 同帧数 | `fb2e97c9c4572aa84ac78a3d6e3bed70db1db7cde7c7334c095614cef05d67fb` |
| 扫荡小动画参考 | bilibili [BV1QCoWB8EZM](https://www.bilibili.com/video/BV1QCoWB8EZM)「以防你扫荡太快不知道有普拉娜小动画」 | H.264，1620×1080，30fps，6.037s，181 帧；扫荡演出位于约 0.2–2.0s | `39f89784e4bf3613440f935bad6e033af5935ecb28733cb1194dfd856350834e`（下载转封装后的 mp4） |
| 仓库线索 | [Hotakacchi/Shittim-Chest](https://github.com/Hotakacchi/Shittim-Chest) | `src/screens/BootScreen.tsx` 是 Schale 标志故障启动；`GradientTriangleBackground.tsx` 是 26s/18s/12.5s 三组滚动三角底纹，**没有**碎片合成转场 | — |
| 动效套件 | 用户提供的 `BA-Motion-v0.8-扫荡角色验收.html`（本地验收文件） | 单文件 UMD `BAMotion` 0.8.0；canvas 重绘，无原片、无游戏二进制、无网络请求；角色图由宿主选择 | 技能内 `assets/ba-motion.js` |

BA-style-homepage 的代码是 MIT，但其 `public/transfrom.*` 与游戏图像/语音/视频不属于 MIT。本技能**不打包原片**；参考片只用于逐帧测量与验收，动效以 canvas 图形重绘。

### 为什么不是 Shittim-Chest 里的启动动画

Shittim-Chest 的启动页是：图标淡入 → 进度环 → 心形/光环完成态 → Schale 标志缩放 → 故障字幕 `WE THIRST FOR IMAGININGS / WE ARE THE KOAN OF JERICHO` → 黑场。它没有“三角形碎片收拢成屏幕”的画面。该画面来自主页项目的 `transfrom` 转场视频，因此转场部分以视频帧为证据，不从 Shittim-Chest 推断。

## 启动转场：结构

参考片 18 帧（25fps），可复述的几何特征：

- 碎片是**圆角等边三角**，青蓝为不透明亮面、粉色更透明；每个三角内部还有一块更亮的白色内三角。
- 青蓝碎片周围有 1–2 圈细同心圆环；组合后环仍在。
- 白色“屏幕”是一个大圆角矩形，边缘有柔和冷光；原片四角是黑色画布，不是设计元素，网页实现直接铺满视口。
- 组合不是对称图标，而是上密下疏的扇形；没有文字。
- 组合完成后并不是立刻揭开：先进入**满屏徽记幕板**（大徽记 + 三角拼贴底纹），最后把幕板沿水平中线压扁，露出业务区。

### 套件时间轴（`BAMotion.timelines`，单位秒）

| 字段 | arona / plana | 含义 |
|---|---|---|
| `duration` | 1.83 | 总时长 |
| `shards` | 0.033 | 碎片入场开始 |
| `covered` | 0.567 | 碎片收拢完成、切换到满屏徽记幕板 |
| `loading` | 1.333 | 幕板上的加载提示出现 |
| `reveal` | 1.467 | 幕板开始向中线压扁 |
| `clear` | 1.567 | 揭开完成，之后不再绘制 |

`arona` 与 `plana` 共用同一套已验收的普拉娜运动，仅换配色；`referenceOffset`（6.5 / 0.5）只用于验收页把本地原片对齐到相同时间。

### 三角轨迹

`triangleTracks` 有 11 条轨迹，每条包含：

- `template`：三角在局部坐标中的三个顶点；每条轨迹有固定朝向，只有三条明确标注的轨迹带旋转角。
- `entry`：按 30fps 采样的一系列 `[中心x, 中心y, 局部缩放]`。可见段的锚点来自原片逐帧测量；画面外顶点是估计值。
- `angleDeg`：部分轨迹的逐帧角度，屏幕坐标 y 向下，正角为顺时针。

时间在 `0.1s` 后按 `trackedSourceFrame(t)` 抽样，采样使用**单调三次插值**，避免速度跳变且不越过已拍锚点。整组在 `0.400–0.533s` 之间有轻微等比扩张（`spreadFinal = 1.051`），收拢前还有一小段整体微放大。这套处理就是“碎片滑入并轻旋，收拢后短促等比放大”的来源。

### 幕板与徽记

- 幕板底纹是交替朝向的三角拼贴，透明度很低，蓝/紫两版使用不同色调。
- 中央徽记 `sigma()` 由六个多边形拼出，不是字体；外圈是细圆环。
- 九个白色符号（加号、乘号、圆、三角）按网格分布，各自有相位与频率略有差异的明暗波；`glyphX` 数组让整组在入场时向右滑动。
- 压扁阶段使用 `scale(1, sy)`、`sy = (1-q)^1.25`，最小保留 0.008，形成“幕板向中线合拢”的观感。

## 关卡扫荡：结构

参考录像的阶段：

| 阶段 | 时间（片段内） | 画面 |
|---|---|---|
| 平板浮起 | 0.2–0.45s | 白框横向平板从中央放大浮起，背景为放大的六边形场，原界面被压暗 |
| 载入 | 0.45–1.0s | 平板内六边形网格、中央徽记与 `加载中……` |
| 完成 | 1.0–1.9s | 网格转浅蓝，光门与圆环出现，角色与鲸鱼站在白色三角台上，`完成！`，横向光带扫过 |
| 收起 | 1.9–2.0s | 平板缩小淡出，回到任务界面，随后出现奖励结果弹窗 |

本次抽样的参考帧中载入格偏紫粉；套件 v0.8 采用**橙红→浅蓝**的载入配色，这是套件既有的、已被用户验收的配色，不声称与本次抽样的紫粉逐像素一致。若要贴近紫粉参考，替换 `sweep()` 中 `#a65246/#b85440/#ff623f` 一段即可，其他时间轴不变。

### 套件时间轴（秒）

| 字段 | sweep | 含义 |
|---|---|---|
| `duration` | 1.76 | 总时长 |
| `enter` | 0.265 | 平板开始升入 |
| `seated` | 0.365 | 平板落位 |
| `firstBlue` | 0.398 | 载入格首次转蓝 |
| `outer` | 0.730 | 外圈六边形开始扩张 |
| `flash` | 0.863 | 完成闪光 |
| `complete` | 0.896 | 角色/鲸鱼与「完成！」出场 |
| `exit` | 1.161 | 平板开始退场 |
| `empty` | 1.327 | 平板完全离开 |
| `clear` | 1.720 | 余光结束，不再绘制 |

外圈六边形在 v0.8 中改为**逐帧采样**：`sweepOuterCenters` 记录 57 个格子的中心，`sweepOuterFrames` 记录每格在 30.15fps 源片中的出现帧与亮度/色相量化值；`sweepOuter()` 在 `0.6965s` 后按这些锚点插值，形成格子逐个亮起、由中心向外的观感。平板内的载入格与完成态缺口也由 `sweepTileField()` 按 `sweepLoadCells` / `sweepFinishCells` 采样，而不是均匀网格。

## 接入

```html
<canvas id="motion" width="1280" height="592"></canvas>
<script src="assets/ba-motion.js"></script>
<script>
  const cv = document.getElementById('motion');
  const ctx = cv.getContext('2d');

  // 逐帧绘制（可用于任意时间轴、录屏或非线性编辑）
  BAMotion.draw(ctx, 'arona', 0.42, { width: 1280, height: 592, fit: 'cover' });

  // 自动播放；返回 { cancel, finished }
  const anim = BAMotion.play(ctx, 'arona', {
    speed: 1,
    onCovered: () => app.classList.add('is-ready') // 幕板遮住页面的瞬间换页
  });

  // 扫荡：可选传入宿主自有角色图（不会打包进技能）
  BAMotion.play(ctx, 'sweep', { mascotImage: myImage });
  // anim.cancel(); await anim.finished;
</script>
```

- `id`：`'arona'`（蓝幕）、`'plana'`（紫幕）、`'sweep'`（扫荡）。
- `draw(ctx, id, t, opts)`：无状态；`t` 为秒。`opts.width/height` 缺省取 canvas 尺寸；`fit: 'contain'|'cover'` 控制 1280×592 舞台的缩放；`clear:false` 可叠加绘制；`trace:true` 显示轮廓与中心坐标，用于调试。
- `play(ctx, id, opts)`：按真实时间播放，返回 `{ cancel, finished }`。`opts.speed` 必须为正数；`opts.onCovered` 可返回 Promise，播放会暂停在幕板状态直到它完成（用于等待页面/资源就绪），失败则 reject。`opts.mascotImage` 是可选的 `Image`/canvas 等可绘制对象，只用于扫荡完成态；未提供或尚未加载时回退到套件手绘剪影。
- 播放结束会调用 `draw(ctx, id, duration)`，即清空画布，业务页面应已在幕板下方就绪。
- **减少动态效果**：`play()` 检测 `prefers-reduced-motion: reduce`，命中时不绘制、立即返回已完成的 Promise；需要强制播放可传 `reducedMotion:false`。`BAMotion.prefersReducedMotion()` 可直接查询。
- 画布需要由宿主定位和清理；技能不提供遮罩 DOM，避免与目标应用的层级/焦点管理冲突。建议将 canvas 覆盖在业务区上方，`pointer-events:none`，在 `onCovered` 或 `finished` 后移除。

### 尺寸与像素

舞台固定为 1280×592，`draw()` 按 canvas 尺寸等比缩放（默认非等比拉伸，`fit` 可选）。1180×592 以外的宽高比会出现拉伸；需要保持构图时使用 `fit:'cover'` 并自行裁切。`canvas` 的 DPR 由宿主设置（例如 `canvas.width = cssWidth * devicePixelRatio`），套件内部不做 DPR 处理。

### 角色与徽记

`chibi()` 是套件作者手绘的阿罗娜/鲸鱼剪影路径，不是游戏原始立绘；`sigma()` 是六块多边形拼出的徽记，不是官方图形文件。v0.8 允许宿主通过 `mascotImage` 传入自己的角色图，技能本身**不打包**任何角色图；验收页的角色图也由本地文件选择，不上传。若目标程序需要自己的角色或标志，优先用 `mascotImage` 或在 `sweep` 的 `loaded` 分支绘制自有图形。

## 复刻边界与验收

- 这是**按帧重绘的 canvas 适配**，不是 Unity shader / 视频逐像素还原。三角内部纹理、光晕、角色与徽记均为重绘。
- 三角轨迹的可见段来自逐帧测量；画面外顶点是估计值。旋转只对明确测量的轨迹生效，其余轨迹保持固定朝向。
- 参考片黑角、游戏角色素材与语音不进入技能包；本地原片对照仅在验收页由用户选择文件，不上传。
- 没有在原生 Qt/WPF/Unity 目标中执行；canvas 逻辑可移植，但在目标绘制体系重写前不声称原样。
- 验收页见 [examples/motion-lab.html](../examples/motion-lab.html)：蓝/紫同屏、逐帧拖动、播放/暂停、0.5×/0.25×、轮廓坐标、透明叠层、本地原片对照、扫荡结果，以及可选的本地角色图。页面背景是套件自带的原创演示大厅/任务界面，不是游戏录像；角色图默认不加载。

## 许可与来源

- 动效套件由用户提供并验收，技能按原样收录为 `assets/ba-motion.js`，仅补充减少动态效果分支与导出查询。
- 套件自身声明：canvas 图形依据用户提供的时间参考重绘；不含原片、游戏二进制、网络请求或内嵌媒体。
- BA-style-homepage 的代码许可为 MIT，但其 `transfrom` 视频不在此许可范围；本技能不打包该视频。
