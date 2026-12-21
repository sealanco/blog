import type { APIRoute } from 'astro';
import { formatDate, getAllPosts, href, postPath, readingTime } from '../lib/posts';
import { getTopic } from '../lib/topics';

function plainText(markdown: string): string {
  return markdown
    .replace(/```[a-zA-Z0-9-]*\n?/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~|-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 4000);
}

export const GET: APIRoute = async () => {
  const posts = await getAllPosts();

  const index = posts.map((post) => {
    const primary = getTopic(post.data.tags[0]);
    return {
      title: post.data.title,
      description: post.data.description,
      tags: post.data.tags.map((tag) => getTopic(tag).label),
      href: href(postPath(post)),
      date: post.data.pubDate.toISOString(),
      dateLabel: formatDate(post.data.pubDate, 'short'),
      readingTime: readingTime(post.body),
      primaryLabel: primary.label,
      primaryGlyph: primary.glyph,
      primaryColor: primary.color,
      body: plainText(post.body ?? ''),
    };
  });

  return new Response(JSON.stringify(index), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
