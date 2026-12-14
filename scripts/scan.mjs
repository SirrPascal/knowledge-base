import { inspectIndex, restricted, reviewedMedia } from './boundaries.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync, lstatSync } from 'node:fs';
const patterns = [
  /-----BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY-----/,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\b(?:gh[pousr]_|github_pat_|xox[baprs]-|sk-(?:proj-)?)[\w-]{20,}/,
  /\b(?:password|passwd|api[_-]?key|token|client[_-]?secret)\s*[:=]\s*["']?[^\s"'{}$]{8,}/i,
  /https?:\/\/[^\s/@]+:[^\s/@]+@/,
];
console.log('Inspected ' + inspectIndex(patterns) + ' Git index entries.');
const paths = execFileSync(
  'git',
  ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter(Boolean);
const issues = new Set();
for (const path of paths) {
  if (restricted.test(path) || lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) {
    issues.add(path);
    continue;
  }
  if (!existsSync(path) || path === 'package-lock.json' || lstatSync(path).isDirectory()) continue;
  if (/(^|\/)(?:_?private\/|\.env(?!\.example)|.*\.(?:key|pem|p12|pcap\w*))/.test(path))
    issues.add(path);
  const bytes = readFileSync(path);
  if (!reviewedMedia(path, bytes)) issues.add(path);
  if (!bytes.includes(0) && patterns.some((pattern) => pattern.test(bytes.toString())))
    issues.add(path);
}
const inspected = new Set(paths);
for (const file of readdirSync('public', { recursive: true })) {
  const entry = lstatSync('public/' + file);
  if (
    restricted.test(file) ||
    (entry.isFile() && !inspected.has('public/' + file)) ||
    /\.mdx?$/i.test(file) ||
    /(^|\/)(?:\.|_?private\b|_?drafts?\b)|\.(?:pem|key|pcap\w*|p12)$/i.test(file) ||
    entry.isSymbolicLink()
  )
    issues.add('public/' + file);
}
if (issues.size)
  throw Error('Review potential secrets or private files in ' + [...issues].join(', '));
console.log('No matches in the local secret scan. Review binary assets manually.');
