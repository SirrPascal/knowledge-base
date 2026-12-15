import { profileSearch } from '../lib/profile';
import { interactiveRecords } from '../lib/protocol-links';
import { protocols } from '../protocols/model';
import { branch } from '../lib/learning';
import { registry } from '../tools/registry';
import { catalog, labels, pathOf, domains, domainPath, titleCase } from '../lib/catalog';
import { url } from '../lib/urls';
export async function GET() {
  if (import.meta.env.PROD) return new Response('[]');
  const { all, notes, branches } = await catalog();
  const topics = Object.entries(domains).flatMap(([domain, name]) =>
    ['', ...branches(domain)].flatMap((topic) => {
      const group = notes.filter(
        (n) =>
          n.data.domain === domain &&
          (!topic || branch(n.data) === topic || branch(n.data).startsWith(topic + '/')),
      );
      if (!group.length) return [];
      return [
        {
          url: url(domainPath(domain) + (topic ? topic + '/' : '')),
          meta: {
            section: topic ? 'Topic' : 'Domain',
            title: topic ? titleCase(topic).replaceAll('/', ' · ') + ' · ' + name : name,
            description: group.length + ' notes · Recently updated',
          },
          filters: { domain },
          body: group.map((n) => n.data.title).join(' '),
        },
      ];
    }),
  );
  return Response.json([
    {
      url: url('about/'),
      meta: {
        section: profileSearch.section,
        title: profileSearch.title,
        description: profileSearch.description,
      },
      body: profileSearch.body,
    },
    ...topics,
    ...interactiveRecords.map(({ path, section, title, description }) => ({
      url: url(path),
      meta: { section, title, description },
    })),
    ...protocols.map((p) => ({
      url: url('protocols/' + p.id + '/'),
      meta: {
        section: 'Protocol guide',
        title: p.id.toUpperCase() + ' — ' + p.name,
        description: p.purpose,
      },
    })),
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
