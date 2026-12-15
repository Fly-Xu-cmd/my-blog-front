import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { SiteFields } from "@/lib/site-default";
import {
  ArticleRow,
  FeaturedArticle,
  NoteRow,
  DynamicEntry,
  type Listing,
} from "@/components/ContentEntries";
export default function HomeFeed({
  posts,
  notes,
  dynamics,
  postError,
  noteError,
  dynamicError,
  site,
  readingEntry,
}: {
  posts: Listing;
  notes: Listing;
  dynamics: Listing;
  postError?: boolean;
  noteError?: boolean;
  dynamicError?: boolean;
  site: SiteFields;
  readingEntry?: React.ReactNode;
}) {
  return (
    <main className="editorial-page editorial-home">
      <section className="editorial-home-intro" data-scene-entry>
        <div>
          <span className="editorial-eyebrow">你好，我是{site.author}</span>
          <h1>{site.homeTitle}</h1>
          <p>{site.homeIntro}</p>
          <div className="editorial-home-links">
            <Link href="/subscribe">
              RSS 订阅 <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
            <Link href="/archive">
              文章归档 <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="editorial-horizon" aria-hidden="true">
          <svg viewBox="0 0 360 144" fill="none" stroke="currentColor">
            <path d="M5 111h350M68 119h216m-177 8h106" opacity=".35" />
            <path
              d="M36 111a150 150 0 0 1 278 0"
              strokeDasharray="2 5"
              opacity=".6"
            />
            <path d="M103 111a72 72 0 0 1 144 0" />
            <circle
              cx="226"
              cy="60"
              r="20"
              fill="var(--color-orb)"
              stroke="none"
            />
            <path d="M69 51h12m-6-6v12m211 21h8m-4-4v8" />
            <circle cx="175" cy="39" r="3.5" fill="currentColor" />
          </svg>
        </div>
      </section>
      <section aria-labelledby="recent-posts">
        <div className="editorial-section-head">
          <h2 id="recent-posts">最近写下</h2>
          <Link href="/allBlogs">
            全部博客 <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        {postError ? (
          <p role="alert" className="editorial-error">
            文章暂不可用，请稍后刷新
          </p>
        ) : posts.data.length ? (
          <>
            <FeaturedArticle
              item={posts.data[0]}
              showSeries={false}
              headingLevel={3}
            />
            {posts.data.slice(1).map((post) => (
              <ArticleRow key={post.id} item={post} headingLevel={3} />
            ))}
          </>
        ) : (
          <p className="editorial-empty">还没有公开文章</p>
        )}
      </section>
      {readingEntry}
      <section
        className="editorial-home-section"
        aria-labelledby="recent-notes"
      >
        <div className="editorial-section-head">
          <h2 id="recent-notes">最近的笔记</h2>
          <Link href="/notes">
            全部笔记 <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        {noteError ? (
          <p role="alert" className="editorial-error">
            笔记暂不可用，请稍后刷新
          </p>
        ) : notes.data.length ? (
          notes.data.map((note) => (
            <NoteRow key={note.id} item={note} headingLevel={3} />
          ))
        ) : (
          <p className="editorial-empty">还没有公开笔记</p>
        )}
      </section>
      <section
        className="editorial-home-section"
        aria-labelledby="recent-dynamics"
      >
        <div className="editorial-section-head">
          <h2 id="recent-dynamics">最近动态</h2>
          <Link href="/allStatus">
            全部动态 <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        {dynamicError ? (
          <p role="alert" className="editorial-error">
            动态暂不可用，请稍后刷新
          </p>
        ) : dynamics.data.length ? (
          <div className="editorial-timeline">
            {dynamics.data.map((item) => (
              <DynamicEntry key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p className="editorial-empty">还没有公开动态</p>
        )}
      </section>
    </main>
  );
}
