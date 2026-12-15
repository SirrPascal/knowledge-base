import { checksum } from '../../src/explorer/wire';
import { describe, it, expect } from 'vitest';
import { lessons } from '../../src/explorer/catalog';
import {
  comparePackets,
  numericEncoding,
  readProgress,
  selectPacket,
  stagePacket,
} from '../../src/explorer/model';
describe('approved protocol workspace', () => {
  it('contains exactly the approved release inventory, with unique identifiers', () => {
    expect(lessons).toHaveLength(53);
    expect(new Set(lessons.map((l) => l.id)).size).toBe(53);
    expect(
      ['Core', 'Application', 'Security'].map(
        (c) => lessons.filter((l) => l.category === c).length,
      ),
    ).toEqual([19, 24, 10]);
    expect(lessons.map((l) => l.name)).toEqual([
      'Ethernet',
      'ARP',
      'IPv4',
      'IPv6',
      'ICMP',
      'ICMPv6',
      'TCP',
      'UDP',
      'STP',
      'OSPF',
      'BGP',
      'HTTP',
      'HTTPS',
      'WebSocket',
      'WebRTC',
      'SIP',
      'RTSP',
      'DNS',
      'DHCP',
      'FTP',
      'TFTP',
      'SMTP',
      'POP3',
      'IMAP',
      'NTP',
      'SNMP',
      'Syslog',
      'MQTT',
      'SMB',
      'RTP',
      'TLS',
      'SSH',
      'IPsec',
      'IKEv2',
      'RADIUS',
      'TACACS+',
      'Kerberos',
      '802.1X',
      'WireGuard',
      'IS-IS',
      'BFD',
      'LACP',
      'LLDP',
      'VRRP',
      'VXLAN',
      'BGP EVPN',
      'QUIC',
      'SDP',
      'STUN',
      'ICE',
      'NETCONF',
      'gNMI',
      'IPsec ESP',
    ]);
  });
  for (const l of lessons)
    it(`${l.name}: stages, topology and packet selections agree`, () => {
      expect(l.stages.length).toBeGreaterThanOrEqual(2);
      expect(l.packets.length).toBeGreaterThanOrEqual(2);
      expect(l.reference).toMatch(/^https:\/\//);
      for (const [i, p] of l.packets.entries()) {
        expect(l.endpoints.some((e) => e.id === p.from)).toBe(true);
        expect(l.endpoints.some((e) => e.id === p.to)).toBe(true);
        expect(l.stages[p.stage]).toBeDefined();
        expect(Object.keys(p.fields).length).toBeGreaterThan(0);
        expect(Object.keys(p.fields).every(Boolean)).toBe(true);
        expect(p.time).toBeGreaterThanOrEqual(l.packets[i - 1]?.time ?? 0);
        expect(p.id).toBe(i + 1);
        if (p.bytes) expect(p.size).toBe(p.bytes.length);
        else expect(p.size).toBeNull();
        expect(selectPacket(l, i)).toEqual({ index: i, stage: p.stage });
      }
      expect(selectPacket(l, -100).index).toBe(0);
      expect(selectPacket(l, 1000).index).toBe(l.packets.length - 1);
    });
  it('keeps HTTP local stages off the packet trace and matches SYN sequence spaces', () => {
    const h = lessons.find((l) => l.id === 'http')!;
    expect(stagePacket(h, 0)).toBe(-1);
    expect(stagePacket(h, 4)).toBe(-1);
    expect(h.packets.map((p) => p.protocol)).toEqual([
      'DNS',
      'DNS',
      'TCP',
      'TCP',
      'TCP',
      'HTTP',
      'HTTP',
    ]);
    expect(h.packets[3]!.fields.Acknowledgment).toBe(
      String(Number(h.packets[2]!.fields.Sequence) + 1),
    );
    expect(h.packets[4]!.fields.Acknowledgment).toBe(
      String(Number(h.packets[3]!.fields.Sequence) + 1),
    );
    expect(h.packets[6]!.fields['Content-Length']).toBe(
      String(new TextEncoder().encode(h.packets[6]!.fields.Body!).length),
    );
  });
  it('preserves UDP lengths, TFTP ports and DHCP transaction correlation', () => {
    const udp = lessons.find((l) => l.id === 'udp')!;
    for (const p of udp.packets)
      expect(Number(p.fields['UDP length'])).toBe(
        8 + new TextEncoder().encode(p.fields.Payload!).length,
      );
    const t = lessons.find((l) => l.id === 'tftp')!;
    expect(t.packets.map((p) => p.fields.UDP)).toEqual([
      '50000 → 69',
      '50001 → 50000',
      '50000 → 50001',
    ]);
    expect(
      new Set(lessons.find((l) => l.id === 'dhcp')!.packets.map((p) => p.fields.xid)).size,
    ).toBe(1);
  });
  it('compares differing fields without inventing packet bytes', () => {
    const tcp = lessons.find((l) => l.id === 'tcp')!;
    expect(
      comparePackets(tcp.packets[0]!, tcp.packets[1]!).find((f) => f.name === 'Flags')?.changed,
    ).toBe(true);
    expect(numericEncoding('1000')).toEqual({ hex: '0x3e8', binary: '1111101000' });
    for (const v of ['-1', 'text', '4294967296', '1.5']) expect(numericEncoding(v)).toBeNull();
  });
  it('bounds persisted progress and rejects corrupt or unknown versions', () => {
    expect(readProgress('{bad', lessons).seen).toEqual({});
    expect(readProgress(JSON.stringify({ version: 2, seen: { tcp: [0] } }), lessons).seen).toEqual(
      {},
    );
    const p = readProgress(
      JSON.stringify({
        version: 1,
        last: 'unknown',
        seen: { tcp: [0, 0, -1, 999, '1'], unknown: [1] },
      }),
      lessons,
    );
    expect(p.last).toBe('http');
    expect(p.seen).toEqual({ tcp: [0] });
  });
});

it('serialized HTTP example has correct IP and transport checksums, lengths and payload acknowledgment', () => {
  const h = lessons.find((l) => l.id === 'http')!;
  for (const p of h.packets) {
    const bytes = p.bytes!;
    expect(bytes.every((b) => Number.isInteger(b) && b >= 0 && b <= 255)).toBe(true);
    const hdr = bytes.slice(14, 34);
    expect(checksum(hdr)).toBe(0);
    const total = (hdr[2]! << 8) + hdr[3]!;
    const segment = bytes.slice(34, 14 + total);
    const pseudo = [...hdr.slice(12, 20), 0, hdr[9]!, segment.length >>> 8, segment.length & 255];
    expect(checksum([...pseudo, ...segment])).toBe(0);
    expect(bytes.length).toBe(Math.max(60, 14 + total));
  }
  expect(h.packets.slice(0, 2).map((p) => p.size)).toEqual([75, 91]);
  const request = h.packets[5]!.bytes!.slice(54);
  expect(new TextDecoder().decode(Uint8Array.from(request))).toBe(
    'GET / HTTP/1.1\r\nHost: www.example.com\r\n\r\n',
  );
  expect(h.packets[6]!.wireLayers![2]!.fields.Acknowledgment).toBe(String(1001 + request.length));
});

it('ARP serialization agrees with semantic MACs, addresses and broadcast destination', () => {
  const a = lessons.find((l) => l.id === 'arp')!;
  expect(a.packets[0]!.bytes!.slice(0, 6)).toEqual([255, 255, 255, 255, 255, 255]);
  const reply = a.packets[1]!;
  expect(
    reply
      .bytes!.slice(22, 28)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join(':'),
  ).toBe(reply.fields['Sender MAC']);
  expect(reply.bytes!.slice(28, 32).join('.')).toBe(reply.fields['Sender IPv4']);
  expect(reply.size).toBe(60);
});
