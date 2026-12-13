import { inspect4, inspect6, plan, overlap, convert, ensure } from './address';
import {
  arp,
  switching,
  routing,
  config,
  bandwidth,
  loss,
  uptime,
  type Result,
  type Inputs,
} from './models';
type Field = [key: string, label: string, example: string, choices?: string[]];
type Tool = {
  slug: string;
  title: string;
  group: string;
  summary: string;
  fields: Field[];
  run: (get: (s: string) => string, v: Inputs) => Result;
  note: string;
  reference: string;
};
const addressing = 'Addressing',
  simulation = 'Simulators',
  ios = 'Configuration',
  performance = 'Performance';
const address: Field = ['address', 'IPv4 address / prefix or mask', '192.0.2.65/26'];
const port: Field = ['port', 'Interface', 'Gi0/1'];
const save: Field = [
  'save',
  'Persistence',
  'Running only',
  ['Running only', 'Include copy command'],
];
const rfc = (id: number) => 'https://www.rfc-editor.org/rfc/rfc' + id + '.html';
const cisco = 'https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/';
const routingRef = cisco + 'iproute_pi/configuration/xe-16-7/iri-xe-16-7-book.pdf';
const switchRef = cisco + 'lanswitch/command/lsw-cr-book.pdf';
const entries: Tool[] = [
  {
    slug: 'ipv4',
    title: 'IPv4 subnet calculator',
    group: addressing,
    summary: 'Find the subnet, host range and wildcard mask for an IPv4 address.',
    fields: [address],
    run: (g) => ({ values: inspect4(g('address')) }),
    note: 'Keep the prefix bits and set the host bits to zero. Set those bits to one for the upper boundary. A /31 can carry two point-to-point endpoints and a /32 identifies one address. Counts do not imply routability. The example uses documentation space.',
    reference: rfc(3021),
  },
  {
    slug: 'ipv6',
    title: 'IPv6 subnet calculator',
    group: addressing,
    summary: 'Expand IPv6 notation, compare membership and divide a prefix.',
    fields: [
      ['address', 'IPv6 address / prefix', '2001:db8:42::a/48'],
      ['child', 'Optional child prefix length', ''],
      ['other', 'Optional comparison address', ''],
    ],
    run: (g) => ({ values: inspect6(g('address'), g('child'), g('other')) }),
    note: 'A prefix of length p contains 2^(128 − p) addresses. IPv6 uses multicast in place of broadcast. Set the child length to 64 to split the example into 65,536 networks. Only the boundary children are shown.',
    reference: rfc(4291),
  },
  {
    slug: 'vlsm',
    title: 'VLSM planner',
    group: addressing,
    summary: 'Fit named IPv4 subnets inside a parent block, largest first.',
    fields: [
      ['parent', 'Parent network', '192.0.2.0/24'],
      ['requests', 'Name and host count, or p2p', 'Office 60\nVoice 28\nTransit p2p'],
    ],
    run: (g) => {
      const { allocations, allocated, remaining } = plan(g('parent'), g('requests'));
      return { allocations, values: { Allocated: allocated, Remaining: remaining } };
    },
    note: 'Add two addresses for a conventional LAN, then round up to a power of two. A p2p request reserves a /31. Largest-first placement maintains alignment in a single empty block. It does not optimize future growth.',
    reference: rfc(4632),
  },
  {
    slug: 'cidr',
    title: 'CIDR and overlap',
    group: addressing,
    summary: 'Compare two networks or check whether a host belongs to a prefix.',
    fields: [
      ['first', 'First prefix', '192.0.2.0/26'],
      ['second', 'Second prefix or host', '192.0.2.128/26'],
    ],
    run: (g) => ({ values: overlap(g('first'), g('second')) }),
    note: 'Compare normalized endpoints. A covering summary keeps shared leading bits. Extra addresses indicate the summary includes space outside your two inputs.',
    reference: rfc(4632),
  },
  {
    slug: 'binary',
    title: 'Binary and hexadecimal',
    group: addressing,
    summary: 'Convert decimal, 0b binary, 0x hex, IP and hyphenated MAC input.',
    fields: [['value', 'Unsigned value or address', '192.0.2.65']],
    run: (g) => ({ values: convert(g('value')) }),
    note: 'Starting from the right, multiply each binary digit by 1, 2, 4 and so on. Sum these weights. Four bits form one hex digit. Address columns show the same integer in different widths.',
    reference: rfc(5952),
  },
  {
    slug: 'routing',
    title: 'Routing table simulator',
    group: simulation,
    summary: 'Install eligible routes and trace longest-prefix forwarding.',
    fields: [
      ['target', 'Destination', '192.0.2.75'],
      [
        'table',
        'Network, hop or direct, port, source, distance, metric, state',
        '0.0.0.0/0 198.51.100.1 Gi0/0 static 1 0 up\n192.0.2.0/24 direct Gi0/1 connected 0 0 up\n192.0.2.64/26 198.51.100.2 Gi0/0 ospf 110 20 up',
      ],
    ],
    run: (g) => routing(g('target'), g('table')),
    note: 'Use spaces between fields and up or down for state. Exclude down routes and distance 255. For each prefix prefer lower distance. For equal distance across sources use the first source, then its lowest metric. Forward on the longest installed match. No recursion or equal-cost balancing.',
    reference: routingRef,
  },
  {
    slug: 'ethernet',
    title: 'Ethernet switching simulator',
    group: simulation,
    summary: 'Replay frames across four ports and inspect the learned MAC table.',
    fields: [
      [
        'frames',
        'Ingress port, source MAC and destination MAC',
        '1 02:00:00:00:00:01 02:00:00:00:00:02\n2 02:00:00:00:00:02 02:00:00:00:00:01',
      ],
    ],
    run: (g) => switching(g('frames')),
    note: 'Append one frame per line and replay from an empty table. The switch learns each source before looking up its destination. It floods unknown and broadcast destinations to other ports. One VLAN, no aging or spanning tree.',
    reference: switchRef,
  },
  {
    slug: 'arp',
    title: 'ARP visualizer',
    group: simulation,
    summary: 'Follow a local delivery or resolve a gateway for a remote destination.',
    fields: [
      address,
      ['target', 'IP destination', '198.51.100.5'],
      ['gateway', 'Local gateway', '192.0.2.66'],
      ['peer', 'Simulated next-hop MAC', '02:00:00:00:00:02'],
      ['cache', 'ARP cache', 'Empty', ['Empty', 'Warm']],
    ],
    run: (g) => arp(g('address'), g('target'), g('gateway'), g('peer'), g('cache')),
    note: 'Try 192.0.2.90 for local delivery. Compare the IP destination with the next hop. The model assumes a responding peer or an existing valid cache entry. No proxy ARP or real network traffic.',
    reference: rfc(826),
  },
  {
    slug: 'interface',
    title: 'IOS router interface',
    group: ios,
    summary: 'Draft a routed interface configuration for an isolated lab.',
    fields: [
      ['hostname', 'Hostname', 'R1'],
      port,
      ['description', 'Description', 'Practice LAN'],
      address,
      ['bandwidth', 'Optional administrative kbps', ''],
      ['state', 'Administrative state', 'Shutdown', ['Shutdown', 'Enable']],
      save,
    ],
    run: (_, v) => config('interface', v),
    note: 'Set the device name, select a routed port, describe its purpose and assign an address. Bandwidth is administrative metadata. It does not change line speed. Enabling the interface does not establish link state.',
    reference:
      cisco + 'ipaddr_ipv4/configuration/15-s/ipv4-15-s-book/configuring_ipv4_addresses.pdf',
  },
  {
    slug: 'vlan',
    title: 'IOS VLAN and switchport',
    group: ios,
    summary: 'Build an access port or a trunk with an explicit allowed list.',
    fields: [
      ['id', 'VLAN ID or native VLAN', '20'],
      ['name', 'VLAN name', 'Voice'],
      port,
      ['mode', 'Port mode', 'Access', ['Access', 'Trunk']],
      ['allowed', 'Trunk VLANs, comma separated', '20,30'],
      save,
    ],
    run: (_, v) => config('vlan', v),
    note: 'Create the named VLAN, then assign one access VLAN or configure a tagged trunk with a native VLAN. The allowed list replaces the existing list. Check both ends and create other VLANs separately. Platform support varies.',
    reference: switchRef,
  },
  {
    slug: 'static-route',
    title: 'Static and default routes',
    group: ios,
    summary: 'Generate a next-hop, exit-interface or fully specified IPv4 route.',
    fields: [
      ['route', 'Destination prefix', '0.0.0.0/0'],
      ['hop', 'Next hop', '192.0.2.1'],
      ['port', 'Optional exit interface', ''],
      ['distance', 'Optional distance', ''],
      save,
    ],
    run: (_, v) => config('static-route', v),
    note: 'Use 0.0.0.0/0 for a default. Interface-only routing suits point-to-point links. Provide a next hop on multiaccess Ethernet. A fully specified route supplies both. Increase distance above a preferred route for a floating backup.',
    reference: routingRef,
  },
  {
    slug: 'bandwidth',
    title: 'Bandwidth and transfer time',
    group: performance,
    summary: 'Estimate utilization, spare capacity, data volume and transfer duration.',
    fields: [
      ['capacity', 'Capacity in Mbps', '100'],
      ['used', 'Goodput in Mbps', '80'],
      ['volume', 'File size', '500'],
      ['unit', 'Volume unit', 'MB', ['MB', 'MiB']],
      ['time', 'Interval in seconds', '60'],
    ],
    run: (g) => bandwidth(g('capacity'), g('used'), g('volume'), g('unit'), g('time')),
    note: 'One byte is eight bits. MB uses 10⁶ bytes, MiB uses 2²⁰ bytes. Divide file bits by steady goodput for seconds. Utilization and spare capacity assume no additional overhead or contention.',
    reference: rfc(5136),
  },
  {
    slug: 'loss',
    title: 'Packet loss calculator',
    group: performance,
    summary: 'Measure loss and delivery for a single controlled packet sample.',
    fields: [
      ['sent', 'Sent', '200'],
      ['received', 'Received', '196'],
      ['samples', 'Optional delay samples in ms', '12,14,15,11'],
    ],
    run: (g) => loss(g('sent'), g('received'), g('samples')),
    note: 'Divide missing packets by sent packets. Count unique arrivals from the same test window. Unrelated counters cannot establish loss. Delay variation here is the mean absolute change between consecutive samples.',
    reference: rfc(7680),
  },
  {
    slug: 'availability',
    title: 'Availability calculator',
    group: performance,
    summary: 'Compare measured uptime with a service target and downtime budget.',
    fields: [
      ['total', 'Window in minutes', '43200'],
      ['down', 'Included downtime in minutes', '30'],
      ['excluded', 'Excluded maintenance minutes', '0'],
      ['target', 'Target percentage', '99.9'],
    ],
    run: (g) => uptime(g('total'), g('down'), g('excluded'), g('target')),
    note: 'Subtract exclusions once from the window and omit them from measured downtime. Divide up minutes by measured minutes. Use 43,200 minutes for 30 days or 525,600 for 365 days. Negative remaining time indicates an overrun. Contracts can use different definitions.',
    reference: rfc(9544),
  },
];
ensure(new Set(entries.map((x) => x.slug)).size === entries.length, 'Duplicate tool');
for (const t of entries)
  ensure(
    /^[a-z0-9-]+$/.test(t.slug) && new Set(t.fields.map((f) => f[0])).size === t.fields.length,
    'Invalid registry',
  );
export const registry = entries;
export function calculate(slug: string, inputs: Inputs) {
  const tool = registry.find((t) => t.slug === slug);
  ensure(tool, 'Unknown tool');
  const values: Inputs = {};
  for (const [key] of tool.fields) {
    const v = inputs[key] ?? '';
    ensure(v.length <= 4000, 'Input is too long');
    values[key] = v.trim();
  }
  return tool.run((k) => values[k] ?? '', values);
}
