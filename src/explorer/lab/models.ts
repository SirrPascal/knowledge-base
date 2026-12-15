// Original model recipes in centimetres, sharing one unit cube across all equipment.
export type Part = [
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  surface: number,
];
export const finishes = ['#e2ebef', '#52667d', '#192d42', '#3cc9d0', '#e9ad54', '#7191ae'];
export const roles = [
  'desktop',
  'laptop',
  'phone',
  'mobile',
  'tablet',
  'server',
  'web',
  'mail',
  'dns',
  'dhcp',
  'virtual',
  'storage',
  'router',
  'switch',
  'l3switch',
  'wireless',
  'firewall',
  'vpn',
  'balancer',
  'cloud',
] as const;
export type Role = (typeof roles)[number];
export function model(role: Role): Part[] {
  const parts: Part[] = [];
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, m = 0) =>
    parts.push([x, y, z, w, h, d, m]);
  if (['laptop', 'desktop', 'tablet', 'mobile'].includes(role)) {
    const w = role === 'mobile' ? 26 : role === 'tablet' ? 39 : 62;
    const stand = role === 'desktop' ? 12 : 0;
    if (stand) {
      box(0, 2, 0, 36, 4, 20, 1);
      box(0, 8, 0, 8, 13, 6, 1);
    }
    box(0, stand + 23, -9, w, 42, 4, 2);
    box(0, stand + 23, -6.7, w - 5, 35, 0.7, 5);
    box(-w * 0.24, stand + 28, -6, w * 0.32, 2, 1, 3);
    box(-w * 0.17, stand + 22, -6, w * 0.46, 1, 1, 0);
    if (role === 'laptop') {
      box(0, 2, 5, w, 4, 34);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 9; i++) box(-23 + i * 5.6, 4.5, -5 + j * 4, 4.5, 1, 2.8, 1);
      box(0, 4.5, 14, 16, 1, 6, 5);
    }
  } else if (role === 'phone') {
    box(0, 5, 0, 49, 10, 43, 1);
    box(-16, 13, -2, 10, 12, 35, 2);
    box(6, 11, -10, 22, 3, 12, 3);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) box(1 + i * 6, 11, 1 + j * 5, 4, 2, 3, 0);
  } else if (role === 'cloud') {
    for (const [x, y, size] of [
      [-23, 14, 22],
      [-9, 22, 31],
      [10, 28, 36],
      [27, 15, 22],
    ])
      box(x!, y!, 0, size!, size!, 23);
    box(1, 6, 0, 65, 10, 23, 5);
  } else if (['server', 'web', 'mail', 'dhcp', 'dns', 'virtual', 'storage'].includes(role)) {
    box(0, 29, 0, 40, 56, 32, 1);
    box(0, 58, 0, 42, 3, 34);
    box(0, 29, 17, 35, 50, 2, 2);
    for (let i = 0; i < 6; i++) {
      box(0, 10 + i * 7, 19, 30, 5, 2, 5);
      box(-10, 10 + i * 7, 20.4, 3, 2, 1, role === 'dns' ? 4 : 3);
      box(4, 10 + i * 7, 20.4, 12, 1, 1, 2);
    }
  } else {
    const h = role === 'firewall' || role === 'vpn' ? 26 : 16;
    box(0, h / 2, 0, 59, h, 37, 1);
    box(0, h + 1, 0, 61, 2, 39, 0);
    box(0, h / 2, 19, 55, h - 4, 1.5, 2);
    for (let i = 0; i < 8; i++) {
      box(-23 + i * 6.5, h / 2, 20, 4, 5, 1, 5);
      box(-23 + i * 6.5, h - 3, 20, 2, 1, 1, 3);
    }
    for (let i = 0; i < 8; i++) box(-18 + i * 4.5, h + 2.5, -4, 1, 1, 14, 1);
    if (role === 'wireless') for (const x of [-24, 24]) box(x, h + 15, -13, 2, 30, 2, 2);
    if (role === 'firewall' || role === 'vpn') box(0, h + 3, 7, 26, 2, 5, 4);
  }
  return parts;
}
