import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/posts';

export const GET: APIRoute = () => {
  const body = `# robots.txt for sealanco.blog
User-agent: *
Allow: /

Sitemap: ${absoluteUrl('/sitemap.xml')}
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
