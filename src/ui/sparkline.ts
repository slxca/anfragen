/**
 * Braille cells with both dot columns filled, 1-4 dot rows high. Braille has
 * no bottom/top-aligned partial blocks that render identically, so growing up
 * and hanging down are mirror images and no ANSI inverse video is needed
 * (inverse on block glyphs shows hairlines in many fonts).
 */
const UP = ['⣀', '⣤', '⣶', '⣿'] as const;
const DOWN = ['⠉', '⠛', '⠿', '⣿'] as const;
const LEVELS = UP.length;

/** How values map to bar height: logarithmic, linear on a rolling peak, or linear on a constant. */
export type ScaleMode = 'log' | 'auto' | 'fixed';

/** Bytes/s that fill a whole bar in 'fixed' mode. */
export const FIXED_SCALE = 1024 * 1024;
/** Smallest ceiling, so a trickle of background traffic never fills the graph. */
export const MIN_SCALE = 10 * 1024;

/** Ceiling (bytes/s) that a full-height bar stands for. */
export function scaleCeiling(mode: ScaleMode, max: number): number {
  const wanted = mode === 'fixed' ? FIXED_SCALE : max;
  return Math.max(MIN_SCALE, wanted);
}

/** Rolling peak: rises immediately, decays by `factor` per tick (e.g. 0.96). */
export function decayPeak(previous: number, observed: number, factor: number): number {
  return Math.max(observed, previous * factor);
}

export interface SparklineOptions {
  /** Defaults to 'log'. */
  scaleMode?: ScaleMode;
  /** Draw bars hanging down from the top instead of growing up from the bottom. */
  inverted?: boolean;
  /** Peak the scale is based on. Defaults to the largest visible value. */
  max?: number;
}

/** Bar height in dot rows (0..4). Any non-zero value gets at least one row. */
function toLevel(value: number, ceiling: number, mode: ScaleMode): number {
  if (!(value > 0)) return 0;
  const ratio = mode === 'log' ? Math.log1p(value) / Math.log1p(ceiling) : value / ceiling;
  return Math.min(LEVELS, Math.ceil(ratio * LEVELS));
}

function renderCell(level: number, inverted: boolean): string {
  if (level === 0) return ' ';
  return (inverted ? DOWN : UP)[level - 1] as string;
}

/**
 * Renders the newest `width` values as one row of braille characters,
 * right-aligned so the latest sample is always at the right edge.
 * Output is plain text: exactly `width` characters, no escape codes.
 */
export function formatSparkline(
  values: readonly number[],
  width: number,
  options: SparklineOptions = {},
): string {
  if (width <= 0) return '';
  const visible = values.slice(-width);
  const max = options.max ?? Math.max(0, ...visible);
  const mode = options.scaleMode ?? 'log';
  const ceiling = scaleCeiling(mode, max);
  const cells = visible.map((value) => renderCell(toLevel(value, ceiling, mode), options.inverted === true));
  return ' '.repeat(width - visible.length) + cells.join('');
}
