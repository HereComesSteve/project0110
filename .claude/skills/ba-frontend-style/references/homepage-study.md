# 点击引擎、主页来源与原生适配（v3.1）

## 当前默认：未修改的上游原版

按用户v3.1要求，点击特效直接采用[CialloKing/ba-click-fx](https://github.com/CialloKing/ba-click-fx)原版。固定版本**1.3.9**、提交`da861a75bccaf0d8bc6de51596a3e180c0983c98`；2026-10-11核对远端HEAD仍为该提交。配套vendor的33个源码/许可文件逐文件从该提交的Git对象读取，保留原字节；来源清单（仅本地研究版）同时记录SHA-256和原Git blob编号。执行`python scripts/verify_vendor.py`校验哈希、原Git内容、完整文件集合和本地模块依赖。

**源码、Circle/Ring/Triangle贴图、shader、曲线和视觉默认参数都不修改。** 接入脚本不调用`setFxParam(s)`、`setThemeColor()`，不改变时间倍率，不重抽粒子批次数量。原参数是：

| 项目 | 上游默认（当前生效） |
| --- | --- |
| 蓝盘 | 200ms；白→蓝转色、原alpha/尺寸曲线与Circle_01 |
| 环 | 2粒，600ms；原独立半径/旋转、环宽、颜色与溶解曲线 |
| 点击碎片 | 批次4粒、600–700ms；原随机方向、固定生成半径及大小/帧/寿命采样 |
| 主题色 | `#4ca7ff`，上游relative-oklch默认模式 |
| 辉光强度 | 1.7 |
| 点击/拖尾时间倍率 | 1 |
| 拖尾 | 上游默认按住指针触发；无需按下的常驻拖尾默认关闭 |
| 后端 | WebGL2默认，能力不足采用上游Canvas2D及原生辉光回退 |

这些是粒子寿命与配置，不承诺每一毫秒的肉眼可见程度或四粒始终同时可见。保留原随机方向，不将批次4解释为固定四方位。按用户最新决定，**此前500/1100ms、`#8bd8ff`、随机3–7粒、宽半径采样、双环配对/增粗、蓝盘淡入和宽径向渐变均已撤销**。未来agent不要自动根据旧日志恢复它们；若用户之后明确要求再调参，作为新的配置记录，不称为原样。

## 接入层与视觉算法的边界

复制[ba-effects-upstream.js](../assets/ba-effects-upstream.js)和完整`assets/vendor/ba-click-fx/`；HTTP(S)提供本地ES模块，不依赖CDN。业务根加`data-ba-effects="3"`，脚本为`type="module"`。同页不重复启用其他自动光效。

```html
<script type="module" src="assets/ba-effects-upstream.js"></script>
<main class="ba-theme" data-ba-effects="3">…</main>
```

接入层仅负责主题作用域、坐标和输入、顶层挂载、动态偏好及销毁。普通DOM背景采用上游README推荐的`browser-overlay + screen + dom-backdrop`，这属于宿主合成，不是重写视觉算法；库自身通用默认为`scene + source-over`，不要混淆。保持该差异记录，不能声称未知网页背景与Unity场景逐像素一致。

适配器使用上游manual输入API，`pointerDown/Move({x,y,pointerId})`与`pointerUp/Cancel(pointerId)`签名不对称，后者必须传数字。保留松开/取消的window捕获监听，确保连续点击和异步首击不遗留活动指针。非交互popover承载原生dialog之上的整个合成组，不取消业务事件、不改变焦点。`data-ba-fx="off"`可排除自动输入区域。

`install()`重复调用复用同一root实例；`ready()`等待加载，`emit(clientX,clientY)`显式播放，`setEnabled(false)`/减少动态效果/后台隐藏清除并释放；卸载`destroy()`。SSR端不创建。页面挂载配置不变时，`getFxConfig()`应与未修改上游新实例一致，`getConfig()`的视觉默认值也应一致；只有宿主/输入与按需后端选择不同。

见当前原版验证（仅本地研究版）与真实连续点击验证（仅本地研究版）。[原版动态校验页](../examples/upstream-fx-lab.html)支持主题/白/暗底及WebGL2、Canvas兼容路径。纯白背景无继续加亮空间，合成后对比受背景影响；不能为掩盖这一点偷偷改蓝色或辉光。减少动态效果和设置关闭始终生效。

## 非网页程序

BA配色、字体、分层、斜面、内容行、弹窗、滑条、选择框、原创图标和唯一主标题标志都适用于纯原生界面；在目标框架的现有样式/绘制体系实现。CSS/JS是网页实现样例，**不是Qt/WPF/Unity等框架可直接加载的通用组件库**。技术栈映射、输入/DPI、纹理和动态验证见[跨技术栈适配](integration.md)。纯原生移植也以原版算法/默认曲线为基准；未经目标平台运行验证不能声称动效已原样实现。

上游另有[ba-click-fx-desktop](https://github.com/CialloKing/ba-click-fx-desktop)，README说明这是独立的Windows原生桌面实现，并不复用网页JavaScript/WebGL/WebGPU运行时。它是独立覆盖层应用，不能把启动该程序当作给目标应用设计好了前端；本技能不自动安装或启动它。网页库保留MIT与第三方声明；该桌面仓库另标GPL-2.0，不能把网页MIT直接推广到其代码。此处只记录可查阅来源，未打包或验证桌面代码。

## 历史与其他主题证据

用户指定的[sf-yuzifu/BA-style-homepage](https://github.com/sf-yuzifu/BA-style-homepage)在提交`a3114805539701597882ad1ad2b017c04521d9ba`声明依赖`ba-click-fx:^1.3.2`；这不是精确安装版本。该主页是第三方同人项目，不称为官方实现。其CSS/设置/底栏/媒体查询源码支持已有浅灰弹窗、黄线标题、浅蓝分类、分层斜面、安全区和减少动态效果规范；不复制角色演出、货币、音乐或游戏业务，也不强制目标改成Vue/Arco。

v3.0–3.0.2的用户校准现在仅为历史：完整源码差异（仅本地研究版）、当时的引擎回归（仅本地研究版）、当时的连续点击（仅本地研究版）、当时的蓝盘验证（仅本地研究版）。完整v3.0.2技能与自研v2.7技能均另存ZIP备份，不纳入当前自动启用路径。[旧Canvas校验页](../examples/fx-lab.html)只用于历史对照，不是v3.1默认播放器。

主页代码MIT不包含所有游戏图像、语音、视频的许可。引擎保留[MIT许可](../assets/vendor/ba-click-fx/LICENSE)和[第三方声明](../assets/vendor/ba-click-fx/THIRD_PARTY_NOTICES.md)，内嵌提取纹理仍按其声明记录来源，不称为官方授权素材库。
