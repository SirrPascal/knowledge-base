import { ensure, network, ipv4, integer, dot } from './address';
export type Inputs = Record<string, string>;
export type Result = {
  values: Record<string, string | number>;
  steps?: string[];
  config?: string;
  allocations?: Record<string, string | number>[];
};
const outcome = (values: Result['values'], steps?: string[]): Result => ({ values, steps });
function port(s: string) {
  ensure(
    /^(?:Gi|GigabitEthernet|Fa|FastEthernet|Te|TenGigabitEthernet|Ethernet|Eth|Serial|Se)\d{1,3}(?:\/\d{1,3}){0,3}$/i.test(
      s,
    ),
    'Use a physical interface such as Gi0/1',
  );
  return s;
}
function unicast(s: string) {
  const n = ipv4(s);
  ensure(n >= 2 ** 24 && n < 224 * 2 ** 24 && n >>> 24 !== 127, 'Choose a unicast lab address');
  return n;
}
export function routing(destination: string, table: string) {
  const target = ipv4(destination);
  const rows = table
    .trim()
    .split('\n')
    .map((s, i) => {
      const parts = s.trim().split(/\s+/);
      ensure(parts.length === 7, 'Each route needs seven fields');
      const [cidr, hop, iface, protocol, ad, m, status] = parts as [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
      ];
      const n = network(cidr);
      ensure(
        n.address === n.start && /^[\w-]+$/.test(protocol) && ['up', 'down'].includes(status),
        'Check route alignment, source and state',
      );
      if (hop !== 'direct') unicast(hop);
      port(iface);
      return {
        n,
        hop,
        iface,
        protocol,
        ad: integer(ad, 0, 255),
        metric: integer(m),
        enabled: status === 'up' && ad !== '255',
        i,
      };
    });
  const installed = [];
  const steps: string[] = [];
  for (const [key, group] of Map.groupBy(rows, (r) => r.n.cidr)) {
    const eligible = group.filter((r) => r.enabled).sort((a, b) => a.ad - b.ad);
    const first = eligible[0];
    if (!first) {
      steps.push(key + ' excluded as ineligible');
      continue;
    }
    const best = eligible
      .filter((r) => r.ad === first.ad && r.protocol === first.protocol)
      .sort((a, b) => a.metric - b.metric)[0]!;
    installed.push(best);
    steps.push(
      key +
        ' installs ' +
        best.protocol +
        ' via ' +
        best.hop +
        ' · distance ' +
        best.ad +
        ', metric ' +
        best.metric,
    );
  }
  const matches = installed
    .filter((r) => target >= r.n.start && target <= r.n.end)
    .sort((a, b) => b.n.length - a.n.length);
  const best = matches[0];
  steps.push('Matching installed routes · ' + (matches.map((r) => r.n.cidr).join(', ') || 'none'));
  return outcome(
    best
      ? {
          Selected: best.n.cidr,
          'Next hop': best.hop === 'direct' ? destination : best.hop,
          Interface: best.iface,
          Decision: best.n.length ? 'Longest matching prefix' : 'Default route',
        }
      : { Decision: 'Unreachable' },
    steps,
  );
}
function mac(s: string, source = true) {
  ensure(/^([a-f0-9]{2}:){5}[a-f0-9]{2}$/i.test(s), 'Use six hexadecimal MAC octets');
  s = s.toLowerCase();
  if (source || s !== 'ff:ff:ff:ff:ff:ff')
    ensure(
      (parseInt(s.slice(0, 2), 16) & 1) === 0 && s !== '00:00:00:00:00:00',
      'Use an individual MAC address',
    );
  return s;
}
export function switching(frames: string) {
  const ports = [1, 2, 3, 4],
    table = new Map<string, number>(),
    steps: string[] = [];
  let egress: number[] = [];
  const rows = frames.trim().split('\n');
  ensure(rows.length <= 64, 'Limit the simulation to 64 frames');
  for (const line of rows) {
    const fields = line.trim().split(/\s+/);
    ensure(fields.length === 3, 'Each frame needs ingress port, source MAC and destination MAC');
    const p = integer(fields[0]!, 1, 4),
      from = mac(fields[1]!),
      to = mac(fields[2]!, false);
    table.set(from, p);
    const hit = table.get(to),
      reason = hit
        ? hit === p
          ? 'Filter same port'
          : 'Known unicast'
        : to === 'ff:ff:ff:ff:ff:ff'
          ? 'Broadcast'
          : 'Unknown unicast';
    egress = (hit ? [hit] : ports).filter((x) => x !== p);
    steps.push(
      'Ingress P' + p + ' · learn ' + from + ' on P' + p,
      reason + ' · ' + to + ' → ' + (egress.map((n) => 'P' + n).join(', ') || 'no egress'),
    );
  }
  return outcome(
    {
      'Last egress': egress.join(', ') || 'None',
      'Learned sources': [...table].map(([m, p]) => m + ' → P' + p).join('\n'),
    },
    steps,
  );
}
export function arp(
  host: string,
  destination: string,
  gateway: string,
  peer: string,
  cached: string,
) {
  const n = network(host),
    target = unicast(destination),
    remote = target < n.start || target > n.end;
  const hop = remote ? unicast(gateway) : target;
  unicast(dot(n.address));
  ensure(
    n.address >= n.first &&
      n.address <= n.last &&
      hop >= n.first &&
      hop <= n.last &&
      n.address !== hop,
    'Use distinct, usable local source and next-hop addresses',
  );
  const hw = mac(peer),
    steps = [
      remote ? 'Remote address · resolve the gateway' : 'Local address · resolve the destination',
    ];
  if (cached === 'Warm') steps.push('Reuse cached mapping for ' + dot(hop));
  else
    steps.push(
      'Broadcast · who has ' + dot(hop) + '?',
      'Receive reply · ' + dot(hop) + ' uses ' + hw,
      'Cache the mapping',
    );
  steps.push('Send the Ethernet frame to ' + hw + ' with IP destination ' + destination);
  return outcome(
    {
      'IP destination': destination,
      'ARP entry': dot(hop) + ' → ' + hw,
      'Ethernet destination': hw,
    },
    steps,
  );
}
export function config(kind: string, v: Inputs): Result {
  const get = (k: string) => v[k] ?? '';
  const lines = ['configure terminal'];
  if (kind === 'interface') {
    const name = get('hostname'),
      description = get('description'),
      n = network(get('address'));
    ensure(/^[a-zA-Z](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(name), 'Use a simple IOS hostname');
    ensure(/^[a-zA-Z0-9 _./-]{1,80}$/.test(description), 'Use a short single-line description');
    unicast(dot(n.address));
    ensure(
      n.address >= n.first && n.address <= n.last && n.length < 32,
      'Use a host address on an attached network',
    );
    lines.push(
      'hostname ' + name,
      'interface ' + port(get('port')),
      ' description ' + description,
      ' ip address ' + dot(n.address) + ' ' + n.mask,
    );
    if (get('bandwidth')) lines.push(' bandwidth ' + integer(get('bandwidth'), 1, 10000000));
    lines.push(get('state') === 'Enable' ? ' no shutdown' : ' shutdown');
  } else if (kind === 'vlan') {
    const vlan = (s: string) => {
      const n = integer(s, 1, 4094);
      ensure(n < 1002 || n > 1005, 'Reserved VLAN');
      return n;
    };
    const id = vlan(get('id')),
      name = get('name');
    ensure(/^[a-zA-Z0-9_-]{1,32}$/.test(name), 'Use a short VLAN name without spaces');
    const iface = port(get('port'));
    ensure(!/^se/i.test(iface), 'Choose an Ethernet port');
    lines.push('vlan ' + id, ' name ' + name, ' exit', 'interface ' + iface);
    if (get('mode') === 'Trunk') {
      const allowed = get('allowed').split(',').map(vlan);
      ensure(
        allowed.includes(id) && new Set(allowed).size === allowed.length,
        'Include the native VLAN once and avoid duplicate IDs',
      );
      lines.push(
        ' switchport mode trunk',
        ' switchport trunk native vlan ' + id,
        ' switchport trunk allowed vlan ' + allowed.join(','),
      );
    } else lines.push(' switchport mode access', ' switchport access vlan ' + id);
  } else {
    const n = network(get('route'));
    ensure(n.address === n.start, 'Route must start at ' + n.cidr);
    const hop = get('hop'),
      iface = get('port');
    ensure(hop || iface, 'Enter an exit interface or next hop');
    if (hop) unicast(hop);
    lines.push(
      [
        'ip route',
        dot(n.start),
        n.mask,
        iface ? port(iface) : '',
        hop,
        get('distance') ? integer(get('distance'), 1, 254) : '',
      ]
        .filter(Boolean)
        .join(' '),
    );
  }
  lines.push('end');
  if (get('save') === 'Include copy command') lines.push('copy running-config startup-config');
  return {
    values: {
      Mode: 'Offline IOS-style preview',
      Persistence:
        get('save') === 'Include copy command'
          ? 'Manual copy included'
          : 'Running configuration only',
    },
    config: lines.join('\n'),
  };
}
function amount(s: string, positive = false) {
  const n = Number(s);
  ensure(
    /^\d+(?:\.\d+)?$/.test(s) &&
      n >= 0 &&
      (!positive || n > 0) &&
      n <= 1e15 &&
      Number.isFinite(1 / (n || 1)),
    positive ? 'Enter a positive decimal up to 10¹⁵' : 'Enter a non-negative decimal up to 10¹⁵',
  );
  return n;
}
const fmt = (n: number) => {
  ensure(Number.isFinite(n), 'Calculation outside supported range');
  return Number(n.toPrecision(10));
};
export function bandwidth(
  rate: string,
  traffic: string,
  volume: string,
  unit: string,
  duration: string,
) {
  const capacity = amount(rate, true),
    used = amount(traffic, true);
  ensure(used <= capacity, 'Goodput exceeds stated capacity');
  const bytes = amount(volume, true) * (unit === 'MiB' ? 1048576 : 1e6);
  return outcome({
    'Utilization (%)': fmt((100 * used) / capacity),
    'Spare Mbps': fmt(capacity - used),
    'Throughput in MB/s': fmt(used / 8),
    Bytes: fmt(bytes),
    Bits: fmt(bytes * 8),
    'Transfer seconds': fmt((bytes * 8) / (used * 1e6)),
    'MB in interval': fmt((used * amount(duration, true)) / 8),
  });
}
export function loss(sent: string, received: string, samples: string) {
  const n = integer(sent, 1),
    m = integer(received, 0, n);
  const values: Result['values'] = {
    'Lost packets': n - m,
    'Loss (%)': fmt((100 * (n - m)) / n),
    'Delivery (%)': fmt((100 * m) / n),
  };
  if (samples) {
    const times = samples.split(',').map((x) => amount(x.trim()));
    values['Mean delay (ms)'] = fmt(times.reduce((a, b) => a + b, 0) / times.length);
    if (times.length > 1)
      values['Mean absolute delay change (ms)'] = fmt(
        times.slice(1).reduce((a, b, i) => a + Math.abs(b - times[i]!), 0) / (times.length - 1),
      );
  }
  return outcome(values);
}
export function uptime(total: string, down: string, excluded: string, target: string) {
  const window = amount(total, true) - amount(excluded),
    minutes = amount(down),
    goal = amount(target);
  ensure(
    window > 0 && minutes <= window && goal <= 100,
    'Check exclusions, measured downtime and target percentage',
  );
  const limit = (window * (100 - goal)) / 100;
  return outcome({
    'Measured minutes': fmt(window),
    'Up minutes': fmt(window - minutes),
    'Availability (%)': fmt((100 * (window - minutes)) / window),
    'Allowed minutes': fmt(limit),
    'Remaining minutes': fmt(limit - minutes),
  });
}
