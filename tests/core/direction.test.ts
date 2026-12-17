import { describe, expect, it } from 'vitest';
import { deriveDirection } from '../../src/core/direction.js';

describe('deriveDirection', () => {
  it('returns IN when only receiving', () => expect(deriveDirection(5, 0)).toBe('IN'));
  it('returns OUT when only sending', () => expect(deriveDirection(0, 5)).toBe('OUT'));
  it('returns BOTH when both are active', () => expect(deriveDirection(1, 1)).toBe('BOTH'));
  it('returns BOTH when idle', () => expect(deriveDirection(0, 0)).toBe('BOTH'));
});
