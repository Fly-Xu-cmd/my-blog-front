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

---

以下为开发与部署文档。

前台与 API 使用 Next.js 15 / React 19 / Prisma 6 / MySQL / Redis，后台在独立的 my-blog-admin 仓库。两仓均使用 pnpm 12.3.4，各自保留 pnpm-lock.yaml；CI 和部署使用 Node 24。旧 /frontend 链接继续重定向；内容 URL 不批量重写。

## 本地开发

配置 DATABASE_URL、JWT_SECRET、ADMIN_USERNAME、ADMIN_PASSWORD、REDIS_HOST/PORT/PASSWORD、SYNC_API_TOKEN。不要把凭据提交到仓库。NEXT_PUBLIC_SITE_URL 控制公开 canonical/RSS 地址。生产进程绑定 127.0.0.1，代理须覆盖 X-Real-IP 后再启用 TRUST_PROXY=true。

```sh
npm install -g pnpm@12.3.4
pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm dev
```

前台路由为 /、/allBlogs、/notes、/allStatus、/posts/[slug]、/notes/[slug]、/status/[id]、/archive、/tags/[tag]、/series/[slug] 和 /feed.xml。默认 API 仅公开，管理列表/详情用 scope=admin 和 Authorization header。新增文章/普通笔记需要 UUID Idempotency-Key。

## 隔离验收

Docker 只创建 blog-optimization-test 项目，端口 MySQL 13316、Redis 16386，测试不会使用开发或正式库。

```sh
docker compose -p blog-optimization-test -f tests/compose.yaml up -d --wait
# 设置 DATABASE_URL=mysql://root:local-test-only@127.0.0.1:13316/blog_test
pnpm exec prisma migrate deploy
pnpm test
pnpm typecheck
pnpm lint
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Playwright 使用 3197，拒绝复用已占用服务器。前后台配对验收：先在后台以 BLOG_API_BASE_URL=http://127.0.0.1:8000 构建，再设置 ADMIN_E2E_DIR 指向后台仓库运行 test:e2e；8000 由隔离验收代理使用。

## 数据与发布

新增迁移只扩展结构并保留历史公开状态。Note 摘要使用 scripts/backfill.ts，默认 dry-run；明确设置 BACKFILL_DATABASE_URL 后才运行 --apply。scripts/privacy-audit.ts 只读输出公开内容待审清单，明确设置 AUDIT_DATABASE_URL。不要把隐私清单上传公共仓库。

实施、路由权限、验收与回滚见 [docs/博客优化实施计划.md](docs/博客优化实施计划.md)、[docs/路由权限矩阵.md](docs/路由权限矩阵.md)。正式迁移前验证备份恢复，按阶段评审 PR 后合并。安全回滚不能退回匿名写入或草稿可读的版本。

自动备份、恢复核验、API 能力检测和健康回退见 [docs/部署前置检查与发布顺序.md](docs/部署前置检查与发布顺序.md)。日常更新合并 main 后通过 CI 自动部署，不再手填就绪标志；手动 Run workflow → main 可重跑当前版本。

依赖脚本批准在 pnpm-workspace.yaml；Prisma 使用显式 generate，不依赖安装时自动执行。CI 按 Next.js 官方 output: standalone 生成运行包，补齐 public/.next/static，另打包 deployment/ 的生产迁移与数据库工具；两者共用前台锁文件。服务器核对发布、构建和 SHA256 后解压，PM2 直接用 Node 启动 server.js，无需安装应用依赖或 pnpm。运行环境为 Linux x64/glibc/Node 24，Prisma 包含 OpenSSL 1.1/3 引擎。服务器只有 Node 20 时，通过现有 npm 准备 appuser 私有 Node 24，保留全局版本；首次准备沿用国内源，可通过 BLOG_DEPLOY_NPM_REGISTRY 更换 HTTPS 源，最多 180 秒。健康通过后更新 current，托管 releases 保留当前与上一个成功版本，再清理更旧批次；两个 standalone 版本均成功且 PM2 无引用后，可清理初次根目录安装的旧 node_modules/.next，保留环境、内容和私有数据库备份。SSH、传输及远端步骤均有截止时间和具名错误，目录准备不递归处理历史文件。部署结构、环境与验收见 [docs/Next.js自建服务器standalone部署.md](docs/Next.js自建服务器standalone部署.md)。
