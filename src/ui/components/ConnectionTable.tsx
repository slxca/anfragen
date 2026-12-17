import { Box, Text } from 'ink';
import { columnWidths } from './columns.js';
import { sortRows, type Row } from '../model/group.js';
import type { DirectionChoice } from '../model/state.js';
import { DataRow, HeaderRow } from './TableRow.js';
import { theme } from '../theme.js';

interface ConnectionTableProps {
  rows: readonly Row[];
  direction: DirectionChoice;
  maxRows: number;
  terminalWidth: number;
  /** Shown when there is nothing to list, e.g. "Waiting for data…". */
  emptyMessage: string;
}

/** Column-aligned list of grouped connections, capped to the available rows. */
export function ConnectionTable(props: ConnectionTableProps) {
  const { rows, direction, maxRows, terminalWidth, emptyMessage } = props;
  const widths = columnWidths(terminalWidth);
  const shown = sortRows(rows, direction).slice(0, Math.max(1, maxRows));
  const hidden = rows.length - shown.length;
  return (
    <Box flexDirection="column">
      <HeaderRow widths={widths} />
      {shown.map((row) => (
        <DataRow key={row.key} row={row} widths={widths} direction={direction} />
      ))}
      {shown.length === 0 && <Text color={theme.muted}>{emptyMessage}</Text>}
      {hidden > 0 && <Text color={theme.muted}>… {hidden} more</Text>}
    </Box>
  );
}
