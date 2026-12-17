import type { Metadata } from 'next';
import { cache } from 'react';
import { decodePageSegment } from '@/lib/public-content';
import { publicPath } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { shanghaiDate } from '@/lib/markdown';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };
const readSeries = cache(async (slug: string) => {
  const series = await prisma.series.findUnique({
    where: { slug },
    include: {
      posts: {
        where: { published: true },
        orderBy: [{ seriesOrder: 'asc' }, { id: 'asc' }],
        select: { slug: true, title: true, publishedAt: true },
      },
    },
  });
  if (!series || !series.posts.length) notFound();
  return series;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const series = await readSeries(decodePageSegment((await params).slug));
  return {
    title: series.name,
    description: series.description || '按顺序阅读这一系列的公开文章。',
    alternates: { canonical: publicPath('series', series.slug) },
  };
}

export default async function SeriesPage({ params }: Props) {
  const series = await readSeries(decodePageSegment((await params).slug));
  return (
    <section className="max-w-4xl mx-auto w-full p-8">
      <h1 className="text-3xl font-bold mb-5">{series.name}</h1>
      <p className="text-(--color-muted) mb-8">
        {series.description} · 已公开 {series.posts.length} 篇
      </p>
      <ol className="space-y-5">
        {series.posts.map((p, i) => (
          <li key={p.slug}>
            <Link href={publicPath('post', p.slug)}>
              {i + 1}. {p.title}
            </Link>
            <time className="block text-sm text-(--color-muted)">{shanghaiDate(p.publishedAt)}</time>
          </li>
        ))}
      </ol>
    </section>
  );
}
