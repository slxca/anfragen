import { describe, expect, it } from 'vitest';
import { windowAround } from '../../../src/ui/model/viewport.js';

describe('windowAround', () => {
  const items = [0, 1, 2, 3, 4, 5, 6, 7];

  it('starts at the top without a selection or when it is already visible', () => {
    expect(windowAround(items, 3, -1)).toEqual({ shown: [0, 1, 2], start: 0, hidden: 5 });
    expect(windowAround(items, 3, 2).start).toBe(0);
  });

  it('scrolls just far enough to show the selection at the bottom', () => {
    expect(windowAround(items, 3, 4)).toEqual({ shown: [2, 3, 4], start: 2, hidden: 5 });
  });

  it('never scrolls past the end', () => {
    expect(windowAround(items, 3, 7).shown).toEqual([5, 6, 7]);
  });

  it('shows at least one row', () => {
    expect(windowAround(items, 0, 5).shown).toEqual([5]);
  });
});
