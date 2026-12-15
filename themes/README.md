# 博客风格与明暗偏好

站点通过 `selection.ts` 指定风格 ID。目前只有 `default`。读者选择浅色、深色或跟随系统，原来的 `localStorage.theme` 只保存显式明暗偏好。

## 静态样式

`app/globals.css` 在构建时引入 `default/theme.css` 和场景样式。根元素的 `data-theme` 选择风格，`data-mode` 指定实际明暗，`data-theme-preference` 用于菜单和图标。Tailwind 的 `@variant dark` 编译成属性选择器；没有 `data-mode` 时由系统的 `prefers-color-scheme` 决定。切换模式无需加载或替换 CSS 文件。

换风格时需要一起调整的属性放在 `default/theme.css`。先定义基础尺度，再按用途组合，例如 `--size-small` → `--summary-size` → 列表摘要。窄屏只覆盖对应的语义变量。`app/globals.css` 的 `@theme inline` 让 Tailwind 和普通 CSS 共用一套尺度。布局、点击区域、层级和第三方品牌色由组件负责。

| 变量 | 用途 |
| --- | --- |
| `--font-*`、`--size-*`、`--weight-*`、`--leading-*`、`--tracking-*` | 正文、展示与等宽字体，标题、摘要和辅助信息的排版 |
| `--reading-*`、`--color-inline-*`、`--color-quote-*`、`--color-table-*` | Markdown 标题、代码、引用、表格等阅读样式 |
| `--header-blur`、`--radius-*`、`--shadow-*`、`--opacity-*` | 导航、控件、头像、浮层、提示等；文章和封面保留独立圆角 |
| `--color-hover`、`--color-active`、`--color-focus`、`--color-error` 等 | 悬停、选中、焦点、禁用、遮罩和反馈 |
| `--duration-*`、`--ease-*` | 链接、控件、入场、主题扩散与搜索定位；搜索高亮和清理共用 `--duration-search`（s 或 ms） |
| `--glow-*`、`--sky-*`、`--meteor-*` | 静态与动态光晕共用色板，星空底图、星点、闪烁和流星拖尾 |

`core/antd.ts` 在恢复偏好和应用模式时读取根变量，`core/controls.css` 负责脚本加载前的控件外观。控件字号、圆角使用 px 或 rem，字重使用数值。Mermaid 由 `core/mermaid.ts` 将主题色映射到图表，切换模式时重绘。传给第三方调色算法的基础色使用具体色值（优先十六进制），避免直接传入 `color-mix()` 等表达式。调试时先在根节点覆盖变量，再切换模式验证第三方组件。

## 背景加载

`default/scene.ts` 管理随机光晕的分布、大小、漂移和周期，以及流星的冷却、自动触发间隔与播放时间。流星的动画与清理计时共用这份配置。指针命中判断、插值和弹簧算法留在场景组件内。

服务端布局只导入 `selection.ts`，避免把客户端背景模块带入首屏包。`default/Backdrop.tsx` 提供静态光晕和星空，`default/theme.ts` 为每种模式声明静态占位和异步加载函数。只有在偏好已恢复、页面可见且允许动画时，`core/Background.tsx` 才加载当前模式的交互组件。隐藏、减少动画、脚本失败时保留静态场景；交互组件卸载时必须清理监听和定时器。首页交互区使用 `data-scene-entry` 标记。

新增风格时，在 `app/globals.css` 静态引入按风格 ID 限定的样式，为两种模式实现 `ThemeVariation`，在客户端入口 `index.ts` 注册，最后调整 `selection.ts`。动效模块不要单独导入样式文件。
