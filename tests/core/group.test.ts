import { describe, expect, it } from 'vitest';
import { groupConnections } from '../../src/core/group.js';
import type { TotalledConnection } from '../../src/core/session-totals.js';

function conn(id: string, process: string, host: string, inRate: number, outRate: number): TotalledConnection {
  return {
    id, protocol: 'TCP', process, pid: 1, remoteHost: host, remoteIp: '1.1.1.1', port: 443,
    bytesInPerSec: inRate, bytesOutPerSec: outRate, direction: 'IN', totalIn: inRate * 10, totalOut: outRate * 10,
  };
}

const data = [
  conn('1', 'curl', 'a.com', 100, 0),
  conn('2', 'curl', 'b.com', 0, 50),
  conn('3', 'node', 'a.com', 10, 10),
];

describe('groupConnections', () => {
  it('keeps distinct peers apart in connection mode', () => {
    const rows = groupConnections(data, 'connection');
    expect(rows.map((r) => r.key)).toEqual([
      'TCP|curl|a.com|443',
      'TCP|curl|b.com|443',
      'TCP|node|a.com|443',
    ]);
    expect(rows.every((r) => r.count === 1)).toBe(true);
  });

  it('merges sockets to the same peer in connection mode', () => {
    const rows = groupConnections(
      [conn('1', 'curl', 'a.com', 5, 0), conn('2', 'curl', 'a.com', 7, 1)],
      'connection',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ count: 2, bytesInPerSec: 12, bytesOutPerSec: 1 });
  });

});

describe('groupConnections aggregation', () => {
  it('merges by process and sums rates, totals and count', () => {
    const [curl, node] = groupConnections(data, 'process');
    expect(curl).toMatchObject({
      key: 'curl', count: 2, bytesInPerSec: 100, bytesOutPerSec: 50, totalIn: 1000, totalOut: 500,
    });
    expect(node?.count).toBe(1);
  });

  it('merges by target host', () => {
    const [a, b] = groupConnections(data, 'target');
    expect(a).toMatchObject({ key: 'a.com', count: 2, bytesInPerSec: 110, bytesOutPerSec: 10 });
    expect(b?.key).toBe('b.com');
  });

  it('derives the direction from merged rates', () => {
    const [curl] = groupConnections(data, 'process');
    expect(curl?.direction).toBe('BOTH');
    const merged = groupConnections([conn('x', 'p', 'h', 0, 5), conn('y', 'p', 'h', 0, 9)], 'process');
    expect(merged[0]?.direction).toBe('OUT');
  });

  it('does not mutate its input and handles empty input', () => {
    groupConnections(data, 'process');
    expect(data[0]?.bytesInPerSec).toBe(100);
    expect(groupConnections([], 'target')).toEqual([]);
  });
});
