import { Box, Text } from 'ink';
import type { UpdateInfo } from '../core/version.js';
import type { NetworkSource } from '../types.js';
import { ConnectionTable } from './components/ConnectionTable.js';
import { FooterHints } from './components/FooterHints.js';
import { TopPanel } from './components/TopPanel.js';
import { DetailDrawer } from './DetailDrawer.js';
import { SearchBar } from './SearchBar.js';
import { useUpdateInfo } from './hooks/useUpdateInfo.js';
import { useAppController } from './hooks/useAppController.js';
import { getMaxTableRows } from './layout.js';
import { detailFor } from './model/detail.js';
import { describeScreen } from './model/screen.js';
import { computeTotals } from './model/totals.js';
import { theme } from './theme.js';

interface AppProps {
  source: NetworkSource;
  refreshMs: number;
  /** Rows at or above this combined rate are highlighted. */
  alertBytesPerSec: number;
  /** Makes Ink forget its last frame so the next render is painted in full. */
  redraw: () => void;
  /** Background check for a newer release; resolves to null when up to date. */
  updateCheck: Promise<UpdateInfo | null>;
}

/** Root component: lays out the screen; all state and wiring live in useAppController. */
export function App({ source, refreshMs, alertBytesPerSec, redraw, updateCheck }: AppProps) {
  const update = useUpdateInfo(updateCheck);
  const { columns, rows, state, feed, view, toast } = useAppController(source, redraw);
  const selected = view.groups.find((g) => g.key === state.selectedKey);
  const parts = describeScreen(state, feed.error !== null, selected);
  const totals = computeTotals(view.visible);
  const detail = detailFor(state.detailOpen, selected, view.visible, state.groupMode, feed.totals);

  return (
    <Box flexDirection="column" paddingX={1} height={rows} overflow="hidden">
      <TopPanel
        totals={totals}
        paused={state.paused}
        ready={feed.ready}
        toast={toast}
        scaleMode={state.scale}
        refreshMs={refreshMs}
        columns={columns}
        update={update}
      />
      {feed.error && <Text color={theme.error} wrap="truncate-end">{feed.error.message}</Text>}
      {parts.showSearch && <SearchBar query={state.query} editing={state.searching} />}
      <ConnectionTable
        rows={view.rows}
        selectedKey={state.selectedKey}
        alertBytesPerSec={alertBytesPerSec}
        direction={state.direction}
        maxRows={getMaxTableRows(rows, parts.extraLines)}
        terminalWidth={columns}
        emptyMessage={feed.ready ? 'No connections match the filters.' : 'Waiting for data…'}
      />
      {detail && <DetailDrawer lines={detail} />}
      <FooterHints state={state} />
    </Box>
  );
}
