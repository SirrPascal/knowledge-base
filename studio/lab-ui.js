export async function labUI({ api, page, click, esc, $, options, tell, compose }) {
  const data = await api('labList');
  const previous = data.attempts.sort((a, b) => b.created.localeCompare(a.created));
  page(
    'Lab Centre',
    '<p>Private experiments · ' +
      previous.length +
      ' independent workspaces</p><section><label>Exercise<select id="lab">' +
      data.catalog
        .map((m) => '<option value="' + m.id + '">' + esc(m.title) + '</option>')
        .join('') +
      '</select></label><p id="goal"></p><details><summary>Manifest</summary><pre id="manifest"></pre></details><button id="newAttempt" class="primary">Start attempt</button></section><details><summary>Local adapters</summary><p>' +
      esc(data.packet) +
      ' · Generator · ' +
      esc(data.generator.status) +
      '</p><p>GNS3 · ' +
      esc(data.gns) +
      '</p><button id="discover">Check configured version</button></details><h2>Previous attempts</h2>' +
      previous
        .map(
          (a, i) =>
            '<div class="entry"><button id="attempt' +
            i +
            '">' +
            esc(a.spec.title) +
            '</button><small>' +
            esc(a.created) +
            ' · ' +
            (a.assisted ? 'Assisted' : 'No help recorded') +
            '</small></div>',
        )
        .join(''),
  );
  function choose() {
    const spec = data.catalog[$('#lab').selectedIndex];
    $('#goal').textContent = spec.objective + ' Inputs · ' + spec.inputs;
    $('#manifest').textContent = JSON.stringify(spec, null, 2);
  }
  $('#lab').onchange = choose;
  choose();
  click('#discover', async () => {
    if (confirm('Make a read-only HTTPS version request to the configured GNS3 server?'))
      tell('GNS3 ' + (await api('labDiscover', { approve: true })).version);
  });
  click('#newAttempt', async () => show(await api('labStart', { lab: $('#lab').value })));
  previous.forEach((a, i) => click('#attempt' + i, () => show(a)));
  function show(a) {
    const pt = a.spec.platform === 'Packet Tracer',
      py = a.spec.platform === 'Python';
    const files = a.artifacts.map((x) => x.file),
      menu = options(files);
    const latest = a.entries.findLast((x) => x.fields)?.fields ?? {};
    const fields = [
      ...(py ? ['source'] : []),
      'versions',
      'observations',
      'hypothesis',
      'commands',
      'actions',
      'output',
      'verification',
      'limitations',
      'next',
    ];
    page(
      a.spec.title,
      '<p>' +
        esc(a.spec.objective) +
        ' Inputs · ' +
        esc(a.spec.inputs) +
        '</p><small>' +
        a.id +
        ' · ' +
        (a.assisted ? 'Assisted practice' : 'Evidence pending') +
        '</small><section><div class="grid">' +
        fields
          .map(
            (k) =>
              '<label>' +
              k +
              '<textarea id="lab-' +
              k +
              '">' +
              esc(latest[k] ?? (k === 'source' ? a.spec.starter : '')) +
              '</textarea></label>',
          )
          .join('') +
        '</div><p>Save notes before importing files or launching a tool. Code is stored as text.</p><label><input id="assisted" type="checkbox" ' +
        (a.assisted ? 'checked disabled' : '') +
        '> Used a hint or guided solution</label><button class="primary" id="recordAttempt">Record evidence' +
        (a.spec.assessment === 'numeric' ? ' and check output' : '') +
        '</button></section>' +
        '<details><summary>Artifacts and comparisons</summary><input type="file" id="artifact" accept=".pkt,.pka,.txt,.cfg,.py,.json,.csv"><button id="importArtifact">Import private copy</button><pre>' +
        esc(JSON.stringify(a.artifacts, null, 2)) +
        '</pre><label>Original<select id="left">' +
        menu +
        '</select></label><label>Comparison<select id="right">' +
        menu +
        '</select></label><button id="compare">Compare text by line</button><pre id="diff"></pre></details>' +
        (pt
          ? '<details><summary>Packet Tracer and generator</summary><p>' +
            esc(data.packet) +
            ' · ' +
            esc(data.generator.status) +
            '</p><button id="baseline">Generate experimental baseline</button><button id="student">Import pinned student file</button><label>Chosen artifact<select id="packet">' +
            menu +
            '</select></label><button id="launch">Open working copy</button><button id="grade">Compare saved configuration</button><p>Review trusted files only. A launch or configuration grade cannot confirm network behaviour. Reimport your saved copy before grading.</p></details>'
          : '') +
        '<h2>Attempt history</h2><button id="evidence">Draft competency evidence</button><button id="report">Draft sanitized report</button>' +
        a.entries
          .slice()
          .reverse()
          .map(
            (e) =>
              '<section><b>' +
              esc(e.feedback ?? e.launch ?? e.file) +
              '</b><pre>' +
              esc(JSON.stringify(e, null, 2)) +
              '</pre></section>',
          )
          .join(''),
    );
    const run = (action, opts) =>
      api('lab' + action, { id: a.id, revision: a.entries.length, ...opts });
    click('#recordAttempt', async () =>
      show(
        await run('Record', {
          fields: Object.fromEntries(fields.map((k) => [k, $('#lab-' + k).value])),
          assisted: $('#assisted').checked,
        }),
      ),
    );
    click('#importArtifact', async () => {
      const file = $('#artifact').files[0];
      if (!file || file.size > 3000000) throw Error('Choose a file up to 3 MB');
      show(
        await run('Import', {
          extension: file.name.split('.').pop().toLowerCase(),
          data: (await file.bytes()).toBase64(),
        }),
      );
    });
    click('#compare', async () => {
      $('#diff').textContent = (
        await run('Diff', { left: $('#left').value, right: $('#right').value })
      ).diff;
    });
    if (pt)
      for (const [id, action] of Object.entries({
        baseline: 'Baseline',
        student: 'Student',
        launch: 'Open',
        grade: 'Grade',
      }))
        click('#' + id, async () => {
          if (confirm($('#' + id).textContent + ' using trusted local files?'))
            show(await run(action, { file: $('#packet').value, approve: true }));
        });
    for (const kind of ['report', 'evidence'])
      click('#' + kind, async () => {
        const title = prompt('Title for a new private draft without raw artifacts');
        if (title)
          compose(
            await api('new', {
              kind,
              title,
              attribution:
                'Attempt ' +
                a.id +
                ' · ' +
                (a.assisted ? 'Assisted' : 'Review assistance and evidence') +
                ' · Verify all claims manually.',
            }),
          );
      });
  }
}
