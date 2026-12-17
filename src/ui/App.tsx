import { useReducer } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import { applyFilter } from '../core/filter.js';
import type { NetworkSource } from '../types.js';
import { ConnectionTable } from './components/ConnectionTable.js';
import { FooterHints } from './components/FooterHints.js';
import { Header } from './components/Header.js';
import { groupConnections } from './model/group.js';
import { initialUiState, keyToCommand, toFilter, uiReducer } from './model/state.js';
import { theme } from './theme.js';
import { computeTotals } from './model/totals.js';
import { useConnections } from './hooks/useConnections.js';
import { useTerminalSize } from './hooks/useTerminalSize.js';

/**
 * Lines around the table rows: header (2) + gap (1), table header (1),
 * "… N more" (1), footer gap + line (2) and one spare line, so the output is
 * always shorter than the terminal and Ink never has to clear the screen.
 */
const CHROME_ROWS = 8;

/** Root component: owns UI state, wires keys, and lays out the screen. */
export function App({ source }: { source: NetworkSource }) {
  const { exit } = useApp();
  const { columns, rows } = useTerminalSize();
  const [state, dispatch] = useReducer(uiReducer, initialUiState);
  const { connections, error, ready } = useConnections(source, state.paused);

  useInput((input) => {
    const command = keyToCommand(input);
    if (command?.type === 'quit') exit();
    else if (command) dispatch(command);
  });

  const visible = applyFilter(connections, toFilter(state));
  const errorRows = error ? 1 : 0;
  const maxRows = rows - CHROME_ROWS - errorRows;

  return (
    <Box flexDirection="column" paddingX={1}>
      <Header totals={computeTotals(visible)} paused={state.paused} ready={ready} />
      {error && <Text color={theme.error}>{error.message}</Text>}
      <ConnectionTable
        rows={groupConnections(visible)}
        direction={state.direction}
        maxRows={maxRows}
        terminalWidth={columns}
        emptyMessage={ready ? 'No connections match the filters.' : 'Waiting for data…'}
      />
      <FooterHints state={state} />
    </Box>
  );
}
