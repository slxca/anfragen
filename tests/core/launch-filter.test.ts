import { describe, expect, it } from 'vitest';
import { applyLaunchFilter, filterSource } from '../../src/core/launch-filter.js';
import type { Connection, NetworkSource } from '../../src/types.js';

function conn(id: string, process: string, port: number): Connection {
  return {
    id, protocol: 'TCP', process, pid: 1, remoteHost: 'h', remoteIp: '1.1.1.1', port,
    bytesInPerSec: 0, bytesOutPerSec: 0, direction: 'BOTH',
  };
}
const data = [conn('1', 'Google Chrome', 443), conn('2', 'curl', 443), conn('3', 'chrome-helper', 80)];

describe('applyLaunchFilter', () => {
  it('filters by port', () => {
    expect(applyLaunchFilter(data, { port: 80 }).map((c) => c.id)).toEqual(['3']);
  });
  it('filters by process, case-insensitive substring', () => {
    expect(applyLaunchFilter(data, { process: 'CHROME' }).map((c) => c.id)).toEqual(['1', '3']);
  });
  it('requires every criterion', () => {
    expect(applyLaunchFilter(data, { port: 443, process: 'chrome' }).map((c) => c.id)).toEqual(['1']);
  });
  it('keeps everything without criteria', () => {
    expect(applyLaunchFilter(data, {})).toHaveLength(3);
  });
});

describe('filterSource', () => {
  const inner: NetworkSource = {
    start: (onData) => onData(data),
    stop: () => undefined,
  };

  it('only passes matching connections to the consumer', () => {
    const seen: string[][] = [];
    filterSource(inner, { port: 443 }).start((c) => seen.push(c.map((x) => x.id)), () => undefined);
    expect(seen).toEqual([['1', '2']]);
  });
  it('returns the source itself when there is nothing to filter', () => {
    expect(filterSource(inner, {})).toBe(inner);
  });
});
