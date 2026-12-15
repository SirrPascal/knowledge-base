export type Category = 'Core' | 'Application' | 'Security';
export type Endpoint = {
  id: string;
  name: string;
  address: string;
  kind: 'host' | 'server' | 'router' | 'switch' | 'firewall' | 'wireless';
};
export type Packet = {
  id: number;
  time: number;
  stage: number;
  from: string;
  to: string;
  protocol: string;
  info: string;
  explanation: string;
  fields: Record<string, string>;
  size: number | null;
  visual?: {
    delivery?: 'unicast' | 'broadcast' | 'multicast';
    outcome?: 'delivered' | 'dropped' | 'blocked';
    state?: string;
    stopAt?: number;
    path?: string[];
  };
  bytes?: number[];
  wireLayers?: { name: string; fields: Record<string, string> }[];
};
export type Stage = { title: string; description: string };
export type Lesson = {
  id: string;
  name: string;
  fullName: string;
  category: Category;
  layer: string;
  transport: string;
  purpose: string;
  security: string;
  reference: string;
  endpoints: Endpoint[];
  stages: Stage[];
  packets: Packet[];
  omissions: string;
};
export type Row = [title: string, from: number, to: number, fields: string, explanation: string];
export function lesson(
  id: string,
  name: string,
  fullName: string,
  category: Category,
  layer: string,
  transport: string,
  purpose: string,
  security: string,
  reference: string,
  roles: string[],
  rows: Row[],
): Lesson {
  const endpoints = roles.map((name, i): Endpoint => ({
    id: String(i),
    name,
    address: ['192.0.2.10', '192.0.2.20', '192.0.2.30', '192.0.2.40'][i]!,
    kind: /switch|bridge/i.test(name)
      ? 'switch'
      : /router|gateway/i.test(name)
        ? 'router'
        : /access point/i.test(name)
          ? 'wireless'
          : /server|resolver|broker|KDC/i.test(name)
            ? 'server'
            : 'host',
  }));
  return {
    id,
    name,
    fullName,
    category,
    layer,
    transport,
    purpose,
    security,
    reference: reference.startsWith('http')
      ? reference
      : `https://www.rfc-editor.org/rfc/rfc${reference}.html`,
    endpoints,
    stages: rows.map((r) => ({ title: r[0], description: r[4] })),
    packets: rows.map((r, i) => ({
      id: i + 1,
      time: i * 0.012,
      stage: i,
      from: String(r[1]),
      to: String(r[2]),
      protocol: name,
      info: r[0],
      explanation: r[4],
      fields: Object.fromEntries(
        r[3].split('|').map((s) => {
          const pos = s.indexOf('=');
          return [s.slice(0, pos), s.slice(pos + 1)];
        }),
      ),
      size: null,
    })),
    omissions:
      'Synthetic guided exchange, not a live capture or full device emulator. Selected message fields only; packet bytes and sizes are not synthesized. Timing is illustrative. Prerequisite link setup, most transport acknowledgments, retries and teardown are omitted unless explicitly shown. Endpoint labels identify devices; per-message fields override illustrative device addresses.',
  };
}
export function selectPacket(l: Lesson, index: number) {
  const bounded = Math.max(0, Math.min(l.packets.length - 1, index));
  return { index: bounded, stage: l.packets[bounded]!.stage };
}
export function stagePacket(l: Lesson, stage: number) {
  return l.packets.findIndex((p) => p.stage === stage);
}
export function comparePackets(a: Packet, b: Packet) {
  return [...new Set([...Object.keys(a.fields), ...Object.keys(b.fields)])].map((name) => ({
    name,
    a: a.fields[name] ?? '—',
    b: b.fields[name] ?? '—',
    changed: a.fields[name] !== b.fields[name],
  }));
}
export function numericEncoding(value: string) {
  if (!/^\d+$/.test(value)) return null;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 0 || n > 4294967295) return null;
  return { hex: '0x' + n.toString(16), binary: n.toString(2) };
}
export type Progress = { version: 1; last: string; seen: Record<string, number[]> };
export function readProgress(raw: string | null, lessons: Lesson[]): Progress {
  const fallback: Progress = { version: 1, last: 'http', seen: {} };
  try {
    if (!raw || raw.length > 100000) return fallback;
    const p = JSON.parse(raw);
    if (p.version !== 1 || typeof p.seen !== 'object' || !p.seen) return fallback;
    const seen: Record<string, number[]> = {};
    for (const l of lessons) {
      const v = p.seen[l.id];
      if (Array.isArray(v))
        seen[l.id] = [
          ...new Set(v.filter((n) => Number.isInteger(n) && n >= 0 && n < l.stages.length)),
        ] as number[];
    }
    return { version: 1, last: lessons.some((l) => l.id === p.last) ? p.last : 'http', seen };
  } catch {
    return fallback;
  }
}
