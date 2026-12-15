import { inspectOutput } from './boundaries.mjs';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'cheerio';
import { SyntaxValidator } from 'fast-xml-validator';
import { XMLParser } from 'fast-xml-parser';
import { parse } from 'yaml';
import assert from 'node:assert/strict';

const site = new URL(process.env.SITE_URL || 'http://localhost:4321/');
if (!site.pathname.endsWith('/')) site.pathname += '/';
const read = (file) => readFileSync(join('dist', file), 'utf8');
const workspaceHashes = new Set(
  JSON.parse(read('protocol-discovery.json')).map((record) => record.path.split('#')[1]),
);
const social = new Set();
assert.deepEqual(JSON.parse(read('local-search.json')), []);
const files = readdirSync('dist', { recursive: true });
const html = files.filter((f) => f.endsWith('.html'));
const anchors = new Map(),
  titles = new Set(),
  links = [];
const xml = (file) => {
  const source = read(file);
  assert.equal(new SyntaxValidator().validate(source), true, 'Invalid ' + file);
  return new XMLParser().parse(source);
};
const feed = xml('rss.xml').rss.channel;
assert.equal(feed.link, site.href);
const sitemaps = [xml('sitemap-index.xml').sitemapindex.sitemap].flat();
const urls = new Set(
  sitemaps.flatMap(({ loc }) => {
    assert(loc.startsWith(site.href));
    return [xml(loc.slice(site.href.length)).urlset.url].flat().map((v) => v.loc);
  }),
);
assert(read('robots.txt').includes(site.href + 'sitemap-index.xml'));
for (const f of html) {
  const $ = load(read(f)),
    here = new URL(f.replace(/index\.html$/, ''), site);
  const title = $('title').text();
  assert(title && !titles.has(title), 'Missing or duplicate title ' + title);
  titles.add(title);
  assert.equal($('h1').length, 1, f);
  assert.equal($('link[rel=canonical]').attr('href'), here.href, f);
  assert.equal($('meta[property="og:url"]').attr('content'), here.href, f);
  if (f === '404.html') {
    assert(!urls.has(here.href), 'Error page must not appear in sitemap');
    assert.equal($('meta[name=robots]').attr('content'), 'noindex,nofollow');
  } else assert(urls.has(here.href), 'Missing in sitemap ' + here);
  assert($('meta[name=description]').attr('content'));
  for (const field of ['title', 'description', 'image'])
    assert($('meta[property="og:' + field + '"]').attr('content'));
  const image = $('meta[property="og:image"]').attr('content');
  assert(
    image.startsWith(site.href) && existsSync('dist/' + image.slice(site.href.length)),
    'Bad social image ' + image,
  );
  if ($('article').length) {
    assert.equal(JSON.parse($('script[type="application/ld+json"]').text()).url, here.href);
    assert.equal($('article[data-pagefind-body]').length, 1);
  }
  anchors.set(
    f,
    new Set(
      $('[id]')
        .toArray()
        .map((n) => $(n).attr('id')),
    ),
  );
  $('a[href],link[href],script[src],img[src]').each((_, el) => {
    const link = new URL($(el).attr('href') ?? $(el).attr('src'), here);
    if (link.origin === site.origin) links.push([f, link]);
  });
}
for (const [from, link] of links) {
  assert(link.pathname.startsWith(site.pathname), 'Outside base URL ' + link + ' on ' + from);
  const path =
    decodeURIComponent(link.pathname.slice(site.pathname.length)) +
    (link.pathname.endsWith('/') ? 'index.html' : '');
  assert(existsSync(join('dist', path)), 'Broken link ' + link + ' on ' + from);
  if (link.hash && anchors.has(path))
    assert(
      anchors.get(path).has(decodeURIComponent(link.hash.slice(1))) ||
        (path === 'protocol-explorer/index.html' && workspaceHashes.has(link.hash.slice(1))),
      'Missing anchor ' + link + ' on ' + from,
    );
}
const content = readdirSync('src/content', { recursive: true }).filter(
  (f) => f.includes('/') && /\.mdx?$/.test(f) && !f.includes('_private/'),
);
const rssLinks = new Set([feed.item ?? []].flat().map((item) => item.link));
const draftRoutes = [];
let publishedPosts = 0;
for (const file of content) {
  const data = parse(readFileSync('src/content/' + file, 'utf8').split(/^---\s*$/m)[1]);
  if (data.visibility && data.visibility !== 'public') data.draft = true;
  const section = file.split('/')[0],
    route = section + '/' + data.slug + '/';
  assert.equal(anchors.has(route + 'index.html'), !data.draft, route);
  assert.equal(urls.has(site.href + route), !data.draft, route);
  if (!data.draft && ['projects', 'blog'].includes(section)) {
    const image = 'social/' + data.key + '.png';
    social.add(image);
    assert(existsSync(join('dist', image)), 'Missing generated preview');
    assert.equal(
      load(read(route + 'index.html'))('meta[property="og:image"]').attr('content'),
      site.href + (data.cover || image),
    );
  }
  if (section === 'blog') {
    assert.equal(rssLinks.has(site.href + route), !data.draft, route);
    if (!data.draft) publishedPosts++;
  }
  if (data.draft) draftRoutes.push('/' + route);
}
inspectOutput('dist', social);
assert.equal(publishedPosts, rssLinks.size);
for (const f of files.filter((f) => /\.(html|xml|js|json|txt)$/.test(f))) {
  const source = read(f);
  for (const route of draftRoutes) assert(!source.includes(route), 'Draft found in ' + f);
}
assert(existsSync('dist/pagefind/pagefind.js'));
console.log(
  'Verified ' +
    html.length +
    ' pages, ' +
    links.length +
    ' internal links, ' +
    draftRoutes.length +
    ' excluded drafts, social metadata, RSS and sitemap.',
);
