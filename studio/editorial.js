import formats from '../src/config/formats.json';
export function editorial({ db, api, page, $, options, click, esc, compose, tell }) {
  const articles = db.items.filter((d) => d.id.startsWith('blog/'));
  const events = db.editorial.sort((a, b) => a.date.localeCompare(b.date));
  const series = [...new Set(articles.map((a) => a.series).filter(Boolean))];
  page(
    'Editorial desk',
    '<p>Private calendar · ' +
      articles.length +
      ' articles · ' +
      series.length +
      ' series · ' +
      events.length +
      ' records</p>' +
      '<div class="grid"><section><h2>Plan an article</h2><label>Working title<input id="headline"></label><label>Format<select id="format">' +
      options(Object.keys(formats)) +
      '</select></label><label>Series name, optional<input id="series" list="series-names"></label><datalist id="series-names">' +
      options(series) +
      '</datalist><label>Part<input id="part" type="number" min="1"></label><button class="primary" id="draft">Start from outline</button></section>' +
      '<section><h2>Editorial calendar</h2><label>Record<select id="event">' +
      options([
        'Idea',
        'Research',
        'Review date',
        'Target date',
        'Changes requested',
        'Distribution',
        'Archived',
      ]) +
      '</select></label><label>Date<input type="date" id="when"></label><label>Article<select id="linked"><option value="">General</option>' +
      articles
        .map((a) => '<option value="' + esc(a.key) + '">' + esc(a.title) + '</option>')
        .join('') +
      '</select></label><label>Notes, sources or channel and link<textarea id="memo"></textarea></label><button id="logEvent">Record privately</button></section></div>' +
      '<section><h2>Articles and reviews</h2><div id="ideas">' +
      articles
        .map(
          (a, i) =>
            '<div class="entry"><button id="post' +
            i +
            '">' +
            esc(a.title) +
            '</button><small>' +
            esc([a.state, a.format, a.series].filter(Boolean).join(' · ')) +
            '</small></div>',
        )
        .join('') +
      '</div></section>' +
      '<section><h2>Calendar and distribution history</h2>' +
      events
        .map(
          (e) =>
            '<p><strong>' +
            esc(e.date + ' · ' + e.kind) +
            '</strong> ' +
            esc(e.article) +
            '<br>' +
            esc(e.notes) +
            '</p>',
        )
        .join('') +
      '</section>' +
      '<section><h2>LinkedIn preparation</h2><p>Verify the article URL after deployment. Review any personal claims and copy the text manually.</p><label>Article<select id="social">' +
      options(articles.map((a) => a.title)) +
      '</select></label><label>Verified public URL<input type="url" id="publicUrl"></label><label>Closing question<input id="question"></label><button id="previewPost">Prepare text</button><label>Editable caption<textarea id="caption"></textarea></label><button id="copyPost">Copy caption</button></section><small>Newsletter, analytics, external posting and syndication are unconfigured. A calendar entry does not trigger publication.</small>',
  );
  articles.forEach((a, i) =>
    click('#post' + i, async () => compose(await api('open', { id: a.id }))),
  );
  click('#draft', async () =>
    compose(
      await api('new', {
        kind: 'post',
        title: $('#headline').value,
        format: $('#format').value,
        series: $('#series').value,
        part: $('#part').value,
      }),
    ),
  );
  click('#logEvent', async () => {
    await api('event', {
      kind: $('#event').value,
      article: $('#linked').value,
      date: $('#when').value,
      notes: $('#memo').value,
    });
    $('#editorial').click();
  });
  click('#previewPost', () => {
    const a = articles[$('#social').selectedIndex],
      link = $('#publicUrl').value;
    if (!a) throw Error('Select an article');
    if (link && new URL(link).protocol !== 'https:') throw Error('Use an HTTPS article URL');
    $('#caption').value = [
      a.title,
      a.description,
      $('#question').value,
      link || '[Add verified URL]',
      (a.tags ?? [])
        .slice(0, 3)
        .map((t) => '#' + t.replaceAll('-', ''))
        .join(' '),
    ]
      .filter(Boolean)
      .join('\n\n');
  });
  click('#copyPost', async () => {
    await navigator.clipboard.writeText($('#caption').value);
    tell('Caption copied. Review before sharing.');
  });
}
