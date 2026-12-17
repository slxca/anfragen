import { describe, expect, it } from 'vitest';
import type { Connection } from '../../../src/types.js';
import { groupConnections, rowRate, sortRows, type Row } from '../../../src/ui/model/group.js';

function conn(overrides: Partial<Connection>): Connection {
  return {
    id: 'x',
    protocol: 'TCP',
    process: 'curl',
    pid: 1,
    remoteHost: 'example.com',
    remoteIp: '1.2.3.4',
    port: 443,
    bytesInPerSec: 0,
    bytesOutPerSec: 0,
    ...overrides,
  };
}

describe('groupConnections', () => {
  it('merges identical-looking connections and sums their rates', () => {
    const rows = groupConnections([
      conn({ id: 'a', bytesInPerSec: 10, bytesOutPerSec: 1 }),
      conn({ id: 'b', bytesInPerSec: 5, bytesOutPerSec: 2 }),
      conn({ id: 'c', port: 80 }),
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ count: 2, inPerSec: 15, outPerSec: 3 });
  });
});

/** Groups a single connection and returns its row. */
function toRow(overrides: Partial<Connection>): Row {
  const [row] = groupConnections([conn(overrides)]);
  if (!row) throw new Error('expected one row');
  return row;
}

describe('rowRate', () => {
  const row = toRow({ bytesInPerSec: 10, bytesOutPerSec: 30 });

  it('uses the dominant direction for "all"', () => {
    expect(rowRate(row, 'all')).toEqual({ value: 40, arrow: '↑' });
  });

  it('follows the direction filter', () => {
    expect(rowRate(row, 'in')).toEqual({ value: 10, arrow: '↓' });
    expect(rowRate(row, 'out')).toEqual({ value: 30, arrow: '↑' });
  });

  it('has no arrow when idle', () => {
    const idle = toRow({});
    expect(rowRate(idle, 'all')).toEqual({ value: 0, arrow: ' ' });
  });
});

describe('sortRows', () => {
  it('puts busy rows first and idle ones last', () => {
    const rows = groupConnections([
      conn({ port: 1 }),
      conn({ port: 2, bytesInPerSec: 50 }),
    ]);
    expect(sortRows(rows, 'all').map((r) => r.port)).toEqual([2, 1]);
  });
});
