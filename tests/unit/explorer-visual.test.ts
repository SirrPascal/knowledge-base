import { describe, expect, it } from 'vitest';
import { lessons } from '../../src/explorer/catalog';
import {
  visuals,
  visualState,
  packetTargets,
  timeline,
  PlaybackClock,
} from '../../src/explorer/visuals';
import { scenarios, scenarioLesson, voipLab } from '../../src/explorer/scenarios';
import { byteRanges, ipv6Address, pcap } from '../../src/explorer/serialization';
const get = (id: string) => lessons.find((l) => l.id === id)!;
const read16 = (bytes: number[], at: number) => (bytes[at]! << 8) | bytes[at + 1]!;
function validChecksum(bytes: number[]) {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) sum += bytes[i]! * 256 + (bytes[i + 1] ?? 0);
  while (sum > 65535) sum = (sum % 65536) + Math.floor(sum / 65536);
  return sum === 65535;
}
describe('visual lesson contract', () => {
  it('gives every approved lesson a distinct scenario, packet states and device roles', () => {
    expect(new Set(lessons.map((l) => visuals[l.id]!.scenario)).size).toBe(53);
    for (const l of lessons) {
      const v = visuals[l.id]!;
      expect(v).toBeDefined();
      expect(v.devices).toHaveLength(l.endpoints.length);
      expect(v.states).toHaveLength(l.packets.length);
      for (const p of l.packets) expect(visualState(l, p).state).toBe(v.states[p.id - 1]);
      expect(
        v.fields.some((f) => l.packets.some((p) => f in p.fields)),
        l.id,
      ).toBe(true);
    }
  });
  it('broadcasts to LAN observers but unicasts the reply only to the requester', () => {
    const a = get('arp');
    expect(packetTargets(a, a.packets[0]!)).toEqual(['1', '2']);
    expect(packetTargets(a, a.packets[1]!)).toEqual(['0']);
    const d = get('dhcp');
    expect(d.packets.every((p) => visualState(d, p).delivery === 'broadcast')).toBe(true);
  });
  it('includes local stages exactly once in the scrubbable timeline', () => {
    const points = timeline(get('http'));
    expect(points).toHaveLength(9);
    expect(points[0]).toEqual({ stage: 0, index: -1 });
    expect(points.at(-1)).toEqual({ stage: 4, index: -1 });
    expect(points.filter((p) => p.index >= 0).map((p) => p.index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it('freezes phase while paused and changes speed without changing packet state', () => {
    const c = new PlaybackClock();
    c.running = true;
    expect(c.advance(200)).toBe(false);
    expect(c.fraction).toBe(0.25);
    c.running = false;
    c.advance(1000);
    expect(c.fraction).toBe(0.25);
    c.duration = 400;
    c.running = true;
    expect(c.advance(100)).toBe(false);
    expect(c.fraction).toBe(0.5);
    expect(c.advance(1000)).toBe(true);
    expect(c.fraction).toBe(1);
    c.reset();
    expect(c.fraction).toBe(0);
    c.advance(-50);
    expect(c.fraction).toBe(0);
  });
});
describe('deterministic troubleshooting', () => {
  it('preserves original lesson and wire bytes across every supported scenario', () => {
    const snapshot = JSON.stringify(lessons);
    for (const s of scenarios)
      for (const id of s.lessons) {
        const base = id === voipLab.id ? voipLab : get(id),
          l = scenarioLesson(base, s.id);
        expect(l).not.toBe(base);
        expect(l.packets.length).toBeGreaterThan(0);
        for (const [i, p] of l.packets.entries()) {
          expect(p.id).toBe(i + 1);
          expect(l.stages[p.stage]).toBeDefined();
          expect(p.time).toBeGreaterThanOrEqual(l.packets[i - 1]?.time ?? 0);
        }
      }
    expect(JSON.stringify(lessons)).toBe(snapshot);
    expect(scenarioLesson(get('tcp'), 'unknown')).toBe(get('tcp'));
  });
  it('retransmits the same SYN sequence at the initial teaching RTO', () => {
    const l = scenarioLesson(get('tcp'), 'syn-loss');
    expect(l.packets).toHaveLength(4);
    expect(l.packets[0]!.visual?.outcome).toBe('dropped');
    expect(l.packets[1]!.time).toBe(1);
    expect(l.packets[1]!.fields.Sequence).toBe(l.packets[0]!.fields.Sequence);
    expect(l.packets[1]!.bytes).toEqual(l.packets[0]!.bytes);
    expect(l.packets[2]!.fields.Acknowledgment).toBe('1001');
  });
  it('ends unanswered DNS and DHCP with local observations, not invented wire responses', () => {
    for (const [id, scenario] of [
      ['dns', 'dns-unreachable'],
      ['dhcp', 'dhcp-silent'],
    ]) {
      const l = scenarioLesson(get(id!), scenario!);
      expect(l.packets).toHaveLength(1);
      expect(timeline(l).at(-1)?.index).toBe(-1);
    }
  });
  it('prevents application records after failed TLS identity validation', () => {
    for (const id of ['tls', 'https']) {
      const l = scenarioLesson(get(id), 'tls-name');
      expect(l.packets).toHaveLength(3);
      expect(l.packets.at(-1)?.visual?.outcome).toBe('blocked');
      expect(l.packets.some((p) => p.info.startsWith('Encrypted request'))).toBe(false);
    }
  });
  it('models sender loss separately from receiver arrival reordering', () => {
    const loss = scenarioLesson(get('rtp'), 'rtp-loss');
    expect(loss.packets.map((p) => p.fields.Sequence)).toEqual(['100', '101', '102']);
    expect(loss.packets[1]!.visual?.outcome).toBe('dropped');
    const jitter = scenarioLesson(get('rtp'), 'rtp-jitter');
    expect(jitter.packets.map((p) => p.fields.Sequence)).toEqual(['100', '102', '101']);
    expect(jitter.packets.map((p) => p.time)).toEqual([0.01, 0.05, 0.08]);
    expect(jitter.packets[1]!.fields.Timestamp).toBe('8320');
  });
  it('acknowledges a final non-2xx SIP error without creating a dialog', () => {
    const l = scenarioLesson(get('sip'), 'sip-rejected');
    expect(l.packets.map((p) => p.fields.CSeq)).toEqual(['1 INVITE', '1 INVITE', '1 ACK']);
    expect(l.packets[1]!.fields.Status).toBe('403');
  });
  it('isolates VoIP registration, relay and return-media failures', () => {
    const media = scenarioLesson(voipLab, 'voip-one-way');
    expect(media.packets.filter((p) => p.visual?.outcome === 'blocked').map((p) => p.info)).toEqual(
      ['Return media to desk phone'],
    );
    const register = scenarioLesson(voipLab, 'voip-register');
    expect(register.packets.at(-1)?.fields.Status).toBe('403');
    expect(register.packets.some((p) => p.info === 'Call invitation')).toBe(false);
    const turn = scenarioLesson(voipLab, 'voip-turn');
    expect(turn.packets.at(-1)?.info).toBe('TURN allocation fails');
    expect(turn.packets.some((p) => p.protocol === 'SRTP')).toBe(false);
    expect(voipLab.packets.every((p) => !p.bytes)).toBe(true);
    expect(
      media.packets.find((p) => p.info === 'Return media to desk phone')!.visual?.path,
    ).toEqual(['3', '2', '0']);
    for (const packet of voipLab.packets)
      for (const id of packet.visual?.path ?? [])
        expect(voipLab.endpoints.some((e) => e.id === id)).toBe(true);
  });
});
describe('wire serialization and capture export', () => {
  const serialized = lessons.filter((l) => l.packets.every((p) => p.bytes));
  it('publishes exactly 19 complete serialized lesson examples', () => {
    expect(serialized.map((l) => l.id)).toEqual([
      'ethernet',
      'arp',
      'ipv4',
      'ipv6',
      'icmp',
      'icmpv6',
      'tcp',
      'udp',
      'http',
      'dns',
      'dhcp',
      'tftp',
      'smtp',
      'ntp',
      'syslog',
      'rtp',
      'lldp',
      'vrrp',
      'stun',
    ]);
  });
  for (const l of serialized)
    it(`${l.name}: validates lengths, independent checksums and byte highlighting bounds`, () => {
      for (const p of l.packets) {
        const b = p.bytes!;
        expect(b.every((v) => Number.isInteger(v) && v >= 0 && v <= 255)).toBe(true);
        expect(p.size).toBe(b.length);
        for (const r of byteRanges(p)) {
          expect(r.start).toBeGreaterThanOrEqual(0);
          expect(r.length).toBeGreaterThan(0);
          expect(r.start + r.length).toBeLessThanOrEqual(b.length);
        }
        const type = read16(b, 12);
        let protocol = 0,
          payload: number[] = [],
          pseudo: number[] = [];
        if (type === 0x800) {
          const header = b.slice(14, 34),
            length = read16(header, 2);
          expect(validChecksum(header)).toBe(true);
          expect(b.length).toBe(Math.max(60, 14 + length));
          protocol = header[9]!;
          payload = b.slice(34, 14 + length);
          pseudo = [
            ...header.slice(12, 20),
            0,
            protocol,
            payload.length >>> 8,
            payload.length & 255,
          ];
          const reported = p.wireLayers?.find((l) => l.name.startsWith('IPv4'))?.fields[
            'Header checksum'
          ];
          if (reported) expect(Number(reported)).toBe(read16(header, 10));
        } else if (type === 0x86dd) {
          const header = b.slice(14, 54),
            length = read16(header, 4);
          expect(b.length).toBe(54 + length);
          protocol = header[6]!;
          payload = b.slice(54);
          pseudo = [...header.slice(8, 40), 0, 0, length >>> 8, length & 255, 0, 0, 0, protocol];
        }
        if ([6, 17, 58].includes(protocol))
          expect(validChecksum([...pseudo, ...payload])).toBe(true);
        if (protocol === 1) expect(validChecksum(payload)).toBe(true);
        if (protocol === 17) expect(read16(payload, 4)).toBe(payload.length);
      }
    });
  it('correlates DHCP options, address allocation and broadcast flags with the semantics', () => {
    for (const [i, p] of get('dhcp').packets.entries()) {
      const bootp = p.bytes!.slice(42);
      expect(bootp.slice(4, 8)).toEqual([0, 0, 0, 42]);
      expect(bootp.slice(10, 12)).toEqual([128, 0]);
      expect(bootp.slice(236, 240)).toEqual([99, 130, 83, 99]);
      expect(bootp.slice(240, 243)).toEqual([53, 1, [1, 2, 3, 5][i]]);
      expect(p.bytes!.slice(0, 6)).toEqual(Array(6).fill(255));
      if (i % 2) expect(bootp.slice(16, 20).join('.')).toBe(p.fields.yiaddr);
    }
  });
  it('serializes RTP counters and 160 original PCMU silence samples', () => {
    for (const p of get('rtp').packets) {
      const b = p.bytes!;
      expect(read16(b, 44)).toBe(Number(p.fields.Sequence));
      expect(new DataView(Uint8Array.from(b).buffer).getUint32(46)).toBe(
        Number(p.fields.Timestamp),
      );
      expect(b.slice(54)).toEqual(Array(160).fill(255));
    }
  });
  it('keeps routed IP identity and bridge frames stable while updating forwarding fields', () => {
    const eth = get('ethernet');
    expect(eth.packets[0]!.bytes).toEqual(eth.packets[1]!.bytes);
    const ip = get('ipv4');
    expect(ip.packets[0]!.bytes!.slice(26, 34)).toEqual(ip.packets[1]!.bytes!.slice(26, 34));
    expect(ip.packets[0]!.bytes!.slice(18, 20)).toEqual(ip.packets[1]!.bytes!.slice(18, 20));
    expect(ip.packets[1]!.bytes![22]).toBe(63);
    expect(ip.packets[0]!.bytes!.slice(0, 12)).not.toEqual(ip.packets[1]!.bytes!.slice(0, 12));
  });
  it('exports every serialized frame with exact offsets and microsecond times; rejects conceptual messages', () => {
    for (const l of serialized) {
      const out = pcap(l.packets),
        v = new DataView(out.buffer);
      expect(v.getUint32(0, true)).toBe(0xa1b2c3d4);
      expect(v.getUint32(20, true)).toBe(1);
      let at = 24;
      for (const p of l.packets) {
        expect(v.getUint32(at + 8, true)).toBe(p.size);
        expect(v.getUint32(at + 12, true)).toBe(p.size);
        expect(v.getUint32(at, true) + v.getUint32(at + 4, true) / 1e6).toBeCloseTo(p.time, 6);
        expect(Array.from(out.slice(at + 16, at + 16 + p.size!))).toEqual(p.bytes);
        at += 16 + p.size!;
      }
      expect(at).toBe(out.length);
    }
    expect(() => pcap(get('tls').packets)).toThrow();
    expect(() => pcap([])).toThrow();
    const corrupt = structuredClone(get('arp').packets);
    corrupt[0]!.bytes![0] = 256;
    expect(() => pcap(corrupt)).toThrow();
  });
  it('rejects invalid IPv6 fixture strings', () => {
    expect(ipv6Address('2001:db8::10')).toHaveLength(16);
    for (const bad of ['bad', '2001:::1', '1:2:3:4:5:6:7:8:9', '2001:zzzz::1'])
      expect(() => ipv6Address(bad)).toThrow();
  });
});
