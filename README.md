# 若木的小世界

我的个人博客，线上地址：[xylxf.xyz](https://xylxf.xyz)

记录技术学习、项目实践和日常思考。支持文章、笔记、动态（status）三种内容形态，带归档、标签、系列和 RSS 订阅。

## 技术栈

- Next.js 15 / React 19，前台与 API 一体
- Prisma 6 + MySQL，Redis 做缓存
- pnpm 管理依赖，CI 自动部署
- 管理后台在独立仓库 [my-blog-admin](https://github.com/Fly-Xu-cmd/my-blog-admin)

## 功能一览

- 文章 / 笔记 / 动态的发布与展示，Markdown 渲染
- 标签、系列、归档，内容可按主题组织
- RSS 订阅（/feed.xml）
- 图片走七牛云缩略图，列表与封面加载做了性能优化
- 管理接口鉴权、幂等键防重复提交、隐私内容审计脚本

## 快速开始

需要 Node 24 和 pnpm 12.3.4，并提前准备好 MySQL、Redis 及环境变量（清单见开发文档）。

```sh
npm install -g pnpm@12.3.4
pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm dev
```

## 文档

| 文档 | 内容 |
| --- | --- |
| [开发与部署](docs/开发与部署.md) | 本地开发、环境变量、隔离验收、数据与发布 |
| [部署前置检查与发布顺序](docs/部署前置检查与发布顺序.md) | 自动备份、恢复核验、健康回退 |
| [Next.js 自建服务器 standalone 部署](docs/Next.js自建服务器standalone部署.md) | 服务器部署结构、环境与验收 |
| [路由权限矩阵](docs/路由权限矩阵.md) | 路由与接口权限 |
| [博客优化实施计划](docs/博客优化实施计划.md) | 实施、验收与回滚 |
| [七牛图片优化与本地上传退役](docs/七牛图片优化与本地上传退役.md) | 图片加载优化记录 |

更多迭代与验收记录见 [docs 目录](docs/)。

## 相关仓库

- [my-blog-admin](https://github.com/Fly-Xu-cmd/my-blog-admin)：博客管理后台
