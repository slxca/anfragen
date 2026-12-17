import { describe, expect, it } from 'vitest';
import type { Connection } from '../../../src/types.js';
import { computeTotals } from '../../../src/ui/model/totals.js';

const base: Connection = {
  id: 'a',
  protocol: 'TCP',
  process: 'curl',
  pid: 1,
  remoteHost: 'example.com',
  remoteIp: '1.2.3.4',
  port: 443,
  bytesInPerSec: 0,
  bytesOutPerSec: 0,
  direction: 'BOTH',
};

describe('computeTotals', () => {
  it('sums both directions and counts connections', () => {
    const totals = computeTotals([
      { ...base, bytesInPerSec: 10, bytesOutPerSec: 1 },
      { ...base, id: 'b', bytesInPerSec: 5, bytesOutPerSec: 2 },
    ]);
    expect(totals).toEqual({ count: 2, inPerSec: 15, outPerSec: 3 });
  });

  it('returns zeros for no connections', () => {
    expect(computeTotals([])).toEqual({ count: 0, inPerSec: 0, outPerSec: 0 });
  });
});
