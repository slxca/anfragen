import { Text } from 'ink';
import { formatBytes, formatRate, padColumn, padColumnStart, truncate, truncateMiddle } from '../../core/format.js';
import { GAP, type ColumnWidths } from './columns.js';
import { rowRate, type Row } from '../model/group.js';
import type { DirectionChoice } from '../model/state.js';
import { theme } from '../theme.js';

/** Column titles; PORT and RATE are right-aligned like their values. */
export function HeaderRow({ widths }: { widths: ColumnWidths }) {
  return (
    <Text color={theme.muted} wrap="truncate-end">
      {padColumn('DIR', widths.dir)}
      {GAP}
      {padColumn('PROTO', widths.proto)}
      {GAP}
      {padColumn('PROCESS', widths.process)}
      {GAP}
      {padColumn('TARGET', widths.target)}
      {GAP}
      {padColumnStart('PORT', widths.port)}
      {GAP}
      {padColumnStart('RATE', widths.rate)}
      {widths.total > 0 && GAP + padColumnStart('TOTAL', widths.total)}
    </Text>
  );
}

const DIR_LABEL = { IN: 'IN', OUT: 'OUT', BOTH: '↕' } as const;
const DIR_COLOR = { IN: theme.incoming, OUT: theme.outgoing, BOTH: theme.muted } as const;

/** Subtly colored direction marker; matches the graph colors. */
function DirCell({ direction, width }: { direction: Row['direction']; width: number }) {
  return <Text color={DIR_COLOR[direction]}>{padColumn(DIR_LABEL[direction], width)}</Text>;
}

/** Process name plus a muted "×N" when several connections were merged. */
function ProcessCell({ row, width }: { row: Row; width: number }) {
  const suffix = row.count > 1 ? ` ×${row.count}` : '';
  const name = truncate(row.process, width - suffix.length);
  const padding = ' '.repeat(Math.max(0, width - name.length - suffix.length));
  return (
    <>
      <Text>{name}</Text>
      <Text color={theme.muted}>{suffix}</Text>
      {padding}
    </>
  );
}

interface DataRowProps {
  row: Row;
  widths: ColumnWidths;
  direction: DirectionChoice;
  selected: boolean;
  /** Rate is above the configured threshold. */
  alert: boolean;
}

function rateColor(alert: boolean, idle: boolean): string | undefined {
  if (alert) return theme.warn;
  return idle ? undefined : theme.accent;
}

/** One connection line; idle rows are dimmed so active ones stand out. */
export function DataRow({ row, widths, direction, selected, alert }: DataRowProps) {
  const { value, arrow } = rowRate(row, direction);
  const idle = value === 0;
  const rate = idle ? '0 B/s' : `${arrow} ${formatRate(value)}`;
  return (
    <Text dimColor={idle && !selected} backgroundColor={selected ? theme.selectedBg : undefined} wrap="truncate-end">
      <DirCell direction={row.direction} width={widths.dir} />
      {GAP}
      <Text color={theme.muted}>{padColumn(row.protocol, widths.proto)}</Text>
      {GAP}
      <ProcessCell row={row} width={widths.process} />
      {GAP}
      {padColumn(truncateMiddle(row.host, widths.target), widths.target)}
      {GAP}
      <Text color={theme.muted}>{padColumnStart(String(row.port), widths.port)}</Text>
      {GAP}
      <Text color={rateColor(alert, idle)} bold={alert}>{padColumnStart(rate, widths.rate)}</Text>
      {widths.total > 0 && (
        <Text color={theme.muted}>{GAP + padColumnStart(formatBytes(row.total), widths.total)}</Text>
      )}
    </Text>
  );
}
