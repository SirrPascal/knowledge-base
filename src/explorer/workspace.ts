import { topology, inspect } from './lab/scene';
import { isometricDevice } from './lab/vector';
import type { createLab, Frame } from './lab/three';
import { connection, svg } from './illustrations';
import { visuals, visualState, packetTargets, timeline, PlaybackClock } from './visuals';
import { scenarios, scenarioLesson, voipLab } from './scenarios';
import { byteRanges, pcap } from './serialization';
import { lessons } from './catalog';
import {
  comparePackets,
  numericEncoding,
  readProgress,
  selectPacket,
  stagePacket,
  type Lesson,
} from './model';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id)! as T;
const root = $('explorer');
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => {
  const n = document.createElement(tag);
  n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const button = (text: string, fn: () => void) => {
  const b = el('button', text);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
};
const key = 'engineering-hub-protocol-explorer-v1';
let raw: null | string = null;
try {
  raw = localStorage.getItem(key);
} catch {}
let progress = readProgress(raw, lessons),
  current = lessons.find((l) => l.id === progress.last)!,
  stage = 0,
  index = -1,
  view = 'network',
  category = 'All',
  animationFrame = 0,
  scenarioId = '',
  zoom = 1,
  pan = 0;
const clock = new PlaybackClock();
let lastFrame = 0;
const allLessons = [...lessons, voipLab];
const baseLesson = () => allLessons.find((l) => l.id === current.id)!;
const status = (message: string) => {
  $('workspace-status').textContent = message;
};
const save = () => {
  if (current.id !== voipLab.id) progress.last = current.id;
  try {
    localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    status('Storage is unavailable. Progress is kept only for this visit.');
  }
};
const stop = () => {
  cancelAnimationFrame(animationFrame);
  clock.running = false;
  $('play').textContent = 'Play';
  root.dataset.playing = 'false';
  $('media-play').textContent = 'Play walkthrough';
};
const setHash = () => {
  history.replaceState(
    null,
    '',
    `#${current.id}/${stage + 1}/${index + 1}${scenarioId ? '/' + scenarioId : ''}`,
  );
};
function loadHash() {
  const [id, s, p, variant] = location.hash.slice(1).split('/');
  const base = allLessons.find((l) => l.id === id);
  scenarioId = scenarios.some((v) => v.id === variant && v.lessons.includes(id!)) ? variant! : '';
  const l = base ? scenarioLesson(base, scenarioId) : undefined;
  if (l) {
    current = l;
    const requestedStage = Number(s);
    stage = Number.isInteger(requestedStage)
      ? Math.max(0, Math.min(l.stages.length - 1, requestedStage - 1))
      : 0;
    const n = Number(p) - 1;
    index =
      Number.isInteger(n) && n >= 0 && n < l.packets.length && l.packets[n]!.stage === stage
        ? n
        : stagePacket(l, stage);
  } else {
    current = baseLesson();
    stage = 0;
    index = stagePacket(current, 0);
  }
  stop();
  clock.reset();
  filterOptions();
  render();
}
function pickLesson(l: Lesson, s = 0) {
  if (category !== 'All' && category !== l.category) {
    category = 'All';
    root
      .querySelectorAll<HTMLElement>('[data-category]')
      .forEach((e) => e.setAttribute('aria-pressed', String(e.dataset.category === 'All')));
  }
  $<HTMLInputElement>('library-search').value = '';
  stop();
  current = l;
  scenarioId = '';
  clock.reset();
  stage = s;
  index = stagePacket(l, s);
  zoom = 1;
  pan = 0;
  root.classList.remove('diagram-fit');
  filterOptions();
  save();
  setHash();
  render();
  if (matchMedia('(max-width:1100px)').matches) {
    root.classList.add('library-closed');
    $('library-toggle').setAttribute('aria-expanded', 'false');
  }
}
function pickStage(s: number) {
  stop();
  clock.reset();
  stage = s;
  index = stagePacket(current, s);
  setHash();
  render();
}
function pickPacket(n: number, autoscroll = false) {
  clock.reset();
  const selected = selectPacket(current, n);
  index = selected.index;
  stage = selected.stage;
  setHash();
  render();
  if (autoscroll) {
    const row = document.querySelector<HTMLElement>('tr[data-selected=true]');
    const container = row?.closest<HTMLElement>('.packet-scroll');
    if (row && container)
      container.scrollTop = row.offsetTop - container.offsetTop - container.clientHeight / 2;
  }
}
function filterOptions() {
  for (const id of ['packet-filter', 'compare-packet']) $(id).replaceChildren();
  const all = el('option', 'All protocols');
  all.value = '';
  $('packet-filter').append(all);
  for (const p of new Set(current.packets.map((p) => p.protocol))) {
    const option = el('option', p);
    option.value = p;
    $('packet-filter').append(option);
  }
  const none = el('option', 'None');
  none.value = '';
  $('compare-packet').append(none);
  for (const p of current.packets) {
    const option = el('option', `#${p.id} ${p.info}`);
    option.value = String(p.id - 1);
    $('compare-packet').append(option);
  }
}
function library() {
  const query = $<HTMLInputElement>('library-search').value.toLowerCase().trim();
  const list = $('lesson-list');
  list.replaceChildren();
  for (const l of lessons) {
    if (category !== 'All' && l.category !== category) continue;
    if (
      !`${l.name} ${l.fullName} ${l.stages.map((s) => s.title).join(' ')}`
        .toLowerCase()
        .includes(query)
    )
      continue;
    const entry = el('div', '', 'lesson-entry'),
      b = button('', () => pickLesson(l));
    const reviewed = (progress.seen[l.id]?.length ?? 0) === l.stages.length;
    b.append(el('span', l.name, 'acronym'));
    const label = el('span', l.fullName);
    label.append(
      el('small', reviewed ? '✓ Reviewed' : `${l.stages.length} stages · ${l.category}`),
    );
    b.append(label);
    b.dataset.focusKey = `lesson:${l.id}`;
    b.setAttribute('aria-current', String(l.id === current.id));
    b.setAttribute('aria-expanded', String(l.id === current.id));
    entry.append(b);
    if (l.id === current.id) {
      const steps = el('div', '', 'lesson-steps');
      current.stages.forEach((s, i) => {
        const b = button(
          `${!scenarioId && progress.seen[l.id]?.includes(i) ? '✓ ' : ''}${i + 1}. ${s.title}`,
          () => pickStage(i),
        );
        b.dataset.focusKey = `stage:${current.id}:${i}`;
        b.setAttribute('aria-current', String(i === stage));
        steps.append(b);
      });
      entry.append(steps);
    }
    list.append(entry);
  }
  const active = list.querySelector<HTMLElement>('.lesson-entry > button[aria-current=true]');
  if (active) {
    const a = active.getBoundingClientRect(),
      b = list.getBoundingClientRect();
    if (a.top < b.top || a.bottom > b.bottom) list.scrollTop += a.top - b.top;
  }
  $('library-empty').hidden = list.children.length > 0;
  const completed = lessons.filter((l) => progress.seen[l.id]?.length === l.stages.length).length;
  $<HTMLProgressElement>('lesson-progress').value = completed;
  $('progress-label').textContent = `${completed} of ${lessons.length} lessons reviewed`;
}
function overview() {
  const body = $('overview-body');
  body.replaceChildren(el('h3', current.name + ' · ' + current.fullName), el('p', current.purpose));
  const dl = el('dl');
  for (const [k, v] of [
    ['Layer', current.layer],
    ['Transport', current.transport],
    ['Stages', String(current.stages.length)],
    [
      'Model',
      current.packets.every((p) => p.bytes)
        ? 'Serialized synthetic frames'
        : 'Guided semantic exchange',
    ],
  ])
    dl.append(el('dt', k), el('dd', v));
  body.append(
    dl,
    el('h3', `${stage + 1}. ${current.stages[stage]!.title}`),
    el('p', current.stages[stage]!.description),
  );
  const seen = progress.seen[current.id]?.includes(stage);
  const review = button(seen ? 'Stage reviewed ✓' : 'Mark stage reviewed', () => {
    const v = progress.seen[current.id] ?? [];
    progress.seen[current.id] = [...new Set([...v, stage])];
    save();
    render();
  });
  review.dataset.focusKey = 'review';
  review.disabled = !!seen || !!scenarioId || current.id === voipLab.id;
  if (scenarioId || current.id === voipLab.id)
    review.textContent = 'Practice mode · review saved in base lesson';
  body.append(
    review,
    el('h3', 'What to notice'),
    el('p', visuals[current.id]!.principle),
    el('h3', 'Security & use'),
    el('p', current.security),
    el('h3', 'Model boundaries'),
    el('p', current.omissions),
  );
  const a = el('a', 'Official specification ↗');
  a.href = current.reference;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  body.append(a);
}
let chosenDevice = '',
  chosenLesson = '',
  gl: Awaited<ReturnType<typeof createLab>> | undefined,
  opening = false,
  latest: Frame | undefined,
  generation = 0;
function chooseDevice(id: string) {
  chosenDevice = id;
  chosenLesson = current.id;
  root.classList.remove('overview-closed');
  $('overview-toggle').setAttribute('aria-expanded', 'true');
  deviceInspector();
  $('network-view')
    .querySelectorAll('[role=button]')
    .forEach((item, i) =>
      item.setAttribute('aria-pressed', String(topology(current).devices[i]?.id === id)),
    );
  if (gl && latest) {
    latest.selected = id;
    void gl.show(latest).catch(fallback);
  }
}
function deviceInspector() {
  const panel = $('device-inspector');
  if (current.id !== chosenLesson) chosenDevice = '';
  const dev = topology(current).devices.find((d) => d.id === chosenDevice);
  panel.hidden = !dev;
  if (!dev) return;
  const dl = el('dl');
  for (const [name, value] of Object.entries(inspect(current, stage, index, dev.id)))
    dl.append(el('dt', name), el('dd', value));
  panel.replaceChildren(
    el('h3', dev.name + ' · Device inspector'),
    dl,
    button('Close inspector', () => chooseDevice('')),
  );
}
function fallback() {
  generation++;
  opening = false;
  gl?.dispose();
  gl = undefined;
  $('lab-gl').hidden = true;
  $<HTMLSelectElement>('scene-style').value = 'engineering';
  drawings();
  status('3D rendering unavailable. Engineering Blueprint is active.');
}
function updateScene3D(enabled: boolean, frame: Frame) {
  latest = frame;
  const host = $('lab-gl');
  if (!enabled) {
    generation++;
    opening = false;
    if (gl) {
      gl.dispose();
      gl = undefined;
    }
    host.hidden = true;
    return;
  }
  host.hidden = false;
  if (gl) {
    $('network-view').style.display = 'none';
    void gl.show(frame).catch(fallback);
    return;
  }
  if (opening) return;
  opening = true;
  const ticket = ++generation;
  void import('./lab/three')
    .then(async (module) => {
      if (ticket !== generation) return;
      const newLab = await module.createLab(host, chooseDevice, fallback);
      if (ticket !== generation) {
        newLab.dispose();
        return;
      }
      gl = newLab;
      opening = false;
      gl.reset($<HTMLSelectElement>('scene-angle').value === 'top');
      await gl.show(latest!);
      if (ticket === generation) {
        $('network-view').style.display = 'none';
        updateMotion();
      }
    })
    .catch(() => {
      if (ticket === generation) fallback();
    });
}
for (const id of ['scene-style', 'scene-angle', 'scene-labels'])
  $(id).addEventListener('change', () => {
    if (id === 'scene-angle') gl?.reset($<HTMLSelectElement>('scene-angle').value === 'top');
    drawings();
  });
function drawings() {
  const selected = current.packets[index];
  const network = $('network-view'),
    sequence = $('sequence-view');
  network.replaceChildren();
  sequence.replaceChildren();
  network.style.display = view === 'network' ? '' : 'none';
  sequence.style.display = view === 'sequence' ? '' : 'none';
  const endpoints = current.endpoints,
    n = endpoints.length;
  const profile = visuals[current.id]!;
  const xs = endpoints.map((_, i) => 100 + i * (560 / Math.max(1, n - 1)));
  const scene = topology(current);
  const positions = scene.devices.map((d) => d.point);
  const top = $<HTMLSelectElement>('scene-angle').value === 'top';
  const labels = $<HTMLInputElement>('scene-labels').checked;
  const style = $<HTMLSelectElement>('scene-style').value;
  network.dataset.style = style === 'lab' ? 'engineering' : style;
  network.classList.toggle('hide-labels', !labels);
  const g = svg('g', {
    transform: `translate(${pan} 0) translate(380 210) scale(${zoom}) translate(-380 -210)`,
  });
  network.append(g);
  const pathFor = (packet: (typeof current.packets)[number], target = packet.to) => {
    return scene.path(packet, target).map((id) => scene.devices.find((d) => d.id === id)!.point);
  };
  const drawnLinks = new Set<string>();
  for (const packet of current.packets)
    for (const target of packetTargets(current, packet)) {
      const points = pathFor(packet, target);
      for (let i = 1; i < points.length; i++) {
        const key = [points[i - 1]!.join(','), points[i]!.join(',')].sort().join(':');
        if (drawnLinks.has(key)) continue;
        drawnLinks.add(key);
        g.append(
          connection(
            points[i - 1]![0]!,
            points[i - 1]![1]!,
            points[i]![0]!,
            points[i]![1]!,
            profile.medium,
          ),
        );
      }
    }
  const state = visualState(current, selected);
  if (selected) {
    for (const target of packetTargets(current, selected)) {
      const points = pathFor(selected, target);
      const color = state.outcome === 'delivered' ? 'var(--ex-accent)' : 'var(--ex-alert)';
      g.append(
        svg('polyline', {
          points: points.map((p) => p.join(',')).join(' '),
          fill: 'none',
          stroke: color,
          'stroke-width': 3,
          'stroke-dasharray': state.delivery === 'broadcast' ? '6 5' : 'none',
        }),
      );
      const moving = svg('g', {
        'data-motion-path': JSON.stringify(points),
        'data-outcome': state.outcome,
        'data-stop-at': selected.visual?.stopAt ?? (state.outcome === 'delivered' ? 1 : 0.56),
        class: 'packet-mover',
      });
      moving.append(
        svg('rect', {
          x: -17,
          y: -11,
          width: 34,
          height: 22,
          rx: 5,
          fill: 'var(--ex-panel)',
          stroke: color,
          'stroke-width': 2,
        }),
        svg('path', { d: 'M-11 -5 l11 8 11 -8', stroke: color, fill: 'none', 'stroke-width': 1.5 }),
      );
      if (state.outcome !== 'delivered')
        moving.append(
          svg('text', { x: 0, y: 5, 'text-anchor': 'middle', class: 'drop-cross' }, '×'),
        );
      g.append(moving);
    }
  }
  scene.devices.forEach((e, i) => {
    const [x, y] = positions[i]!;
    const active =
      !!selected && (e.id === selected.from || packetTargets(current, selected).includes(e.id));
    const device = isometricDevice(e.role, x!, y!, !!active, top);
    const hit = svg('rect', {
      x: -49,
      y: -74,
      width: 98,
      height: 122,
      rx: 5,
      fill: 'transparent',
      class: 'device-hit',
      role: 'button',
      tabindex: 0,
      'aria-label': 'Inspect device ' + e.name + ' ' + e.address,
      'aria-pressed': String(chosenDevice === e.id),
      'data-focus-key': 'inspect-' + e.id,
    });
    device.prepend(svg('title', {}, e.name + ' · ' + e.address));
    device.addEventListener('click', () => chooseDevice(e.id));
    device.addEventListener('keydown', (event) => {
      const key = (event as KeyboardEvent).key;
      if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        chooseDevice(e.id);
      }
    });
    const words = e.name.split(' '),
      lines: string[] = [];
    for (const word of words) {
      const at = lines.length - 1;
      if (at < 0 || lines[at]!.length + word.length > 17) lines.push(word);
      else lines[at] += ' ' + word;
    }
    lines.forEach((line, j) =>
      device.append(
        svg('text', { x: 0, y: 57 + j * 19, 'text-anchor': 'middle', class: 'device-name' }, line),
      ),
    );
    device.append(
      svg(
        'text',
        { x: 0, y: 60 + lines.length * 19, 'text-anchor': 'middle', class: 'address' },
        e.address,
      ),
    );
    device.append(hit);
    g.append(device);
  });
  // Packets sit above symbols, while addresses and device roles remain readable.
  for (const mover of Array.from(g.querySelectorAll('.packet-mover'))) g.append(mover);
  const lens = $('visual-lens');
  lens.replaceChildren();
  lens.append(
    el('strong', profile.lens),
    el('span', selected ? state.state : current.stages[stage]!.title, 'visual-state'),
  );
  const values = el('div', '', 'visual-values');
  if (selected)
    for (const name of profile.fields)
      if (selected.fields[name]) values.append(el('span', `${name}: ${selected.fields[name]}`));
  lens.append(values);
  $('scenario-description').textContent = profile.scenario;
  $('canvas-note').textContent = selected
    ? `${state.delivery} · ${state.outcome} · ${selected.bytes ? 'serialized synthetic frame' : 'logical message; no wire bytes'} · ${profile.medium} links are schematic`
    : 'Local stage · no packet generated';
  updateScene3D(style === 'lab' && view === 'network', {
    devices: scene.devices,
    links: scene.links,
    medium: profile.medium,
    paths: selected ? packetTargets(current, selected).map((to) => scene.path(selected, to)) : [],
    labels,
    selected: chosenDevice,
    caption: selected?.info ?? '',
    failed: state.outcome !== 'delivered',
  });
  deviceInspector();
  updateMotion();
  const height = Math.max(350, current.packets.length * 42 + 90);
  sequence.setAttribute('viewBox', `0 0 760 ${height}`);
  endpoints.forEach((e, i) => {
    sequence.append(
      svg('text', { x: xs[i]!, y: 25, 'text-anchor': 'middle' }, e.name),
      svg('line', {
        x1: xs[i]!,
        x2: xs[i]!,
        y1: 40,
        y2: height - 20,
        stroke: 'var(--muted)',
        'stroke-dasharray': '4 5',
      }),
    );
  });
  current.packets.forEach((p, i) => {
    const a = xs[Number(p.from)]!,
      b = xs[Number(p.to)]!,
      y = 65 + i * 42,
      dir = b > a ? 1 : -1;
    const group = svg('g', {
      role: 'button',
      tabindex: 0,
      'aria-label': `Select sequence packet ${p.id}: ${p.info}`,
      'data-focus-key': `sequence:${p.id}`,
    });
    group.append(
      svg('rect', {
        x: 35,
        y: y - 19,
        width: 690,
        height: 36,
        fill: i === index ? 'var(--tint)' : 'transparent',
        rx: 3,
      }),
      svg('path', {
        d: `M${a} ${y} H${b} l${-dir * 8} -5 m${dir * 8} 5 l${-dir * 8} 5`,
        stroke: i === index ? 'var(--ex-accent)' : 'var(--muted)',
        fill: 'none',
      }),
      svg('text', { x: (a + b) / 2, y: y - 5, 'text-anchor': 'middle' }, `${p.id} · ${p.info}`),
    );
    group.addEventListener('click', () => {
      stop();
      pickPacket(i);
    });
    group.addEventListener('keydown', (e) => {
      if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') {
        e.preventDefault();
        stop();
        pickPacket(i);
      }
    });
    sequence.append(group);
  });
  $('canvas-caption').textContent = selected
    ? `${endpoints[Number(selected.from)]!.name} → ${endpoints[Number(selected.to)]!.name} · ${selected.time.toFixed(3)} s`
    : 'Local stage · no packet';
}
function capture() {
  const filter = $<HTMLSelectElement>('packet-filter').value;
  const rows = $('packet-rows');
  rows.replaceChildren();
  let shown = 0;
  current.packets.forEach((p, i) => {
    if (filter && p.protocol !== filter) return;
    shown++;
    const row = el('tr');
    row.dataset.selected = String(i === index);
    const first = el('td');
    const b = button(String(p.id), () => {
      stop();
      pickPacket(i);
    });
    b.dataset.focusKey = `packet:${p.id}`;
    b.setAttribute('aria-label', `Inspect packet ${p.id}: ${p.info}`);
    b.setAttribute('aria-pressed', String(i === index));
    first.append(b);
    row.append(first);
    const source = current.endpoints.find((e) => e.id === p.from)!,
      dest = current.endpoints.find((e) => e.id === p.to)!;
    for (const text of [
      p.time.toFixed(3),
      p.fields.Source ?? p.fields['Source MAC'] ?? p.fields['Sender IPv4'] ?? source.address,
      p.fields.Destination ??
        p.fields['Destination MAC'] ??
        p.fields['Ethernet destination'] ??
        p.fields['Target IPv4'] ??
        dest.address,
      p.protocol,
      p.info,
      p.size === null ? '—' : String(p.size) + ' B',
    ]) {
      const cell = el('td', text);
      if (text === p.protocol) {
        const badge = el('span', text, 'protocol-badge');
        badge.dataset.protocol = p.protocol;
        cell.replaceChildren(badge);
      }
      row.append(cell);
    }
    rows.append(row);
  });
  $('packet-count').textContent = `${shown} / ${current.packets.length}`;
  const detail = $('packet-detail');
  detail.replaceChildren();
  const p = current.packets[index];
  if (!p) {
    detail.append(
      el('h3', 'Local lesson stage'),
      el('p', 'No packet is associated with this stage. Select a packet or step forward.'),
    );
    return;
  }
  detail.append(
    el('h3', `Packet ${p.id} · ${p.protocol}`),
    el('p', p.explanation),
    el(
      'p',
      p.bytes
        ? `Capture length: ${p.bytes.length} bytes; Ethernet padding included, FCS excluded.`
        : 'Size: not serialized. Semantic fields only.',
    ),
  );
  if (p.bytes) {
    const ranges = el('div', '', 'byte-fields');
    ranges.setAttribute('aria-label', 'Highlight serialized header fields');
    const announce = el('p', 'Choose a field to highlight its bytes.', 'byte-selection');
    announce.setAttribute('role', 'status');
    for (const range of byteRanges(p)) {
      const b = button(range.name, () => {
        ranges
          .querySelectorAll('button')
          .forEach((other) => other.setAttribute('aria-pressed', String(other === b)));
        detail
          .querySelectorAll<HTMLElement>('[data-byte]')
          .forEach((byte) =>
            byte.classList.toggle(
              'byte-selected',
              Number(byte.dataset.byte) >= range.start &&
                Number(byte.dataset.byte) < range.start + range.length,
            ),
          );
        announce.textContent = `${range.name}: bytes ${range.start}–${range.start + range.length - 1} (${range.length} bytes).`;
        const hex = detail.querySelector<HTMLDetailsElement>('[data-hex]');
        if (hex) hex.open = true;
      });
      b.setAttribute('aria-pressed', 'false');
      ranges.append(b);
    }
    const anatomy = el('details');
    anatomy.append(el('summary', 'Header field highlighting'), ranges, announce);
    detail.append(anatomy);
    for (const layer of p.wireLayers ?? []) {
      const d = el('details');
      d.append(el('summary', layer.name));
      for (const [k, v] of Object.entries(layer.fields)) d.append(el('p', `${k}: ${v}`));
      detail.append(d);
    }
    for (const mode of ['Hexadecimal bytes', 'Binary bytes']) {
      const d = el('details');
      d.append(el('summary', mode));
      const isHex = mode.startsWith('Hex');
      if (isHex) d.dataset.hex = 'true';
      const width = isHex ? 16 : 8;
      const pre = el('pre');
      p.bytes.forEach((value, offset) => {
        if (offset % width === 0)
          pre.append(
            document.createTextNode(
              (offset ? '\n' : '') + offset.toString(16).padStart(4, '0') + '  ',
            ),
          );
        const byte = el('span', value.toString(isHex ? 16 : 2).padStart(isHex ? 2 : 8, '0'));
        byte.dataset.byte = String(offset);
        pre.append(byte, document.createTextNode(' '));
      });
      d.append(pre);
      detail.append(d);
    }
  }
  for (const [name, value] of Object.entries(p.fields)) {
    const d = el('details'),
      s = el('summary', `${name}: ${value}`);
    d.append(s, el('p', fieldExplanation(name)));
    const encoding = numericEncoding(value);
    if (encoding)
      d.append(
        el(
          'pre',
          `Integer representation (not a packet dump)\nHex: ${encoding.hex}\nBinary: ${encoding.binary}`,
        ),
      );
    detail.append(d);
  }
  const compare = $<HTMLSelectElement>('compare-packet').value;
  if (compare !== '') {
    const other = current.packets[Number(compare)];
    if (other) {
      detail.append(el('h3', `Compare #${p.id} with #${other.id}`));
      const table = el('table');
      const head = el('tr');
      ['Field', `#${p.id}`, `#${other.id}`].forEach((t) => head.append(el('th', t)));
      table.append(head);
      for (const f of comparePackets(p, other)) {
        const r = el('tr');
        r.append(el('th', f.name + (f.changed ? ' ≠' : '')), el('td', f.a), el('td', f.b));
        table.append(r);
      }
      detail.append(table);
    }
  }
}
function fieldExplanation(name: string) {
  const fields: Record<string, string> = {
    Sequence:
      'A counter or sequence position; interpretation depends on the selected protocol. TCP counts sequence space, RTP counts packets.',
    Acknowledgment: 'For TCP, the next sequence number expected from the peer.',
    TTL: 'Lifetime value. IPv4 uses a hop budget; a DNS TTL is cache lifetime in seconds.',
    'Hop Limit': 'Remaining IPv6 forwarding hops. Routers decrement this value.',
    Opcode: 'The operation or message kind; the selected lesson identifies the meaning.',
    'Three-way state':
      'The sender’s view of the point-to-point adjacency at the time of this hello.',
    'Neighbor circuit':
      'The extended circuit identifier last heard from the peer. Compare it with the peer’s local circuit.',
    'My discriminator': 'The identifier this system assigns to its BFD session.',
    'Your discriminator':
      'The remote session identifier learned from the peer. Zero indicates it is still unknown.',
    'Detect Mult':
      'The receiving system multiplies the negotiated interval by this value in asynchronous mode.',
    'Actor key':
      'Ports on this system with compatible aggregation properties can share this operational key.',
    'Partner key': 'The key the sender believes the remote member is using.',
    'Chassis ID': 'Identifies the advertising device. This example uses the MAC address subtype.',
    'Port ID':
      'Names the transmitting interface. Combine this with the chassis ID to distinguish neighboring ports.',
    'TTL seconds': 'How long a receiver retains the LLDP entry after this advertisement.',
    VRID: 'Identifies a virtual router on the LAN. Members must agree on this value.',
    VNI: 'The 24-bit VXLAN network identifier selects the overlay segment at the receiving endpoint.',
    'Route target':
      'An extended community used by import policy to decide which tenant tables can use a route.',
    Space:
      'The packet number space for this encryption level. Each endpoint keeps its own counters.',
    PN: 'The decoded QUIC packet number within this sender’s number space.',
    Offset: 'Position of the first byte in this direction of a QUIC stream.',
    m: 'The SDP media line gives the media type, port, transport profile and offered formats in order.',
    'Mapped address':
      'The source address and port observed by the STUN server, decoded from XOR-MAPPED-ADDRESS.',
    'USE-CANDIDATE':
      'Presence on a controlling agent’s check requests nomination of this candidate pair.',
    'RPC ID':
      'The NETCONF message-id attribute lets a client associate the reply with its original operation.',
    'Interval ns': 'Time between requested samples. One second equals one billion nanoseconds.',
    sync_response:
      'A true value marks completion of the initial set of updates for this subscription.',
    'Transaction ID': 'Correlates a request and its response within this protocol exchange.',
    'Source port':
      'Transport endpoint sending this message. Ports are separate from network addresses.',
    'Destination port': 'Transport endpoint receiving this message.',
    Flags: 'Control bits describing the TCP segment. SYN consumes one sequence number.',
    'Message ID': 'Identifies an IKE request and matching response.',
    Counter: 'A per-direction transport counter used by WireGuard.',
    SPI: 'Security Parameters Index: identifies an IPsec security association at the receiver.',
  };
  if (current.id === 'esp' && name === 'Sequence')
    return 'Monotonically increasing packet counter for one outbound security association. The receiver checks it against the replay window.';
  if (current.id === 'vrrp' && name === 'Priority')
    return 'Higher values are preferred. Zero indicates that the active router is giving up responsibility.';
  return (
    fields[name] ??
    `Selected ${current.name} message field. ${current.packets[index]?.explanation ?? ''}`
  );
}
$('linked-learning').addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('a'))
    $<HTMLDialogElement>('linked-learning').close();
});
$('learning-open').addEventListener('click', () => {
  stop();
  for (const item of document.querySelectorAll<HTMLElement>('[data-learning-for]'))
    item.hidden = item.dataset.learningFor !== current.id;
  $<HTMLDialogElement>('linked-learning').showModal();
});
function render() {
  const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.focusKey;
  const related = root.querySelector<HTMLElement>('[data-learning-for="' + current.id + '"] nav');
  $('learning-open').hidden = !related;
  library();
  overview();
  drawings();
  capture();
  const points = timeline(current),
    position = points.findIndex((p) => p.stage === stage && p.index === index);
  const scrub = $<HTMLInputElement>('timeline');
  scrub.max = String(points.length - 1);
  scrub.value = String(Math.max(0, position));
  scrub.setAttribute(
    'aria-valuetext',
    `${Math.max(0, position) + 1} of ${points.length}: ${current.stages[stage]!.title}`,
  );
  $('timeline-label').textContent = `Event ${Math.max(0, position) + 1} / ${points.length}`;
  const activeScenario = scenarios.find((s) => s.id === scenarioId);
  $('scenario-status').textContent = activeScenario
    ? `${activeScenario.title}: ${activeScenario.symptom}`
    : current.id === voipLab.id
      ? 'Composite VoIP lab · conceptual workflow'
      : '';
  $<HTMLButtonElement>('export-pcap').disabled =
    !!scenarioId || !current.packets.every((p) => p.bytes);
  $('export-pcap').title = !!scenarioId
    ? 'Return to the base lesson to export its synthetic capture.'
    : current.packets.every((p) => p.bytes)
      ? 'Download synthetic Ethernet observations; timestamps start at zero.'
      : 'This lesson has no complete serialized capture.';
  $('lesson-heading').textContent = current.name + ' · ' + current.fullName;
  $('step-status').textContent =
    `Stage ${stage + 1}/${current.stages.length}: ${current.stages[stage]!.title} · ${index < 0 ? 'No selected packet' : `Packet ${index + 1}/${current.packets.length}`}`;
  $<HTMLButtonElement>('previous').disabled = position <= 0;
  $<HTMLButtonElement>('next').disabled =
    stage === current.stages.length - 1 && (index < 0 || index === current.packets.length - 1);
  renderMedia();
  if (focusKey)
    root
      .querySelector<HTMLElement>(`[data-focus-key="${focusKey}"]`)
      ?.focus({ preventScroll: true });
}
function moveTimeline(delta: number) {
  const points = timeline(current),
    at = points.findIndex((p) => p.stage === stage && p.index === index),
    next = points[at + delta];
  if (!next) return false;
  stage = next.stage;
  index = next.index;
  clock.reset();
  setHash();
  render();
  return true;
}
function updateMotion() {
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const selected = current.packets[index];
  const end =
    selected?.visual?.stopAt ??
    (selected?.visual?.outcome && selected.visual.outcome !== 'delivered' ? 0.56 : 1);
  gl?.motion((reduced ? 1 : clock.fraction) * end);
  root.querySelectorAll<SVGElement>('[data-motion-path]').forEach((marker) => {
    const points = JSON.parse(marker.dataset.motionPath!) as number[][];
    const end = Number(marker.dataset.stopAt);
    const t = (reduced ? end : clock.fraction * end) * (points.length - 1),
      segment = Math.min(points.length - 2, Math.floor(t)),
      f = t - segment;
    const a = points[segment]!,
      b = points[segment + 1]!;
    marker.setAttribute(
      'transform',
      `translate(${a[0]! + (b[0]! - a[0]!) * f} ${a[1]! + (b[1]! - a[1]!) * f})`,
    );
  });
}
function animate(now: number) {
  if (!clock.running) return;
  const completed = clock.advance(now - lastFrame);
  lastFrame = now;
  updateMotion();
  if (completed) {
    if (!moveTimeline(1)) {
      stop();
      return;
    }
  }
  animationFrame = requestAnimationFrame(animate);
}
function play() {
  if (clock.running) {
    stop();
    return;
  }
  const points = timeline(current),
    at = points.findIndex((p) => p.stage === stage && p.index === index);
  if (at === points.length - 1 && clock.fraction === 1) {
    stage = 0;
    index = stagePacket(current, 0);
    clock.reset();
    setHash();
    render();
  }
  clock.duration = Number($<HTMLSelectElement>('speed').value);
  clock.running = true;
  $('play').textContent = 'Pause';
  root.dataset.playing = 'true';
  lastFrame = performance.now();
  animationFrame = requestAnimationFrame(animate);
}
$('play').addEventListener('click', play);
$('speed').addEventListener('change', () => {
  clock.duration = Number($<HTMLSelectElement>('speed').value);
});
$('next').addEventListener('click', () => {
  stop();
  moveTimeline(1);
});
$('previous').addEventListener('click', () => {
  stop();
  moveTimeline(-1);
});
$('reset').addEventListener('click', () => {
  stop();
  clock.reset();
  stage = 0;
  index = stagePacket(current, 0);
  setHash();
  render();
});
$('timeline').addEventListener('input', () => {
  stop();
  clock.reset();
  const point = timeline(current)[Number($<HTMLInputElement>('timeline').value)]!;
  stage = point.stage;
  index = point.index;
  setHash();
  render();
});
$('export-pcap').addEventListener('click', () => {
  try {
    const bytes = pcap(current.packets);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.tcpdump.pcap' }));
    const a = el('a');
    a.href = url;
    a.download = `synthetic-${current.id}.pcap`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status(
      'Exported synthetic Ethernet observations. Timestamps begin at zero; this is not a live capture.',
    );
  } catch {
    status('Only complete serialized base lessons can be exported.');
  }
});
$('packet-filter').addEventListener('change', capture);
$('compare-packet').addEventListener('change', capture);
$('library-search').addEventListener('input', library);
root.querySelectorAll<HTMLButtonElement>('[data-category]').forEach((b) =>
  b.addEventListener('click', () => {
    category = b.dataset.category!;
    root
      .querySelectorAll('[data-category]')
      .forEach((e) => e.setAttribute('aria-pressed', String(e === b)));
    library();
  }),
);
root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) =>
  b.addEventListener('click', () => {
    view = b.dataset.view!;
    root
      .querySelectorAll('[data-view]')
      .forEach((e) => e.setAttribute('aria-pressed', String(e === b)));
    drawings();
  }),
);
for (const panel of ['library', 'overview'])
  $(panel + '-toggle').addEventListener('click', () => {
    const closed = root.classList.toggle(panel + '-closed');
    $(panel + '-toggle').setAttribute('aria-expanded', String(!closed));
  });
if (matchMedia('(max-width:1100px)').matches) {
  root.classList.add('library-closed', 'overview-closed');
  $('library-toggle').setAttribute('aria-expanded', 'false');
  $('overview-toggle').setAttribute('aria-expanded', 'false');
}
$('zoom-in').addEventListener('click', () => {
  root.classList.remove('diagram-fit');
  gl?.zoom(1.2);
  zoom = Math.min(2, zoom + 0.2);
  drawings();
});
$('zoom-out').addEventListener('click', () => {
  gl?.zoom(1 / 1.2);
  zoom = Math.max(0.6, zoom - 0.2);
  drawings();
});
$('fit').addEventListener('click', () => {
  gl?.reset($<HTMLSelectElement>('scene-angle').value === 'top');
  root.classList.add('diagram-fit');
  zoom = 1;
  pan = 0;
  drawings();
});
root.querySelectorAll<HTMLButtonElement>('[data-pan]').forEach((b) =>
  b.addEventListener('click', () => {
    gl?.pan(b.dataset.pan === 'left' ? -30 : 30);
    pan = Math.max(-200, Math.min(200, pan + (b.dataset.pan === 'left' ? -40 : 40)));
    drawings();
  }),
);
$('library-width').addEventListener('input', () =>
  root.style.setProperty('--library-width', $<HTMLInputElement>('library-width').value + 'px'),
);
$('capture-height').addEventListener('input', () =>
  root.style.setProperty('--capture-height', $<HTMLInputElement>('capture-height').value + '%'),
);
$('fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await root.requestFullscreen();
  } catch {
    status('Fullscreen is not available in this browser.');
  }
});
$('ex-theme').addEventListener('click', () => {
  const value = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = value;
  try {
    localStorage.setItem('theme', value);
  } catch {}
});
function command() {
  const query = $<HTMLInputElement>('command-query').value.toLowerCase().trim();
  const results = $('command-results');
  results.replaceChildren();
  for (const l of allLessons) {
    const general = `${l.name} ${l.fullName}`.toLowerCase().includes(query);
    if (general)
      results.append(
        button(l.name + ' — ' + l.fullName, () => {
          pickLesson(l);
          $<HTMLDialogElement>('command-dialog').close();
        }),
      );
    if (query)
      l.stages.forEach((s, i) => {
        if (s.title.toLowerCase().includes(query))
          results.append(
            button(`${l.name} · ${i + 1}. ${s.title}`, () => {
              pickLesson(l, i);
              $<HTMLDialogElement>('command-dialog').close();
            }),
          );
      });
  }
  if (!results.children.length) results.append(el('p', 'No matching protocols or steps.'));
}
const openCommand = () => {
  stop();
  command();
  $<HTMLDialogElement>('command-dialog').showModal();
  $('command-query').focus();
};
$('command-open').addEventListener('click', openCommand);
$('command-query').addEventListener('input', command);
$('guide-open').addEventListener('click', () => {
  stop();
  $<HTMLDialogElement>('guide-dialog').showModal();
});
$('progress-reset').addEventListener('click', () => {
  stop();
  $<HTMLDialogElement>('reset-dialog').showModal();
});
root
  .querySelectorAll<HTMLButtonElement>('[data-close]')
  .forEach((b) =>
    b.addEventListener('click', () => $<HTMLDialogElement>(b.dataset.close!).close()),
  );
$('confirm-reset').addEventListener('click', () => {
  try {
    localStorage.removeItem(resumeKey);
  } catch {}
  progress = { version: 1, last: current.id, seen: {} };
  save();
  render();
  $<HTMLDialogElement>('reset-dialog').close();
});
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (!document.querySelector('dialog[open]')) openCommand();
    return;
  }
  if (
    document.querySelector('dialog[open]') ||
    (e.target instanceof Element &&
      e.target.closest('input,select,textarea,button,a,summary,[role=button],.canvas-surface'))
  )
    return;
  if (e.key === ' ') {
    e.preventDefault();
    play();
  }
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    stop();
    moveTimeline(1);
  }
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stop();
    moveTimeline(-1);
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stop();
    drawings();
  }
});
// A separate key keeps existing completion records and saved bookmarks compatible.
const resumeKey = key + '-location';
window.addEventListener('pagehide', () => {
  stop();
  try {
    localStorage.setItem(
      resumeKey,
      current.id + '/' + (stage + 1) + '/' + (index + 1) + (scenarioId ? '/' + scenarioId : ''),
    );
  } catch {}
});
if (!location.hash) {
  try {
    const saved = localStorage.getItem(resumeKey);
    if (
      saved &&
      /^[a-z0-9-]+\/\d+\/\d+(?:\/[a-z0-9-]+)?$/.test(saved) &&
      allLessons.some((l) => l.id === saved.split('/')[0])
    )
      history.replaceState(null, '', '#' + saved);
  } catch {}
}
window.addEventListener('hashchange', loadHash);
loadHash();
const narrowViewport = matchMedia('(max-width:1100px)');
narrowViewport.addEventListener('change', (e) => {
  for (const panel of ['library', 'overview']) {
    root.classList.toggle(panel + '-closed', e.matches);
    $(panel + '-toggle').setAttribute('aria-expanded', String(!e.matches));
  }
});

function labControls() {
  const select = $<HTMLSelectElement>('scenario-select');
  select.replaceChildren();
  const normal = el('option', 'Successful base lesson');
  normal.value = '';
  select.append(normal);
  for (const s of scenarios.filter((s) => s.lessons.includes(current.id))) {
    const o = el('option', s.title);
    o.value = s.id;
    select.append(o);
  }
  select.value = scenarioId;
  const selected = scenarios.find((s) => s.id === scenarioId),
    description = $('lab-description');
  description.replaceChildren();
  const correction = $<HTMLSelectElement>('correction-select');
  correction.replaceChildren();
  const prompt = el('option', 'Select a correction…');
  prompt.value = '';
  correction.append(prompt);
  if (selected) {
    description.append(el('p', selected.symptom));
    const hint = el('details');
    hint.append(el('summary', 'Diagnostic hint'), el('p', selected.diagnostic));
    description.append(hint);
    for (const [text, value] of [
      [selected.wrong, 'wrong'],
      [selected.correction, 'correct'],
    ]) {
      const o = el('option', text);
      o.value = value!;
      correction.append(o);
    }
  } else
    description.append(
      el(
        'p',
        select.options.length > 1
          ? 'Select a fault, then return to the workspace to inspect its effect.'
          : 'This lesson has no implemented failure branch yet. The composite VoIP lab is available below.',
      ),
    );
  correction.disabled = !selected;
  $<HTMLButtonElement>('apply-correction').disabled = !selected;
  $('correction-feedback').textContent = '';
}
$('lab-open').addEventListener('click', () => {
  stop();
  labControls();
  $<HTMLDialogElement>('lab-dialog').showModal();
});
$('scenario-select').addEventListener('change', () => {
  stop();
  scenarioId = $<HTMLSelectElement>('scenario-select').value;
  current = scenarioLesson(baseLesson(), scenarioId);
  stage = 0;
  index = stagePacket(current, 0);
  clock.reset();
  filterOptions();
  setHash();
  render();
  labControls();
});
$('apply-correction').addEventListener('click', () => {
  if ($<HTMLSelectElement>('correction-select').value !== 'correct') {
    $('correction-feedback').textContent =
      'That does not address the observed failure. Use the diagnostic hint and inspect the trace.';
    return;
  }
  const s = scenarios.find((s) => s.id === scenarioId)!;
  current = baseLesson();
  scenarioId = '';
  stage = 0;
  index = stagePacket(current, 0);
  clock.reset();
  filterOptions();
  setHash();
  render();
  labControls();
  $('correction-feedback').textContent =
    `Applied: ${s.correction}. The successful base trace is restored; replay it to verify the outcome.`;
});
$('voip-open').addEventListener('click', () => {
  pickLesson(voipLab);
  $<HTMLDialogElement>('lab-dialog').close();
});
function renderMedia() {
  if (!$<HTMLDialogElement>('media-dialog').open) return;
  const canvas = $('media-canvas'),
    clone = $('network-view').cloneNode(true) as HTMLElement;
  clone.removeAttribute('id');
  clone.style.display = '';
  clone.setAttribute('aria-hidden', 'true');
  canvas.replaceChildren(clone);
  $('media-title').textContent = current.name + ' · Visual walkthrough';
  $('media-caption').textContent =
    `${current.stages[stage]!.title}. ${current.packets[index]?.explanation ?? current.stages[stage]!.description}`;
  $('media-play').textContent = clock.running ? 'Pause walkthrough' : 'Play walkthrough';
  $<HTMLButtonElement>('media-previous').disabled = $<HTMLButtonElement>('previous').disabled;
  $<HTMLButtonElement>('media-next').disabled = $<HTMLButtonElement>('next').disabled;
}
$('media-open').addEventListener('click', () => {
  stop();
  const transcript = $('media-transcript');
  transcript.replaceChildren();
  timeline(current).forEach((point) => {
    const s = current.stages[point.stage]!;
    transcript.append(
      el('li', `${s.title}. ${current.packets[point.index]?.explanation ?? s.description}`),
    );
  });
  $<HTMLDialogElement>('media-dialog').showModal();
  renderMedia();
});
$('media-play').addEventListener('click', () => {
  play();
  renderMedia();
});
$('media-next').addEventListener('click', () => {
  stop();
  moveTimeline(1);
});
$('media-previous').addEventListener('click', () => {
  stop();
  moveTimeline(-1);
});
$('media-restart').addEventListener('click', () => $('reset').click());
$('media-fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await $('media-dialog').requestFullscreen();
  } catch {
    status('Fullscreen is unavailable; the walkthrough remains usable.');
  }
});
$('media-dialog').addEventListener('close', () => {
  stop();
});
