import { describe, expect, it } from 'vitest';
import { GAP } from '../../src/ui/components/columns.js';
import {
  GRAPH_GAP,
  GRAPH_LABEL_WIDTH,
  GRAPH_RATE_WIDTH,
  SIDE_PADDING,
  WRAP_GUARD,
  calculateTableWidths,
  getGraphWidth,
  getMaxTableRows,
} from '../../src/ui/layout.js';

const COLUMNS = [60, 80, 120, 200];

describe('calculateTableWidths', () => {
  it.each(COLUMNS)('fits %i columns including padding and wrap guard', (columns) => {
    const w = calculateTableWidths(columns);
    const total = w.dir + w.proto + w.process + w.target + w.port + w.rate + w.total + GAP.length * (w.total > 0 ? 6 : 5);
    expect(total + SIDE_PADDING).toBeLessThanOrEqual(columns - WRAP_GUARD);
  });
});

describe('getGraphWidth', () => {
  it.each(COLUMNS)('label + graph + rate fit into %i columns', (columns) => {
    const total =
      SIDE_PADDING + GRAPH_LABEL_WIDTH + getGraphWidth(columns) + GRAPH_GAP + GRAPH_RATE_WIDTH;
    expect(total).toBeLessThanOrEqual(columns - WRAP_GUARD);
  });

  it('uses every free column: columns - label - rate - gap - padding - guard', () => {
    expect(getGraphWidth(100)).toBe(100 - 6 - 11 - 1 - 2 - 1);
  });

  it('never drops below the minimum on tiny terminals', () => {
    expect(getGraphWidth(20)).toBe(10);
  });
});

describe('getMaxTableRows', () => {
  it('leaves room for chrome and one spare line', () => {
    expect(getMaxTableRows(40)).toBe(40 - 12 - 1);
  });

  it('subtracts extra lines such as an error message', () => {
    expect(getMaxTableRows(40, 1)).toBe(getMaxTableRows(40) - 1);
  });

  it('always allows at least one row', () => {
    expect(getMaxTableRows(5)).toBe(1);
  });
});
