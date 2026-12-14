import { basicSetup, EditorView } from 'codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';
import { edit } from './document.mjs';
import MarkdownIt from 'markdown-it';
const $ = (s) => document.querySelector(s),
  main = $('main');
const render = new MarkdownIt({ html: false, linkify: false });
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const options = (items, v) =>
  items.map((x) => '<option ' + (x === v ? 'selected' : '') + '>' + esc(x) + '</option>').join('');
const tell = (s, error = false) => {
  $('#notice').textContent = s;
  $('#notice').className = error ? 'error' : '';
};
const fail = (e) => {
  tell(e.message, true);
  $('#notice').scrollIntoView({ block: 'nearest' });
};
const click = (s, f) => ($(s).onclick = () => Promise.resolve().then(f).catch(fail));
async function api(action, params = {}) {
  const response = await fetch('/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Studio': $('meta[name=studio]').content },
    body: JSON.stringify({ ...params, action }),
  });
  if (response.status === 413) throw Error('File too large');
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'Local workspace unavailable');
  return data;
}
let db,
  editor,
  timer,
  dirty = false,
  running = false;
const theme =
  localStorage.studioTheme ??
  (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
document.documentElement.className = theme;
click('#theme', () => {
  if (!dirty && !running) {
    localStorage.studioTheme = theme === 'dark' ? 'light' : 'dark';
    location.reload();
  } else tell('Save before changing theme.');
});
window.onbeforeunload = (e) => {
  if (dirty || running) e.preventDefault();
};
function page(title, html) {
  clearTimeout(timer);
  editor?.destroy();
  editor = null;
  dirty = false;
  document.body.className = '';
  main.innerHTML = '<h1>' + esc(title) + '</h1>' + html;
  tell('');
  scrollTo(0, 0);
}
function nav(id, show) {
  click(id, async () => {
    if (running || (dirty && !confirm('Discard unsaved edits?'))) return;
    db = await api('list');
    await show();
  });
}
function library() {
  const rows = db.items;
  page(
    'Content library',
    '<p>' +
      rows.length +
      ' documents · ' +
      rows.filter((i) => i.state === 'In review').length +
      ' in review · ' +
      db.journal.length +
      ' study sessions</p><div class="grid"><input type="search" placeholder="Find a title, tag, topic or key" aria-label="Find documents" id="search"><select aria-label="Filter collection" id="kind">' +
      options(['All collections', ...new Set(rows.map((i) => i.id.split('/')[0]))]) +
      '</select><select id="stage" aria-label="Filter workflow">' +
      options(['All stages', 'Draft', 'In review', 'Prepared', 'In source']) +
      '</select></div><section id="rows"></section><details><summary>Working tree · content only</summary><pre>' +
      esc(db.status || 'Clean') +
      '</pre></details>',
  );
  function results() {
    const chosen = rows.filter(
      (i) =>
        (!$('#kind').selectedIndex || i.id.startsWith($('#kind').value + '/')) &&
        (!$('#stage').selectedIndex || i.state === $('#stage').value) &&
        JSON.stringify(i).toLowerCase().includes($('#search').value.toLowerCase()),
    );
    $('#rows').innerHTML =
      chosen
        .map(
          (i) =>
            '<div class="entry"><button data-id="' +
            esc(i.id) +
            '">' +
            esc(i.title) +
            '</button><small>' +
            esc(i.id.split('/')[0]) +
            ' · ' +
            esc(i.conflict ? 'Conflict' : i.state) +
            '</small></div>',
        )
        .join('') || 'No matching documents.';
    for (const b of main.querySelectorAll('[data-id]'))
      b.onclick = () => api('open', { id: b.dataset.id }).then(compose).catch(fail);
  }
  $('#kind').onchange = $('#stage').onchange = $('#search').oninput = results;
  results();
}
function create() {
  page(
    'New draft',
    '<section class="limit"><div class="grid"><label>Template<select id="template">' +
      options(Object.keys(db.folders), 'note') +
      '</select></label><label>Title<input id="title"></label><label>Note domain<select id="domain">' +
      options(Object.keys(db.taxonomy.domains)) +
      '</select></label><label>Note topic<input id="topic" placeholder="fundamentals"></label></div><details><summary>Import Markdown or a Notion Markdown export</summary><input type="file" id="import" accept=".md,.markdown,.txt"><p id="inspect"></p><pre id="sample"></pre><label>Attribution<input id="attribution"></label></details><button id="start" class="primary">Create private draft</button></section>',
  );
  let body;
  $('#import').onchange = async () => {
    const f = $('#import').files[0];
    if (!f || f.size > 500000) return tell('Select a Markdown file under 500 KB.', true);
    body = await f.text();
    $('#title').value = body.match(/^# (.+)$/m)?.[1] || f.name.split('.')[0];
    $('#attribution').value = f.name;
    $('#sample').textContent = body.slice(0, 1400);
    if (/python/i.test(body)) {
      $('#domain').value = 'automation';
      $('#topic').value = 'python';
    }
    $('#inspect').textContent =
      (body.startsWith('---') ? 'Metadata retained as source. ' : '') +
      (body.match(/!\[.*?\]\(/g)?.length || 0) +
      ' image references. Review all links manually.';
  };
  click('#start', async () =>
    compose(
      await api('new', {
        kind: $('#template').value,
        title: $('#title').value,
        domain: $('#domain').value,
        topic: $('#topic').value,
        body,
        attribution: $('#attribution').value,
      }),
    ),
  );
}
const pairFields = ['references', 'relations', 'downloads', 'assessments'];
function field(k, t, v) {
  const lines = t === 'array';
  if (lines)
    v = (v ?? []).map((x) => (typeof x === 'object' ? Object.values(x).join(' | ') : x)).join('\n');
  const label = k.replace(/[A-Z]/g, (x) => ' ' + x.toLowerCase());
  const attr = ' data-key="' + k + '"';
  return (
    '<label>' +
    esc(label) +
    (lines
      ? ' · one per line' +
        (pairFields.includes(k) ? (k === 'relations' ? ' (type | key)' : ' (label | URL)') : '')
      : '') +
    '<br>' +
    (Array.isArray(t)
      ? '<select' + attr + '><option value="">Default</option>' + options(t, v) + '</select>'
      : t === 'boolean'
        ? '<input type="checkbox" ' + (v ? 'checked' : '') + attr + '>'
        : lines || k === 'description'
          ? '<textarea' + attr + '>' + esc(v) + '</textarea>'
          : '<input ' +
            attr +
            ' value="' +
            esc(v) +
            '" type="' +
            (t === 'number'
              ? 'number'
              : ['date', 'published', 'created', 'studied', 'reviewed', 'updated'].includes(k)
                ? 'date'
                : 'text') +
            '" ' +
            (['parent', 'path'].includes(k) ? 'list="keys"' : '') +
            '>') +
    '</label>'
  );
}
function compose(doc) {
  const id = doc.id;
  page(
    doc.data.title,
    '<div class="row"><small>' +
      esc(id) +
      '</small><b id="state"></b><span id="count"></span></div><details><summary>Metadata and relationships</summary><div class="grid" id="fields">' +
      Object.entries(doc.fields)
        .filter(([k]) => !['key', 'draft', 'approved'].includes(k))
        .map(([k, t]) => field(k, t, doc.data[k]))
        .join('') +
      '</div><datalist id="keys">' +
      options(db.items.map((x) => x.key)) +
      '</datalist><div class="row"><label>Find content by key<input id="relation" list="keys"></label><button id="add">Add related</button></div></details>' +
      '<div class="row"><button class="primary" id="save">Save revision</button><button id="bold">Bold</button><button id="code">Code</button><button id="split">Preview</button><button id="phone">Phone</button><button id="focus">Focus</button><select id="outline" aria-label="Go to heading"></select></div><div class="split"><section id="editor"></section><section id="render"></section></div><small>Private Markdown preview · HTML, external media and MDX execution disabled</small>' +
      '<details><summary>Advanced source and recovery</summary><p>Save ordinary edits before replacing the source. Imported markup is inert here.</p><textarea id="raw" aria-label="Source"></textarea><div class="row"><button id="replace">Save source as revision</button><button id="download">Download source</button><button id="download-notes">Download private notes</button><button id="git">Git history and diff</button></div><pre id="log"></pre><label>Local revision or Git commit<input id="revision" list="history"></label><datalist id="history">' +
      options(doc.history) +
      '</datalist><button id="restore">Load into source editor</button></details>' +
      '<details><summary>Insert reviewed image</summary><select id="asset" aria-label="Media">' +
      db.media.map((a) => '<option value="' + a.key + '">' + esc(a.name) + '</option>').join('') +
      '</select><button id="attach">Approve image for source</button></details>' +
      '<details><summary>Review and publication</summary><label>Private review notes<textarea id="notes">' +
      esc(doc.notes) +
      '</textarea></label><button id="review">Validate and request review</button><p>Manual review required. This does not verify technical claims.</p>' +
      db.checklist
        .map(
          (x, i) =>
            '<label><input type="checkbox" class="check" value="' + i + '"> ' + esc(x) + '</label>',
        )
        .join('') +
      '<div class="row"><button id="prepare">Approve for public source</button><button id="stage">Stage this file</button><button id="commit">Commit this file locally</button></div></details>',
  );
  const changes = {};
  const revision = () => ({ id, version: doc.version });
  const state = () =>
    ($('#state').textContent = doc.conflict ? 'Source conflict' : dirty ? 'Unsaved' : doc.state);
  const body = () => editor.state.doc.toString();
  function preview() {
    const text = body(),
      words = text.match(/\S+/g)?.length ?? 0;
    $('#count').textContent = words + ' words · ' + Math.ceil(words / 210) + ' min';
    $('#render').innerHTML = render.render(text);
    $('#render')
      .querySelectorAll('a')
      .forEach((a) => a.removeAttribute('href'));
    $('#outline').innerHTML =
      '<option>Headings</option>' +
      [...text.matchAll(/^#+ (.+)$/gm)]
        .map((m) => '<option value="' + m.index + '">' + esc(m[1]) + '</option>')
        .join('');
  }
  let serial = 0;
  function modified() {
    dirty = true;
    serial++;
    state();
    clearTimeout(timer);
    timer = setTimeout(() => save().catch(fail), 1300);
  }
  editor = new EditorView({
    parent: $('#editor'),
    doc: doc.body,
    extensions: [
      basicSetup,
      markdown(),
      EditorView.lineWrapping,
      ...(theme === 'dark' ? [oneDark] : []),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          preview();
          modified();
        }
      }),
    ],
  });
  preview();
  state();
  $('#outline').onchange = () => {
    if ($('#outline').selectedIndex) {
      editor.dispatch({ selection: { anchor: Number($('#outline').value) }, scrollIntoView: true });
      editor.focus();
    }
  };
  function insert(prefix, suffix = '') {
    const { from, to } = editor.state.selection.main;
    editor.dispatch({ changes: { from, to, insert: prefix + body().slice(from, to) + suffix } });
    editor.focus();
  }
  click('#bold', () => insert('**', '**'));
  click('#code', () => insert(String.fromCharCode(96), String.fromCharCode(96)));
  click('#split', () => $('.split').classList.toggle('solo'));
  click('#phone', () => $('#render').classList.toggle('phone'));
  click('#focus', () => document.body.classList.toggle('focus'));
  $('#notes').oninput = modified;
  for (const el of main.querySelectorAll('[data-key]'))
    el.oninput = () => {
      const k = el.dataset.key,
        t = doc.fields[k],
        v = el.value;
      changes[k] =
        t === 'boolean'
          ? el.checked
          : t === 'number'
            ? Number(v)
            : t === 'array'
              ? v
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((s) => {
                    if (!pairFields.includes(k)) return s;
                    const [a, b] = s.split('|').map((p) => p.trim());
                    return k === 'relations' ? { type: a, target: b } : { label: a, url: b };
                  })
              : v || null;
      modified();
    };
  click('#add', () => {
    const el = $('[data-key=related]');
    el.value = [...new Set([...el.value.split('\n'), $('#relation').value])]
      .filter(Boolean)
      .join('\n');
    el.oninput();
  });
  let raw = false;
  $('#raw').value = doc.text;
  $('#raw').oninput = () => {
    raw = true;
    dirty = true;
    clearTimeout(timer);
    state();
  };
  async function save(replace = false) {
    if (running) throw Error('Wait for the current save.');
    if (raw && !replace) throw Error('Save or download the advanced source first.');
    running = true;
    clearTimeout(timer);
    const n = serial;
    try {
      const next = await api('save', {
        ...revision(),
        changes,
        body: body(),
        notes: $('#notes').value,
        raw: replace ? $('#raw').value : undefined,
      });
      doc = next;
      if (replace) return compose(doc);
      if (n === serial && !raw) {
        dirty = false;
        Object.keys(changes).forEach((k) => delete changes[k]);
        $('#raw').value = doc.text;
        tell('Revision saved locally.');
        $('#history').innerHTML = options(doc.history);
        state();
      }
    } finally {
      running = false;
    }
  }
  click('#save', () => save());
  $('#editor').onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      save().catch(fail);
    }
  };
  click('#replace', () => {
    if (confirm('Replace the working revision with this source?')) return save(true);
  });
  function download(filename, contents) {
    const a = document.createElement('a');
    a.download = filename;
    a.href = URL.createObjectURL(new Blob([contents]));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  click('#download', () =>
    download(id.split('/')[1], raw ? $('#raw').value : edit(doc.text, changes, body())),
  );
  click('#download-notes', () => download(id.split('/')[1] + '.private.txt', $('#notes').value));
  click('#restore', async () => {
    $('#raw').value = (await api('revision', { id, revision: $('#revision').value })).text;
    $('#raw').oninput();
  });
  click('#git', async () => {
    const git = await api('git', { id });
    $('#log').textContent = git.log + '\n' + git.diff;
  });
  click('#attach', async () => {
    if (confirm('Write this reviewed image into public source?')) {
      const a = await api('attach', { ...revision(), key: $('#asset').value, approve: true });
      insert('![' + a.alt.replace(/[\[\]]/g, '') + '](./' + a.name + ')');
    }
  });
  for (const action of ['review', 'prepare', 'stage', 'commit'])
    click('#' + action, async () => {
      if (dirty || running) throw Error('Save edits first.');
      if (action !== 'review' && !confirm($('#' + action).textContent + ' · ' + id + '?')) return;
      const next = await api(action, {
        ...revision(),
        approve: true,
        checks: [...main.querySelectorAll('.check:checked')].map((x) => db.checklist[x.value]),
      });
      if (next.id) compose(next);
      tell('Completed ' + action + ' locally. No deployment.');
    });
}
function journal() {
  page(
    'Study journal',
    '<section><div class="grid">' +
      [
        'date',
        'minutes',
        'path',
        'course',
        'module',
        'lesson',
        'topics',
        'objectives',
        'activities',
        'problems',
        'takeaways',
        'next',
        'linkedKeys',
        'notes',
      ]
        .map((k) =>
          field(
            k,
            k === 'minutes' ? 'number' : 'string',
            k === 'date'
              ? new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Nairobi' }).format(new Date())
              : '',
          ),
        )
        .join('') +
      '</div><button class="primary" id="record">Record session privately</button></section>' +
      db.journal
        .map(
          (j) =>
            '<details><summary>' +
            esc(j.date + ' · ' + j.topics) +
            '</summary><pre>' +
            esc(JSON.stringify(j, null, 2)) +
            '</pre></details>',
        )
        .join(''),
  );
  // Offer linked records while preserving free text for study outside the library.
  const pickers = ['path', 'course', 'module', 'lesson'].map((name, i) => {
    const input = $('[data-key="' + name + '"]');
    const list = document.createElement('datalist');
    list.id = 'study-' + name;
    input.setAttribute('list', list.id);
    input.placeholder = 'Choose or type a ' + name;
    input.after(list);
    const section = ['journey', 'courses', 'modules', 'lessons'][i];
    const items = db.items.filter((item) => item.key && item.id.startsWith(section + '/'));
    return { input, list, items };
  });
  function refresh() {
    let parents;
    for (const { input, list, items } of pickers) {
      const visible = items.filter((item) => !parents || parents.has(item.parent));
      list.replaceChildren(...visible.map((item) => new Option(item.title, item.key)));
      parents = new Set(
        visible.filter((item) => !input.value || item.key === input.value).map((item) => item.key),
      );
    }
  }
  pickers.forEach(({ input }, i) => {
    input.oninput = () => {
      const chosen = pickers[i].items.find((item) => item.key === input.value);
      if (chosen) {
        let parent = chosen.parent;
        for (let p = i - 1; p >= 0 && parent; p--) {
          pickers[p].input.value = parent;
          parent = pickers[p].items.find((item) => item.key === parent)?.parent;
        }
        let key = chosen.key;
        for (const child of pickers.slice(i + 1)) {
          const record = child.items.find((item) => item.key === child.input.value);
          if (record && record.parent !== key) child.input.value = '';
          key = child.input.value;
        }
      }
      refresh();
    };
  });
  refresh();
  click('#record', async () => {
    await api('journal', {
      entry: Object.fromEntries(
        [...main.querySelectorAll('[data-key]')].map((e) => [e.dataset.key, e.value]),
      ),
    });
    $('#journal').click();
  });
}
function media() {
  page(
    'Local media',
    '<section><input type="file" id="image" accept="image/png,image/jpeg,image/webp"><div class="grid">' +
      ['name', 'alt', 'caption', 'credit'].map((k) => field(k, 'string', '')).join('') +
      '</div><button id="upload">Import image</button></section><input id="filter" type="search" aria-label="Find media" placeholder="Search images"><div class="grid">' +
      db.media
        .map(
          (a) =>
            '<section><img alt="' +
            esc(a.alt) +
            '" id="img' +
            a.key +
            '"><p>' +
            esc(a.name + ' · ' + a.alt + ' · ' + a.caption + ' · ' + a.credit) +
            '</p></section>',
        )
        .join('') +
      '</div>',
  );
  for (const a of db.media)
    api('image', { key: a.key })
      .then((r) => {
        const img = $('#img' + a.key);
        if (img) img.src = 'data:image/webp;base64,' + r.image;
      })
      .catch(fail);
  $('#filter').oninput = () =>
    main
      .querySelectorAll('.grid section')
      .forEach(
        (s) => (s.hidden = !s.textContent.toLowerCase().includes($('#filter').value.toLowerCase())),
      );
  click('#upload', async () => {
    const f = $('#image').files[0];
    if (!f || f.size > 3e6) throw Error('Select an image under 3 MB.');
    await api('upload', {
      data: (await f.bytes()).toBase64(),
      ...Object.fromEntries(
        [...main.querySelectorAll('[data-key]')].map((e) => [e.dataset.key, e.value]),
      ),
    });
    $('#media').click();
  });
}
import { labUI } from './lab-ui.js';
nav('#labs', () => labUI({ api, page, click, esc, $, options, tell, compose }));
import { editorial } from './editorial.js';
nav('#editorial', () => editorial({ db, api, page, $, options, click, esc, compose, tell }));
nav('#library', library);
nav('#create', create);
nav('#journal', journal);
nav('#media', media);
$('#library').click();
