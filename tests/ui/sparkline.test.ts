import { describe, expect, it } from 'vitest';
import {
  FIXED_SCALE,
  MIN_SCALE,
  decayPeak,
  formatSparkline,
  scaleCeiling,
} from '../../src/ui/sparkline.js';

const K = MIN_SCALE; // 10 KB/s, the smallest ceiling

describe('formatSparkline (auto, linear)', () => {
  const auto = { scaleMode: 'auto' } as const;

  it('returns blanks for empty input and zeros', () => {
    expect(formatSparkline([], 4, auto)).toBe('    ');
    expect(formatSparkline([0, 0, 0], 3, auto)).toBe('   ');
  });

  it('scales to the visible max and right-aligns', () => {
    expect(formatSparkline([5 * K, 10 * K], 4, auto)).toBe('  ⣤⣿');
  });

  it('keeps only the newest values when truncating', () => {
    expect(formatSparkline([40 * K, 10 * K, 20 * K, 30 * K], 2, auto)).toBe('⣶⣿');
  });

  it('returns empty string for width 0', () => {
    expect(formatSparkline([1, 2], 0, auto)).toBe('');
  });

  it('uses an explicit max when given', () => {
    expect(formatSparkline([5 * K], 1, { ...auto, max: 10 * K })).toBe('⣤');
  });
});

describe('minimum scale floor', () => {
  it('keeps tiny traffic small instead of filling the bar', () => {
    expect(formatSparkline([100], 1, { scaleMode: 'auto' })).toBe('⣀');
    expect(formatSparkline([100], 1, { scaleMode: 'log' })).not.toBe('⣿');
  });

  it('applies to every mode', () => {
    expect(scaleCeiling('auto', 5)).toBe(MIN_SCALE);
    expect(scaleCeiling('log', 0)).toBe(MIN_SCALE);
    expect(scaleCeiling('auto', 5 * MIN_SCALE)).toBe(5 * MIN_SCALE);
  });

  it('uses a constant ceiling in fixed mode, ignoring the peak', () => {
    expect(scaleCeiling('fixed', 5)).toBe(FIXED_SCALE);
    expect(scaleCeiling('fixed', 100 * FIXED_SCALE)).toBe(FIXED_SCALE);
  });
});

describe('log scaling', () => {
  const max = 1000 * K;

  it('keeps small and mid values distinguishable next to a big spike', () => {
    const [low, mid, high] = [...formatSparkline([K / 100, K, max], 3, { scaleMode: 'log', max })];
    expect(low).not.toBe(mid);
    expect(mid).not.toBe(high);
    expect(high).toBe('⣿');
  });

  it('is the default mode', () => {
    expect(formatSparkline([K, max], 2, { max })).toBe(
      formatSparkline([K, max], 2, { max, scaleMode: 'log' }),
    );
  });

  it('shows more height than linear for a value far below the peak', () => {
    const linear = formatSparkline([10 * K], 1, { scaleMode: 'auto', max });
    const log = formatSparkline([10 * K], 1, { scaleMode: 'log', max });
    expect(linear).toBe('⣀');
    expect(log).not.toBe('⣀');
  });
});

describe('decayPeak', () => {
  it('rises immediately', () => {
    expect(decayPeak(10, 100, 0.96)).toBe(100);
  });

  it('decays slowly while values stay low', () => {
    expect(decayPeak(100, 0, 0.96)).toBeCloseTo(96);
    expect(decayPeak(96, 0, 0.96)).toBeCloseTo(92.16);
  });

  it('never drops below the observed value', () => {
    expect(decayPeak(100, 99, 0.5)).toBe(99);
  });
});

describe('formatSparkline (inverted)', () => {
  const auto = { scaleMode: 'auto', inverted: true } as const;

  it('returns blanks for empty input and zeros', () => {
    expect(formatSparkline([], 3, auto)).toBe('   ');
    expect(formatSparkline([0, 0], 2, auto)).toBe('  ');
  });

  it('hangs bars from the top', () => {
    expect(formatSparkline([K / 4, K / 2, (3 * K) / 4, K], 4, auto)).toBe('⠉⠛⠿⣿');
  });

  it('never uses ANSI escape codes and never exceeds the width', () => {
    const out = formatSparkline([1, 5 * K, 9 * K, 2, 7], 3, { inverted: true });
    expect(out).not.toContain('\u001B');
    expect([...out]).toHaveLength(3);
  });

  it('draws equal values equally tall in both directions', () => {
    const opts = { scaleMode: 'auto', max: K } as const;
    expect(formatSparkline([K], 1, opts)).toBe(formatSparkline([K], 1, { ...opts, inverted: true }));
  });
});
