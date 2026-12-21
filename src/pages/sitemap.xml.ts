import type { APIRoute } from 'astro';
import { absoluteUrl, getAllPosts, postPath, tagSlug } from '../lib/posts';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async () => {
  const posts = await getAllPosts();
  const today = new Date().toISOString().slice(0, 10);

  const staticEntries = [
    { path: '/', lastmod: today, priority: '1.0' },
    { path: '/writing/', lastmod: posts[0]?.data.updatedDate?.toISOString().slice(0, 10) ?? today, priority: '0.9' },
    { path: '/topics/', lastmod: today, priority: '0.8' },
    { path: '/about/', lastmod: today, priority: '0.6' },
    { path: '/license/', lastmod: today, priority: '0.3' },
  ];

  const postEntries = posts.map((post) => ({
    path: postPath(post),
    lastmod: (post.data.updatedDate ?? post.data.pubDate).toISOString().slice(0, 10),
    priority: '0.8',
  }));

  const tags = Array.from(new Set(posts.flatMap((post) => post.data.tags.map(tagSlug)))).filter(Boolean);
  const tagEntries = tags.map((tag) => ({
    path: `/topics/${tag}/`,
    lastmod: today,
    priority: '0.5',
  }));

  const urls = [...staticEntries, ...postEntries, ...tagEntries]
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(absoluteUrl(entry.path))}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
