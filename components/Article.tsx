import { publicPath } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Markdown from "./Markdown";
import ReadingTools from "./ReadingTools";
import ReadingMemory from "./ReadingMemory";
import ArticleFeedback from "./ArticleFeedback";
import { markdownHeadings, shanghaiDate } from "@/lib/markdown";
import { prisma } from "@/lib/prisma";
import { createHash } from "node:crypto";
import { extractDescription } from "@/lib/seo";
import SearchArrival from "./SearchArrival";
type ArticleData = {
  id: number;
  title: string | null;
  content: string;
  excerpt?: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  tags?: string[];
  category?: { name: string } | null;
  seriesId?: number | null;
  seriesOrder?: number | null;
  cover?: string | null;
};
export default async function Article({
  data,
  url,
  resource,
}: {
  data: ArticleData;
  url: string;
  resource: "post" | "note" | "dynamic";
}) {
  const headings = markdownHeadings(data.content);
  const series = data.seriesId
    ? await prisma.series.findUnique({
        where: { id: data.seriesId },
        include: {
          posts: {
            where: { published: true },
            select: { id: true, slug: true, title: true, seriesOrder: true },
            orderBy: [{ seriesOrder: "asc" }, { id: "asc" }],
          },
        },
      })
    : null;
  const position = series?.posts.findIndex((p) => p.id === data.id) ?? -1;
  const previous = series && position > 0 ? series.posts[position - 1] : null;
  const next = series && position >= 0 ? series.posts[position + 1] : null;
  const related =
    resource === "post"
      ? await prisma.post.findMany({
          where: {
            published: true,
            id: {
              notIn: [
                data.id,
                ...(previous ? [previous.id] : []),
                ...(next ? [next.id] : []),
              ],
            },
            ...(data.category
              ? { category: { name: data.category.name } }
              : {}),
          },
          select: { slug: true, title: true },
          orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
          take: 2,
        })
      : [];
  return (
    <div
      className={
        "mx-auto w-full px-4 py-10 grid gap-8 " +
        (headings.length
          ? "max-w-6xl lg:grid-cols-[minmax(0,1fr)_240px]"
          : "max-w-[860px] article-without-toc")
      }
    >
      <article
        id="article"
        className="min-w-0 p-6 sm:p-10 article-panel bg-(--color-surface) border border-(--color-divider)"
      >
        <header className="border-b border-(--color-divider) pb-6 mb-8">
          <h1 className="text-3xl font-bold mb-4">{data.title || "动态"}</h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-(--color-muted)">
            <time>{shanghaiDate(data.publishedAt ?? data.createdAt)}</time>
            {data.category?.name}
            <ReadingTools path={url} />
            {resource !== "dynamic" && (
              <ArticleFeedback
                resource={resource}
                contentId={data.id}
                title={data.title || "笔记"}
                description={data.excerpt?.trim() || extractDescription(data.content)}
                path={url}
              />
            )}
          </div>
          {resource !== "dynamic" && (
            <ReadingMemory
              kind={resource}
              id={data.id}
              version={createHash("sha256")
                .update(data.content)
                .digest("hex")
                .slice(0, 16)}
            />
          )}
          <div className="flex gap-3 mt-4 flex-wrap">
            {data.tags?.map((tag) => (
              <Link
                className="text-(--color-link)"
                href={publicPath("tag", tag)}
                key={tag}
              >
                #{tag}
              </Link>
            ))}
          </div>
        </header>
        <Markdown source={data.content} />
        <SearchArrival />
        {((series && position >= 0) || related.length > 0) && (
          <footer className="article-reading-footer mt-7 border-t border-(--color-divider) pt-4 space-y-3">
            {series && position >= 0 && (
              <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
                <Link
                  className="min-w-0 max-w-full text-sm text-(--color-muted) [overflow-wrap:anywhere] hover:text-(--color-link)"
                  href={publicPath("series", series.slug)}
                >
                  <span className="underline decoration-(--color-muted)/60 underline-offset-4">
                    {series.name}
                  </span>{" "}
                  <span className="whitespace-nowrap text-xs">
                    · {position + 1}/{series.posts.length}
                  </span>
                </Link>
                {(previous || next) && (
                  <nav
                    aria-label="系列上下篇"
                    className="min-w-0 basis-full sm:basis-auto sm:flex-1 flex flex-wrap justify-end gap-x-5 gap-y-2 text-sm"
                  >
                    {previous && (
                      <Link
                        className="min-w-0 max-w-full flex items-baseline gap-2 hover:text-(--color-link)"
                        href={publicPath("post", previous.slug)}
                      >
                        <span className="shrink-0 text-xs text-(--color-muted)">
                          上一篇
                        </span>
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          {previous.title}
                        </span>
                      </Link>
                    )}
                    {next && (
                      <Link
                        className="min-w-0 max-w-full flex items-baseline justify-end gap-2 text-right hover:text-(--color-link)"
                        href={publicPath("post", next.slug)}
                      >
                        <span className="shrink-0 text-xs text-(--color-muted)">
                          下一篇
                        </span>
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          {next.title}{" "}
                          <ArrowRight
                            className="inline size-3.5"
                            aria-hidden="true"
                          />
                        </span>
                      </Link>
                    )}
                  </nav>
                )}
              </div>
            )}
            {related.length > 0 && (
              <nav
                aria-label="推荐阅读"
                className="flex items-baseline gap-3 text-sm text-(--color-muted)"
              >
                <span className="shrink-0 text-xs">另读</span>
                <ul className="min-w-0 flex flex-wrap gap-x-5 gap-y-1">
                  {related.map((p) => (
                    <li
                      className="min-w-0 max-w-full [overflow-wrap:anywhere]"
                      key={p.slug}
                    >
                      <Link
                        className="hover:text-(--color-link)"
                        href={publicPath("post", p.slug)}
                      >
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </footer>
        )}
      </article>
      {!!headings.length && (
        <aside className="h-fit min-w-0 lg:sticky lg:top-28 lg:flex lg:max-h-[calc(100dvh-9rem)] lg:flex-col">
          <h2 id="article-toc-title" className="mb-4 shrink-0 font-bold lg:mb-2">
            文章目录
          </h2>
          <nav
            aria-labelledby="article-toc-title"
            className="custom-scrollbar space-y-3 lg:-ml-2 lg:min-h-0 lg:scroll-py-2 lg:overflow-y-auto lg:p-2"
          >
            {headings.map((h) => (
              <a
                className="block text-sm text-(--color-muted) [overflow-wrap:anywhere] hover:text-(--color-link)"
                key={h.id}
                href={"#" + h.id}
                style={{ paddingLeft: (h.level - 1) * 10 }}
              >
                {h.title}
              </a>
            ))}
          </nav>
        </aside>
      )}
    </div>
  );
}
