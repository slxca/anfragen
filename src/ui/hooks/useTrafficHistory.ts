import { useEffect, useRef, useState } from 'react';
import {
  TrafficHistory,
  clampTickMs,
  smoothValue,
  smoothingAlpha, type TrafficSample,
} from '../../core/traffic-history.js';

/** Time the displayed value needs to cover ~63% of a jump to a new target. */
const TIME_CONSTANT_MS = 300;
/** At 50 ms this is a ~12 s window; the graph shows the newest columns that fit. */
const HISTORY_SIZE = 240;

/**
 * Runs its own render clock: every `refreshMs` the displayed rate moves a
 * step toward the latest adapter totals and is stored in the history. This
 * keeps the graph moving between the slow adapter samples without extra polling.
 */
export function useTrafficHistory(
  target: TrafficSample,
  refreshMs: number,
  paused: boolean,
): readonly TrafficSample[] {
  const [samples, setSamples] = useState<readonly TrafficSample[]>([]);
  const history = useRef(new TrafficHistory(HISTORY_SIZE));
  const shown = useRef<TrafficSample>({ bytesInPerSec: 0, bytesOutPerSec: 0 });
  const latest = useRef({ target, paused });
  latest.current = { target, paused };

  useEffect(() => {
    let lastTick = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      // Real elapsed time, not the nominal interval: after a stalled event loop
      // the late tick catches up by a bounded amount instead of replaying history.
      const alpha = smoothingAlpha(clampTickMs(now - lastTick, refreshMs), TIME_CONSTANT_MS);
      lastTick = now;
      if (latest.current.paused) return;
      const goal = latest.current.target;
      shown.current = {
        bytesInPerSec: smoothValue(shown.current.bytesInPerSec, goal.bytesInPerSec, alpha),
        bytesOutPerSec: smoothValue(shown.current.bytesOutPerSec, goal.bytesOutPerSec, alpha),
      };
      history.current.push(shown.current);
      setSamples(history.current.samples());
    }, refreshMs);
    return () => clearInterval(timer);
  }, [refreshMs]);

  return samples;
}
