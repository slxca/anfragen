import { Box, Text } from 'ink';
import type { UiState } from '../model/state.js';
import { theme } from '../theme.js';

interface Hint {
  key: string;
  label: string;
  /** Current setting, shown in the accent colour next to the label. */
  value?: string;
}

function buildHints(state: UiState): Hint[] {
  return [
    { key: 'q', label: 'quit' },
    { key: 'p', label: state.paused ? 'resume' : 'pause' },
    { key: 'l', label: 'local', value: state.hideLocalhost ? 'hidden' : 'shown' },
    { key: 't', label: 'proto', value: state.protocol },
    { key: 'i', label: 'dir', value: state.direction === 'all' ? 'in+out' : state.direction },
    { key: 's', label: 'scale', value: state.scale },
    { key: 'g', label: 'group', value: state.groupMode },
    { key: 'o', label: 'sort', value: state.sortBy },
    { key: 'd', label: 'domain', value: state.smartDomain ? 'smart' : 'raw' },
    { key: 'e', label: 'export' },
    { key: '/', label: 'search' },
    { key: '↑↓', label: 'select' },
    { key: '⏎', label: 'details' },
  ];
}

/** Bottom bar: each key with its action and, for filters, the current value. */
export function FooterHints({ state }: { state: UiState }) {
  return (
    <Box marginTop={1} columnGap={2} flexWrap="wrap" height={2} overflow="hidden">
      {buildHints(state).map(({ key, label, value }) => (
        <Text key={key} wrap="truncate-end">
          <Text color={theme.accent}>{key}</Text>
          <Text color={theme.muted}> {label}</Text>
          {value && <Text> {value}</Text>}
        </Text>
      ))}
    </Box>
  );
}
