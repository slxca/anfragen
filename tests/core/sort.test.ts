import { describe, expect, it } from 'vitest';
import { sortConnections, type Sortable } from '../../src/core/sort.js';

function item(process: string, host: string, port: number, rate: number, total: number): Sortable {
  return {
    process, remoteHost: host, port, bytesInPerSec: rate, bytesOutPerSec: 0,
    totalIn: total, totalOut: 0,
  };
}

const a = item('Alpha', 'z.com', 443, 10, 500);
const b = item('beta', 'a.com', 22, 300, 100);
const c = item('Gamma', 'm.com', 8080, 0, 900);

describe('sortConnections', () => {
  it('sorts by rate, busiest first', () => {
    expect(sortConnections([a, b, c], 'rate')).toEqual([b, a, c]);
  });

  it('sorts by total, biggest first', () => {
    expect(sortConnections([a, b, c], 'total')).toEqual([c, a, b]);
  });

  it('sorts by process ignoring case', () => {
    expect(sortConnections([c, b, a], 'process')).toEqual([a, b, c]);
  });

  it('sorts by target', () => {
    expect(sortConnections([a, b, c], 'target')).toEqual([b, c, a]);
  });

  it('sorts by port ascending', () => {
    expect(sortConnections([c, a, b], 'port')).toEqual([b, a, c]);
  });

  it('uses a stable tie-break so equal rows keep a fixed order', () => {
    const x = item('x', 'b.com', 1, 0, 0);
    const y = item('x', 'a.com', 1, 0, 0);
    expect(sortConnections([x, y], 'rate')).toEqual([y, x]);
  });

  it('returns a copy and leaves the input untouched', () => {
    const input = [a, b, c];
    const sorted = sortConnections(input, 'rate');
    expect(sorted).not.toBe(input);
    expect(input).toEqual([a, b, c]);
  });
});
