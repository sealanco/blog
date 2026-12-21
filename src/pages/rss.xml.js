import rss from '@astrojs/rss';
import { absoluteUrl, getAllPosts, postPath, readingTime } from '../lib/posts';
import { SITE } from '../lib/site';
import { getTopic } from '../lib/topics';

export async function GET(context) {
  const posts = await getAllPosts();
  const year = new Date().getFullYear();

  return rss({
    title: `${SITE.name} — ${SITE.tagline}`,
    description: SITE.description,
    site: context.site ?? SITE.url,
    xmlns: {
      atom: 'http://www.w3.org/2005/Atom',
      dc: 'http://purl.org/dc/elements/1.1/',
    },
    customData: [
      `<language>${SITE.language}</language>`,
      `<copyright>© ${year} ${SITE.author}. Writing licensed under CC BY-SA 4.0.</copyright>`,
      `<atom:link href="${absoluteUrl('/rss.xml')}" rel="self" type="application/rss+xml" />`,
    ].join(''),
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: absoluteUrl(postPath(post)),
      categories: post.data.tags.map((tag) => getTopic(tag).label),
      customData: `<dc:creator><![CDATA[${SITE.author}]]></dc:creator><content:encoded xmlns:content="http://purl.org/rss/1.0/modules/content/"><![CDATA[<p>${post.data.description}</p><p>${readingTime(post.body)} min read · <a href="${absoluteUrl(postPath(post))}">Read on ${SITE.name}</a></p>]]></content:encoded>`,
    })),
  });
}
