import { social } from '../../lib/social';
import { catalog, labels } from '../../lib/catalog';
import type { APIRoute } from 'astro';
export async function getStaticPaths() {
  return (await catalog()).all
    .filter((e) => !e.data.draft && ['blog', 'projects'].includes(e.collection))
    .map((e) => ({
      params: { key: e.data.key },
      props: { title: e.data.title, label: labels[e.collection] },
    }));
}
export const GET: APIRoute = ({ props }) => social(props.title, props.label);
