import { describe, expect, it } from 'vitest';
import {
  MAX_TICK_MS,
  TrafficHistory,
  clampTickMs,
  rollingAverage,
  smoothValue,
  smoothingAlpha,
} from '../../src/core/traffic-history.js';

const sample = (n: number) => ({ bytesInPerSec: n, bytesOutPerSec: n * 2 });

describe('TrafficHistory', () => {
  it('keeps insertion order below capacity', () => {
    const history = new TrafficHistory(3);
    history.push(sample(1));
    history.push(sample(2));
    expect(history.samples()).toEqual([sample(1), sample(2)]);
  });

  it('overwrites the oldest samples and stays ordered on overflow', () => {
    const history = new TrafficHistory(3);
    [1, 2, 3, 4, 5].forEach((n) => history.push(sample(n)));
    expect(history.size).toBe(3);
    expect(history.samples()).toEqual([sample(3), sample(4), sample(5)]);
  });

  it('defaults to 60 samples', () => {
    const history = new TrafficHistory();
    for (let n = 0; n < 100; n++) history.push(sample(n));
    expect(history.size).toBe(60);
    expect(history.samples()[0]).toEqual(sample(40));
  });

  it('rejects invalid capacity', () => {
    expect(() => new TrafficHistory(0)).toThrow(RangeError);
  });
});

describe('smoothValue', () => {
  it('moves part of the way toward the target', () => {
    expect(smoothValue(0, 100, 0.25)).toBe(25);
  });
  it('stays on alpha 0 and jumps on alpha 1', () => {
    expect(smoothValue(10, 50, 0)).toBe(10);
    expect(smoothValue(10, 50, 1)).toBe(50);
  });
  it('clamps alpha and can move downward', () => {
    expect(smoothValue(10, 50, 5)).toBe(50);
    expect(smoothValue(100, 0, 0.5)).toBe(50);
  });
});

describe('smoothingAlpha', () => {
  it('is 0 for no time and approaches 1 for long intervals', () => {
    expect(smoothingAlpha(0, 300)).toBe(0);
    expect(smoothingAlpha(100000, 300)).toBeCloseTo(1);
  });
  it('compounds to the same result regardless of tick size', () => {
    const fine = 1 - (1 - smoothingAlpha(10, 300)) ** 10;
    expect(fine).toBeCloseTo(smoothingAlpha(100, 300));
  });
});

describe('TrafficHistory snapshots', () => {
  it('returns a fresh array each time', () => {
    const history = new TrafficHistory(3);
    history.push(sample(1));
    const first = history.samples();
    expect(history.samples()).not.toBe(first);
    history.push(sample(2));
    expect(first).toHaveLength(1);
  });

  it('stores frozen copies of pushed samples', () => {
    const history = new TrafficHistory(2);
    const input = sample(1);
    history.push(input);
    input.bytesInPerSec = 999;
    const [stored] = history.samples();
    expect(stored?.bytesInPerSec).toBe(1);
    expect(Object.isFrozen(stored)).toBe(true);
  });
});

describe('clampTickMs', () => {
  it('passes normal ticks through', () => {
    expect(clampTickMs(60, 50)).toBe(60);
  });
  it('bounds a tick after a freeze', () => {
    expect(clampTickMs(30000, 50)).toBe(MAX_TICK_MS);
  });
  it('falls back for zero or negative time (clock changes)', () => {
    expect(clampTickMs(0, 50)).toBe(50);
    expect(clampTickMs(-10, 50)).toBe(50);
  });
});

describe('rollingAverage', () => {
  const s = (i: number, o: number) => ({ bytesInPerSec: i, bytesOutPerSec: o });

  it('averages in and out over all samples when the window is large', () => {
    expect(rollingAverage([s(10, 0), s(20, 4), s(30, 2)], 10)).toEqual({ avgIn: 20, avgOut: 2 });
  });
  it('only uses the newest `window` samples', () => {
    expect(rollingAverage([s(1000, 1000), s(10, 2), s(20, 4)], 2)).toEqual({ avgIn: 15, avgOut: 3 });
  });
  it('returns zeros without samples and tolerates a zero window', () => {
    expect(rollingAverage([], 5)).toEqual({ avgIn: 0, avgOut: 0 });
    expect(rollingAverage([s(8, 8)], 0)).toEqual({ avgIn: 8, avgOut: 8 });
  });
});
