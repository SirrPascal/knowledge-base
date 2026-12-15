import { expect, it } from 'vitest';
import { lessons } from '../../src/explorer/catalog';
import { expansion } from '../../src/explorer/expansion';
import { scenarioLesson } from '../../src/explorer/scenarios';
import { inspect } from '../../src/explorer/lab/scene';
import { timeline, visualState } from '../../src/explorer/visuals';
import { byteRanges } from '../../src/explorer/serialization';
import {
  learningLinks,
  workspacePath,
  interactiveRecords,
  exchanges,
} from '../../src/lib/protocol-links';

const get = (id: string) => lessons.find((l) => l.id === id)!;
const values = (id: string, field: string) => get(id).packets.map((p) => p.fields[field]);

for (const { base, failure, related } of expansion) {
  it(
    base.name + ' has a reachable, bounded failure and a way back to the original exchange',
    () => {
      const n = failure.interruption.packet;
      const copy = structuredClone(base);
      const broken = scenarioLesson(base, failure.id);
      expect(broken.packets).toHaveLength(n);
      expect(broken.packets.slice(0, -1)).toEqual(base.packets.slice(0, n - 1));
      const last = broken.packets.at(-1)!;
      expect(last.explanation).toBe(failure.diagnostic);
      expect(visualState(broken, last).state).toBe(failure.title);
      expect(last.fields).toMatchObject(failure.interruption.changes ?? {});
      expect(timeline(broken).at(-1)).toEqual({ stage: n, index: -1 });
      expect(scenarioLesson(base, '')).toEqual(copy);
      expect(exchanges.some((l) => l.id === related)).toBe(true);
      const paths = learningLinks(base.id, new Map()).map((link) => link.path);
      for (const path of [workspacePath(related), workspacePath(base.id, failure.id)]) {
        expect(paths).toContain(path);
        expect(interactiveRecords.some((r) => r.path === path)).toBe(true);
      }
    },
  );
}
it('matches circuit IDs, BFD discriminators and timer arithmetic', () => {
  const [a, b, c] = get('isis').packets.map((p) => p.fields);
  expect(b!['Neighbor circuit']).toBe(a!['Local circuit']);
  expect(c!['Neighbor circuit']).toBe(b!['Local circuit']);
  const [first, init, up, steady, refresh] = get('bfd').packets;
  expect(init!.fields['Your discriminator']).toBe(first!.fields['My discriminator']);
  expect(up!.fields['Your discriminator']).toBe(init!.fields['My discriminator']);
  const window =
    (Number(steady!.fields['Detect Mult']) *
      Math.max(Number(up!.fields['Required RX µs']), Number(steady!.fields['Desired TX µs']))) /
    1e6;
  expect(steady!.time + window).toBeCloseTo(2.3);
  expect(refresh!.time + window).toBeCloseTo(2.39);
  const [, withdraw, active] = get('vrrp').packets;
  expect(withdraw!.fields.Priority).toBe('0');
  expect(active!.time - withdraw!.time).toBe(
    (((256 - Number(active!.fields.Priority)) / 256) * Number(active!.fields['Interval cs'])) / 100,
  );
  expect(values('lacp', 'Actor key')).toEqual(['10', '10', '20', '10', '20']);
});
it('decodes the mandatory LLDP TLVs and updates only the receiving neighbor table', () => {
  const l = get('lldp');
  for (const p of l.packets) {
    const b = p.bytes!;
    expect(b).toHaveLength(60);
    expect(b.slice(0, 6)).toEqual([1, 128, 194, 0, 0, 14]);
    expect(b.slice(12, 17)).toEqual([136, 204, 2, 7, 4]);
    expect(b.slice(17, 23)).toEqual(b.slice(6, 12));
    expect(b.slice(23, 26)).toEqual([4, 8, 5]);
    expect(String.fromCharCode(...b.slice(26, 33))).toBe(p.fields['Port ID']);
    expect(b.slice(33, 39)).toEqual([6, 2, 0, 120, 0, 0]);
    expect(byteRanges(p).at(-2)).toEqual({ name: 'LLDP TTL TLV', start: 33, length: 4 });
  }
  const key = 'Neighbor on Gi1/0/8';
  expect(inspect(l, 0, 0, '1')[key]).toContain('120 s');
  expect(inspect(l, 2, 2, '1')[key]).toContain('150 s');
  const broken = scenarioLesson(l, 'lldp-expiry');
  expect(inspect(broken, 2, 2, '1')[key]).toContain('120 s');
  expect(inspect(broken, 3, -1, '1')[key]).toBe('Expired');
  expect(inspect(broken, 3, -1, '0')['Neighbor on Gi1/0/1']).toContain('Gi1/0/8');
});
it('connects EVPN advertisements to inner VXLAN addresses and preserves separate ESP sequences', () => {
  const [a, b, withdraw] = get('bgp-evpn').packets.map((p) => p.fields);
  const forward = get('vxlan').packets[0]!.fields;
  expect(forward['Inner source']).toBe(a!.MAC);
  expect(forward['Inner destination']).toBe(b!.MAC);
  expect(forward['Outer IP']).toBe(a!['Next hop'] + ' → ' + b!['Next hop']);
  expect(forward.VNI).toBe(a!.VNI);
  expect(withdraw!.MAC).toBe(a!.MAC);
  expect(values('esp', 'SPI')).toEqual(['0x00001001', '0x00002002', '0x00001001']);
  expect(values('esp', 'Sequence')).toEqual(['41', '7', '42']);
  expect(get('esp').packets.every((p) => !p.bytes)).toBe(true);
});
it('matches SDP directions, STUN transactions and ICE nomination', () => {
  expect(values('sdp', 'Direction')).toEqual(['sendrecv', 'sendrecv', 'sendonly', 'recvonly']);
  const [first, reply, second, next] = values('stun', 'Transaction ID');
  expect(first).toMatch(/^[\da-f]{24}$/);
  expect(reply).toBe(first);
  expect(second).not.toBe(first);
  expect(next).toBe(second);
  expect(values('ice', 'Check')).toEqual(['1', '1', '2', '2', '3', '3']);
  expect(values('ice', 'USE-CANDIDATE').indexOf('Present')).toBe(4);
});
it('separates QUIC number spaces, correlates NETCONF replies and measures telemetry deltas', () => {
  const packets = get('quic').packets;
  expect(new Set(packets.map((p) => [p.from, p.fields.Space, p.fields.PN].join('/'))).size).toBe(
    packets.length,
  );
  expect(values('quic', 'Stream').slice(-2)).toEqual(['0', '4']);
  expect(values('netconf', 'RPC ID').slice(2)).toEqual(['101', '101', '102', '102']);
  expect(values('netconf', 'Operation').slice(-2)).toEqual(['commit', 'rpc-reply']);
  const [, start, sync, end] = get('gnmi').packets;
  expect(sync!.fields.sync_response).toBe('true');
  expect(
    ((Number(end!.fields.Value) - Number(start!.fields.Value)) * 8) / (end!.time - start!.time),
  ).toBe(4000);
});

it('keeps VRRP advertisements on the virtual MAC with a valid IPv4-family VRRP checksum', () => {
  for (const p of get('vrrp').packets) {
    const b = p.bytes!;
    expect(b.slice(0, 12)).toEqual([1, 0, 94, 0, 0, 18, 0, 0, 94, 0, 1, 7]);
    expect(b.slice(22, 24)).toEqual([255, 112]);
    expect(b.slice(34, 40)).toEqual([49, 7, Number(p.fields.Priority), 1, 0, 100]);
    expect(b.slice(42, 46).join('.')).toBe(p.fields['Virtual IP']);
    let sum = 0;
    for (let i = 34; i < 46; i += 2) sum += 256 * b[i]! + b[i + 1]!;
    expect((sum & 65535) + (sum >>> 16)).toBe(65535);
  }
});
it('independently decodes STUN transaction IDs and IPv4 XOR-MAPPED-ADDRESS', () => {
  for (const p of get('stun').packets) {
    const b = p.bytes!,
      response = p.from === '1';
    const view = new DataView(Uint8Array.from(b).buffer);
    expect(view.getUint16(42)).toBe(response ? 257 : 1);
    expect(view.getUint16(44)).toBe(b.length - 62);
    expect(view.getUint32(46)).toBe(0x2112a442);
    expect(Buffer.from(b.slice(50, 62)).toString('hex')).toBe(p.fields['Transaction ID']);
    if (!response) continue;
    const port = view.getUint16(68) ^ 0x2112;
    const address = b
      .slice(70, 74)
      .map((octet, i) => octet ^ b[46 + i]!)
      .join('.');
    expect(address + ':' + port).toBe(p.fields['Mapped address']);
    expect(b.slice(30, 34).join('.')).toBe(address);
    expect(view.getUint16(36)).toBe(port);
  }
});
