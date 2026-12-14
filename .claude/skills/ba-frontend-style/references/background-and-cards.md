# 背景与卡片（2.2纠正）

研究基于本地组件、贴图和TweenAlpha。用户提供两张原程序局部图用于对照，不需要反复截图猜布局。完整记录见 background-evidence.json（仅本地研究版）。

## 背景并不是空白浅蓝底

- sharedassets1.assets:25 **Scenario_Bg**：1024×768，包含蓝色渐变、网格、交点十字、细点、淡三角，下方有透视网格和粉白渐变。原图保留RGBA，可按页面裁切；不要重复在其上重画另一套十字。
- :29 **UITex_BGPoliLight_1** 与 :23 **UITex_BGPoliLight_4**：1024×1024几何明暗纹理。Chapter的Bg_Pt_1/2是3000×3000 UITexture，使用材质:5 NGUIAdditive。MainChapter用:16/:24后缀为“1”的版本，不能把两个页面的纹理混称完全相同。
- level1:1275 TweenAlpha：from≈0.2、to=0.5、duration=1.25、style=2、enabled=1。
- level1:1328 TweenAlpha：from=0.5、to≈0.2，同样duration/style，形成相反明暗变化。MainChapter :1130/:1141有对应配置。

用户所说“颜色呼吸”可由**几何亮层的透明度交替变化**解释，不需要给整个页面加hue-rotate。网页采用1.25秒linear alternate（往返2.5秒），对应两点线性Tween曲线；mix-blend-mode:screen是浏览器的视觉近似，不能称为精确复现NGUI的GPU加色。

`.ba-shell` 底图只负责静态网格，两层负z-index伪元素负责几何纹理。其中一层附带宽斜向亮带；亮带的角度、宽度、位置是参考图的网页适配。背景不接收鼠标、不改变布局；正文、白卡、输入框不参与透明度动画。减少动态效果时停在静态状态。

## 青色斜边为什么不能画成三根

旧版只读取20/20/10三个宽度就画出三个分离条带，忽略了Transform和pivot，这是解释错误。

| 组件 | 父Transform | 局部坐标 | pivot | 宽×高 |
|---|---|---|---|---|
| sharedassets1:501 Deco_03 | :322 BG | (20,7) | 中心 | 20×228 |
| :503 Deco_02 | 同上 | (20,7) | 中心 | 20×228 |
| :516 Deco_01 | 同上 | (21,7) | 左中 | 10×228 |

三个角度均30°，颜色#72DAFF；前两个完全重合，第三个也与它们相接/重叠。截图呈现的是**紧贴白卡左边的一条青色斜边**，底部接一块更浅、更宽的蓝色三角。不要出现三个间隔条，不要让边沿浮在卡片外侧。

右侧UITexture :520用 **Image_AngleBtn_Deco**（Texture:18，480×126），包含渐淡蓝色三角拼片。网页保留RGB/alpha并按高度等比例显示；不能改成等强度、铺满正文的三角墙。`.ba-card::before`保持白底、圆角和阴影，`::after`与它共用变换原点，包含连续8px青边与自绘card-foot.svg。CSS尺寸、SVG三角和skew是适配，不能声称是原NGUI顶点算法。

## 核对

2.6补充另一类内容条：平直浅色圆角底、细白边与下沿阴影，编号/名称/操作稳定对齐；批量行可采用直青边。原斜面卡继续用于重点标题、入口或摘要，不把它全局替换或扩散到所有正文。区别与选择方法见 [content-and-controls.md](content-and-controls.md)。

在 [动态校验页](../examples/fx-lab.html) 检查短标题卡、白底和背景上的点击；[工作台](../examples/demo.html)检查长标题/窄屏。对比边沿连续性、浅蓝三角的三条边、右侧纹理渐淡，而不只数DOM节点。背景动画用两个时刻的计算透明度检查反相；降低动态效果后两层都应停止。
