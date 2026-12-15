import { svg } from '../illustrations';
import { model, type Role } from './models';
export function isometricDevice(role: Role, x: number, y: number, active: boolean, top: boolean) {
  const g = svg('g', {
    transform: `translate(${x} ${y})`,
    class: 'device-glyph',
    'data-device': role === 'web' || role === 'mail' ? 'server' : role,
  });
  const project = ([a, b, c]: number[]) => [
    0.84 * (a! - c!),
    top ? 0.85 * (a! + c!) : 0.42 * (a! + c!) - b!,
  ];
  const shape = (pts: number[][], fill: string, weight = 0.7) =>
    g.append(
      svg('polygon', {
        points: pts.map((p) => project(p).join(',')).join(' '),
        fill,
        stroke: 'var(--line)',
        'stroke-width': weight,
        'stroke-linejoin': 'round',
      }),
    );
  const parts = model(role);
  parts.unshift([0, -2, 0, 78, 4, 55, 0]);
  parts.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  for (const [cx, cy, cz, w, h, d, m] of parts) {
    const [a, b, c, e, f, j] = [
      cx - w / 2,
      cx + w / 2,
      cy - h / 2,
      cy + h / 2,
      cz - d / 2,
      cz + d / 2,
    ];
    const base =
      m === 3 || m === 4
        ? 'var(--signal)'
        : m === 2
          ? 'var(--deep)'
          : m === 1
            ? 'var(--side)'
            : 'var(--lid)';
    if (!top) {
      shape(
        [
          [b, c, f],
          [b, c, j],
          [b, e, j],
          [b, e, f],
        ],
        m >= 3 ? base : 'var(--side)',
      );
      shape(
        [
          [a, c, j],
          [b, c, j],
          [b, e, j],
          [a, e, j],
        ],
        base,
      );
    }
    shape(
      [
        [a, e, f],
        [b, e, f],
        [b, e, j],
        [a, e, j],
      ],
      base,
    );
  }
  if (active) g.classList.add('active-device');
  return g;
}
