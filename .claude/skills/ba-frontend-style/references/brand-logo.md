# 程序唯一主标题标志（v2.7）

每个应用必须有且只有一个使用 [nulla2011/bluearchive-logo](https://github.com/nulla2011/bluearchive-logo) 设计的主标题标志。它代表目标程序的名称，放在程序最高层级、最大的品牌标题位置；不是每个页面、弹窗、栏目或导航都生成一个。页面标题、普通功能图标继续使用既有标题和原创图标方法。

## 生成与接入

1. 使用目标程序的真实名称，将名称按自然语义分成蓝色和深色两段。不要默认写成 Blue Archive，也不要改掉产品名称。短名可按字词合理分段，不凭空补出另一产品名。
2. 优先使用上游 [在线生成器](https://lab.nulla.top/ba-logo) 导出透明 PNG；也可使用技能配套的 [本地生成工具](../examples/logo-generator.html)。本地工具是上游 Canvas 算法的适配版本，保留 −0.4 水平倾斜、蓝字/光环/深字/交叉图形的绘制顺序、透明挖空和几何参数；字体替换为技能已有授权的 BA Rounded，不宣称与上游字体逐像素相同。
3. 本地运行：在技能目录启动 `python -m http.server 8795 --bind 127.0.0.1`，访问 `http://127.0.0.1:8795/examples/logo-generator.html`。修改两段标题，生成并保存 PNG；无须在线字体或项目构建依赖。生成器是开发工具，不嵌入业务程序。
4. 导出的单个透明图像放入目标程序的资产目录，在唯一的 app shell / 顶层品牌区域展示；响应式缩放保持宽高比。保留完整光环与交叉图形，不压扁、不套黄线、不裁出独立装饰四处使用。可参考 demo 的 `.ba-brand-title` 和 `data-ba-brand-logo`，原生技术栈用同一个导出图像资源。
5. 用真实名称保留 h1/窗口标题语义和替代文字。导航到其他页面只换栏目标题；如果顶层 shell 常驻，子页面不得再绘制一次。设置、关于、空状态和启动页不额外复制这个图形。每个程序一个唯一设计，正常界面同一时刻只出现一个实例；不要为了桌面/手机断点同时插入两张并用 CSS 隐藏其一。
6. 验收：检查唯一实例、正确产品名称、图像加载、透明背景、窄屏无裁切和视觉层级。主标题字号/可见字高应高于正文及栏目标题；不能只把一个很小的生成器图案塞在次要角落。

## 来源及打包边界

本地适配固定来源提交 `08ae82cb5670aa5aeab6b4f9c1073149ab454b2e`（master，2026-10-11读取）。来源为 `src/canvas.ts`、`src/settings.ts`、`src/assets/image/halo.png` 和 `cross.png`。适配代码与两张图保留 [上游 MIT 声明](../assets/brand-logo/LICENSE.txt)。绘制器见 [generator.js](../assets/brand-logo/generator.js)。导出裁剪改为扫描实际 alpha 边界，避免非对称长标题截断。

上游 README 的 RoG/Glow 字体名称不代表字体随仓库 MIT 一起授权；本包不打包这些外部字体。离线版本使用已随技能提供的 Nowar Rounded 字体及原有许可。示例导出 [app-title.png](../assets/brand-logo/app-title.png) 的名称为 BA Workspace，仅属于 demo 产品。

品牌标志规则与 [功能图标设计](icon-design.md) 并行：品牌标志按指定生成器，功能图标按自身功能原创。不得把上游字标规则扩散成“所有图标都加光环”。
