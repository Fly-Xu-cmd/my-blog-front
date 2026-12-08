import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';

const googlebot = { 'User-Agent': 'Googlebot' };

test('crawlable sitemap links match page canonicals and preserve legacy note URLs', async ({
  request,
  baseURL,
}) => {
  const db = new PrismaClient({
    datasourceUrl: 'mysql://root:local-test-only@127.0.0.1:13316/blog_test',
  });
  const id = randomUUID();
  const slug = `索引回归+笔记%20(旧)-${id}`;
  const tag = `索引标签 & + 100% ${id}`;
  const notePath = `/notes/%E7%B4%A2%E5%BC%95%E5%9B%9E%E5%BD%92%2B%E7%AC%94%E8%AE%B0%2520%28%E6%97%A7%29-${id}`;
  const tagPath = '/tags/' + encodeURIComponent(tag);
  const draftPath = '/notes/seo-draft-' + id;
  const title = 'SEO sitemap regression note';

  try {
    await db.note.create({
      data: {
        slug,
        syncId: 'seo/' + id,
        title,
        content: 'Published note body for the Googlebot request.',
        published: true,
        publishedAt: new Date(),
        tags: { create: { tag: { create: { name: tag } } } },
      },
    });
    await db.note.create({
      data: {
        slug: 'seo-draft-' + id,
        syncId: 'seo/draft/' + id,
        title: 'SEO_DRAFT_PRIVATE',
        content: 'SEO_DRAFT_PRIVATE',
        published: false,
      },
    });

    const sitemap = await request.get('/sitemap.xml', { headers: googlebot });
    expect(sitemap.status()).toBe(200);
    expect(sitemap.headers()['content-type']).toContain('application/xml');
    const xml = await sitemap.text();

    for (const path of [notePath, tagPath, '/series/e2e-series', '/posts/e2e-public']) {
      const url = baseURL + path;
      expect(xml).toContain(`<loc>${url}</loc>`);
      const response = await request.get(path, { headers: googlebot, maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      const html = await response.text();
      expect(html.split('</head>')[0]).toContain(`<link rel="canonical" href="${url}"`);
      if (path === notePath) expect(html).toContain('Published note body for the Googlebot request.');
    }
    const home = await request.get('/', { headers: googlebot });
    const homeHead = (await home.text()).split('</head>')[0];
    const homeCanonical = /<link rel="canonical" href="([^"]+)"/.exec(homeHead)?.[1];
    expect([baseURL, baseURL + '/']).toContain(homeCanonical);
    expect(xml).not.toContain(draftPath);
    const draft = await request.get(draftPath, { headers: googlebot });
    expect(draft.status()).toBe(404);
    const draftHtml = await draft.text();
    expect(draftHtml).not.toContain('SEO_DRAFT_PRIVATE');
    expect(draftHtml.split('</head>')[0]).not.toContain('rel="canonical"');
    expect(await (await request.get('/archive')).text()).toContain(`href="${notePath}"`);
    const feed = await (await request.get('/feed.xml')).text();
    expect(feed).toContain(`<link>${baseURL}${notePath}</link>`);
    expect(feed).toContain(`<guid>${baseURL}/notes/${slug}</guid>`);

    const legacy = '/frontend' + notePath.replace('%2B', '+');
    const moved = await request.get(legacy, { headers: googlebot, maxRedirects: 0 });
    expect(moved.status()).toBe(308);
    const landing = await request.get(legacy, { headers: googlebot });
    expect(landing.status()).toBe(200);
    expect((await landing.text()).split('</head>')[0]).toContain(
      `<link rel="canonical" href="${baseURL}${notePath}"`,
    );
  } finally {
    await db.note.deleteMany({ where: { syncId: { in: ['seo/' + id, 'seo/draft/' + id] } } });
    await db.tag.deleteMany({ where: { name: tag } });
    await db.$disconnect();
  }
});
