import type { Metadata } from 'next';
import { cache } from 'react';
import { publicPath } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { listContent } from '@/lib/content';
import { decodePageSegment, serialize } from '@/lib/public-content';
import PublicList from '@/components/PublicList';
import { notFound } from 'next/navigation';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ tag: string }> };
const readTag = cache(async (tag: string) => {
  const visible = await prisma.tag.findFirst({
    select: { name: true },
    where: {
      name: tag,
      OR: [
        { posts: { some: { post: { published: true } } } },
        { notes: { some: { note: { published: true } } } },
      ],
    },
  });
  if (!visible) notFound();
  return visible.name;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = await readTag(decodePageSegment((await params).tag));
  return {
    title: `#${tag}`,
    description: `围绕 ${tag} 的公开文章与笔记。`,
    alternates: { canonical: publicPath('tag', tag) },
  };
}

export default async function TagPage({ params }: Props) {
  const tag = await readTag(decodePageSegment((await params).tag));
  const p = new URLSearchParams({ tags: tag });
  const [posts, notes] = await Promise.all([listContent('post', p), listContent('note', p)]);
  return (
    <main className="editorial-page">
      <div className="editorial-page-heading">
        <h1>#{tag}</h1>
        <p>围绕这个标签的公开文章与笔记。</p>
      </div>
      <div className="editorial-section-head">
        <h2>博客</h2>
      </div>
      <PublicList resource="post" initial={serialize(posts)} fixedTag={tag} />
      <div className="editorial-section-head editorial-home-section">
        <h2>笔记</h2>
      </div>
      <PublicList resource="note" initial={serialize(notes)} fixedTag={tag} />
    </main>
  );
}
