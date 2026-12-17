import { Box, Text } from 'ink';
import { formatRate, padColumnStart } from '../core/format.js';
import { rollingAverage, type TrafficSample } from '../core/traffic-history.js';
import { GRAPH_GAP, GRAPH_RATE_WIDTH } from './layout.js';
import { formatSparkline, scaleCeiling, type ScaleMode } from './sparkline.js';
import { theme } from './theme.js';

interface TrafficGraphProps {
  samples: readonly TrafficSample[];
  /** Number of sparkline cells; the label and rate columns come on top. */
  width: number;
  /** Stable scale from the caller; falls back to the visible maximum. */
  max?: number;
  scaleMode?: ScaleMode;
}

/** Fixed-width, right-aligned rate so the columns never shift between ticks. */
function rate(value = 0): string {
  return ' '.repeat(GRAPH_GAP) + padColumnStart(formatRate(value), GRAPH_RATE_WIDTH);
}

/**
 * Mirrored traffic graph: incoming grows upward, outgoing hangs downward,
 * so both meet on a shared baseline. Both rows share one scale to stay comparable.
 */
export function TrafficGraph({ samples, width, max, scaleMode = 'log' }: TrafficGraphProps) {
  const incoming = samples.map((s) => s.bytesInPerSec);
  const outgoing = samples.map((s) => s.bytesOutPerSec);
  const graphWidth = width;
  const visibleMax = max ?? Math.max(0, ...incoming.slice(-graphWidth), ...outgoing.slice(-graphWidth));
  const last = samples[samples.length - 1];
  const { avgIn, avgOut } = rollingAverage(samples, graphWidth);

  return (
    <Box flexDirection="column">
      <Box>
        <Text color={theme.incoming}>{'↓ IN  '}</Text>
        <Text color={theme.incoming}>{formatSparkline(incoming, graphWidth, { max: visibleMax, scaleMode })}</Text>
        <Text color={theme.muted} wrap="truncate-end">{rate(last?.bytesInPerSec)}</Text>
      </Box>
      <Box>
        <Text color={theme.outgoing}>{'↑ OUT '}</Text>
        <Text color={theme.outgoing}>
          {formatSparkline(outgoing, graphWidth, { inverted: true, max: visibleMax, scaleMode })}
        </Text>
        <Text color={theme.muted} wrap="truncate-end">{rate(last?.bytesOutPerSec)}</Text>
      </Box>
      <Text color={theme.muted} dimColor wrap="truncate-end">
        {`scale ${scaleMode} · avg ↓ ${formatRate(avgIn)} ↑ ${formatRate(avgOut)} · peak ${formatRate(scaleCeiling(scaleMode, visibleMax))}`}
      </Text>
    </Box>
  );
}
