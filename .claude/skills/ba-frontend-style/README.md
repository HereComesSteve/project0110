# BA Frontend Style

把《蔚蓝档案》风格用在你已有的网页、桌面程序或游戏工具里。这个技能提供配色、字体、组件和动效的设计规则，也附带可以直接运行的网页示例。适合给现有项目换一套界面，或者从工作台示例开始做新界面。

## 快速预览

需要 Git、Python 3 和浏览器。在终端运行：

```bash
git clone https://github.com/Tommhy0/ba-frontend-style.git
cd ba-frontend-style
python -m http.server 8765 --bind 127.0.0.1
```

打开 [http://127.0.0.1:8765/examples/demo.html](http://127.0.0.1:8765/examples/demo.html)。Windows 如果使用 Python 启动器，可以把 `python` 换成 `py -3`；macOS 和 Linux 上也可以用 `python3`。不需要安装 npm 依赖。请通过这个本地地址预览，不要双击 HTML，否则浏览器可能会拦截模块加载。

| 想试什么 | 页面 |
| --- | --- |
| 工作台、表单、设置和底部导航 | [工作台](http://127.0.0.1:8765/examples/demo.html) |
| 按钮、设置外壳和导航样式 | [组件变体](http://127.0.0.1:8765/examples/variants-lab.html) |
| 点击光效 | [点击效果](http://127.0.0.1:8765/examples/upstream-fx-lab.html) |
| 蓝紫启动转场和任务完成动画 | [动效演示](http://127.0.0.1:8765/examples/motion-lab.html) |
| 生成自己的程序标题标志 | [标题生成器](http://127.0.0.1:8765/examples/logo-generator.html) |

## 用在你的项目里

**作为 AI 技能使用：** 把整个仓库目录放到工具的技能目录中，保留 `SKILL.md`、`assets/` 和 `references/` 的相对位置。如果你的工具支持用 `$` 点名技能，可以这样写：

> 用 $ba-frontend-style 改造现有前端。先统一配色、按钮和设置页，保留业务逻辑、数据和现有操作流程。

**手动接入网页：** 从 [工作台示例源码](examples/demo.html) 挑需要的组件。[ba.css](assets/ba.css) 是基础主题；[ba-content.css](assets/ba-content.css) 提供内容列表和批量操作样式；[ba-variants.css](assets/ba-variants.css) 提供更多控件变体。复制资源时保留相对路径，动效接入方式见 [SKILL.md](SKILL.md)。

**Qt、WPF、Unity 等项目：** 用现有框架实现同样的视觉规则和交互，不必为了套主题改成网页。可以先看[跨技术栈适配说明](references/integration.md)。

## 许可证

原创部分采用 [MIT](LICENSE)；第三方组件沿用各自的许可证。
