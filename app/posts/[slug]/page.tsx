import type { Metadata } from 'next';
import { publicArticle } from '@/lib/public-content';
import { absoluteUrl, articleOpenGraph, extractDescription, publicPath } from '@/lib/seo';
import { safeJson } from '@/lib/markdown';
import Article from '@/components/Article';
import { siteForPage } from '@/lib/site-settings';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await publicArticle('post', (await params).slug);
  const site = await siteForPage();
  return {
    title: data.title || '文章',
    description: data.excerpt || extractDescription(data.content),
    ...articleOpenGraph(
      data.title || '文章',
      data.excerpt || extractDescription(data.content),
      absoluteUrl(publicPath('post', data.slug)),
      'cover' in data ? data.cover : undefined,
      site.name,
    ),
  };
}
export default async function Page({ params }: Props) {
  const data = await publicArticle('post', (await params).slug);
  const url = publicPath('post', data.slug);
  const site = await siteForPage();
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: data.title,
    datePublished: (data.publishedAt ?? data.createdAt).toISOString(),
    dateModified: data.updatedAt.toISOString(),
    url: absoluteUrl(url),
    author: { '@type': 'Person', name: site.author },
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJson(structured) }}
      />
      <Article resource="post" data={data} url={url} />
    </>
  );
}
