import Link from 'next/link';
import CdnImage from './CdnImage';
import { ArrowUpRight, Clock3 } from 'lucide-react';
import { shanghaiDate } from '@/lib/markdown';
import { publicPath } from '@/lib/seo';

export type Summary = {
  id: number;
  title: string | null;
  slug?: string;
  excerpt: string | null;
  createdAt: string;
  publishedAt: string | null;
  readingMinutes?: number;
  category?: { name: string } | null;
  tags?: string[];
  cover?: string | null;
  kind?: string;
  series?: { name: string; slug: string; description?: string | null } | null;
};
export type Listing = {
  data: Summary[];
  total: number;
  current: number;
  pageSize: number;
  pages: number;
};
export type Resource = 'post' | 'note' | 'dynamic';
export const entryUrl = (item: Summary, resource: Resource = 'post') =>
  resource === 'dynamic' ? '/status/' + item.id : publicPath(resource, item.slug ?? '');
export const entryDate = (item: Summary) => item.publishedAt ?? item.createdAt;
export const entryMonth = (item: Summary) => {
  const [year, month] = shanghaiDate(entryDate(item)).split('/');
  return year + ' 年 ' + Number(month) + ' 月';
};
export function ReadingTime({ minutes }: { minutes: number }) {
  return (
    <span className="reading-time">
      <Clock3 className="size-3.5" aria-hidden="true" />约 {minutes} 分钟
    </span>
  );
}
function PostMeta({ item }: { item: Summary }) {
  return (
    <div className="editorial-meta">
      <time dateTime={entryDate(item)}>{shanghaiDate(entryDate(item))}</time>
      {item.category && <span className="entry-category">{item.category.name}</span>}
      {item.readingMinutes && <ReadingTime minutes={item.readingMinutes} />}
    </div>
  );
}
function Topics({ item }: { item: Summary }) {
  return (
    <div className="editorial-topics">
      {item.tags?.slice(0, 3).map((tag) => (
        <Link key={tag} href={publicPath('tag', tag)}>
          #{tag}
        </Link>
      ))}
    </div>
  );
}
export function FeaturedArticle({
  item,
  showSeries = true,
  headingLevel = 2,
}: {
  item: Summary;
  showSeries?: boolean;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  const series = showSeries ? item.series : null;
  return (
    <article className={'editorial-feature' + (item.cover ? ' has-aside' : '')}>
      <div className="editorial-feature-copy">
        <PostMeta item={item} />
        <Heading className="editorial-feature-title">
          <Link href={entryUrl(item)}>{item.title}</Link>
        </Heading>
        {item.excerpt && <p className="editorial-feature-excerpt">{item.excerpt}</p>}
        <div className="editorial-feature-links">
          <Link href={entryUrl(item)} className="editorial-read-link">
            阅读全文 <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
          {series && (
            <Link className="editorial-series-link" href={publicPath('series', series.slug)}>
              系列 · {series.name}
            </Link>
          )}
          <Topics item={item} />
        </div>
      </div>
      {item.cover && (
        <Link
          href={entryUrl(item)}
          className="editorial-feature-cover"
          aria-label={'阅读：' + item.title}
        >
          <CdnImage
            variant="feature"
            src={item.cover}
            alt=""
            width={800}
            height={500}
            sizes="(max-width: 760px) calc(100vw - 40px), 312px"
            className="editorial-cover-image"
          />
        </Link>
      )}
    </article>
  );
}
export function ArticleRow({ item, headingLevel = 2 }: { item: Summary; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <article className={'editorial-article-row' + (item.cover ? ' has-cover' : '')}>
      <PostMeta item={item} />
      <div className="editorial-row-copy">
        <Heading>
          <Link href={entryUrl(item)}>{item.title}</Link>
        </Heading>
        {item.excerpt && <p>{item.excerpt}</p>}
        <Topics item={item} />
      </div>
      <Link
        href={entryUrl(item)}
        className="editorial-row-visual"
        aria-label={'阅读：' + item.title}
      >
        {item.cover ? (
          <CdnImage
            variant="thumbnail"
            src={item.cover}
            alt=""
            width={320}
            height={200}
            sizes="(max-width: 760px) clamp(80px, 28vw, 156px), 208px"
            className="editorial-cover-image"
          />
        ) : (
          <ArrowUpRight className="size-5" aria-hidden="true" />
        )}
      </Link>
    </article>
  );
}
export function NoteRow({ item, headingLevel = 2 }: { item: Summary; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <article className="editorial-note-row">
      <div className="editorial-row-copy">
        <div className="editorial-meta">
          <time dateTime={entryDate(item)}>{shanghaiDate(entryDate(item))}</time>
          <span className="entry-category">{item.kind === 'ESSAY' ? '生活随笔' : '技术笔记'}</span>
          {item.category && <span>{item.category.name}</span>}
        </div>
        <Heading>
          <Link href={entryUrl(item, 'note')}>{item.title}</Link>
        </Heading>
        {item.excerpt && <p>{item.excerpt}</p>}
      </div>
      <Topics item={item} />
    </article>
  );
}
export function DynamicEntry({ item }: { item: Summary }) {
  return (
    <article className="editorial-moment">
      <time dateTime={entryDate(item)}>{shanghaiDate(entryDate(item))}</time>
      {item.title && (
        <h3>
          <Link href={entryUrl(item, 'dynamic')}>{item.title}</Link>
        </h3>
      )}
      {item.excerpt && <p>{item.excerpt}</p>}
      <Link href={entryUrl(item, 'dynamic')} className="editorial-read-link">
        查看动态 <ArrowUpRight className="size-4" aria-hidden="true" />
      </Link>
    </article>
  );
}
