import { describe, expect, it } from 'vitest';
import type { Connection } from '../../src/types.js';
import {
  addSample,
  emptyTotals,
  withTotals,
} from '../../src/core/session-totals.js';

function conn(id: string, process: string, inRate: number, outRate: number): Connection {
  return {
    id, protocol: 'TCP', process, pid: 1, remoteHost: 'h', remoteIp: '1.1.1.1',
    port: 443, bytesInPerSec: inRate, bytesOutPerSec: outRate, direction: 'BOTH',
  };
}

describe('session totals', () => {
  it('accumulates rate × elapsed per connection across ticks', () => {
    let totals = addSample(emptyTotals(), [conn('a', 'p', 100, 10)], 2);
    totals = addSample(totals, [conn('a', 'p', 50, 0)], 1);
    expect(totals.byConnection.get('a')).toEqual({ totalIn: 250, totalOut: 20 });
  });

  it('accumulates per process and keeps closed connections', () => {
    let totals = addSample(emptyTotals(), [conn('a', 'p', 100, 0), conn('b', 'p', 50, 0)], 1);
    totals = addSample(totals, [conn('b', 'p', 50, 0)], 1);
    expect(totals.byProcess.get('p')).toEqual({ totalIn: 200, totalOut: 0 });
    expect(totals.byConnection.get('a')?.totalIn).toBe(100);
  });

  it('never mutates earlier snapshots', () => {
    const first = addSample(emptyTotals(), [conn('a', 'p', 100, 0)], 1);
    addSample(first, [conn('a', 'p', 100, 0)], 1);
    expect(first.byConnection.get('a')?.totalIn).toBe(100);
  });

});

describe('session totals helpers', () => {
  it('ignores negative elapsed time', () => {
    const totals = addSample(emptyTotals(), [conn('a', 'p', 100, 100)], -5);
    expect(totals.byConnection.get('a')).toEqual({ totalIn: 0, totalOut: 0 });
  });

  it('resets with emptyTotals and reports zero for unknown keys', () => {
    const totals = emptyTotals();
    expect(totals.byConnection.size).toBe(0);
    expect(totals.byProcess.size).toBe(0);
  });

  it('attaches totals to connections, zero for new ones', () => {
    const totals = addSample(emptyTotals(), [conn('a', 'p', 100, 0)], 1);
    const [a, b] = withTotals([conn('a', 'p', 1, 1), conn('b', 'p', 1, 1)], totals);
    expect(a?.totalIn).toBe(100);
    expect(b).toMatchObject({ totalIn: 0, totalOut: 0 });
  });

  it('records when a connection was first seen and keeps the earliest time', () => {
    let totals = addSample(emptyTotals(), [conn('a', 'p', 1, 1)], 1, 1000);
    totals = addSample(totals, [conn('a', 'p', 1, 1), conn('b', 'p', 1, 1)], 1, 5000);
    expect(totals.firstSeen.get('a')).toBe(1000);
    expect(totals.firstSeen.get('b')).toBe(5000);
  });
});
