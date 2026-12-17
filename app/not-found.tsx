import Link from "next/link";
import type { Metadata } from "next";
import RuomuMark from "@/components/icons/RuomuMark";

/**
 * 404 页面元数据
 */
export const metadata: Metadata = {
  title: "页面未找到",
  description: "抱歉，您访问的页面不存在",
  robots: { index: false, follow: false },
};

const actionClass =
  "inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-focus)";

export default function NotFound() {
  return (
    <main className="grid min-w-0 flex-1 place-items-center px-5 py-12 text-center sm:py-16">
      <div className="w-full max-w-md">
        <div className="mb-3 flex justify-center">
          <RuomuMark />
        </div>
        <p
          aria-hidden="true"
          className="inline-block text-(--color-link) text-(length:--size-numeral) leading-none font-black tracking-tight"
        >
          404
        </p>
        <h1 className="mt-4 text-2xl font-bold text-(--color-text) sm:text-3xl">
          <span className="sr-only">404：</span>页面走丢了
        </h1>
        <p className="mt-3 text-base leading-(--leading-summary) text-balance text-(--color-muted)">
          链接可能有误，或页面已被移走。
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className={`${actionClass} bg-(--color-action-bg) text-(--color-on-primary) hover:bg-(--color-action-hover) active:bg-(--color-action-active)`}
          >
            返回首页
          </Link>
          <Link
            href="/allBlogs"
            className={`${actionClass} border border-(--color-border) text-(--color-text) hover:border-(--color-link) hover:text-(--color-link)`}
          >
            浏览博客
          </Link>
        </div>
      </div>
    </main>
  );
}
