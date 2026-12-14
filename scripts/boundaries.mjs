import { createHash } from 'node:crypto';
import media from './reviewed-media.json' with { type: 'json' };
import { parse } from 'yaml';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, lstatSync } from 'node:fs';

export const restricted =
  /(?:^|\/)(?:_?private|captures|\.env(?!\.example$)[^/]*|_?drafts?|answer[-_]keys?|review[-_]exports?|fault[-_]manifests?|backups?|public\/social(?:\.png)?|\.git)(?:\/|$)|\.(?:private(?:\.[^/]+)?|log|cfg|conf|pem|key|p12|pka|pkt|gns3(?:project|a)?|pcap\w*|sqlite\w*|env|bak|zip|tar|tgz|gz)$/i;
export function reviewedMedia(path, bytes) {
  if (
    !bytes.includes(0) &&
    !/\.(?:png|gif|jpe?g|heic|tiff?|bmp|webp|avif|svg|ico|pdf|mov|mp[34]|webm|wav)$/i.test(path)
  )
    return true;
  return media[path] === createHash('sha256').update(bytes).digest('hex');
}
export function approved(path, text) {
  if (restricted.test(path)) return false;
  if (
    !/^(?:scripts\/(?:privacy|recovery|boundaries)|tests\/unit\/boundaries\.test)\.mjs$/.test(
      path,
    ) &&
    /STUDIO_PRIVATE_SENTINEL/i.test(text)
  )
    return false;
  if (!/\.mdx?$/i.test(path)) return true;
  if (/^public\//i.test(path)) return false;
  if (/^templates\/[a-z]+\.md$/.test(path) && text.includes('key: {{key}}')) return true;
  const content = /^src\/content\//i.test(path) && path !== 'src/content/about.md';
  const header = text.match(/^\s*---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!header) return !content;
  let d;
  try {
    d = parse(header[1], { maxAliasCount: 0 });
  } catch {
    return false;
  }
  if (!content)
    return (
      d?.draft !== true &&
      d?.private !== true &&
      d?.approved !== false &&
      (!d?.visibility || d.visibility === 'public')
    );
  if (!d || d.private === true) return false;
  return (
    d.draft === false &&
    (!d.visibility || d.visibility === 'public') &&
    (!path.startsWith('src/content/blog/') || d.approved === true)
  );
}
export function inspectIndex(patterns) {
  const git = (args, opts = {}) =>
    execFileSync('git', args, { maxBuffer: 64 * 1024 * 1024, ...opts });
  const entries = git(['ls-files', '--stage', '-z'])
    .toString()
    .split('\0')
    .filter(Boolean)
    .map((row) => {
      const [meta, ...rest] = row.split('\t'),
        [mode, id, stage] = meta.split(' ');
      const file = rest.join('\t');
      if (!mode.startsWith('100') || stage !== '0' || restricted.test(file))
        throw Error('Review restricted index entry ' + file);
      return { id, file };
    });
  const bytes = git(['cat-file', '--batch'], { input: entries.map((e) => e.id + '\n').join('') });
  let offset = 0;
  for (const { file, id } of entries) {
    const next = bytes.indexOf(10, offset);
    const [sha, type, length] = bytes.subarray(offset, next).toString().split(' ');
    if (sha !== id || type !== 'blob') throw Error('Cannot verify ' + file);
    const blob = bytes.subarray(next + 1, next + 1 + Number(length));
    offset = next + 2 + Number(length);
    const text = blob.toString();
    if (
      !approved(file, text) ||
      !reviewedMedia(file, blob) ||
      (!blob.includes(0) && file !== 'package-lock.json' && patterns.some((p) => p.test(text)))
    )
      throw Error('Private, unapproved or sensitive staged content at ' + file);
  }
  return entries.length;
}
export function inspectOutput(dir, social = new Set()) {
  const files = readdirSync(dir, { recursive: true });
  for (const f of files) {
    const p = dir + '/' + f,
      stat = lstatSync(p);
    if (
      stat.isSymbolicLink() ||
      restricted.test(f) ||
      (stat.isFile() && /^social\//i.test(f) && !social.has(f)) ||
      /(^|\/)(studio|@fs|src|node_modules|templates|tests)(\/|$)|\.map$/i.test(f)
    )
      throw Error('Restricted output path ' + f);
    if (!stat.isFile() || !/\.(xml|html|js|css|json|txt|svg)$/.test(f)) continue;
    if (
      /127\.0\.0\.1:431[01]|HUB_GENERATOR|HUB_GNS_AUTH|private\/studio\/|X-Studio|\/Users\/[^/]+\/Projects\/|STUDIO_PRIVATE_SENTINEL/i.test(
        readFileSync(p, 'utf8'),
      )
    )
      throw Error('Local-only marker in ' + f);
  }
}
