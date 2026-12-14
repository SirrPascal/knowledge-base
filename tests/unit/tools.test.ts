import { it, expect } from 'vitest';
import {
  inspect4,
  inspect6,
  ipv6,
  network,
  hex6,
  plan,
  overlap,
  convert,
  ipv4,
} from '../../src/tools/address';
import { arp, switching, routing, loss, uptime, bandwidth } from '../../src/tools/models';
import { registry, calculate } from '../../src/tools/registry';
function preset(slug: string) {
  return Object.fromEntries(
    registry.find((x) => x.slug === slug)!.fields.map(([k, , v]) => [k, v]),
  );
}
for (const tool of registry)
  it('runs the ' + tool.slug + ' example', () =>
    expect(calculate(tool.slug, preset(tool.slug)).values).toBeTruthy(),
  );
it('all IPv4 prefixes round-trip masks and contain the original address', () => {
  for (let i = 0; i <= 32; i++)
    for (const ip of ['0.0.0.0', '192.0.2.67', '255.255.255.255']) {
      const n = network(ip + '/' + i);
      expect(n.start <= n.address && n.end >= n.address).toBe(true);
      expect(n.size).toBe(2 ** (32 - i));
      expect(network(ip + '/' + n.mask)).toEqual(n);
    }
  expect(inspect4('192.0.2.1/31')['Host count']).toBe(2);
  expect(inspect4('192.0.2.1/32')['Host count']).toBe(1);
  for (const s of ['001.0.0.1/24', '10.1.0.0/255.0.255.0', '10.0.0.0/33', '1.2.3.256/12'])
    expect(() => network(s)).toThrow();
});
it('preserves 128-bit precision, first longest zero run and embedded IPv4', () => {
  for (let i = 0; i <= 128; i++)
    expect(inspect6('2001:db8::1/' + i, '', '').Addresses).toBe(String(2n ** BigInt(128 - i)));
  for (const s of [
    '::',
    '::1',
    '2001:db8::1',
    'ffff:ffff:ffff:ffff:ffff:ffff:ffff:ffff',
    '::ffff:c000:201',
  ])
    expect(hex6(ipv6(s))).toBe(s);
  expect(hex6(ipv6('1:0:0:2:0:0:3:4'))).toBe('1::2:0:0:3:4');
  expect(ipv6('::ffff:192.0.2.1')).toBe(ipv6('::ffff:c000:201'));
  for (const s of [':::1', '1::2::3', '1:2:3', '12345::1', '::z']) expect(() => ipv6(s)).toThrow();
});
it('VLSM stays disjoint and rejects exhaustion, covering summaries show gaps', () => {
  for (let count = 1; count <= 75; count++) {
    const result = plan('192.0.2.0/24', 'Transit p2p\nVoice 30\nData ' + count);
    expect(result.allocated + result.remaining).toBe(256);
    let next = ipv4('192.0.2.0');
    for (const a of result.allocations) {
      expect(network(a.network).start).toBe(next);
      next += a.size;
    }
  }
  expect(() => plan('192.0.2.0/26', '60\n4')).toThrow();
  expect(overlap('192.0.2.0/26', '192.0.2.128/26')['Extra addresses covered']).toBe(128);
  expect(overlap('0.0.0.0/0', '255.255.255.255').Overlap).toBe('Yes');
  expect(convert('0xff').Decimal).toBe('255');
});
it('installs before forwarding and excludes down routes', () => {
  const table = preset('routing').table!;
  expect(routing('192.0.2.75', table).values.Selected).toBe('192.0.2.64/26');
  expect(routing('192.0.2.75', table.replace('20 up', '20 down')).values.Selected).toBe(
    '192.0.2.0/24',
  );
  expect(routing('203.0.113.1', table).values.Selected).toBe('0.0.0.0/0');
});
it('learns sources, filters ingress and resolves a remote gateway', () => {
  const frames = preset('ethernet').frames!;
  expect(switching(frames.split('\n')[0]!).values['Last egress']).toBe('2, 3, 4');
  expect(switching(frames).values['Last egress']).toBe('1');
  expect(switching(frames.replace('\n2', '\n1')).values['Last egress']).toBe('None');
  expect(
    arp('192.0.2.1/24', '203.0.113.5', '192.0.2.254', '02:00:00:00:00:01', 'Empty').values[
      'ARP entry'
    ],
  ).toContain('192.0.2.254');
});
it('rejects invalid commands and omits persistence by default', () => {
  expect(() =>
    calculate('interface', { ...preset('interface'), description: 'one\nend' }),
  ).toThrow();
  expect(() => calculate('vlan', { ...preset('vlan'), id: '1002' })).toThrow();
  expect(calculate('static-route', preset('static-route')).config).toContain(
    'ip route 0.0.0.0 0.0.0.0 192.0.2.1',
  );
  expect(calculate('interface', preset('interface')).config).not.toContain('copy');
});
it('checks measurement denominators and decimal units', () => {
  expect(loss('200', '196', '1,3,4').values['Loss (%)']).toBe(2);
  expect(bandwidth('100', '80', '500', 'MB', '60').values['Transfer seconds']).toBe(50);
  expect(uptime('43200', '30', '0', '99.9').values['Remaining minutes']).toBe(13.2);
  expect(() => loss('0', '0', '')).toThrow();
  expect(() => loss('3', '4', '')).toThrow();
  expect(() => uptime('1', '0', '1', '90')).toThrow();
});

it('matches worked answers across the fourteen tools', () => {
  const check = (slug: string, fields: Record<string, string> = {}) =>
    calculate(slug, { ...preset(slug), ...fields });
  expect(check('ipv4', { address: '198.51.100.127/27' }).values).toMatchObject({
    Network: '198.51.100.96/27',
    Broadcast: '198.51.100.127',
    'Host count': 30,
  });
  expect(check('ipv6', { address: '2001:db8::a/64', child: '80' }).values).toMatchObject({
    Addresses: '18446744073709551616',
    'Child networks': '65536',
    'Last child': '2001:db8:0:0:ffff::/80',
  });
  expect(
    check('vlsm', { requests: 'Voice 28\nData 60\nLink p2p' }).allocations?.map((a) => a.network),
  ).toEqual(['192.0.2.0/26', '192.0.2.64/27', '192.0.2.96/31']);
  expect(check('cidr', { second: '192.0.2.32/27' }).values).toMatchObject({
    'Shared addresses': 32,
    'Extra addresses covered': 0,
  });
  expect(check('binary', { value: '0b10100101' }).values.Decimal).toBe('165');
  expect(check('routing', { target: '192.0.2.128' }).values.Selected).toBe('192.0.2.0/24');
  expect(
    check('ethernet', {
      frames: preset('ethernet').frames + '\n3 02:00:00:00:00:01 02:00:00:00:00:02',
    }).values['Last egress'],
  ).toBe('2');
  expect(check('arp', { target: '192.0.2.90' }).values['ARP entry']).toBe(
    '192.0.2.90 → 02:00:00:00:00:02',
  );
  expect(check('interface').config).toContain(' ip address 192.0.2.65 255.255.255.192\n shutdown');
  expect(check('vlan', { mode: 'Trunk' }).config).toContain(
    ' switchport trunk native vlan 20\n switchport trunk allowed vlan 20,30',
  );
  expect(check('static-route', { route: '198.51.100.128/25' }).config).toContain(
    'ip route 198.51.100.128 255.255.255.128 192.0.2.1',
  );
  expect(
    check('bandwidth', { used: '8', volume: '1', unit: 'MiB' }).values['Transfer seconds'],
  ).toBe(1.048576);
  expect(check('loss', { sent: '8', received: '7' }).values['Loss (%)']).toBe(12.5);
  expect(
    check('availability', { total: '1500', excluded: '60', target: '99', down: '15' }).values[
      'Remaining minutes'
    ],
  ).toBe(-0.6);
});
