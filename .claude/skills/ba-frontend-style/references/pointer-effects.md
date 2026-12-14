# 点击光效与窗口边沿（2.5）

> v3.1默认使用未修改的ba-click-fx原版及其全部视觉默认参数。本文2.5–3.0.2的500/1100ms与渐变等校准仅为历史记录，已不驱动当前demo或新项目；接入请读 [原版点击引擎与来源](homepage-study.md)。

这是完整BA风格的重要组成部分。2.1错误地将prefab的burst计数解释为固定四向三角，并从第一帧画了完整双圆；2.2根据用户观察重新核对Shape、UV、Init、Color、CustomData和Transform，撤回旧画法。原程序少量局部观察与用户提供的参考图用于验收，具体字段优先来自资源解析。

历史2.5按当时的用户校准拆分时长：中间亮蓝盘在500ms消失，外侧双断环与三角最晚1100ms收尾，断环略加粗。已满意的随机分布、亮度与近邻旋转关系保留；各层单独归一化时间，移动速度反向缩放，避免延长尾段后粒子跑得过远。此前550ms整体方案已被这次要求替代。以下原始prefab字段仍是证据，**不是当前屏幕动画的直接时间表**。

## 原作结构

完整记录见 fx-evidence.json（仅本地研究版）。文件带source path_id、粒子模块、材质、Transform和贴图SHA-256。下表数值属于prefab配置，运行时仍可修改。

| 节点 | 粒子path_id | 行为与关键字段 |
|---|---|---|
| FX_Touch | 367 | 根容器；自身无可见材质，Emission关闭 |
| FX_Touch/ring | 368 | 一次发射1枚；200ms；用圆形亮度贴图，尺寸快速增大，颜色白→蓝，alpha下降 |
| FX_Touch/Ring (3) | 369 | burst配置count=4，不能等同于固定四个可见图形；随机圆周位置、速度、大小、寿命与正反贴图帧；600–700ms，生命15.45%处尺寸达峰后收缩；alpha多次变化 |
| FX_Touch/MeshTri | 370 | 一次发射2枚，600ms；Renderer使用Cylinder002环形mesh，不应仅凭名字误判成三角；扩散尺寸约.42→.716→1 |
| FX_Touch/Ring (4) | 366 | 按移动距离发射(rateOverDistance=5)，短寿命约200–400ms；对应移动中的碎片；默认Emission为开，但实际触发还依赖程序逻辑 |

圈形mesh内外半径约1与1.0637（Mesh :78）。材质FX_MAT_Touch_Cross2、FX_MAT_Touch_Tri 2和FX_MAT_Touch_Tri3含大于1的HDR颜色乘数；其Shader合成不等于网页普通alpha叠图。

### 随机算法：已经知道和还不能断言的部分

1. ShapeModule.type=10，对应Circle；radiusThickness=0、arc=360、arc.mode=0，出生位置沿圆周随机取样，**不是四象限均分**。m_Scale=(.3,.3,1)，所在Transform局部scale≈.30788。m_Mesh虽保留引用，但在Circle形状下不能据此说从三角mesh发射。枚举解释可核对 [Unity官方源代码](https://github.com/Unity-Technologies/UnityCsReference/blob/master/Modules/ParticleSystem/Managed/ParticleSystemEnums.cs)。
2. Init里的startSize=.1–.2、startSpeed=.3–.4、startLifetime=.6–.7，均随机两常数；Shape的randomDirectionAmount和sphericalDirectionAmount均1。粒子的随机方向和出生角分别取样，不能全朝点击中心的正外侧排列。
3. UV是2列1行，贴图左半为倒三角、右半为正三角，startFrame和frameOverTime都是0–.5的随机两常数；startRotation为0，alignToDirection=false。**一粒只裁128×128的一帧**，不是把256×128整图贴进去，也不是按发射角旋转成箭头。网页用每粒独立正/反选择；没有重放Unity的内部随机序列。
4. Color的alpha依次在归一化时间约.288/.365/.471/.574/.668/.756/.853/1处为1/0/1/0/1/0/1/1。不同寿命使这些变化逐渐错相；缩小、重叠和移动发射也改变某一时刻可辨认的数量。不要说所有三角统一同步闪烁。
5. **发射数量不能由肉眼单帧直接反推。** 静态prefab中的count=4已经确认，但未反编译运行时发射调用，不能声称原程序每次随机发射2–6枚，也不能据此否定用户所见的随机可见数。当前适配保留这一发射配置，通过随机位置/寿命/尺寸/正反和移动碎片实现变化；数量本身的运行时修改仍待进一步证据。

### 圆盘先扩散，再出现白色断弧

圆盘节点:368寿命200ms，尺寸曲线约.326→.716@21.4%→1；alpha前约11%维持，随后消退。它是有面积的蓝色渐变圆盘，不是只有边线的涟漪。

环节点:370使用随机0–2π初始旋转、随机.12–.14尺寸及RotationModule；CustomData第一分量在生命0/.2/1时为1/0/1。Grad_Ring3的alpha沿U中央亮、两端淡，材质还有遮罩参数。**环mesh闭合不代表最终画面是一整圈白线**。用户观察到蓝盘扩散后才出现不完整白环，与遮罩及角向透明度共同作用相容；具体shader如何绑定CustomData尚未还原，不能只凭字段名宣称遮罩公式已经证实。

历史2.5网页映射（用户视觉校准，非原shader精确解码）：

- 圆盘0–500ms扩散和消退，500ms时alpha严格为0；保持亮青蓝径向渐变。
- 双断环154ms后显现，约352ms最明显，延续至1100ms消退。两道圆周间距为基准半径的3.8%，默认R=64px时约2.43px；线宽为当前环半径的3%乘弧端渐淡系数，峰值约2px。加粗后仍应能分辨两道线。每道含主弧与较短辅弧，不能成为整圆。
- 双环共享随机初始相位，第二道偏移0.10–0.23rad；角速度约1.09–1.45rad/s，随机顺/逆方向，第二道速度乘1.12。
- 三角出生距离在0.22R–1.16R宽环形区域按面积取样；出生角、速度方向、大小、正反独立，寿命各自968–1100ms，最晚1100ms收尾。寿命错相使可见数量变化。分布是用户要求的视觉适配，与原始固定圆周配置有区别。
- 500ms后只剩双断环和三角，不重新发射圆盘。整次点击1100ms后清空；拖动碎片维持506ms，独立于点击尾段。随机参数不逐帧重抽。


### 本轮导出的原始贴图

| Texture2D path_id | assets/fx 文件 | 尺寸 |
|---|---|---|
| 61 | FX_TEX_Circle_01.png | 256×256 |
| 39 | FX_TEX_Triangle_02_1.png | 256×128 |
| 51 | FX_TEX_Grad_Ring3.png | 256×128 |
| 33 | FX_TEX_Trail_03.png | 256×256 |
| 31 | Popup_Img_Deco_2.png | 493×132 |
| 76 | Popup_Img_Deco_1.png | 1024×512 |

Grad_Ring3是环形mesh的UV纹理，不是直接可拉成圆形的图片；Trail素材虽存在，其所在材质不能证明每次点击都启用该拖尾。保留源资源便于其他渲染技术复用，网页范例不假装把所有材质直接还原。

## 网页接入

```html
<link rel="stylesheet" href="assets/ba.css">
<script src="assets/ba-effects.js" defer></script>
<main class="ba-theme" data-ba-effects>原程序界面</main>
<dialog class="ba-theme ba-dialog">原弹窗内容</dialog>
```

脚本自动创建一个Canvas；同页重复调用install会返回已有实例。它监听主题范围的primary pointerdown，使用clientX/clientY，在固定viewport图层绘制；拖动时少量短寿命三角跟随。点击空白处同样有效。只使用passive监听，不调用preventDefault、不取消冒泡，不隐藏系统光标。

也可手动接入（SPA卸载时destroy）：

```js
const fx = BAEffects.install({ root: document, radius: 64 });
// 坐标是CSS viewport像素，默认半径64为网页适配值，可按产品密度调整。
fx.emit(320, 240);
// 页面/组件卸载：
fx.destroy();
```

以document作为监听范围可覆盖portal弹窗。局部区域需关闭时设置 `data-ba-fx="off"`。开启prefers-reduced-motion时立即清空效果，后续不发射；声音继续独立可选，不默认自动播放。

### 不能省掉的实现细节

1. **真实点击位置**：client坐标配fixed图层，不能混用pageX加滚动偏移；按钮中心只适合另外设计的键盘反馈。
2. **弹窗之上**：普通z-index无法越过原生dialog的top layer。现代浏览器用manual popover承载Canvas，click结束后重新置顶；pointer-events:none、无tabIndex、不调用focus。旧浏览器无Popover支持时普通fixed层只能保证一般DOM弹窗，使用项目已有portal特效层。
3. **不留下灰方块**：原作发光图是亮度/加色信息，黑RGB可能仍有不透明alpha。Canvas先在内存中把发光亮度转成alpha，再绘制；直接drawImage并在透明画布上设置lighter仍可能留下黑底。转换仅用于这些发光纹理，禁止套用于彩色UI或窗口装饰。原PNG保持不改。
4. **可清理**：单Canvas、多发射实例；24次并发上限、36个拖动粒子上限；1100ms后清理点击实例，无粒子时停止requestAnimationFrame。DPR上限2。destroy移除监听和Canvas。
5. **固定一组随机样本，按寿命推进**：每次点击生成随机种子，所有帧从同一种子得到同一组出生位置/速度/大小/帧/寿命；不要每帧重新random导致抖动。`sampleBurst(seed,age,radius)`可独立检查时序和分布。
6. **明确近似**：半径、蓝盘渐变、弧形遮罩与线宽是网页拟合；不重放Unity的HDR shader、完整mesh UV和随机序列，不宣称逐像素一致。原图保留供进一步研究。

### 可重播校验

[fx-lab.html](../examples/fx-lab.html)与历史2.5主题使用同一脚本，支持随机一组、重播同一组和0–1100ms时间轴。`fx.preview(x,y,{seed,age})`静态绘制指定帧，`fx.clear()`清除；这是校验工具，产品正常调用emit即可。应分别查看早期蓝盘、双断环显现与旋转、后期分散三角，不能用某一张截图代替完整动作。白色断环在蓝色背景上更易分辨；白底对照用于检查圆盘与透明合成。

## 窗口上沿

**顶栏**的Common_Top_Menu_Bg本身已含淡蓝/透明三角与渐淡区域。用mask会丢掉其RGB层次；整图拉满宽度会把左侧三角拉成大条带。示例把它放在顶栏左侧背景层，保留纵横比例并渐淡到白底，裁掉原贴图的外缘阴影，避免出现独立小卡片的接缝。

**弹窗**左上条为Popup_Img_Deco_2，右下为Popup_Img_Deco_1。NGUI :483 为494×132、pivot左中、localPosition≈(-645.3,458)，:461 为1458×692、pivot右下、localPosition=(647,-500)，均白tint、depth3。不能把右下大图错放在上沿。

标题纹理现在由 `.ba-dialog__header::before` 承载，`.ba-dialog::after` 为右下大拼片；正文和操作区在独立前景层。标题带居中黄线、关闭叉与可滚动内容按最新设置参考图统一。结构与小/大弹窗接入见 [popups.md](popups.md)。CSS尺寸/透明度为适配值，不是原节点数值。

## 验收

检查空白点击、按钮点击、滚动后位置、弹窗内焦点、快速连续点击、按下拖动、减少动态效果和组件卸载。除了像素非透明，还要检查：早期有面积蓝盘而没有白环；中期两道紧邻白弧能分别辨认且有角向缺口；不同时刻角度变化；三角距离和方向都随机；正反两帧、大小和寿命均有变化；500ms后圆盘消失但尾段仍可见，1100ms后单次点击清空。新增装饰确认无灰矩形、边沿接缝，中文对比度正常。至少检查一个窄屏弹窗。
