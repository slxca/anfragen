import { Box } from 'ink';
import type { UpdateInfo } from '../../core/version.js';
import type { Totals } from '../model/totals.js';
import type { ScaleMode } from '../sparkline.js';
import { getGraphWidth } from '../layout.js';
import { Header } from './Header.js';
import { LiveTrafficGraph } from './LiveTrafficGraph.js';

interface TopPanelProps {
  totals: Totals;
  paused: boolean;
  ready: boolean;
  toast: string | undefined;
  scaleMode: ScaleMode;
  refreshMs: number;
  columns: number;
  update: UpdateInfo | null;
}

/** Title/totals header plus the live traffic graph. */
export function TopPanel(props: TopPanelProps) {
  const { totals, paused, ready, toast, scaleMode, refreshMs, columns, update } = props;
  return (
    <>
      <Header totals={totals} paused={paused} ready={ready} toast={toast} update={update} />
      <Box marginBottom={1}>
        <LiveTrafficGraph
          inPerSec={totals.inPerSec}
          outPerSec={totals.outPerSec}
          refreshMs={refreshMs}
          paused={paused}
          width={getGraphWidth(columns)}
          scaleMode={scaleMode}
        />
      </Box>
    </>
  );
}
