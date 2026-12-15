import { publicPath } from "@/lib/seo";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FeaturedArticle } from "./ContentEntries";
import { publicReading } from "@/lib/reading-entry";
export default async function ReadingEntry() {
  let reading;
  try {
    reading = await publicReading();
  } catch {
    return (
      <p className="editorial-error" role="alert">
        精选阅读暂不可用，请稍后刷新。
      </p>
    );
  }
  if (!reading.featured && !reading.starts.length && !reading.series.length)
    return null;
  const starts = reading.starts.filter(
    (post) => post.id !== reading.featured?.id,
  );
  return (
    <section
      className="editorial-home-section reading-entry-section"
      aria-labelledby="reading-entry-title"
    >
      <div className="editorial-section-head">
        <h2 id="reading-entry-title">从这里开始</h2>
        <span className="editorial-eyebrow">留给第一次来的你</span>
      </div>
      <div className="reading-entry-columns">
        {reading.featured && (
          <div
            data-interaction="featured_click"
            data-target={"post:" + reading.featured.id}
          >
            <FeaturedArticle
              item={JSON.parse(JSON.stringify(reading.featured))}
              headingLevel={3}
              showSeries={false}
            />
          </div>
        )}
        {!!starts.length && (
          <div>
            <h3>先读这几篇</h3>
            <ol>
              {starts.map((post) => (
                <li key={post.id}>
                  <Link
                    href={publicPath("post", post.slug)}
                    data-interaction="start_click"
                    data-target={"post:" + post.id}
                  >
                    {post.title}{" "}
                    <ArrowUpRight
                      className="inline size-4"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        )}
        {!!reading.series.length && (
          <div>
            <h3>沿着系列读</h3>
            <ul>
              {reading.series.map((series) => (
                <li key={series.slug}>
                  <Link
                    href={publicPath("series", series.slug)}
                    data-interaction="series_click"
                    data-target={"series:" + series.id}
                  >
                    {series.name}{" "}
                    <ArrowUpRight
                      className="inline size-4"
                      aria-hidden="true"
                    />
                  </Link>
                  <p>
                    {series.description ||
                      `${series._count.posts} 篇公开文章，按顺序阅读。`}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
