import Link from "next/link";
import type { Metadata } from "next";

/**
 * 404 页面元数据
 */
export const metadata: Metadata = {
  title: "页面未找到",
  description: "抱歉，您访问的页面不存在",
  robots: { index: false, follow: false },
};

const actionClass =
  "inline-flex min-h-11 items-center justify-center rounded-full px-6 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--editorial-accent)";

export default function NotFound() {
  return (
    <main className="grid min-w-0 flex-1 place-items-center px-5 py-12 text-center sm:py-16">
      <div className="w-full max-w-md">
        <p
          aria-hidden="true"
          className="inline-block bg-linear-to-r from-cyan-600 via-brand-500 to-violet-600 bg-clip-text text-[clamp(5.5rem,13vw,8rem)] leading-none font-black tracking-tight text-transparent dark:from-cyan-300 dark:via-brand-400 dark:to-violet-400 forced-colors:text-[CanvasText]"
        >
          404
        </p>
        <h1 className="mt-4 text-2xl font-bold text-(--editorial-ink) sm:text-3xl">
          <span className="sr-only">404：</span>页面走丢了
        </h1>
        <p className="mt-3 text-base leading-7 text-balance text-(--editorial-muted)">
          链接可能有误，或页面已被移走。
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className={`${actionClass} bg-brand-700 text-white hover:bg-brand-800 dark:bg-brand-300 dark:text-slate-950 dark:hover:bg-brand-200`}
          >
            返回首页
          </Link>
          <Link
            href="/allBlogs"
            className={`${actionClass} border border-(--editorial-line) text-(--editorial-ink) hover:border-(--editorial-accent) hover:text-(--editorial-accent)`}
          >
            浏览博客
          </Link>
        </div>
      </div>
    </main>
  );
}
