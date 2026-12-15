# 博客风格与明暗偏好

站点在 `themes/index.ts` 选择一套风格，目前只提供 `default`。读者仍在原有菜单选择浅色、深色或跟随系统；`localStorage.theme` 只保存明暗偏好，跟随系统时删除该键。

- `default/theme.ts` 定义显示字体、两套语义色和对应的光晕、星空背景。颜色在这里维护一次，`core/styles.ts` 输出首屏 CSS 变量，`core/ThemeProvider.tsx` 为 Ant Design 提供同源令牌。
- `app/layout.tsx` 在首屏加载前写入风格 ID、调色板和偏好脚本。`data-theme` 标识风格，`data-theme-preference` 表示偏好，`html.dark` 表示解析出的深色模式。禁用脚本时 CSS 直接跟随系统。
- `core/useColorMode.ts` 处理浏览器接管、系统变化、跨标签页同步与手动切换。只有实际颜色变化才请求 `core/transition.ts` 播放过渡。
- `core/Background.tsx` 用 CSS 决定首屏显示哪一层。背景组件在 `active=false` 时仍需提供静态呈现，并停止计时器和交互监听。首页可交互区域用 `data-scene-entry` 标记。

页面按用途使用 `var(--color-text)`、`var(--color-muted)`、`var(--color-link)`、`var(--color-surface)` 等变量。首屏就可见的组件库控件如需覆盖服务端的默认配色，在 `core/controls.css` 中限定作用范围。不要让业务页面按风格 ID 分支。

新增风格时，实现 `core/types.ts` 中的 `ThemeVariation`，提供两个模式的完整调色板和场景，在入口选择新定义。风格定义只允许仓库内可信的静态值，不接收用户输入。共享页面、路由和内容数据不随风格改变。
