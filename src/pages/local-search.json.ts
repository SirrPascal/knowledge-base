import { registry } from '../tools/registry';
import { catalog, labels, pathOf } from '../lib/catalog';
import { url } from '../lib/urls';
export async function GET() {
  if (import.meta.env.PROD) return new Response('[]');
  const { all } = await catalog();
  return Response.json([
    ...registry.map((t) => ({
      url: url('tools/' + t.slug + '/'),
      meta: { section: 'Tools', title: t.title, description: t.summary },
      filters: {},
      body: t.note,
    })),
    ...all.map((e) => ({
      url: url(pathOf(e)),
      meta: { section: labels[e.collection], title: e.data.title, description: e.data.description },
      filters: { domain: e.data.domain, topic: e.data.topic, difficulty: e.data.difficulty },
      body: e.body,
    })),
  ]);
}
