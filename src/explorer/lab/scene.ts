import type { Lesson, Packet } from '../model';
import { packetTargets, visuals } from '../visuals';
import type { Role } from './models';
export type Point = [number, number];
export type Device = { id: string; name: string; address: string; role: Role; point: Point };
export function topology(l: Lesson) {
  const switched = ['http', 'dhcp', 'arp', 'voip-lab'].includes(l.id);
  const points: Point[] =
    l.id === 'voip-lab'
      ? [
          [85, 150],
          [250, 78],
          [410, 240],
          [555, 110],
          [655, 285],
          [660, 65],
          [90, 325],
          [240, 220],
        ]
      : l.endpoints.length === 2
        ? [
            [170, 230],
            [590, 160],
          ]
        : [
            [110, 220],
            [365, 106],
            [640, 220],
          ];
  const devices: Device[] = l.endpoints.map((e, i) => ({
    ...e,
    role: /web server/i.test(e.name)
      ? 'web'
      : /mail.*server/i.test(e.name)
        ? 'mail'
        : visuals[l.id]!.devices[i]!,
    point: points[i]!,
  }));
  if (switched)
    devices.push({
      id: 'lan',
      name: 'Access switch',
      address: 'Layer 2',
      role: 'switch',
      point: l.id === 'voip-lab' ? points[7]! : [365, 257],
    });
  const path = (p: Packet, to = p.to) => {
    const ids = to === p.to ? [...(p.visual?.path ?? [p.from, to])] : [p.from, to];
    if (!switched) return ids;
    if (l.id !== 'voip-lab') return [p.from, 'lan', to];
    const office = ['0', '1', '2', '6'];
    return ids.flatMap((id, i) =>
      i && office.includes(id) && office.includes(ids[i - 1]!) ? ['lan', id] : [id],
    );
  };
  const links = new Map<string, [string, string]>();
  for (const p of l.packets)
    for (const to of packetTargets(l, p)) {
      const ids = path(p, to);
      for (let i = 1; i < ids.length; i++)
        links.set([ids[i - 1]!, ids[i]!].sort().join('/'), [ids[i - 1]!, ids[i]!]);
    }
  return { devices, path, links: [...links.values()], switched };
}
export function inspect(l: Lesson, stage: number, index: number, id: string) {
  const scene = topology(l),
    dev = scene.devices.find((d) => d.id === id)!;
  const history = l.packets.filter((p, i) => p.stage < stage || (p.stage === stage && i <= index));
  const reaches = (p: Packet) =>
    packetTargets(l, p).some((target) => {
      const ids = scene.path(p, target);
      const stop =
        p.visual?.stopAt ?? (p.visual?.outcome && p.visual.outcome !== 'delivered' ? 0.56 : 1);
      return ids.slice(0, 1 + Math.floor(stop * (ids.length - 1))).includes(id);
    });
  const events = history.filter(reaches),
    last = events.at(-1);
  const rows: Record<string, string> = {
    'Interface / role': dev.address,
    'Observed events': String(events.length),
    'Latest observation': last?.info ?? 'Waiting for the first exchange',
  };
  if (dev.id === 'lan') {
    const table = new Map<string, string>();
    for (const p of events) {
      const mac = p.bytes
        ?.slice(6, 12)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(':');
      if (mac) table.set(mac, l.endpoints[Number(p.from)]!.name);
    }
    rows['Source MACs learned'] =
      Array.from(table, ([m, name]) => m + ' → ' + name).join(' · ') || 'No source MAC observed';
  } else if ((l.id === 'http' || l.id === 'dns') && id === '0') {
    rows['Client DNS cache'] = history.some(
      (p) => p.protocol === 'DNS' && p.to === id && p.visual?.outcome !== 'dropped',
    )
      ? 'www.example.com → 192.0.2.30'
      : 'Empty';
  }
  if (l.id === 'http' && (id === '2' || id === '0')) {
    const tcp = events.filter((p) => p.protocol === 'TCP').length;
    rows['TCP state'] =
      tcp === 0
        ? id === '2'
          ? 'LISTEN'
          : 'CLOSED'
        : tcp === 1
          ? id === '0'
            ? 'SYN-SENT'
            : 'SYN-RECEIVED'
          : tcp === 2
            ? id === '0'
              ? 'ESTABLISHED'
              : 'SYN-RECEIVED'
            : 'ESTABLISHED';
    rows['HTTP exchange'] =
      events
        .filter((p) => p.protocol === 'HTTP')
        .map((p) => p.info)
        .join(' → ') || 'Awaiting request';
  }
  if (dev.role === 'dns') {
    const answer = events.find((p) => p.fields.RDATA || p.fields.Address);
    rows['Queries observed'] = String(
      events.filter((p) => p.to === id && p.protocol === 'DNS').length,
    );
    if (answer) rows['Observed answer'] = String(answer.fields.RDATA ?? answer.fields.Address);
  }
  if (l.id === 'dhcp' && (id === '0' || id === '1')) {
    const allocation = events.find((p) => p.fields['Message type'] === 'DHCPACK');
    rows['Lease'] = allocation
      ? allocation.fields.yiaddr + ' · ' + allocation.fields['Lease seconds'] + ' seconds'
      : 'No acknowledged lease';
  }
  if (l.id === 'lldp') {
    const peer = events.filter((p) => p.to === id).at(-1);
    const expired = stage > l.packets.at(-1)!.stage && id === '1';
    rows['Neighbor on ' + dev.address] = !peer
      ? 'None learned'
      : expired
        ? 'Expired'
        : peer.fields['Chassis ID'] +
          ' · ' +
          peer.fields['Port ID'] +
          ' · expires at ' +
          (peer.time + Number(peer.fields['TTL seconds'])) +
          ' s';
  }
  if (l.id === 'voip-lab') {
    if (id === '0')
      rows['Registration'] = events.some((p) => p.info === 'Desk phone registered')
        ? 'Registered'
        : events.some((p) => p.info.includes('403'))
          ? 'Rejected'
          : 'Awaiting registration';
    const nat = events.find((p) => p.fields['Source after NAT']);
    if (id === '2' && nat)
      rows['Media NAT mapping'] =
        nat.fields['Source before NAT'] + ' → ' + nat.fields['Source after NAT'];
    if (id === '2' && last?.visual?.outcome === 'blocked')
      rows['Media policy'] = 'Deny negotiated return flow';
  }
  if (l.id === 'ipv4' && id === '1' && last?.visual?.outcome === 'blocked')
    rows['Forwarding decision'] = last.visual.state!;
  if (last) for (const [k, v] of Object.entries(last.fields)) rows[k] = v;
  return rows;
}
