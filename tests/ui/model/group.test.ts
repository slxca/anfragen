import { describe, expect, it } from 'vitest';
import { DEFAULT_ALERT_BYTES_PER_SEC, exceedsThreshold, rowRate, type Row } from '../../../src/ui/model/group.js';

function makeRow(overrides: Partial<Row>): Row {
  return {
    key: 'k', protocol: 'TCP', process: 'curl', host: 'example.com', port: 443, count: 1,
    inPerSec: 0, outPerSec: 0, total: 0, direction: 'BOTH', ...overrides,
  };
}

describe('rowRate', () => {
  const row = makeRow({ inPerSec: 10, outPerSec: 30 });

  it('uses the dominant direction for "all"', () => {
    expect(rowRate(row, 'all')).toEqual({ value: 40, arrow: '↑' });
  });

  it('follows the direction filter', () => {
    expect(rowRate(row, 'in')).toEqual({ value: 10, arrow: '↓' });
    expect(rowRate(row, 'out')).toEqual({ value: 30, arrow: '↑' });
  });

  it('has no arrow when idle', () => {
    expect(rowRate(makeRow({}), 'all')).toEqual({ value: 0, arrow: ' ' });
  });
});

describe('exceedsThreshold', () => {
  const MB = DEFAULT_ALERT_BYTES_PER_SEC;

  it('defaults to 1 MB/s', () => {
    expect(MB).toBe(1024 * 1024);
  });
  it('uses the combined rate and includes the boundary', () => {
    expect(exceedsThreshold(makeRow({ inPerSec: MB / 2, outPerSec: MB / 2 }), MB)).toBe(true);
    expect(exceedsThreshold(makeRow({ inPerSec: MB - 1 }), MB)).toBe(false);
  });
  it('is disabled by a non-positive threshold', () => {
    expect(exceedsThreshold(makeRow({ inPerSec: 10 * MB }), 0)).toBe(false);
  });
});
