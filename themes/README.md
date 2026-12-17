# 博客风格与明暗偏好

站点通过 `selection.ts` 指定风格 ID。目前只有 `default`。没有显式偏好时跟随系统，导航栏的太阳或月亮显示当前实际模式。点击拉绳按钮直接切换明暗，并用 `localStorage.theme` 记住选择。

默认的明暗扩散持续 350ms。再次按下时中断旧过渡；相邻切换间隔小于 500ms 时直接应用选择，保留拉绳反馈。仅在用户允许动画且浏览器支持时使用全屏过渡。

## 静态样式

`app/globals.css` 在构建时引入 `default/theme.css` 和场景样式。根元素的 `data-theme` 选择风格，`data-mode` 指定实际明暗及对应图标，`data-theme-preference` 记录是否跟随系统或手动指定明暗。Tailwind 的 `@variant dark` 编译成属性选择器；没有 `data-mode` 时由系统的 `prefers-color-scheme` 决定。切换模式无需加载或替换 CSS 文件。

换风格时需要一起调整的属性放在 `default/theme.css`。先定义基础尺度，再按用途组合，例如 `--size-small` → `--summary-size` → 列表摘要。窄屏只覆盖对应的语义变量。`app/globals.css` 的 `@theme inline` 让 Tailwind 和普通 CSS 共用一套尺度。布局、点击区域、层级和第三方品牌色由组件负责。

| 变量 | 用途 |
| --- | --- |
| `--font-*`、`--size-*`、`--weight-*`、`--leading-*`、`--tracking-*` | 正文、展示与等宽字体，标题、摘要和辅助信息的排版 |
| `--reading-*`、`--color-inline-*`、`--color-quote-*`、`--color-table-*` | Markdown 标题、代码、引用、表格等阅读样式 |
| `--header-blur`、`--radius-*`、`--shadow-*`、`--opacity-*` | 导航、控件、头像、浮层、提示等；文章和封面保留独立圆角 |
| `--glass-tint`、`--glass-sheen`、`--glass-rim`、`--glass-filter` | 目录书签、阅读恢复提示和操作提示共用玻璃底色、反光、边缘与模糊；导航栏只借用反光，减少透明度时使用实色背景 |
| `--color-hover`、`--color-active`、`--color-focus`、`--color-error` 等 | 悬停、选中、焦点、禁用、遮罩和反馈 |
| `--duration-*`、`--ease-*` | 链接、控件、入场、主题扩散与搜索定位；搜索高亮和清理共用 `--duration-search`（s 或 ms） |
| `--glow-*`、`--sky-*`、`--meteor-*` | 静态与动态光晕共用色板，星空底图、星点、闪烁和流星拖尾 |
| `--snow-*` | 冬季导航栏的积雪、雪花、上下沿环境光及配套的导航文字和选中色，独立于页面背景 |
| `--color-paper`、`--paper-filter`、`--paper-fade`、`--color-section-rule` | 正文阅读底色、纸面背后的磨砂效果、窄屏纸面底部渐隐长度、栏目分割线 |
| `--home-art`、`--home-sunlight`、`--feed-veil` | 首页若木题图、落日局部暖光和列表区域渐隐底色；星空在题图和页边保留 |
| `--cover-filter`、`--cover-edge`、`--cover-zoom` | 列表封面的色彩、内描边和悬停缩放，正文图片保留原色 |
| `--index-scene-opacity`、`--reading-scene-opacity` | 列表等普通页面与文章详情的背景强度；首页完整显示 |

## 前台组件

默认展示字体与正文共用无衬线字体栈，西文使用 Geist，中文优先苹方、微软雅黑和 Noto Sans CJK，日期使用等宽数字。其他主题仍可单独指定 `--font-display`。

前台使用 Tailwind CSS v4 和 [shadcn/ui 官方 CLI](https://ui.shadcn.com/docs/cli)。`components.json` 已配置 Base UI、`base-nova` 和 Lucide。CLI 把组件源码写入项目，随代码和锁文件一起提交。仓库固定 CLI 版本，但官方注册表会更新。

- `components/ui/` 只放 CLI 生成的组件和上游许可。保留完整实现及其依赖，禁止手抄、裁剪或批量格式化。移动导航使用 Sheet，搜索和反馈使用 Dialog。
- `components/controls/` 放自研按钮、输入框、分页、分段单选和 Base UI Toast 封装。业务优先用这里的简单控件；`ui/button`、`ui/input` 等同名文件是官方组件的依赖。需要额外交互时，先用公开的 props、组合接口或同一套 Base UI 的原语。
- `app/globals.css` 将 shadcn 语义色映射到站点变量；`core/controls.css` 统一适配圆角、阴影、遮罩和减少动画。业务在交互弹层的 Content 上加 `data-ui-overlay=""`，避免关闭弹层时触发首页流星。保留应用外壳的独立堆叠上下文，避免导航盖住挂在 body 上的弹层。

### 新增和更新

在前台仓库根目录使用本地 CLI。以弹窗为例：

```sh
pnpm exec shadcn add dialog --dry-run
pnpm exec shadcn add dialog
```

1. 预览要写入的文件和连带依赖。新增时只指定需要的组件，不使用 `--all`，不重复运行 `init`。
2. 更新已有组件时先执行 `pnpm exec shadcn add dialog --diff`。默认最多展示 5 个文件，其余按 `--dry-run` 清单用 `--diff <文件路径>` 检查。确认共享依赖和调用方兼容后，再对目标组件执行 `pnpm exec shadcn add dialog --overwrite`。升级 CLI 单独评审。
3. 检查 Git 差异，尤其是依赖、锁文件和全局样式，避免连带修改 `deployment`。再跑一次 `--dry-run` 核对 `skip (identical)`，按仓库要求运行测试、类型检查、Lint 和构建；涉及弹层时验证键盘、窄屏和明暗模式。

前台本身是 pnpm workspace 根项目。若 pnpm 提示 `ERR_PNPM_ADDING_TO_ROOT`，确认当前目录是前台根目录后，仅对该次安装设置 `pnpm_config_ignore_workspace_root_check=true`。

本次初始化记录（仅供追溯）：

```sh
pnpm dlx shadcn@4.24.1 init --template next --base base --preset nova --no-monorepo --no-reinstall --yes
pnpm exec shadcn add dialog sheet dropdown-menu popover tooltip combobox --yes
```

### 图标

功能图标从 `lucide-react` 按名称导入，例如 `import { ArrowUpRight } from "lucide-react"`。直接使用组件，沿用 Lucide 默认线宽 2 和 `currentColor`。微信、QQ、GitHub 等品牌标识在 `components/icons/` 使用本地内联 SVG，填色继承 `currentColor`，品牌色由使用处指定。不要引入图标字体、第二套图标库或按字符串查找图标的通用组件。

| Tailwind 尺寸 | 默认大小 | 使用场景 |
| --- | --- | --- |
| `size-3.5` | 14px | 辅助链接箭头、紧凑控件 |
| `size-4` | 16px | 正文链接、常规按钮、菜单项 |
| `size-5` | 20px | 顶栏搜索、移动导航项、弹窗关闭 |
| `size-6` | 24px | 移动菜单入口、品牌标识 |

图标大小与按钮点击区域分开设置。纯图标按钮或链接要有可访问名称；装饰性图标使用 `aria-hidden="true"`（Lucide 默认提供），不把箭头、对勾等符号写入链接名称。快捷键提示中的 `↑`、`↓`、`⌘` 保留为文本。

### 图表

Mermaid 由 `core/mermaid.ts` 读取具体色值（优先十六进制）。每张图在组件内各保留一份明暗 SVG，切换时若源码或主题变量变化则重新绘制。普通控件直接响应 CSS 变量覆盖，不需要切换模式。

## 银河底图

运行 `node scripts/generate-night-sky.mjs` 可离线重建横屏（1920×1200）和竖屏（900×1600）两张 WebP。竖屏单独计算弧度，保留两侧星团。默认主题按视口宽高比同时切换 `--sky-image` 和 `--sky-ratio`，每个方向只加载对应底图。

底图生成器与动态层共用 `default/stars.ts` 中的星点和星团坐标。懒加载的 `Starlight.tsx` 根据可见范围选择星点，窄屏减量，星芒避开中间阅读区。星光与底图一起做视差移动，CSS 分别改变小光点的透明度。首页指针只带亮最近的一颗星。静态占位的六颗星仍由 `default/Backdrop.tsx` 和生成脚本中的固定坐标控制。

## 导航栏季节装饰

`components/winter/useWinter.ts` 按设备本地时间在 12 月至次年 2 月自动启用雪景，非冬季不加载绘制模块。

雪景挂在共享 Header 内，不依赖页面背景。两层 Canvas 分别绘制积雪与空中雪花，都不接管点击。布局变化时按 `data-snow` 标识读取头像和文字轮廓，按 `data-snow-tools` 中可见的 Lucide 图标估算弧线，跳过拉绳光丝。鼠标扫过时仅轻微改变空中雪花的飞行方向。点击或轻触才震落局部积雪，在当前布局内跨页保留，约一分钟恢复。切换明暗只重绘颜色。页面隐藏时暂停，减少动态效果时保留静态积雪。

## 背景加载

默认主题根据页面结构设置 `--scene-opacity`：首页展示完整场景，文章详情和其他页面分别使用阅读、列表强度。浅色的静态和动态场景共用顶部底光，`--glow-intensity` 只控制漂移光晕，暖光仅用于首页题图。

暗色的场景强度只作用于银河图层。`.night-sky` 用 `--sky-background`、`--sky-horizon` 和 `--sky-indigo` 绘制天幕，银河以滤色模式叠加，避免底图的黑色区域盖住环境光。图片未加载时也保留天幕。阅读页只在正文背后的伪元素上做磨砂，避免影响固定定位的阅读进度和提示。

文章有标题时，桌面侧栏与窄屏底部 Sheet 复用目录链接。窄屏书签沿外轮廓显示正文进度，下滚收成图标，上滚展开章节序号。桌面目录沿竖线显示章节内进度。没有章节标题的长文使用独立进度环，窄屏与目录书签一样在底部居中，桌面端位于右下角。滚动后点击进度环可回到顶部；正文一屏内可见时隐藏。进度只计算 `.article-content`，不含推荐阅读与页脚；轨迹颜色与光晕使用 `--reading-trace` 和 `--reading-glow`。标题定位与章节判定共用 `--anchor-offset`。恢复阅读提示与页脚为书签留出空间。

`default/scene.ts` 管理随机光晕的分布、大小、漂移和周期，以及流星的冷却、自动触发间隔与播放时间。十字星芒和流星共用间隔范围，分别随机计时。每轮全屏只选一颗星播放一次星芒，鼠标靠近只产生圆形微光。指针命中判断、插值和弹簧算法留在场景组件内。

服务端布局只导入 `selection.ts`，避免把客户端背景模块带入首屏包。`default/Backdrop.tsx` 提供静态光晕和星空，`default/theme.ts` 为每种模式声明静态占位和异步加载函数。只有在偏好已恢复、页面可见且允许动画时，`core/Background.tsx` 才加载当前模式的交互组件。隐藏、减少动画、脚本失败时保留静态场景；交互组件卸载时必须清理监听和定时器。首页交互区使用 `data-scene-entry` 标记。

新增风格时，在 `app/globals.css` 静态引入按风格 ID 限定的样式，为两种模式实现 `ThemeVariation`，在客户端入口 `index.ts` 注册，最后调整 `selection.ts`。动效模块不要单独导入样式文件。
