import { Box, Text } from 'ink';
import { formatRate } from '../../core/format.js';
import { formatUpdateHint, type UpdateInfo } from '../../core/version.js';
import { theme } from '../theme.js';
import type { Totals } from '../model/totals.js';

interface HeaderProps {
  totals: Totals;
  paused: boolean;
  /** False until the first sample arrived. */
  ready: boolean;
  /** Short status message such as "saved file.json"; shown for a moment. */
  toast?: string | undefined;
  /** Set when a newer release is available. */
  update?: UpdateInfo | null | undefined;
}

/** Top bar: app name, live/paused status and totals. Filters live in the footer. */
export function Header({ totals, paused, ready, toast, update }: HeaderProps) {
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
      {update && <Text color={theme.warn} wrap="truncate-end">{formatUpdateHint(update)}</Text>}
    </Box>
  );
}
