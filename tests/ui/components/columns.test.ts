import { describe, expect, it } from 'vitest';
import { GAP, columnWidths } from '../../../src/ui/components/columns.js';

function totalWidth(width: number): number {
  const c = columnWidths(width);
  return c.proto + c.process + c.target + c.port + c.rate + GAP.length * 4;
}

describe('columnWidths', () => {
  it('never exceeds the terminal width (leaving the app margin free)', () => {
    for (const width of [60, 80, 100, 120, 200]) {
      expect(totalWidth(width)).toBeLessThanOrEqual(width - 3);
    }
  });

  it('gives wide terminals more room for TARGET', () => {
    expect(columnWidths(200).target).toBeGreaterThan(columnWidths(80).target);
  });

  it('keeps minimum widths on tiny terminals', () => {
    const c = columnWidths(20);
    expect(c.process).toBeGreaterThanOrEqual(12);
    expect(c.target).toBeGreaterThanOrEqual(16);
  });
});
