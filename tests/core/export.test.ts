import { describe, expect, it } from 'vitest';
import {
  buildSnapshot,
  exportFileName,
  formatExport,
  toExportRows,
} from '../../src/core/export.js';
import { addSample, emptyTotals } from '../../src/core/session-totals.js';
import type { Connection } from '../../src/types.js';

function conn(id: string, overrides: Partial<Connection> = {}): Connection {
  return {
    id, protocol: 'TCP', process: 'curl', pid: 7, remoteHost: 'example.com', remoteIp: '1.2.3.4',
    port: 443, bytesInPerSec: 100, bytesOutPerSec: 10, direction: 'BOTH', ...overrides,
  };
}
const NOW = new Date('2026-12-17T22:30:05.123Z');

describe('toExportRows', () => {
  it('adds session totals, zero for untracked connections', () => {
    const totals = addSample(emptyTotals(), [conn('a')], 2);
    const [a, b] = toExportRows([conn('a'), conn('b')], totals);
    expect(a).toMatchObject({ totalIn: 200, totalOut: 20 });
    expect(b).toMatchObject({ totalIn: 0, totalOut: 0 });
  });
});

describe('buildSnapshot', () => {
  it('sums rates and totals and stamps the time', () => {
    const rows = toExportRows([conn('a'), conn('b')], addSample(emptyTotals(), [conn('a')], 1));
    const snap = buildSnapshot(rows, NOW);
    expect(snap.generatedAt).toBe('2026-12-17T22:30:05.123Z');
    expect(snap.totals).toEqual({
      count: 2, bytesInPerSec: 200, bytesOutPerSec: 20, totalIn: 100, totalOut: 10,
    });
  });
});

describe('formatExport', () => {
  const rows = toExportRows([conn('a')], emptyTotals());

  it('produces parseable JSON ending in a newline', () => {
    const text = formatExport(rows, 'json', NOW);
    expect(text.endsWith('\n')).toBe(true);
    expect(JSON.parse(text).connections[0].remoteHost).toBe('example.com');
  });

  it('produces CSV with a header and one line per connection', () => {
    const lines = formatExport(rows, 'csv', NOW).trimEnd().split('\n');
    expect(lines[0]).toBe('id,protocol,process,pid,remoteHost,remoteIp,port,bytesInPerSec,bytesOutPerSec,totalIn,totalOut');
    expect(lines[1]).toBe('a,TCP,curl,7,example.com,1.2.3.4,443,100,10,0,0');
  });

  it('quotes CSV fields containing commas, quotes or newlines', () => {
    const odd = toExportRows([conn('a', { process: 'a,"b"\nc' })], emptyTotals());
    expect(formatExport(odd, 'csv', NOW)).toContain('"a,""b""\nc"');
  });

  it('exports only a header for an empty view', () => {
    expect(formatExport([], 'csv', NOW).trimEnd().split('\n')).toHaveLength(1);
    expect(JSON.parse(formatExport([], 'json', NOW)).connections).toEqual([]);
  });
});

describe('exportFileName', () => {
  it('is timestamped without colons or milliseconds', () => {
    expect(exportFileName(NOW, 'json')).toBe('anfragen-export-2026-12-17T22-30-05Z.json');
    expect(exportFileName(NOW, 'csv')).toMatch(/\.csv$/);
  });
});
