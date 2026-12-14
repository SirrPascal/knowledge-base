import { z } from 'astro/zod';
import { readFileSync, readdirSync, lstatSync, realpathSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const text = z.string().min(1);
export const manifest = z
  .object({
    id: text.regex(/^[a-z0-9-]+$/),
    title: text,
    platform: z.enum(['Python', 'Packet Tracer', 'GNS3', 'Offline']),
    version: text,
    objective: text,
    inputs: text,
    outputs: text,
    verification: text,
    resources: text,
    restrictions: text,
    privacy: z.literal('private'),
    starter: z.string().optional(),
    devices: z.array(text).default([]),
    dependencies: z.array(text).default([]),
    assessment: z.enum(['manual', 'numeric', 'configuration']).default('manual'),
  })
  .strict();
const exercises = [
  ['device-variables', 'Device variables', 'Define a hostname and a port count. Print both.'],
  [
    'interface-analyser',
    'Interface statistics',
    'Find the change between two received-byte counters.',
    '100, 350',
    250,
  ],
  [
    'utilization',
    'Bandwidth utilization',
    'Report utilization as a percentage.',
    '12 Mbps on 80 Mbps',
    15,
  ],
  ['loss', 'Packet loss', 'Report loss as a percentage.', '200 sent, 196 received', 2],
  ['report', 'Formatted network reports', 'Format an interface, state and speed into one line.'],
  ['input', 'User input', 'Accept an interface name and reject an empty string.'],
  ['boolean', 'Boolean conversion', 'Interpret true and false explicitly. Reject unknown states.'],
  ...[
    'router interface',
    'switch management SVI',
    'VLAN',
    'access port',
    'trunk',
    'static route',
    'default route',
    'DHCP',
  ].map((name, i) => [
    'ios-' + i,
    'Generate ' + name,
    'Produce an offline ' +
      name +
      ' configuration for an isolated practice network. Never apply commands automatically.',
  ]),
];
const base = {
  privacy: 'private',
  restrictions: 'Isolated practice only. No production targets.',
  inputs: 'Synthetic examples',
  outputs: 'Reviewable text and observations',
  resources: 'One local workspace',
  verification: 'Compare observed and expected behaviour. Record limitations.',
};
export const catalog = [
  ...exercises.map(([id, title, objective, inputs, answer]) =>
    manifest.parse({
      ...base,
      id,
      title,
      objective,
      inputs: inputs ?? base.inputs,
      platform: 'Python',
      version: '3.x',
      starter: '# ' + objective + '\n# ' + (inputs ?? base.inputs) + '\n',
      assessment: answer === undefined ? 'manual' : 'numeric',
    }),
  ),
  manifest.parse({
    ...base,
    id: 'branch',
    title: 'Branch connectivity incident',
    platform: 'Packet Tracer',
    version: '9.0.0 target',
    objective:
      'Two sites report intermittent reachability. Isolate the cause, record the repair and retest after reopening.',
    devices: ['Router', 'Access switches', 'Client PCs'],
    inputs: 'Approved local topology and student handout',
    outputs: 'Saved attempt, incident notes and retest results',
    assessment: 'configuration',
  }),
  manifest.parse({
    ...base,
    id: 'experiment',
    title: 'Reproducible experiment',
    platform: 'Offline',
    version: 'Record versions in notes',
    objective: 'Change one variable, repeat measurements and document uncertainty.',
  }),
  manifest.parse({
    ...base,
    id: 'multivendor',
    title: 'Multivendor lab · planned',
    platform: 'GNS3',
    version: 'Optional v2 discovery',
    objective: 'Plan a connectivity check without modifying remote projects.',
  }),
];
export function grade(id, value) {
  const row = exercises.find((r) => r[0] === id);
  if (row?.[4] === undefined || !/^[-+]?\d+(\.\d+)?$/.test(String(value).trim()))
    throw Error('Enter a numeric output for a supported exercise');
  return Number(value) === row[4]
    ? 'Output matches this fixture. Implementation unverified.'
    : 'Output differs. Check units, subtraction and the denominator.';
}
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const assert = (ok, message) => {
  if (!ok) throw Error(message);
};
const gen = process.argv.includes('--fixture') ? undefined : process.env.HUB_GENERATOR;
const app = () => {
  if (process.platform !== 'darwin') return;
  for (const d of readdirSync('/Applications').filter((s) =>
    /^Cisco Packet Tracer [\d.]+$/.test(s),
  )) {
    const parent = join('/Applications', d);
    const name = readdirSync(parent).find((s) => /^Cisco Packet Tracer [\d.]+\.app$/.test(s));
    if (name) return join(parent, name);
  }
};
// Recovery may change where bytes come from, never which digest is trusted.
function student(recoveryPath) {
  const blocked = {
    status: 'Student file unavailable or checksum mismatch. Linked assessment blocked.',
    match: false,
  };
  if (!gen || !isAbsolute(gen)) return { status: 'Unconfigured', match: false };
  try {
    const base = realpathSync(gen);
    function readRegular(file, optional = false) {
      const stat = lstatSync(file, { throwIfNoEntry: false });
      if (!stat && optional) return;
      assert(
        stat?.isFile() &&
          stat.size > 0 &&
          stat.size <= 3000000 &&
          stat.nlink === 1 &&
          realpathSync(file) === file,
        'Expected a bounded regular file',
      );
      return readFileSync(file);
    }
    const record = JSON.parse(readRegular(join(base, 'labs.json')).toString('utf8'))['LAB-02A'];
    const relative = 'output/LAB-02A-Basic-Connectivity.pkt';
    if (record?.student_file !== relative || !/^[a-f0-9]{64}$/.test(record.student_sha256))
      return blocked;
    const primary = readRegular(join(base, relative), true);
    if (primary && digest(primary) === record.student_sha256)
      return {
        match: true,
        bytes: primary,
        status: 'Generator file matches the manifest. Verify simulation separately.',
      };
    const recovery = recoveryPath();
    const recovered = lstatSync(recovery, { throwIfNoEntry: false })
      ? readRegular(realpathSync(recovery))
      : undefined;
    if (recovered && digest(recovered) === record.student_sha256)
      return {
        match: true,
        bytes: recovered,
        status:
          'Using a verified recovery. Generator output is missing or changed. Verify simulation separately.',
      };
    return blocked;
  } catch {
    return blocked;
  }
}
export async function discover(url, request = fetch) {
  assert(url, 'GNS3 is unconfigured');
  const endpoint = new URL(url);
  assert(
    endpoint.protocol === 'https:' &&
      !endpoint.username &&
      !endpoint.password &&
      endpoint.pathname === '/' &&
      !endpoint.search &&
      !endpoint.hash,
    'Configure an HTTPS origin',
  );
  const response = await request(endpoint.origin + '/v2/version', {
    signal: AbortSignal.timeout(3500),
    redirect: 'error',
    headers: process.env.HUB_GNS_AUTH ? { Authorization: process.env.HUB_GNS_AUTH } : {},
  });
  assert(response.ok, 'GNS3 unavailable or access denied');
  const reader = response.body.getReader();
  let content = '';
  try {
    for (;;) {
      const r = await reader.read();
      if (r.done) break;
      content += Buffer.from(r.value).toString();
      assert(content.length <= 16384, 'Unexpected response');
    }
  } finally {
    await reader.cancel();
  }
  return { version: text.parse(JSON.parse(content).version) };
}
export function labs({ json, put, list, path, write, local }) {
  const folder = 'labs/';
  const pinned = () => student(() => path(local + 'verified/LAB-02A.pkt'));
  function generator() {
    const { status, match } = pinned();
    return { status, match };
  }
  const attempts = () =>
    list(local + 'labs')
      .filter((s) => /^[a-f0-9-]{36}$/.test(s))
      .map((s) => json(folder + s + '/attempt.json'))
      .filter(Boolean);
  return async (q) => {
    const { action } = q;
    if (action === 'labList')
      return {
        catalog,
        attempts: attempts(),
        packet: app()?.split('/')[2] || 'Unavailable',
        generator: generator(),
        gns: process.env.HUB_GNS_URL ? 'Ready for manual version check' : 'Unconfigured',
      };
    if (action === 'labDiscover') {
      assert(q.approve, 'Confirm discovery');
      return discover(process.env.HUB_GNS_URL);
    }
    if (action === 'labStart') {
      const spec = manifest.parse(catalog.find((m) => m.id === q.lab));
      const attempt = {
        id: randomUUID(),
        spec,
        created: new Date(),
        artifacts: [],
        entries: [],
        assisted: false,
      };
      put(folder + attempt.id + '/attempt.json', attempt);
      return attempt;
    }
    const a = attempts().find((x) => x.id === q.id);
    assert(a, 'Unknown attempt');
    assert(a.entries.length === q.revision, 'Attempt changed. Reopen it before editing.');
    const dir = folder + a.id + '/';
    const save = (entry) => {
      a.entries.push({ ...entry, date: new Date() });
      put(dir + 'attempt.json', a);
      return a;
    };
    if (action === 'labRecord') {
      const fields = z.record(z.string(), z.string().max(50000)).parse(q.fields);
      a.assisted ||= q.assisted === true;
      return save({
        fields,
        feedback:
          a.spec.assessment === 'numeric' && fields.output
            ? grade(a.spec.id, fields.output)
            : 'Manual evidence review required',
      });
    }
    const artifact = (data, extension) => {
      assert(data.length > 0 && data.length <= 3000000, 'Choose a file up to 3 MB');
      const file = randomUUID() + '.' + extension;
      write(local + dir + file, data);
      a.artifacts.push({ file, hash: digest(data), bytes: data.length });
      return save({ file });
    };
    if (action === 'labImport') {
      assert(
        ['pkt', 'pka', 'txt', 'cfg', 'py', 'json', 'csv'].includes(q.extension),
        'Unsupported artifact',
      );
      return artifact(Buffer.from(q.data, 'base64'), q.extension);
    }
    const get = (f) => {
      const item = a.artifacts.find((t) => t.file === f);
      assert(item && /^[a-f0-9-]{36}\.(pkt|pka|cfg|txt|csv|py|json)$/.test(f), 'Unknown artifact');
      const p = path(local + dir + f);
      assert(lstatSync(p).size <= 3000000, 'File too large');
      const data = readFileSync(p);
      assert(digest(data) === item.hash, 'Artifact changed');
      return data;
    };
    if (action === 'labDiff') {
      const lines = (f) => {
        assert(/\.(txt|cfg|py|csv|json)$/.test(f), 'Select two text artifacts');
        return get(f).toString().split(/\r?\n/);
      };
      const left = lines(q.left),
        right = lines(q.right);
      return {
        diff:
          Array.from({ length: Math.max(left.length, right.length) }, (_, i) =>
            left[i] === right[i]
              ? ''
              : i + 1 + ' − ' + (left[i] ?? '') + '\n   + ' + (right[i] ?? ''),
          )
            .filter(Boolean)
            .join('\n') || 'No changes',
      };
    }
    assert(
      q.approve === true && a.spec.platform === 'Packet Tracer',
      'Explicit Packet Tracer approval required',
    );
    if (action === 'labOpen') {
      const application = app();
      assert(application && /\.(pkt|pka)$/.test(q.file), 'Select a trusted simulator file');
      const copy = local + dir + 'working-' + randomUUID() + '.' + q.file.split('.').pop();
      write(copy, get(q.file));
      execFileSync('/usr/bin/open', ['-a', application, path(copy)], {
        timeout: 6000,
        stdio: 'ignore',
      });
      return save({ launch: 'Open requested for ' + copy + '. Verify topology manually.' });
    }
    assert(gen && isAbsolute(gen), 'Configure a trusted generator');
    function run(script, args) {
      return execFileSync(join(gen, '.venv/bin/python'), ['-B', '-I', join(gen, script), ...args], {
        cwd: gen,
        timeout: 15000,
        maxBuffer: 256000,
        encoding: 'utf8',
        env: { PATH: '/usr/bin:/bin', LANG: 'en_US.UTF-8' },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    }
    if (action === 'labBaseline') {
      const p = path(local + dir + 'experimental-' + randomUUID() + '.pkt');
      run('generate_lab.py', ['--baseline', '--output', p]);
      return artifact(readFileSync(p), 'pkt');
    }
    if (action === 'labStudent') {
      const selected = pinned();
      assert(selected.match, 'Student file unavailable or checksum mismatch');
      return artifact(selected.bytes, 'pkt');
    }
    if (action === 'labGrade') {
      assert(
        generator().match && q.file.endsWith('.pkt'),
        'Unverified assessment or unsupported file',
      );
      get(q.file);
      const result = JSON.parse(
        run('grade_lab.py', [path(local + dir + q.file), '--lab', 'LAB-02A']),
      );
      return save({
        feedback:
          'Configuration comparison only · ' +
          z.number().min(0).max(100).parse(result.percentage) +
          '%. Verify operation and persistence separately.',
      });
    }
    throw Error('Unsupported lab action');
  };
}
