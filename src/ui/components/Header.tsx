import { Box, Text } from 'ink';
import { formatRate } from '../../core/format.js';
import { theme } from '../theme.js';
import type { Totals } from '../model/totals.js';

interface HeaderProps {
  totals: Totals;
  paused: boolean;
  /** False until the first sample arrived. */
  ready: boolean;
  /** Short status message such as "saved file.json"; shown for a moment. */
  toast?: string | undefined;
}

/** Top bar: app name, live/paused status and totals. Filters live in the footer. */
export function Header({ totals, paused, ready, toast }: HeaderProps) {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box gap={2}>
        <Text bold color={theme.accent}>anfragen</Text>
        {paused ? <Text color={theme.warn}>● paused</Text> : <Text color={theme.muted}>● live</Text>}
        {toast && <Text color={theme.accent} wrap="truncate-end">{toast}</Text>}
      </Box>
      <Box gap={2}>
        <Text>↓ {formatRate(totals.inPerSec)}</Text>
        <Text>↑ {formatRate(totals.outPerSec)}</Text>
        <Text color={theme.muted}>{ready ? `${totals.count} connections` : 'starting…'}</Text>
      </Box>
    </Box>
  );
}
