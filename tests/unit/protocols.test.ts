import { describe, it, expect } from 'vitest';
import { simulate, move } from '../../src/protocols/model';
describe('protocol event engine', () => {
  it('synchronizes both TCP sequence spaces including wraparound', () => {
    for (const initial of [0, 1000, 4294967295]) {
      const e = simulate('tcp', false, initial);
      expect(e).toHaveLength(3);
      expect(e[2]!.state).toBe('ESTABLISHED / ESTABLISHED');
      const f = (n: number, k: string) => e[n]!.fields.find((f) => f.name === k)!.value;
      expect(f(1, 'Acknowledgment number')).toBe(String((initial + 1) >>> 0));
      expect(f(2, 'Sequence number')).toBe(f(1, 'Acknowledgment number'));
      expect(f(2, 'Acknowledgment number')).toBe('7001');
    }
  });
  it('retries the same SYN deterministically before establishment', () => {
    const e = simulate('tcp', true, 42);
    expect(e).toEqual(simulate('tcp', true, 42));
    expect(e[0]!.fields).toEqual(e[1]!.fields);
    expect(e.map((x) => x.time)).toEqual([0, 1000, 1010, 1020]);
  });
  it('keeps failed ARP unresolved and models broadcast/unicast', () => {
    expect(simulate('arp', true).at(-1)!.state).toBe('Neighbor unresolved');
    const e = simulate('arp', false);
    expect(e[0]!.fields.at(-1)!.value).toBe('ff:ff:ff:ff:ff:ff');
    expect(e[1]!.fields.at(-1)!.value).toBe('02:00:00:00:00:10');
  });
  it('rejects invalid parameters and clamps navigation', () => {
    for (const n of [-1, 0.5, NaN, Infinity, 4294967296])
      expect(() => simulate('tcp', false, n)).toThrow();
    expect(move(0, 'previous', 3)).toBe(0);
    expect(move(2, 'next', 3)).toBe(2);
    expect(move(2, 'reset', 3)).toBe(0);
  });
});
