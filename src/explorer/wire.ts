import type { Lesson, Packet } from './model';
export type WireLayer = { name: string; fields: Record<string, string> };
const ip = (s: string) => s.split('.').map(Number);
const mac = (last: number) => [2, 0, 0, 0, 0, Number.parseInt(String(last), 16)];
const u16 = (n: number) => [(n >>> 8) & 255, n & 255];
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
export function checksum(bytes: number[]): number {
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 2) sum += (bytes[i]! << 8) + (bytes[i + 1] ?? 0);
  while (sum >>> 16) sum = (sum & 65535) + (sum >>> 16);
  return ~sum & 65535;
}
const set16 = (bytes: number[], offset: number, value: number) =>
  bytes.splice(offset, 2, ...u16(value));
const hex = (n: number) => '0x' + n.toString(16).padStart(4, '0');
export function frame(
  p: Packet,
  source: string,
  destination: string,
  protocol: number,
  segment: number[],
  sourcePort: number,
  destinationPort: number,
  transport: string,
) {
  const src = ip(source),
    dst = ip(destination),
    pseudo = [...src, ...dst, 0, protocol, ...u16(segment.length)];
  set16(
    segment,
    protocol === 6 ? 16 : 6,
    checksum([...pseudo, ...segment]) || (protocol === 17 ? 65535 : 0),
  );
  const header = [
    0x45,
    0,
    ...u16(20 + segment.length),
    ...u16(p.id),
    0x40,
    0,
    64,
    protocol,
    0,
    0,
    ...src,
    ...dst,
  ];
  set16(header, 10, checksum(header));
  const ethernet = [
    ...(destination === '255.255.255.255' ? Array(6).fill(255) : mac(dst[3]!)),
    ...mac(src[3]!),
    8,
    0,
  ];
  const bytes = [...ethernet, ...header, ...segment];
  while (bytes.length < 60) bytes.push(0);
  const formatMac = (n: number) =>
    mac(n)
      .map((v) => v.toString(16).padStart(2, '0'))
      .join(':');
  p.bytes = bytes;
  p.size = bytes.length;
  p.wireLayers = [
    {
      name: 'Ethernet II · bytes 0–13',
      fields: { Source: formatMac(src[3]!), Destination: formatMac(dst[3]!), EtherType: '0x0800' },
    },
    {
      name: 'IPv4 · bytes 14–33',
      fields: {
        Source: source,
        Destination: destination,
        Version: '4',
        'Header bytes': '20',
        'Total length': String(20 + segment.length),
        TTL: '64',
        Protocol: String(protocol),
        'Header checksum': hex((header[10]! << 8) + header[11]!),
      },
    },
    {
      name: transport + ' · starts at byte 34',
      fields: {
        'Source port': String(sourcePort),
        'Destination port': String(destinationPort),
        Checksum: hex((segment[protocol === 6 ? 16 : 6]! << 8) + segment[protocol === 6 ? 17 : 7]!),
      },
    },
  ];
}
export function tcp(
  p: Packet,
  source: string,
  dest: string,
  sport: number,
  dport: number,
  seq: number,
  ack: number,
  flags: number,
  payload: number[] = [],
) {
  const segment = [
    ...u16(sport),
    ...u16(dport),
    ...u32(seq),
    ...u32(ack),
    0x50,
    flags,
    ...u16(64240),
    0,
    0,
    0,
    0,
    ...payload,
  ];
  frame(p, source, dest, 6, segment, sport, dport, 'TCP');
  Object.assign(p.wireLayers![2]!.fields, {
    Sequence: String(seq),
    Acknowledgment: String(ack),
    Flags: hex(flags),
    'Header bytes': '20',
    'Payload bytes': String(payload.length),
  });
}
export function dns(p: Packet, reply: boolean) {
  const qname = [3, 119, 119, 119, 7, 101, 120, 97, 109, 112, 108, 101, 3, 99, 111, 109, 0];
  const question = [...qname, 0, 1, 0, 1];
  const payload = [
    0,
    42,
    ...u16(reply ? 0x8180 : 0x0100),
    0,
    1,
    0,
    reply ? 1 : 0,
    0,
    0,
    0,
    0,
    ...question,
    ...(reply ? [0xc0, 0x0c, 0, 1, 0, 1, ...u32(300), 0, 4, ...ip('192.0.2.30')] : []),
  ];
  const sport = reply ? 53 : 53000,
    dport = reply ? 53000 : 53;
  const udp = [...u16(sport), ...u16(dport), ...u16(8 + payload.length), 0, 0, ...payload];
  frame(
    p,
    reply ? '192.0.2.20' : '192.0.2.10',
    reply ? '192.0.2.10' : '192.0.2.20',
    17,
    udp,
    sport,
    dport,
    'UDP',
  );
  p.wireLayers!.push({
    name: 'DNS · starts at byte 42',
    fields: {
      'Transaction ID': '42',
      'Question name': 'www.example.com',
      Type: 'A',
      QR: reply ? '1' : '0',
    },
  });
}
function arp(p: Packet, reply: boolean) {
  const sender = reply ? 20 : 10,
    target = reply ? 10 : 20;
  const dst = reply ? mac(10) : [255, 255, 255, 255, 255, 255];
  const bytes = [
    ...dst,
    ...mac(sender),
    8,
    6,
    0,
    1,
    8,
    0,
    6,
    4,
    0,
    reply ? 2 : 1,
    ...mac(sender),
    192,
    0,
    2,
    sender,
    ...(reply ? mac(target) : [0, 0, 0, 0, 0, 0]),
    192,
    0,
    2,
    target,
  ];
  while (bytes.length < 60) bytes.push(0);
  p.bytes = bytes;
  p.size = bytes.length;
  p.wireLayers = [
    {
      name: 'Ethernet II · bytes 0–13',
      fields: {
        EtherType: '0x0806',
        Destination: dst.map((v) => v.toString(16).padStart(2, '0')).join(':'),
      },
    },
    {
      name: 'ARP · bytes 14–41',
      fields: {
        'Hardware type': '1 (Ethernet)',
        'Protocol type': '0x0800 (IPv4)',
        'Hardware length': '6',
        'Protocol length': '4',
        Opcode: reply ? '2' : '1',
      },
    },
  ];
}
export function attachWireExamples(lessons: Lesson[]) {
  const http = lessons.find((l) => l.id === 'http')!,
    standalone = lessons.find((l) => l.id === 'tcp')!;
  const request = Array.from(
    new TextEncoder().encode('GET / HTTP/1.1\r\nHost: www.example.com\r\n\r\n'),
  );
  const response = Array.from(
    new TextEncoder().encode(
      'HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 5\r\n\r\nHello',
    ),
  );
  dns(http.packets[0]!, false);
  dns(http.packets[1]!, true);
  for (const [list, offset, server] of [
    [http.packets, 2, '192.0.2.30'],
    [standalone.packets, 0, '192.0.2.20'],
  ] as const) {
    tcp(list[offset]!, '192.0.2.10', server, 52344, 80, 1000, 0, 2);
    tcp(list[offset + 1]!, server, '192.0.2.10', 80, 52344, 7000, 1001, 18);
    tcp(list[offset + 2]!, '192.0.2.10', server, 52344, 80, 1001, 7001, 16);
  }
  tcp(http.packets[5]!, '192.0.2.10', '192.0.2.30', 52344, 80, 1001, 7001, 24, request);
  tcp(
    http.packets[6]!,
    '192.0.2.30',
    '192.0.2.10',
    80,
    52344,
    7001,
    1001 + request.length,
    24,
    response,
  );
  const a = lessons.find((l) => l.id === 'arp')!;
  arp(a.packets[0]!, false);
  arp(a.packets[1]!, true);
  for (const l of [http, standalone, a])
    l.omissions =
      'Synthetic serialized Ethernet frames on one illustrative local link. Capture lengths include Ethernet padding but exclude FCS, preamble and inter-frame gap. IPv4 and transport checksums are generated; TCP options, most data ACKs, retries and teardown are omitted. No live traffic or actual cryptography is performed. Times are illustrative.';
}
