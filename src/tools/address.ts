export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}
export function integer(value: string, min = 0, max = Number.MAX_SAFE_INTEGER) {
  ensure(
    /^(0|[1-9]\d*)$/.test(value) && Number(value) >= min && Number(value) <= max,
    'Enter a whole number from ' + min + ' to ' + max,
  );
  return Number(value);
}
export function ipv4(s: string) {
  const bytes = s.split('.');
  ensure(bytes.length === 4, 'Enter four decimal IPv4 octets');
  return bytes.reduce((n, b) => n * 256 + integer(b, 0, 255), 0);
}
export const dot = (n: number) => [24, 16, 8, 0].map((i) => (n >>> i) & 255).join('.');
export function prefix(s: string) {
  if (!s.includes('.')) return integer(s, 0, 32);
  const bits = ipv4(s).toString(2).padStart(32, '0');
  ensure(/^1*0*$/.test(bits), 'Subnet masks must be contiguous');
  return bits.replace(/0/g, '').length;
}
export function network(value: string) {
  const [ip, p, ...extra] = value.split('/');
  ensure(ip && p && !extra.length, 'Use address/prefix or address/mask');
  const address = ipv4(ip),
    length = prefix(p),
    size = 2 ** (32 - length),
    start = Math.floor(address / size) * size,
    end = start + size - 1;
  const first = start + Number(length < 31),
    last = end - Number(length < 31);
  return {
    address,
    start,
    end,
    length,
    size,
    first,
    last,
    cidr: dot(start) + '/' + length,
    mask: dot(2 ** 32 - size),
    wildcard: dot(size - 1),
  };
}
export function inspect4(value: string) {
  const n = network(value);
  return {
    Network: n.cidr,
    Mask: n.mask,
    Wildcard: n.wildcard,
    Broadcast: n.length >= 31 ? 'None' : dot(n.end),
    'Host range': dot(n.first) + ' – ' + dot(n.last),
    'Total addresses': n.size,
    'Host count': n.last - n.first + 1,
    'Prefix bits': n.length,
    'Host bits': 32 - n.length,
    'Binary address': n.address.toString(2).padStart(32, '0').match(/.{8}/g)!.join('.'),
    Convention:
      n.length === 31
        ? 'Point-to-point endpoints'
        : n.length === 32
          ? 'Single host'
          : 'Conventional subnet arithmetic',
  };
}
export function ipv6(s: string) {
  if (s.includes('.')) {
    const i = s.lastIndexOf(':');
    ensure(i >= 0, 'IPv6 requires colon-separated groups');
    const v = ipv4(s.slice(i + 1));
    s = s.slice(0, i + 1) + (v >>> 16).toString(16) + ':' + (v & 65535).toString(16);
  }
  const parts = s.split('::');
  const groups = (p = '') => (p ? p.split(':') : []);
  const l = groups(parts[0]),
    r = groups(parts[1]),
    missing = 8 - l.length - r.length;
  ensure(
    parts.length === 1 ? missing === 0 : parts.length === 2 && missing > 0,
    'Use eight groups or one :: compression',
  );
  const all = [...l, ...Array<string>(missing).fill('0'), ...r];
  ensure(
    all.every((g) => /^[0-9a-f]{1,4}$/i.test(g)),
    'Invalid IPv6 group',
  );
  return BigInt('0x' + all.map((g) => g.padStart(4, '0')).join(''));
}
export function hex6(value: bigint, full = false) {
  const groups = value.toString(16).padStart(32, '0').match(/.{4}/g)!;
  if (full) return groups.join(':');
  const parts = groups.map((g) => parseInt(g, 16).toString(16));
  let best = -1,
    size = 1;
  for (let i = 0; i < 8; i++) {
    let j = i;
    while (parts[j] === '0') j++;
    if (j - i > size) {
      best = i;
      size = j - i;
    }
  }
  return best < 0
    ? parts.join(':')
    : parts.slice(0, best).join(':') + '::' + parts.slice(best + size).join(':');
}
export function inspect6(s: string, sub: string, other: string) {
  const [ip, p, ...extra] = s.split('/');
  ensure(ip && p && !extra.length, 'Use IPv6 address/prefix');
  const addr = ipv6(ip),
    length = integer(p, 0, 128),
    child = sub ? integer(sub, length, 128) : length;
  const size = 1n << BigInt(128 - length),
    start = (addr / size) * size,
    end = start + size - 1n,
    step = 1n << BigInt(128 - child);
  const compare = other ? ipv6(other) : addr;
  return {
    Canonical: hex6(addr),
    Expanded: hex6(addr, true),
    Network: hex6(start) + '/' + length,
    Last: hex6(end),
    Addresses: String(size),
    Membership: compare >= start && compare <= end ? 'Inside' : 'Outside',
    'Child networks': String(size / step),
    'First child': hex6(start) + '/' + child,
    'Last child': hex6(end - step + 1n) + '/' + child,
  };
}
export function plan(parent: string, requests: string) {
  const block = network(parent);
  let cursor = block.start;
  const wants = requests
    .split('\n')
    .filter((x) => x.trim())
    .map((s, i) => {
      const parts = s.trim().split(/\s+/);
      const hosts = parts.pop()!,
        name = parts.join(' ') || 'LAN ' + (i + 1);
      ensure(/^[\w][\w .-]{0,39}$/.test(name), 'Choose short alphanumeric subnet names');
      const size =
        hosts === 'p2p' ? 2 : 2 ** Math.ceil(Math.log2(integer(hosts, 1, 4294967294) + 2));
      return { name, size, hosts };
    })
    .sort((a, b) => b.size - a.size);
  ensure(wants.length > 0 && wants.length <= 128, 'Enter 1 to 128 requirements');
  const allocations = wants.map(({ name, size, hosts }) => {
    ensure(cursor + size - 1 <= block.end, 'Insufficient space for ' + name);
    const n = network(dot(cursor) + '/' + (32 - Math.log2(size)));
    cursor += size;
    return {
      name,
      hosts,
      network: n.cidr,
      mask: n.mask,
      first: dot(n.first),
      last: dot(n.last),
      broadcast: size === 2 ? 'None' : dot(n.end),
      size,
    };
  });
  return { allocations, allocated: cursor - block.start, remaining: block.end - cursor + 1 };
}
export function overlap(a: string, b: string) {
  const x = network(a),
    y = network(b.includes('/') ? b : b + '/32');
  const low = Math.min(x.start, y.start),
    high = Math.max(x.end, y.end),
    length = Math.clz32(low ^ high);
  const cover = network(dot(low) + '/' + length);
  const shared = Math.max(0, Math.min(x.end, y.end) - Math.max(x.start, y.start) + 1);
  const excess = cover.size - (x.size + y.size - shared);
  return {
    First: x.cidr,
    Second: y.cidr,
    Overlap: shared ? 'Yes' : 'No',
    'Shared addresses': shared,
    'First contains second': x.start <= y.start && x.end >= y.end ? 'Yes' : 'No',
    'Exact routes': excess ? x.cidr + ', ' + y.cidr : cover.cidr,
    'Covering prefix': cover.cidr,
    'Extra addresses covered': excess,
    'First wildcard': x.wildcard,
  };
}
export function convert(value: string) {
  let n: bigint;
  if (value.includes(':')) n = ipv6(value);
  else if (value.includes('.')) n = BigInt(ipv4(value));
  else {
    ensure(
      /^(0x[0-9a-f]{1,32}|0b[01]{1,128}|\d{1,39}|[a-f0-9]{2}(-[a-f0-9]{2}){5})$/i.test(value),
      'Use decimal, 0b, 0x, an IP or a hyphenated MAC',
    );
    n = BigInt(value.includes('-') ? '0x' + value.replaceAll('-', '') : value);
  }
  ensure(n < 1n << 128n, 'Maximum width is 128 bits');
  const h = n.toString(16);
  return {
    Decimal: String(n),
    Hex: '0x' + h,
    Binary: n.toString(2),
    'Last byte weights': n
      .toString(2)
      .slice(-8)
      .split('')
      .reverse()
      .map((b, i) => Number(b) * 2 ** i)
      .reverse()
      .join(' + '),
    IPv4: n <= 4294967295n ? dot(Number(n)) : 'Over 32 bits',
    MAC: h.length <= 12 ? h.padStart(12, '0').match(/../g)!.join(':') : 'Over 48 bits',
    IPv6: hex6(n, true),
  };
}
