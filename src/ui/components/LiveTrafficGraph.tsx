import { useRef } from 'react';
import { useTrafficHistory } from '../hooks/useTrafficHistory.js';
import { decayPeak, type ScaleMode } from '../sparkline.js';
import { TrafficGraph } from '../TrafficGraph.js';

/** Peak decay per tick at the default 50 ms refresh; scaled for other rates. */
const PEAK_DECAY = 0.96;
const DECAY_REFERENCE_MS = 50;

interface LiveTrafficGraphProps {
  inPerSec: number;
  outPerSec: number;
  refreshMs: number;
  paused: boolean;
  width: number;
  scaleMode: ScaleMode;
}

/**
 * Owns the fast render clock so only the graph redraws every tick,
 * not the whole table.
 */
export function LiveTrafficGraph(props: LiveTrafficGraphProps) {
  const { inPerSec, outPerSec, refreshMs, paused, width, scaleMode } = props;
  const samples = useTrafficHistory(
    { bytesInPerSec: inPerSec, bytesOutPerSec: outPerSec },
    refreshMs,
    paused,
  );
  const scale = useRef(0);
  const visible = samples.slice(-width);
  const observed = Math.max(0, ...visible.map((s) => Math.max(s.bytesInPerSec, s.bytesOutPerSec)));
  scale.current = decayPeak(scale.current, observed, PEAK_DECAY ** (refreshMs / DECAY_REFERENCE_MS));
  return <TrafficGraph samples={samples} width={width} max={scale.current} scaleMode={scaleMode} />;
}
