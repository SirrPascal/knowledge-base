import * as pagefind from 'pagefind';
import { readFile } from 'node:fs/promises';

function checked(result) {
  if (result.errors.length) throw Error(result.errors.join('\n'));
  return result;
}
try {
  const { index } = checked(await pagefind.createIndex());
  const pages = checked(await index.addDirectory({ path: 'dist' }));
  const records = JSON.parse(await readFile('dist/protocol-discovery.json', 'utf8'));
  for (const { path, section, title, description } of records) {
    checked(
      await index.addCustomRecord({
        language: 'en',
        url: '/' + path,
        content: title + ' ' + description,
        meta: { section, title, description },
        filters: { section: [section] },
      }),
    );
  }
  checked(await index.writeFiles({ outputPath: 'dist/pagefind' }));
  console.log(
    'Indexed',
    pages.page_count,
    'HTML documents and',
    records.length,
    'interactive destinations',
  );
} finally {
  await pagefind.close();
}
