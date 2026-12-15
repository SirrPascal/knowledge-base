import { checksum, dns, frame, tcp } from './wire';
import type { Lesson, Packet } from './model';
const u16 = (n: number) => [(n >>> 8) & 255, n & 255];
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ip = (s: string) => s.split('.').map(Number);
const text = (s: string) => Array.from(new TextEncoder().encode(s));
const set16 = (a: number[], n: number, v: number) => a.splice(n, 2, ...u16(v));
const mac = (last: number) => [2, 0, 0, 0, 0, last];
const formatMac = (a: number[]) => a.map((n) => n.toString(16).padStart(2, '0')).join(':');
function link(p: Packet, src: number[], dst: number[]) {
  p.bytes!.splice(0, 12, ...dst, ...src);
  Object.assign(p.wireLayers![0]!.fields, { Source: formatMac(src), Destination: formatMac(dst) });
}
export function udp(
  p: Packet,
  payload: number[],
  source = '192.0.2.10',
  destination = '192.0.2.20',
  sport = 50000,
  dport = 50001,
) {
  frame(
    p,
    source,
    destination,
    17,
    [...u16(sport), ...u16(dport), ...u16(8 + payload.length), 0, 0, ...payload],
    sport,
    dport,
    'UDP',
  );
  Object.assign(p.wireLayers![2]!.fields, { Length: String(8 + payload.length) });
}
function layer(p: Packet, name: string, fields: Record<string, string>) {
  p.wireLayers!.push({ name, fields });
}
function ipv4(p: Packet, segment: number[], source: string, destination: string, protocol: number) {
  const h = [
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
    ...ip(source),
    ...ip(destination),
  ];
  set16(h, 10, checksum(h));
  p.bytes = [
    ...mac(p.to === '0' ? 0x10 : 0x20),
    ...mac(p.from === '0' ? 0x10 : 0x20),
    8,
    0,
    ...h,
    ...segment,
  ];
  while (p.bytes.length < 60) p.bytes.push(0);
  p.size = p.bytes.length;
  p.wireLayers = [
    { name: 'Ethernet II · bytes 0–13', fields: { EtherType: '0x0800' } },
    {
      name: 'IPv4 · bytes 14–33',
      fields: {
        Source: source,
        Destination: destination,
        Protocol: String(protocol),
        TTL: '64',
        'Total length': String(20 + segment.length),
      },
    },
  ];
}
export function ipv6Address(address: string) {
  const halves = address.split('::');
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const words =
    halves.length === 2
      ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
      : left;
  if (halves.length > 2 || words.length !== 8 || words.some((w) => !/^[a-f\d]{1,4}$/i.test(w)))
    throw new Error('Invalid fixture IPv6 address');
  return words.flatMap((w) => u16(Number.parseInt(w, 16)));
}
function ipv6(
  p: Packet,
  segment: number[],
  source: string,
  destination: string,
  next: number,
  hop = 64,
) {
  const h = [
    0x60,
    0,
    0,
    0,
    ...u16(segment.length),
    next,
    hop,
    ...ipv6Address(source),
    ...ipv6Address(destination),
  ];
  p.bytes = [
    ...mac(p.to === '0' ? 0x10 : 0x20),
    ...mac(p.from === '0' ? 0x10 : 0x20),
    0x86,
    0xdd,
    ...h,
    ...segment,
  ];
  p.size = p.bytes.length;
  p.wireLayers = [
    { name: 'Ethernet II · bytes 0–13', fields: { EtherType: '0x86dd' } },
    {
      name: 'IPv6 · bytes 14–53',
      fields: {
        Source: source,
        Destination: destination,
        'Next Header': String(next),
        'Hop Limit': String(hop),
        'Payload length': String(segment.length),
      },
    },
  ];
}
function dhcp(p: Packet, i: number) {
  const reply = i % 2 === 1,
    type = [1, 2, 3, 5][i]!;
  const payload = Array<number>(236).fill(0);
  payload.splice(0, 4, reply ? 2 : 1, 1, 6, 0);
  payload.splice(4, 4, ...u32(42));
  payload.splice(10, 2, 0x80, 0);
  if (reply) payload.splice(16, 4, 192, 0, 2, 100);
  payload.splice(28, 6, ...mac(0x10));
  payload.push(99, 130, 83, 99, 53, 1, type);
  if (reply || i === 2) payload.push(54, 4, 192, 0, 2, 20);
  if (i === 2) payload.push(50, 4, 192, 0, 2, 100);
  if (reply)
    payload.push(
      51,
      4,
      ...u32(3600),
      1,
      4,
      255,
      255,
      255,
      0,
      3,
      4,
      192,
      0,
      2,
      1,
      6,
      4,
      192,
      0,
      2,
      20,
    );
  if (!reply) payload.push(55, 3, 1, 3, 6);
  payload.push(255);
  while (payload.length < 300) payload.push(0);
  udp(
    p,
    payload,
    reply ? '192.0.2.20' : '0.0.0.0',
    '255.255.255.255',
    reply ? 67 : 68,
    reply ? 68 : 67,
  );
  link(p, mac(reply ? 0x20 : 0x10), Array(6).fill(255));
  p.fields.Source = reply ? '192.0.2.20' : '0.0.0.0';
  layer(p, 'BOOTP / DHCP · starts at byte 42', {
    Operation: reply ? 'BOOTREPLY' : 'BOOTREQUEST',
    xid: '42',
    'Broadcast flag': '1',
    'Client MAC': formatMac(mac(0x10)),
    'Option 53': String(type),
    'Offered address': reply ? '192.0.2.100' : '0.0.0.0',
  });
}
function ntp(p: Packet, reply: boolean) {
  const payload = Array<number>(48).fill(0);
  payload[0] = (4 << 3) | (reply ? 4 : 3);
  payload[1] = reply ? 1 : 0;
  payload[2] = 6;
  payload[3] = 236;
  const timestamp = (ms: number) => [
    ...u32(3900000000 + Math.floor(ms / 1000)),
    ...u32(Math.round(((ms % 1000) / 1000) * 2 ** 32)),
  ];
  payload.splice(40, 8, ...timestamp(reply ? 1014 : 1000));
  if (reply) {
    payload.splice(12, 4, ...text('LOCL'));
    payload.splice(16, 8, ...timestamp(500));
    payload.splice(24, 8, ...timestamp(1000));
    payload.splice(32, 8, ...timestamp(1012));
  }
  udp(
    p,
    payload,
    reply ? '192.0.2.20' : '192.0.2.10',
    reply ? '192.0.2.10' : '192.0.2.20',
    reply ? 123 : 50000,
    reply ? 50000 : 123,
  );
  layer(p, 'NTPv4 · bytes 42–89', {
    Version: '4',
    Mode: reply ? '4' : '3',
    'Time origin': 'Synthetic NTP seconds 3900000000 + milliseconds shown',
    'Local observation': 'T4 is not transmitted',
  });
}
export function attachMoreWireExamples(lessons: Lesson[]) {
  const get = (id: string) => lessons.find((l) => l.id === id)!;
  // LLDP mandatory TLVs with MAC chassis ID and interface-name port ID.
  for (const p of get('lldp').packets) {
    const src = p.fields['Chassis ID']!.split(':').map((n) => parseInt(n, 16));
    const dst = [1, 128, 194, 0, 0, 14];
    const tlv = (type: number, value: number[]) => [...u16((type << 9) | value.length), ...value];
    const bytes = [
      ...dst,
      ...src,
      0x88,
      0xcc,
      ...tlv(1, [4, ...src]),
      ...tlv(2, [5, ...text(p.fields['Port ID']!)]),
      ...tlv(3, u16(Number(p.fields['TTL seconds']))),
      ...tlv(0, []),
    ];
    p.bytes = bytes.concat(Array(Math.max(0, 60 - bytes.length)).fill(0));
    p.size = p.bytes.length;
    p.wireLayers = [
      {
        name: 'Ethernet II',
        fields: { Source: formatMac(src), Destination: formatMac(dst), EtherType: '0x88cc' },
      },
      { name: 'LLDP', fields: { ...p.fields } },
    ];
  }
  // RFC 9568 IPv4 checksum covers the VRRP message only. The active router
  // advertises using the same virtual MAC even after the handoff.
  const vrrp = get('vrrp');
  for (const p of vrrp.packets) {
    const group = Number(p.fields.VRID);
    const message = [
      0x31,
      group,
      Number(p.fields.Priority),
      1,
      ...u16(Number(p.fields['Interval cs'])),
      0,
      0,
      ...ip(p.fields['Virtual IP']!),
    ];
    set16(message, 6, checksum(message));
    ipv4(p, message, vrrp.endpoints[Number(p.from)]!.address, '224.0.0.18', 112);
    const header = p.bytes!.slice(14, 34);
    header[8] = 255;
    set16(header, 10, 0);
    set16(header, 10, checksum(header));
    p.bytes!.splice(14, 20, ...header);
    p.wireLayers![1]!.fields.TTL = '255';
    link(p, [0, 0, 94, 0, 1, group], [1, 0, 94, 0, 0, 18]);
    layer(p, 'VRRPv3', { ...p.fields });
  }
  // Binding messages as seen on the server LAN, after source translation.
  const stun = get('stun');
  for (const p of stun.packets) {
    const response = p.from === '1';
    const transaction = p.fields['Transaction ID']!.match(/../g)!.map((n) => parseInt(n, 16));
    const cookie = u32(0x2112a442);
    const address = '203.0.113.10',
      port = 62000,
      server = '198.51.100.20';
    const mapped = response
      ? [
          ...u16(0x20),
          ...u16(8),
          0,
          1,
          ...u16(port ^ 0x2112),
          ...ip(address).map((octet, i) => octet ^ cookie[i]!),
        ]
      : [];
    const message = [
      ...u16(response ? 0x101 : 1),
      ...u16(mapped.length),
      ...cookie,
      ...transaction,
      ...mapped,
    ];
    if (response) udp(p, message, server, address, 3478, port);
    else udp(p, message, address, server, port, 3478);
    const fields = { ...p.fields };
    delete fields['Local socket'];
    layer(p, 'STUN', fields);
  }
  // Synthetic plaintext relay session, sampled after EHLO (RFC 5321).
  const smtp = get('smtp');
  const nextSequence = [2001, 9001];
  for (const p of smtp.packets) {
    const sender = Number(p.from),
      peer = Number(p.to);
    const message =
      p.fields.Command ??
      (p.fields.Body
        ? 'Date: Tue, 15 Dec 2026 12:00:00 +0000\r\nFrom: sender@example.com\r\nTo: receiver@example.net\r\nSubject: Lab message\r\n\r\nHello\r\n.'
        : p.fields.Reply + (p.fields.Reply === '354' ? ' End data with <CRLF>.<CRLF>' : ' OK'));
    const bytes = text(message + '\r\n');
    tcp(
      p,
      smtp.endpoints[sender]!.address,
      smtp.endpoints[peer]!.address,
      sender ? 25 : 52344,
      peer ? 25 : 52344,
      nextSequence[sender]!,
      nextSequence[peer]!,
      24,
      bytes,
    );
    nextSequence[sender] = nextSequence[sender]! + bytes.length;
    layer(p, 'SMTP · starts at byte 54', { 'Plaintext relay payload': message });
  }
  get('dns').packets.forEach((p, i) => dns(p, i === 1));
  get('udp').packets.forEach((p) =>
    udp(
      p,
      text(p.fields.Payload!),
      p.from === '0' ? '192.0.2.10' : '192.0.2.20',
      p.to === '0' ? '192.0.2.10' : '192.0.2.20',
      Number(p.fields['Source port']),
      Number(p.fields['Destination port']),
    ),
  );
  for (const id of ['icmp', 'icmpv6'])
    get(id).packets.forEach((p, i) => {
      const v6 = id === 'icmpv6',
        src = v6 ? p.fields.Source! : i ? '192.0.2.20' : '192.0.2.10',
        dst = v6 ? p.fields.Destination! : i ? '192.0.2.10' : '192.0.2.20';
      const msg = [Number(p.fields.Type), 0, 0, 0, ...u16(42), ...u16(1), ...text('lab')];
      set16(
        msg,
        2,
        checksum(
          v6
            ? [...ipv6Address(src), ...ipv6Address(dst), ...u32(msg.length), 0, 0, 0, 58, ...msg]
            : msg,
        ),
      );
      if (v6) ipv6(p, msg, src, dst, 58);
      else ipv4(p, msg, src, dst, 1);
      layer(p, `${v6 ? 'ICMPv6' : 'ICMP'} echo · starts at byte ${v6 ? 54 : 34}`, {
        Type: p.fields.Type!,
        Identifier: '42',
        Sequence: '1',
        Payload: 'lab',
      });
    });
  get('dhcp').packets.forEach(dhcp);
  get('tftp').packets.forEach((p, i) => {
    const payload =
      i === 0
        ? [0, 1, ...text('readme.txt'), 0, ...text('octet'), 0]
        : i === 1
          ? [0, 3, 0, 1, ...text('Hello')]
          : [0, 4, 0, 1];
    udp(
      p,
      payload,
      i === 1 ? '192.0.2.20' : '192.0.2.10',
      i === 1 ? '192.0.2.10' : '192.0.2.20',
      [50000, 50001, 50000][i]!,
      [69, 50000, 50001][i]!,
    );
    layer(p, 'TFTP · starts at byte 42', {
      Opcode: p.fields.Opcode!,
      ...(i ? { Block: '1' } : { Filename: 'readme.txt', Mode: 'octet' }),
    });
  });
  get('rtp').packets.forEach((p) => {
    const payload = [
      0x80,
      0,
      ...u16(Number(p.fields.Sequence)),
      ...u32(Number(p.fields.Timestamp)),
      ...u32(42),
      ...Array(160).fill(0xff),
    ];
    udp(p, payload, '192.0.2.10', '192.0.2.20', 5004, 5004);
    layer(p, 'RTP · header bytes 42–53', {
      Version: '2',
      'Payload type': '0 (PCMU)',
      Sequence: p.fields.Sequence!,
      Timestamp: p.fields.Timestamp!,
      SSRC: '42',
      'Media payload': '160 PCMU silence samples (0xff), not a recording',
    });
  });
  get('syslog').packets.forEach((p) => {
    const payload = `<${p.fields.PRI}>1 - lab-router.example.com lab-router - LINK - ${p.fields.MSG}`;
    udp(p, text(payload), '192.0.2.10', '192.0.2.20', 50000, 514);
    layer(p, 'Syslog RFC 5424 · starts at byte 42', {
      Message: payload,
      'NILVALUE (-)': 'Unavailable timestamp, process ID and structured data',
    });
    p.explanation = p.explanation.replace(
      'Full timestamps and structured-data framing are omitted.',
      'Unavailable values use the RFC 5424 NILVALUE; this fixture uses UDP.',
    );
  });
  get('ntp').packets.forEach((p, i) => ntp(p, i === 1));
  get('ntp').packets[1]!.time = 0.02;
  for (const id of ['ethernet', 'ipv4', 'ipv6'])
    get(id).packets.forEach((p, i) => {
      const reply = i >= 2,
        src =
          id === 'ipv6'
            ? p.fields.Source!
            : id === 'ipv4'
              ? p.fields.Source!
              : reply
                ? '192.0.2.20'
                : '192.0.2.10',
        dst =
          id === 'ipv6'
            ? p.fields.Destination!
            : id === 'ipv4'
              ? p.fields.Destination!
              : reply
                ? '192.0.2.10'
                : '192.0.2.20';
      if (id === 'ipv6') {
        const segment = [
          ...u16(reply ? 50001 : 50000),
          ...u16(reply ? 50000 : 50001),
          0,
          11,
          0,
          0,
          ...text('lab'),
        ];
        set16(
          segment,
          6,
          checksum([
            ...ipv6Address(src),
            ...ipv6Address(dst),
            ...u32(segment.length),
            0,
            0,
            0,
            17,
            ...segment,
          ]) || 65535,
        );
        ipv6(p, segment, src, dst, 17, Number(p.fields['Hop Limit']));
        layer(p, 'UDP · starts at byte 54', {
          'Source port': reply ? '50001' : '50000',
          'Destination port': reply ? '50000' : '50001',
          Length: '11',
        });
      } else {
        udp(p, text('lab'), src, dst, reply ? 50001 : 50000, reply ? 50000 : 50001);
        if (id === 'ipv4') {
          const h = p.bytes!.slice(14, 34);
          h[8] = Number(p.fields.TTL);
          h[10] = h[11] = 0;
          set16(h, 10, checksum(h));
          p.bytes!.splice(14, 20, ...h);
          Object.assign(p.wireLayers![1]!.fields, {
            TTL: p.fields.TTL!,
            'Header checksum':
              '0x' + checksum(h.map((v, n) => (n === 10 || n === 11 ? 0 : v))).toString(16),
          });
        }
      }
      if (id === 'ethernet') {
        link(p, mac(reply ? 0x20 : 0x10), mac(reply ? 0x10 : 0x20));
        // A bridge forwards the same IP datagram, including its identification.
        if (i % 2 === 1) {
          p.bytes = [...get(id).packets[i - 1]!.bytes!];
          p.wireLayers = structuredClone(get(id).packets[i - 1]!.wireLayers);
          p.size = p.bytes.length;
        }
      } else {
        const sourceMAC = [0x10, 0x31, 0x20, 0x30][i]!,
          destMAC = [0x30, 0x20, 0x31, 0x10][i]!;
        link(p, mac(sourceMAC), mac(destMAC));
        if (id === 'ipv4' && i % 2 === 1) {
          p.bytes!.splice(18, 2, ...u16(i));
          const h = p.bytes!.slice(14, 34);
          h[10] = h[11] = 0;
          set16(h, 10, checksum(h));
          p.bytes!.splice(14, 20, ...h);
          p.wireLayers![1]!.fields['Header checksum'] =
            '0x' + ((h[10]! << 8) | h[11]!).toString(16);
        }
      }
    });
  for (const l of lessons.filter((l) => l.packets.every((p) => p.bytes))) {
    l.omissions =
      'Synthetic serialized Ethernet frames; no live network traffic. Capture sizes include padding, exclude FCS/preamble. IP and applicable transport checksums are generated. ' +
      (l.id === 'ipv4' || l.id === 'ipv6' || l.id === 'ethernet'
        ? 'Observations aggregate the drawn links; forwarded datagrams can appear twice. '
        : '') +
      'Times are illustrative; prerequisite discovery, most acknowledgments and teardown are omitted. These are bounded examples, not a complete protocol implementation.';
  }
}

export type ByteRange = { name: string; start: number; length: number };
export function byteRanges(p: Packet): ByteRange[] {
  if (!p.bytes) return [];
  const b = p.bytes,
    ranges: ByteRange[] = [
      { name: 'Destination MAC', start: 0, length: 6 },
      { name: 'Source MAC', start: 6, length: 6 },
      { name: 'EtherType', start: 12, length: 2 },
    ];
  const add = (name: string, start: number, length: number) => {
    if (length > 0 && start + length <= b.length) ranges.push({ name, start, length });
  };
  const type = (b[12]! << 8) | b[13]!;
  if (type === 0x88cc) {
    const names = ['End', 'Chassis ID', 'Port ID', 'TTL'];
    for (let i = 14; i + 1 < b.length;) {
      const header = (b[i]! << 8) | b[i + 1]!;
      const kind = header >>> 9,
        length = 2 + (header & 511);
      add('LLDP ' + (names[kind] ?? 'Optional') + ' TLV', i, length);
      if (!kind) break;
      i += length;
    }
    return ranges;
  }
  if (type === 0x806) {
    add('ARP opcode', 20, 2);
    add('Sender MAC', 22, 6);
    add('Sender IPv4', 28, 4);
    add('Target MAC', 32, 6);
    add('Target IPv4', 38, 4);
    return ranges;
  }
  let transport = 34,
    protocol = b[23]!,
    end = 14 + ((b[16]! << 8) | b[17]!);
  if (type === 0x800) {
    add('IPv4 total length', 16, 2);
    add('TTL', 22, 1);
    add('IP protocol', 23, 1);
    add('IPv4 checksum', 24, 2);
    add('Source IPv4', 26, 4);
    add('Destination IPv4', 30, 4);
  } else if (type === 0x86dd) {
    transport = 54;
    protocol = b[20]!;
    end = 54 + ((b[18]! << 8) | b[19]!);
    add('IPv6 payload length', 18, 2);
    add('Next Header', 20, 1);
    add('Hop Limit', 21, 1);
    add('Source IPv6', 22, 16);
    add('Destination IPv6', 38, 16);
  } else return ranges;
  if (protocol === 6 || protocol === 17) {
    add('Source port', transport, 2);
    add('Destination port', transport + 2, 2);
  }
  if (protocol === 6) {
    add('TCP sequence', transport + 4, 4);
    add('TCP acknowledgment', transport + 8, 4);
    add('TCP flags', transport + 13, 1);
    add('TCP checksum', transport + 16, 2);
    add('Application payload', transport + 20, end - transport - 20);
  }
  if (protocol === 17) {
    add('UDP length', transport + 4, 2);
    add('UDP checksum', transport + 6, 2);
    add('Application payload', transport + 8, end - transport - 8);
  }
  if (protocol === 1 || protocol === 58) {
    add('ICMP type', transport, 1);
    add('ICMP checksum', transport + 2, 2);
    add('Echo identifier', transport + 4, 2);
    add('Echo sequence', transport + 6, 2);
    add('Echo data', transport + 8, end - transport - 8);
  }
  if (protocol === 112) {
    add('VRRP ID', 35, 1);
    add('VRRP priority', 36, 1);
    add('Advertisement interval', 38, 2);
    add('VRRP checksum', 40, 2);
    add('Virtual IPv4', 42, 4);
  }
  if (p.protocol === 'STUN') {
    add('STUN message type', 42, 2);
    add('Magic cookie', 46, 4);
    add('Transaction ID', 50, 12);
    add('XOR-MAPPED-ADDRESS', 62, 12);
  }
  if (p.protocol === 'RTP') {
    add('RTP sequence', 44, 2);
    add('RTP timestamp', 46, 4);
    add('RTP SSRC', 50, 4);
  }
  if (p.protocol === 'DHCP') {
    add('DHCP xid', 46, 4);
    add('DHCP yiaddr', 58, 4);
    add('DHCP client MAC', 70, 6);
    add('DHCP magic cookie', 278, 4);
  }
  if (p.protocol === 'DNS') {
    add('DNS transaction ID', 42, 2);
    add('DNS flags', 44, 2);
  }
  return ranges;
}
/** Classic little-endian PCAP, Ethernet link type, synthetic microsecond timestamps. */
export function pcap(packets: Packet[]) {
  if (
    !packets.length ||
    packets.some(
      (p) =>
        !p.bytes ||
        p.size !== p.bytes.length ||
        p.bytes.length > 65535 ||
        p.bytes.some((b) => !Number.isInteger(b) || b < 0 || b > 255) ||
        !Number.isFinite(p.time) ||
        p.time < 0 ||
        p.time >= 2 ** 32,
    )
  )
    throw new Error('Only complete, valid serialized frames can be exported.');
  const out = new Uint8Array(24 + packets.reduce((n, p) => n + 16 + p.bytes!.length, 0)),
    view = new DataView(out.buffer);
  view.setUint32(0, 0xa1b2c3d4, true);
  view.setUint16(4, 2, true);
  view.setUint16(6, 4, true);
  view.setUint32(16, 65535, true);
  view.setUint32(20, 1, true);
  let offset = 24;
  for (const p of packets) {
    const micros = Math.round(p.time * 1e6);
    view.setUint32(offset, Math.floor(micros / 1e6), true);
    view.setUint32(offset + 4, micros % 1e6, true);
    view.setUint32(offset + 8, p.bytes!.length, true);
    view.setUint32(offset + 12, p.bytes!.length, true);
    out.set(p.bytes!, offset + 16);
    offset += 16 + p.bytes!.length;
  }
  return out;
}
