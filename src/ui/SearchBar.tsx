import { Text } from 'ink';
import { theme } from './theme.js';

interface SearchBarProps {
  query: string;
  /** True while keystrokes still edit the query. */
  editing: boolean;
}

/** One line: the live query with a cursor, or the filter that stays active after Enter. */
export function SearchBar({ query, editing }: SearchBarProps) {
  if (editing) {
    return (
      <Text wrap="truncate-end">
        <Text color={theme.accent}>/ </Text>
        {query}
        <Text color={theme.accent}>▏</Text>
        <Text color={theme.muted}>  Enter keep · Esc clear</Text>
      </Text>
    );
  }
  return (
    <Text color={theme.muted} wrap="truncate-end">
      filter: <Text color={theme.accent}>{query}</Text>  (Esc clears)
    </Text>
  );
}
