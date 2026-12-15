# 博客风格与明暗偏好

站点通过 `selection.ts` 指定风格 ID。目前只有 `default`。读者选择浅色、深色或跟随系统，原来的 `localStorage.theme` 只保存显式明暗偏好。

## 静态样式

`app/globals.css` 在构建时引入 `default/theme.css` 和场景样式。根元素的 `data-theme` 选择风格，`data-mode` 指定实际明暗，`data-theme-preference` 用于菜单和图标。Tailwind 的 `@variant dark` 编译成属性选择器；没有 `data-mode` 时由系统的 `prefers-color-scheme` 决定。切换模式无需加载或替换 CSS 文件。

默认风格的颜色、标题字体和以下质感变量都在 `default/theme.css` 维护：

| 变量 | 用途 |
| --- | --- |
| `--header-blur` | 导航背景磨砂，浅色 24px、深色 20px |
| `--article-radius`、`--article-shadow` | 文章容器圆角与投影 |
| `--cover-radius` | 主封面圆角，列表缩略图取其 2/3 |
| `--code-radius` | 正文代码块圆角 |
| `--reading-leading` | 文章和关于页正文行高 |
| `--glow-blur` | 浅色光晕模糊半径 |

页面按用途引用 `var(--color-text)`、`var(--color-link)` 等变量。Ant Design 的调色算法需要具体色值，由 `core/antd.ts` 在模式应用时读取同一套变量。首屏可见控件的样式在 `core/controls.css` 中按作用域适配。

## 背景加载

服务端布局只导入 `selection.ts`，避免把客户端背景模块带入首屏包。`default/Backdrop.tsx` 提供静态光晕和星空，`default/theme.ts` 为每种模式声明静态占位和异步加载函数。只有在偏好已恢复、页面可见且允许动画时，`core/Background.tsx` 才加载当前模式的交互组件。隐藏、减少动画、脚本失败时保留静态场景；交互组件卸载时必须清理监听和定时器。首页交互区使用 `data-scene-entry` 标记。

新增风格时，在 `app/globals.css` 静态引入按风格 ID 限定的样式，为两种模式实现 `ThemeVariation`，在客户端入口 `index.ts` 注册，最后调整 `selection.ts`。动效模块不要单独导入样式文件。
