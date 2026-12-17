import { describe, expect, it } from 'vitest';
import { moveSelection } from '../../../src/ui/model/selection.js';

const keys = ['a', 'b', 'c'];

describe('moveSelection', () => {
  it('picks the first row when nothing (valid) is selected', () => {
    expect(moveSelection(keys, null, 1)).toBe('a');
    expect(moveSelection(keys, 'gone', -1)).toBe('a');
  });
  it('moves and clamps at both ends', () => {
    expect(moveSelection(keys, 'a', 1)).toBe('b');
    expect(moveSelection(keys, 'c', 1)).toBe('c');
    expect(moveSelection(keys, 'a', -1)).toBe('a');
  });
  it('returns null for an empty list', () => {
    expect(moveSelection([], 'a', 1)).toBeNull();
  });
});
