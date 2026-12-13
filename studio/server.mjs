import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { workspace } from './workspace.mjs';
import { mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const fixture = process.argv.includes('--fixture');
const root = fixture ? mkdtempSync(join(tmpdir(), 'studio-test-')) : process.cwd();
if (fixture) {
  delete process.env.HUB_GNS_URL;
  delete process.env.HUB_GNS_AUTH;
  cpSync('src/content', join(root, 'src/content'), {
    recursive: true,
    filter: (p) =>
      (!p.endsWith('.md') && !p.endsWith('.mdx')) ||
      !/^draft: true$/m.test(readFileSync(p, 'utf8')),
  });
  process.on('exit', () => rmSync(root, { recursive: true, force: true }));
  process.on('SIGTERM', () => process.exit());
}
const invoke = workspace(root);
const port = fixture ? 4311 : 4310,
  host = '127.0.0.1:' + port,
  origin = 'http://' + host;
const key = randomBytes(32).toString('hex');
const js = (
  await build({ entryPoints: ['studio/app.js'], write: false, bundle: true, minify: true })
).outputFiles[0].contents;
const assets = new Map([
  ['/', ['text/html', readFileSync('studio/index.html', 'utf8').replace('CAPABILITY', key)]],
  ['/app.js', ['text/javascript', js]],
  ['/studio.css', ['text/css', readFileSync('studio/studio.css')]],
]);
createServer(async (req, res) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data:; connect-src 'self'; form-action 'none'",
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store');
  const reject = () => res.writeHead(403).end();
  if (
    req.headers.host !== host ||
    !['same-origin', 'none', undefined].includes(req.headers['sec-fetch-site'])
  )
    return reject();
  const asset = assets.get(req.url.split('?')[0]);
  if (req.method === 'GET' && asset)
    return res.writeHead(200, { 'Content-Type': asset[0] + '; charset=utf-8' }).end(asset[1]);
  if (
    req.url !== '/api' ||
    req.method !== 'POST' ||
    req.headers.origin !== origin ||
    req.headers['x-studio'] !== key ||
    req.headers['content-type'] !== 'application/json'
  )
    return reject();
  res.setHeader('Content-Type', 'application/json');
  try {
    let length = 0;
    const chunks = [];
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 4200000) return res.writeHead(413).end();
      chunks.push(chunk);
    }
    res.end(JSON.stringify(await invoke(JSON.parse(Buffer.concat(chunks).toString()))));
  } catch (e) {
    res.writeHead(400).end(
      JSON.stringify({
        error:
          e.code || e.cmd
            ? 'Local operation failed. Check Git and file permissions.'
            : e.message.slice(0, 800),
      }),
    );
  }
}).listen(port, '127.0.0.1', () => console.log('Engineering Studio · ' + origin));
