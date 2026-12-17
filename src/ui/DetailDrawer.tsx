import { Box, Text } from 'ink';
import type { DetailLines } from './model/detail.js';
import { theme } from './theme.js';

/** Two-line panel for the selected row; each line is cut at the terminal edge, never wrapped. */
export function DetailDrawer({ lines }: { lines: DetailLines }) {
  return (
    <Box flexDirection="column" height={2} overflow="hidden">
      <Text wrap="truncate-end">{lines.identity}</Text>
      <Text color={theme.muted} wrap="truncate-end">{lines.usage}</Text>
    </Box>
  );
}
