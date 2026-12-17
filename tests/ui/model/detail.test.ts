import { describe, expect, it } from 'vitest';
import type { GroupedConnection } from '../../../src/core/group.js';
import { addSample, emptyTotals } from '../../../src/core/session-totals.js';
import { activeSince, describeDetail, detailFor } from '../../../src/ui/model/detail.js';
import { toRow } from '../../../src/ui/model/rows.js';

const group: GroupedConnection = {
  key: 'TCP|curl|a.bc.googleusercontent.com|443', count: 3, id: '1', protocol: 'TCP', process: 'curl',
  pid: 42, remoteHost: 'a.bc.googleusercontent.com', remoteIp: '34.1.2.3', port: 443,
  bytesInPerSec: 5, bytesOutPerSec: 1, direction: 'BOTH', totalIn: 2048, totalOut: 100,
};

describe('describeDetail', () => {
  it('shows the untruncated raw host, ip, pid, port, totals and duration', () => {
    const d = describeDetail(group, 1000, 66_000);
    expect(d.identity).toBe('a.bc.googleusercontent.com · 34.1.2.3:443 TCP (+2 more)');
    expect(d.usage).toBe('curl pid 42 · ↓ 2.0 KB ↑ 100 B · active 1m 05s');
  });
  it('omits the merge note for single connections and unknown start', () => {
    const d = describeDetail({ ...group, count: 1 }, undefined, 5000);
    expect(d.identity).not.toContain('more');
    expect(d.usage).toContain('active –');
  });
});

describe('activeSince', () => {
  it('uses the earliest first-seen time of the group members', () => {
    const c = (id: string) => ({ ...group, id, bytesInPerSec: 0, bytesOutPerSec: 0 });
    let totals = addSample(emptyTotals(), [c('1')], 1, 3000);
    totals = addSample(totals, [c('1'), c('2')], 1, 9000);
    expect(activeSince([c('1'), c('2')], group, 'connection', totals)).toBe(3000);
  });
  it('is undefined when nothing matches', () => {
    expect(activeSince([], group, 'process', emptyTotals())).toBeUndefined();
  });
});

describe('toRow', () => {
  it('shortens only the displayed host and sums the total', () => {
    const row = toRow(group, true);
    expect(row.host).toBe('googlecloud');
    expect(row.total).toBe(2148);
    expect(toRow(group, false).host).toBe(group.remoteHost);
  });
});

describe('detailFor', () => {
  it('is undefined while closed or without a selection', () => {
    expect(detailFor(false, group, [], 'connection', emptyTotals())).toBeUndefined();
    expect(detailFor(true, undefined, [], 'connection', emptyTotals())).toBeUndefined();
  });
  it('describes the selected row when open', () => {
    expect(detailFor(true, group, [], 'connection', emptyTotals())?.identity).toContain('34.1.2.3');
  });
});
