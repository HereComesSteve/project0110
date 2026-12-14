# AzureArchive 前端研究记录

2.6（用户补充参考图研究）：三张参考用于平直内容条、批量行、数量组、方形选择框与筛选弹窗。新增结论属于视觉适配，没有将截图尺寸宣称为新NGUI字段；不复制三颗星或战斗业务。详细用途与语义见 [content-and-controls.md](content-and-controls.md)，新增行为与七档布局检查见 content-verification.json（仅本地研究版）。此前原始资源JSON保持不改。

2026-10-09，本机 AzureArchive_Win_1.0_beta，Unity 2023.2.22f1。2.0研究未启动或截图原程序；2.1为补齐点击动画与窗口边沿，打开原程序做了少量局部对照，具体参数继续来自资源解析。

## 方法与覆盖范围

从 GameAssembly.dll + il2cpp_data/Metadata/global-metadata.dat 恢复托管类序列化类型树，结合 level0..4、sharedassets0..4.assets、resources.assets 与 globalgamemanagers 读取组件。通过 MonoScript 定位类，再沿 GameObject/Transform 解析完整节点路径。它是类型树与资源分析，不等于已经反编译出全部 native 方法体。

- 1467 个带尺寸的组件：729 UISprite、130 UITexture、262 UIWidget、331 UILabel、15 LocalizedUILabel。
- 5 个 UIRoot，3 个 NGUIAtlas，共446个图集条目（Common380、Studio38、Emoji28）。
- 42 个 AnimationClip；包中保留3条代表性动画的完整曲线。
- 27张常用sprite重新按原图集坐标导出，与旧素材包对应图片逐像素一致。
- 7个未成功读取的对象保存在 extraction-errors.json，涉及URP资源、本地化、文件选择器和2个UIPopupList等；没有把未读取的对象当作已验证内容。统计含场景实例与prefab，不能等同于互不重复的控件设计或当前可见控件。

UnityPy 1.25.4 / TypeTreeGeneratorAPI 0.0.10。完整文件大小和 SHA-256 见 source-manifest.json，方便判断换版后证据是否仍适用。

## 可复核记录

- widgets.json：file/path_id/class/path + 原始颜色、尺寸、斜角、文字和字距。
- roots.json：根缩放配置。
- sprite-index.json：图集、texture path_id、源坐标、九宫格边框和输出SHA-256。
- animation-curves.json：具名动画与有时间/切线的关键帧。
- layout-components.json：UIGrid/UITable 等配置；仅静态配置，不能代表运行时最终布局。

复跑提取（已安装上述 Python 包的环境）：

```powershell
python -X utf8 scripts/extract_ui.py '[本地研究路径已省略]
```

脚本仅读取游戏目录，写入显式指定的输出目录，不需要注入、启动程序或修改资源缓存。

两个实际兼容点：Assembly-CSharp 名称可能不带 `.dll`，生成器应尝试实际程序集名；当前生成器对顶层 m_Enabled 的对齐标志不正确，需按 MonoBehaviour 标准头补4字节对齐，否则 m_Script 的 fileID/pathID 会错位。其他版本应先核对头字段，不能把坏数据当成“成功导出”。

## 对旧技能的修正

| 旧概括 | 本轮结果 |
|---|---|
| 按钮全部10° | 列表主按钮30°，通用弹窗按钮10° |
| 出现第三种角度就是错 | 22°棱面等在字段中真实存在 |
| 所有粗体标签负字距 | 346个标签中217个字距为0 |
| 全程序只有2960×1440 | level3根为2960×1665 |
| 列表按钮不能用Pt棱面 | :515/:521真实挂在列表按钮底下 |
| 黄色仅用于两处、没有纯黑 | 黄色也用于确认/进入按钮；说明标签有纯黑 |
| 阴影PNG取alpha即可等价 | RGB可能有灰度/颜色，mask会丢信息 |
| 旧CSS全部源自反编译 | 实际混合了截图色、猜测几何与覆写；新版重新编写并标注适配值 |
| 动画必须扫原始float | 本版本可读到标准曲线，优先使用结构化数据 |

## 已知边界

未还原 inclineAngle 的完整native网格算法、运行时脚本布局和全量shader合成。2.1新增粒子prefab与材质解析，但Canvas的屏幕尺寸、shader替代和随机行为仍属适配；不声称逐像素原版。静态 m_IsActive、mColor 和 Transform 后续都可能被脚本或动画改变。少量最终效果截图可作为验收，但不能由截图反推唯一的源字段。

## 交付验证

skill-creator 的 quick_validate 通过。独立无头 Edge 已验证示例的筛选/空列表、创建与空名称校验、长中英文标题、禁用按钮、弹窗自动焦点/Esc/焦点恢复、字体加载和减少动态效果。1440/1024/760/390/320px 五种宽度均无文档横向溢出；可见按钮高度至少44px，无脚本或资源加载错误。最后仅对生成的示例截取一张成品图检查排版，没有截图研究原程序。Qt/WPF/Unity 的接入说明未在具体目标工程中执行。

2.1补充验证：点击光效实际像素、滚动后坐标、原生dialog顶层效果、焦点未被截获、多次点击后自动清理、单Canvas复用、reduced-motion与发光贴图无灰块。成品分别检查点击和弹窗装饰。详细研究见 [pointer-effects.md](pointer-effects.md)，原始数据见 fx-evidence.json（仅本地研究版）。

## 2.2：用户纠正后的重新核查

2.1通过的工程验证不能证明动作像原版。用户指出固定四枚三角、完整同心圆和三根斜条都不符合所见；本轮重新核对粒子Shape/UV/CustomData、卡片Transform和背景TweenAlpha，没有新增原程序截图。

- 撤回“固定四向三角”：Circle发射形状、随机速度/尺寸/寿命、2×1正反三角UV；burst计数与某帧可见数分开表述。运行时有无额外随机数量调用仍未确认，不伪造答案。
- 撤回“完整双圆”：mesh为圆环不代表最终着色完整。保留Grad_Ring3角向alpha、自定义生命周期数据与用户看到的先后顺序；Canvas用延迟渐显的白色短弧近似，未声称还原shader。
- 撤回“三根并排青条”：两个组件同坐标同pivot，另一个相接/重叠；网页改连续青边、浅蓝三角足部与原右侧渐淡纹理。
- 直接找到Scenario_Bg网格十字底图，背景两层TweenAlpha反相0.2↔0.5、单程1.25s，证据保存在 background-evidence.json（仅本地研究版）。

新增验收包含：蓝盘先于白弧的时间轴、实际渲染白弧覆盖率与缺口、不同随机种子的非对称分布、正反帧/尺寸/寿命变化、固定种子可重播、生命周期内出现部分可见粒子、背景透明度反相和reduced-motion停用。检查了自生成示例的早/中/晚帧，未把测试通过当作已经逐像素匹配原作。五档布局与原有业务交互回归继续通过；可交互校验页见 [fx-lab.html](../examples/fx-lab.html)。

2.3进一步采用用户明确的视觉校准：整体220–250ms，更亮蓝盘，宽范围随机三角，以及两道贴近、旋转的白色断环。原始JSON保留不改，适配参数独立记录在pointer-effects；预览移除书形图标与Save标签。验证实际像素中双线可分辨、角向缺口存在，默认环间距约2.43px；随机样本覆盖不同出生距离，粒子寿命均落在220–250ms，并检查250ms后的状态和渲染循环清理。

2.4：用户更正总时长为550ms，统一拉长已满意的运动阶段并反向调整速度。新增设置截图指导统一弹窗标题带、黄线、关闭叉、浅灰内容和右下纹理；完整Demo包含设置/创建/嵌套编辑/说明/确认窗口、滑杆/开关、菜单、页签、加载/进度/提示。桌面弹窗标题中心误差0px，1024/760/390/320px设置窗无横向溢出，内容可滚动且标题与footer可达；昵称校验/焦点恢复、偏好开关、滑杆值、排序、确认与加载流程通过。系统减少动态效果、Canvas层级、双断环像素和550ms清理继续通过。方案见 [popups.md](popups.md)。

2.5依据最新用户反馈采用双时长（蓝盘500ms、断环与三角最晚1100ms），加粗近邻断环；关闭叉无外框。选项页参考用于分类选中、分组、圆形选项和音量滑动条；明确不添加静音键。可选底栏只学习图标配色/描边/层次，原创图形服务工作台功能。△ × ＋ ○作为有限位置的小装饰，不扩展成全局底纹；对应实现与适用边界见 [navigation.md](navigation.md)。原始prefab/纹理/节点证据保持不改。
