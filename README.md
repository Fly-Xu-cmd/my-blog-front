# 若木的小世界

[![前台检查](https://github.com/Fly-Xu-cmd/my-blog-front/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/Fly-Xu-cmd/my-blog-front/actions/workflows/checks.yml)
[![前台部署](https://github.com/Fly-Xu-cmd/my-blog-front/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/Fly-Xu-cmd/my-blog-front/actions/workflows/deploy.yml)

我在这里写技术文章、整理笔记，也偶尔发一条生活动态。博客前台与 API 使用 Next.js 15、React 19 和 TypeScript 构建。

**[访问博客](https://xylxf.xyz)** · [文章归档](https://xylxf.xyz/archive) · [RSS 订阅](https://xylxf.xyz/feed.xml) · [管理后台源码](https://github.com/Fly-Xu-cmd/my-blog-admin) · [本地运行](#本地运行)

<a href="https://xylxf.xyz">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.jpg">
    <img alt="若木的小世界首页，导航栏下方是若木题图、最近发布的文章和阅读时长" src="docs/images/home-light.jpg">
  </picture>
</a>

首页默认跟随系统配色。拉一下导航栏的灯绳，就能在[落日](docs/images/home-light.jpg)和[星空](docs/images/home-dark.jpg)之间切换，浏览器会记住这次选择。

## 阅读体验

- **按主题浏览**　从标签找到相关文章，沿着系列顺序阅读，或按归档日期回看旧文。
- **搜到正文**　在导航栏搜索文章、技术笔记和随笔。点开命中的片段，页面会定位到对应段落并短暂高亮。
- **读完长文**　桌面端用侧边目录标出当前章节，手机上点底部的目录跳转。在同一浏览器里重新打开最近没读完的文章，还能从上次的位置继续读。

<details>
<summary>查看桌面端目录、手机阅读与搜索</summary>

![文章正文与右侧跟随阅读位置的章节目录](docs/images/reading.jpg)

<p align="center">
  <img width="38%" src="docs/images/mobile.jpg" alt="手机上的文章正文、阅读时长与底部目录">
  <img width="38%" src="docs/images/search.jpg" alt="深色模式下按内容类型分组的搜索结果，关键词在片段中高亮">
</p>

</details>

## 两个仓库如何协作

Next.js 负责渲染页面并提供 API，Prisma 6 连接 MySQL，Redis 缓存统计数据。[管理后台](https://github.com/Fly-Xu-cmd/my-blog-admin) 独立构建和发布，通过管理接口编辑内容。数据库连接和管理员凭据只配置在服务端。

```mermaid
flowchart LR
  R[读者] --> Web[博客前台]
  A[作者] --> Admin[管理后台]
  subgraph Next[Next.js 应用]
    Web
    API[公开与管理 API]
  end
  Admin -->|管理请求| API
  R -->|搜索与反馈| API
  Web --> DB[(MySQL)]
  API --> DB
  API --> Cache[(Redis)]
```

| 设计问题 | 实现 |
| --- | --- |
| 搜索会返回草稿吗？ | [搜索查询](lib/search.ts)先筛选公开内容，再分组、分页并提取匹配段落。管理端读取未公开内容要经过[权限校验](docs/路由权限矩阵.md)。 |
| 创建请求超时，怎样避免重复发布？ | 创建文章和普通笔记时用 `Idempotency-Key` 标识一次提交。相同内容重试复用原键，数据库保留创建记录。 |
| 列表需要下载原图吗？ | 符合条件的图片由浏览器按展示尺寸选择[七牛缩略图](docs/七牛图片优化与本地上传退役.md)，加载失败时回退到原图。 |
| 发布失败怎么办？ | GitHub Actions 构建 [standalone 运行包](docs/Next.js自建服务器standalone部署.md)。有新迁移时先备份并做恢复核验，应用健康检查失败时[回退应用版本](docs/部署前置检查与发布顺序.md)。 |

## 本地运行

准备 Node.js 24、pnpm 12.3.4、MySQL 和 Redis。在仓库根目录按[本地开发说明](docs/开发与部署.md#本地开发)配置 `.env`。首次启动请先创建独立的本地空库，确认 `DATABASE_URL` 指向该库。

```sh
npm install -g pnpm@12.3.4
pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm exec prisma migrate deploy
pnpm dev
```

打开 [localhost:3000](http://localhost:3000)。需要编辑内容时，保持 API 运行，再[启动管理后台](https://github.com/Fly-Xu-cmd/my-blog-admin#本地运行)。

## 开发与验证

- [隔离验收](docs/开发与部署.md#隔离验收) · 在独立的 MySQL 和 Redis 上运行测试、类型检查、构建和 Playwright 验收。
- [主题与组件](themes/README.md) · 查看明暗模式、阅读排版、季节场景与组件规范。
- [博客体验整合与验收](docs/博客体验整合与验收.md) · 查看搜索定位、阅读位置恢复和反馈处理的实现取舍。
- [优化实施计划](docs/博客优化实施计划.md) · [全部文档](docs/)
