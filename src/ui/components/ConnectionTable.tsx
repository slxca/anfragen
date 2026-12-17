import { Box, Text } from 'ink';
import { calculateTableWidths } from '../layout.js';
import { exceedsThreshold, type Row } from '../model/group.js';
import type { DirectionChoice } from '../model/state.js';
import { DataRow, HeaderRow } from './TableRow.js';
import { windowAround } from '../model/viewport.js';
import { theme } from '../theme.js';

interface ConnectionTableProps {
  /** Already grouped and sorted. */
  rows: readonly Row[];
  selectedKey: string | null;
  alertBytesPerSec: number;
  direction: DirectionChoice;
  maxRows: number;
  terminalWidth: number;
  /** Shown when there is nothing to list, e.g. "Waiting for data…". */
  emptyMessage: string;
}

/** Column-aligned list of grouped connections, capped to the available rows. */
export function ConnectionTable(props: ConnectionTableProps) {
  const { rows, selectedKey, alertBytesPerSec, direction, maxRows, terminalWidth, emptyMessage } = props;
  const widths = calculateTableWidths(terminalWidth);
  const selectedIndex = rows.findIndex((row) => row.key === selectedKey);
  const { shown, hidden } = windowAround(rows, maxRows, selectedIndex);
  return (
    <Box flexDirection="column">
      <HeaderRow widths={widths} />
      {shown.map((row) => (
        <DataRow
          key={row.key}
          row={row}
          widths={widths}
          direction={direction}
          selected={row.key === selectedKey}
          alert={exceedsThreshold(row, alertBytesPerSec)}
        />
      ))}
      {shown.length === 0 && <Text color={theme.muted} wrap="truncate-end">{emptyMessage}</Text>}
      {hidden > 0 && <Text color={theme.muted} wrap="truncate-end">… {hidden} more</Text>}
    </Box>
  );
}
