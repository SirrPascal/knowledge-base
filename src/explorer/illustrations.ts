import type { DeviceKind, Medium } from './visuals';
export const svg = (tag: string, attrs: Record<string, string | number> = {}, text = '') => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  n.textContent = text;
  return n;
};
/** Original vector symbols, drawn locally; no vendor icons or external assets. */
export function deviceGlyph(kind: DeviceKind, x: number, y: number, active: boolean) {
  const group = svg('g', {
    transform: `translate(${x} ${y})`,
    class: 'device-glyph',
    'data-device': kind,
  });
  const body = svg('g', {
    fill: 'var(--ex-panel)',
    stroke: active ? 'var(--ex-accent)' : 'var(--muted)',
    'stroke-width': 2,
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
  });
  const path = (d: string, fill = 'none') => body.append(svg('path', { d, fill }));
  const rect = (x: number, y: number, width: number, height: number, rx = 3) =>
    body.append(svg('rect', { x, y, width, height, rx }));
  const dot = (x: number, y: number) =>
    body.append(svg('circle', { cx: x, cy: y, r: 2, fill: 'var(--ex-accent)', stroke: 'none' }));
  if (kind === 'desktop' || kind === 'laptop') {
    rect(-34, -29, 68, 45);
    rect(-27, -23, 54, 31);
    path(
      kind === 'laptop'
        ? 'M-34 16 l-10 12 h88 l-10 -12 M-10 23 h20'
        : 'M-8 16 v12 h-12 v4 h40 v-4 h-12 v-12',
    );
    path('M-20 -10 l7 6 -7 6 M-7 2 h12');
  } else if (kind === 'mobile') {
    rect(-18, -36, 36, 72, 7);
    path('M-7 -29 h14 M-6 28 h12');
    rect(-12, -21, 24, 39, 1);
  } else if (kind === 'phone') {
    rect(-34, -27, 68, 57, 5);
    rect(-25, -21, 14, 42, 5);
    rect(-3, -20, 29, 16, 2);
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 3; col++) dot(1 + col * 10, 4 + row * 8);
    path('M-29 30 v6 h58 v-6');
  } else if (kind === 'server' || kind === 'dns' || kind === 'dhcp') {
    rect(-28, -35, 56, 70, 4);
    for (const y of [-24, -3, 18]) {
      rect(-21, y, 42, 15, 2);
      dot(-14, y + 7);
      path(`M-5 ${y + 7} h19`);
    }
    if (kind !== 'server')
      group.append(
        svg(
          'text',
          { x: 0, y: -45, 'text-anchor': 'middle', class: 'device-role' },
          kind.toUpperCase(),
        ),
      );
  } else if (kind === 'switch') {
    path('M-45 -14 l12 -13 h66 l12 13 v35 h-90 z', 'var(--ex-panel)');
    path('M-45 -14 h90');
    for (let i = 0; i < 6; i++) rect(-36 + i * 13, -5, 9, 11, 1);
    path('M-26 14 h14 m-4 -3 l4 3 -4 3 M26 14 h-14 m4 -3 l-4 3 4 3');
  } else if (kind === 'router') {
    body.append(svg('ellipse', { cx: 0, cy: -13, rx: 42, ry: 19 }));
    path('M-42 -13 v30 c0 25 84 25 84 0 v-30 M-42 17 c0 25 84 25 84 0');
    path(
      'M-27 -13 h18 m-5 -4 l5 4 -5 4 M27 -13 h-18 m5 -4 l-5 4 5 4 M0 -27 v9 m-4 -4 l4 4 4 -4 M0 1 v-9 m-4 4 l4 -4 4 4',
    );
  } else if (kind === 'firewall') {
    rect(-40, -28, 80, 57, 3);
    path('M-40 -9 h80 M-40 10 h80 M-20 -28 v19 M20 -28 v19 M0 -9 v19 M-20 10 v19 M20 10 v19');
    path('M0 -19 l17 6 v14 q0 14 -17 23 q-17 -9 -17 -23 v-14 z', 'var(--ex-panel)');
    path('M-7 1 l5 5 11 -13');
  } else if (kind === 'wireless') {
    rect(-35, 8, 70, 20, 6);
    path('M-25 8 v-16 M25 8 v-16 M-29 -24 q29 -26 58 0 M-19 -15 q19 -18 38 0 M-9 -6 q9 -9 18 0');
    dot(0, 3);
    dot(-22, 18);
    dot(-13, 18);
  } else {
    path(
      'M-32 26 c-29 -1 -29 -39 -4 -42 c6 -32 50 -32 58 -8 c34 -6 45 47 10 50 z',
      'var(--ex-panel)',
    );
    path('M-16 9 h32 M-10 0 l-9 9 9 9 M10 0 l9 9 -9 9');
  }
  group.prepend(body);
  return group;
}
export function connection(x1: number, y1: number, x2: number, y2: number, medium: Medium) {
  const group = svg('g', { class: `network-link medium-${medium}` });
  if (medium === 'tunnel')
    group.append(
      svg('line', {
        x1,
        y1,
        x2,
        y2,
        stroke: 'var(--tint)',
        'stroke-width': 22,
        'stroke-linecap': 'round',
      }),
    );
  group.append(
    svg('line', {
      x1,
      y1,
      x2,
      y2,
      stroke: 'var(--ex-border)',
      'stroke-width': medium === 'fiber' ? 4 : 2,
      ...(medium === 'wireless' || medium === 'tunnel' ? { 'stroke-dasharray': '7 6' } : {}),
    }),
  );
  return group;
}
