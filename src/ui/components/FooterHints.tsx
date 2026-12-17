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
  ];
}

/** Bottom bar: each key with its action and, for filters, the current value. */
export function FooterHints({ state }: { state: UiState }) {
  return (
    <Box marginTop={1} columnGap={2} flexWrap="wrap">
      {buildHints(state).map(({ key, label, value }) => (
        <Text key={key}>
          <Text color={theme.accent}>{key}</Text>
          <Text color={theme.muted}> {label}</Text>
          {value && <Text> {value}</Text>}
        </Text>
      ))}
    </Box>
  );
}
