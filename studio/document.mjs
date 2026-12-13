import { parseDocument } from 'yaml';
function check(valid, message) {
  if (!valid) throw Error(message);
}
export function split(source) {
  const m = /^---(\r?\n)([\s\S]*?)^---(?:\r?\n|$)/m.exec(source);
  check(m && m.index === 0, 'Expected YAML frontmatter');
  const doc = parseDocument(m[2], { schema: 'core' });
  check(!doc.errors.length, doc.errors[0]?.message);
  const data = doc.toJS({ maxAliasCount: 0 });
  check(data && typeof data === 'object' && !Array.isArray(data), 'Metadata must be a mapping');
  return { doc, data, head: m[0], newline: m[1], body: source.slice(m[0].length) };
}
export function edit(source, changes = {}, body) {
  const { doc, head, newline, body: before } = split(source);
  for (const [key, v] of Object.entries(changes)) {
    check(/^[a-zA-Z][a-zA-Z0-9]*$/.test(key), 'Unsupported field');
    if (v === null) doc.delete(key);
    else doc.set(key, v);
  }
  const prefix = Object.keys(changes).length
    ? ('---\n' + doc.toString({ lineWidth: 0 }) + '---\n').replace(/\n/g, newline)
    : head;
  return (
    prefix +
    (body === undefined || before.replace(/\r\n/g, '\n') === body
      ? before
      : body.replace(/\r?\n/g, newline))
  );
}
