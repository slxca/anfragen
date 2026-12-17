import { describe, expect, it } from 'vitest';
import { formatBytes, formatDuration, formatRate, padColumn, padColumnStart, truncate, truncateMiddle } from '../../src/core/format.js';

describe('formatRate', () => {
  it.each([
    [0, '0 B/s'],
    [512, '512 B/s'],
    [1024, '1.0 KB/s'],
    [1536, '1.5 KB/s'],
    [1024 * 1024, '1.0 MB/s'],
    [5.25 * 1024 * 1024, '5.3 MB/s'],
    [-5, '0 B/s'],
  ])('formats %d as %s', (input, expected) => {
    expect(formatRate(input)).toBe(expected);
  });
});

describe('truncate', () => {
  it('leaves short text untouched', () => {
    expect(truncate('abc', 5)).toBe('abc');
    expect(truncate('abcde', 5)).toBe('abcde');
  });

  it('cuts long text with an ellipsis within the width', () => {
    expect(truncate('abcdefgh', 5)).toBe('abcd…');
  });

  it('handles tiny widths', () => {
    expect(truncate('abc', 1)).toBe('…');
    expect(truncate('abc', 0)).toBe('');
  });

  it('does not split emoji', () => {
    expect(truncate('😀😀😀😀', 3)).toBe('😀😀…');
  });
});

describe('padColumn', () => {
  it('pads short text and truncates long text to exactly the width', () => {
    expect(padColumn('ab', 4)).toBe('ab  ');
    expect(padColumn('abcdef', 4)).toBe('abc…');
  });
});

describe('padColumnStart', () => {
  it('right-aligns and truncates', () => {
    expect(padColumnStart('443', 5)).toBe('  443');
    expect(padColumnStart('1234567', 4)).toBe('123…');
  });
});

describe('truncateMiddle', () => {
  it('keeps short text untouched', () => {
    expect(truncateMiddle('abc', 5)).toBe('abc');
  });

  it('keeps head and tail with exactly the requested width', () => {
    const cut = truncateMiddle('fe80::1435:527d:2981:3dc0', 12);
    expect(Array.from(cut)).toHaveLength(12);
    expect(cut.startsWith('fe80::')).toBe(true);
    expect(cut.endsWith('3dc0')).toBe(true);
    expect(cut).toContain('…');
  });
});

describe('formatBytes', () => {
  it('picks a readable unit', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(3 * 1024 ** 3)).toBe('3.0 GB');
  });
  it('treats negatives as zero', () => {
    expect(formatBytes(-5)).toBe('0 B');
  });
});

describe('formatDuration', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatDuration(42_000)).toBe('42s');
    expect(formatDuration(185_000)).toBe('3m 05s');
    expect(formatDuration(7_800_000)).toBe('2h 10m');
  });
  it('never goes negative', () => {
    expect(formatDuration(-1000)).toBe('0s');
  });
});
