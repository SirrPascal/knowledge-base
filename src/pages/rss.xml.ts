import rss from '@astrojs/rss';
import { catalog, pathOf } from '../lib/catalog';
import { url } from '../lib/urls';
import profile from '../config/profile.json';
import type { APIRoute } from 'astro';
export const GET: APIRoute = async ({ site }) => {
  const posts = (await catalog()).posts.filter((e) => !e.data.draft);
  return rss({
    title: profile.name + ' — ' + profile.publication,
    description: profile.description,
    site: new URL(url(), site),
    items: posts.map((e) => ({
      title: e.data.title,
      description: e.data.description,
      pubDate: new Date(e.data.published.toISOString().slice(0, 10) + 'T00:00:00+03:00'),
      categories: [e.data.category, ...e.data.tags],
      link: new URL(url(pathOf(e)), site).href,
    })),
  });
};
