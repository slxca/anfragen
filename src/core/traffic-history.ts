/** One point in time of the total throughput across all connections. */
export interface TrafficSample {
  bytesInPerSec: number;
  bytesOutPerSec: number;
}

export const DEFAULT_HISTORY_SIZE = 60;

/** Fixed-size ring buffer that keeps only the newest N samples. */
export class TrafficHistory {
  private readonly buffer: TrafficSample[] = [];
  private nextIndex = 0;

  constructor(private readonly capacity: number = DEFAULT_HISTORY_SIZE) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError('capacity must be a positive integer');
    }
  }

  /** Adds a sample; once full, the oldest sample is overwritten. */
  push(sample: TrafficSample): void {
    // Frozen copy: callers can't mutate stored history, and later changes to
    // their object can't leak in.
    this.buffer[this.nextIndex] = Object.freeze({ ...sample });
    this.nextIndex = (this.nextIndex + 1) % this.capacity;
  }

  /** Samples ordered from oldest to newest. */
  samples(): TrafficSample[] {
    if (this.buffer.length < this.capacity) return [...this.buffer];
    return [...this.buffer.slice(this.nextIndex), ...this.buffer.slice(0, this.nextIndex)];
  }

  get size(): number {
    return this.buffer.length;
  }
}

/**
 * Moves `current` toward `target` by factor `alpha` (0 = stay, 1 = jump),
 * so the UI can animate between the slow OS adapter ticks.
 */
export function smoothValue(current: number, target: number, alpha: number): number {
  const clamped = Math.min(1, Math.max(0, alpha));
  return current + (target - current) * clamped;
}

/**
 * Per-tick smoothing factor for a fixed time constant, so the animation looks
 * the same at 10 ms and at 100 ms refresh intervals.
 */
export function smoothingAlpha(intervalMs: number, timeConstantMs: number): number {
  if (timeConstantMs <= 0) return 1;
  return 1 - Math.exp(-intervalMs / timeConstantMs);
}

/**
 * Mean rates over the newest `window` samples (the part of the graph that is
 * on screen). Returns zeros when there are no samples.
 */
export function rollingAverage(
  samples: readonly TrafficSample[],
  window: number,
): { avgIn: number; avgOut: number } {
  const recent = samples.slice(-Math.max(1, Math.floor(window)));
  if (recent.length === 0) return { avgIn: 0, avgOut: 0 };
  const sum = (pick: (s: TrafficSample) => number): number =>
    recent.reduce((total, s) => total + pick(s), 0) / recent.length;
  return { avgIn: sum((s) => s.bytesInPerSec), avgOut: sum((s) => s.bytesOutPerSec) };
}

/** Longest time one tick may advance the animation; a stalled loop must not jump. */
export const MAX_TICK_MS = 250;

/** Elapsed time of one tick, bounded so a freeze or system sleep can't distort the math. */
export function clampTickMs(elapsedMs: number, fallbackMs: number): number {
  if (!(elapsedMs > 0)) return fallbackMs;
  return Math.min(elapsedMs, MAX_TICK_MS);
}
