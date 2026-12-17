/** ANSI sequences for the alternate screen buffer (what vim/htop use). */
const ENTER_ALT_SCREEN = '\x1b[?1049h';
const LEAVE_ALT_SCREEN = '\x1b[?1049l';
const HIDE_CURSOR = '\x1b[?25l';
const SHOW_CURSOR = '\x1b[?25h';
const CLEAR_AND_HOME = '\x1b[2J\x1b[H';

/** Erases the visible screen and moves the cursor to the top-left corner. */
export function clearViewport(stream: NodeJS.WriteStream = process.stdout): void {
  stream.write(CLEAR_AND_HOME);
}

/**
 * Switches to the alternate screen so the user's shell history is untouched
 * and Ink can never leave duplicated lines behind in the scrollback.
 * Returns an idempotent restore function.
 */
export function enterAlternateScreen(stream: NodeJS.WriteStream = process.stdout): () => void {
  if (!stream.isTTY) return () => undefined;
  stream.write(ENTER_ALT_SCREEN + CLEAR_AND_HOME + HIDE_CURSOR);
  let restored = false;
  return () => {
    if (restored) return;
    restored = true;
    stream.write(SHOW_CURSOR + LEAVE_ALT_SCREEN);
  };
}
