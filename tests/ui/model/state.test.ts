import { describe, expect, it } from 'vitest';
import { initialUiState, keyToCommand, toFilter, uiReducer } from '../../../src/ui/model/state.js';

describe('uiReducer', () => {
  it('toggles pause and localhost', () => {
    const paused = uiReducer(initialUiState, { type: 'togglePause' });
    expect(paused.paused).toBe(true);
    const shown = uiReducer(initialUiState, { type: 'toggleLocalhost' });
    expect(shown.hideLocalhost).toBe(!initialUiState.hideLocalhost);
  });

  it('cycles protocol all -> TCP -> UDP -> all', () => {
    const seen = [initialUiState.protocol];
    let state = initialUiState;
    for (let i = 0; i < 3; i++) {
      state = uiReducer(state, { type: 'cycleProtocol' });
      seen.push(state.protocol);
    }
    expect(seen).toEqual(['all', 'TCP', 'UDP', 'all']);
  });

  it('cycles direction all -> in -> out -> all', () => {
    const seen = [initialUiState.direction];
    let state = initialUiState;
    for (let i = 0; i < 3; i++) {
      state = uiReducer(state, { type: 'cycleDirection' });
      seen.push(state.direction);
    }
    expect(seen).toEqual(['all', 'in', 'out', 'all']);
  });
});

describe('keyToCommand', () => {
  it('maps the documented keys, case-insensitively', () => {
    expect(keyToCommand('q')).toEqual({ type: 'quit' });
    expect(keyToCommand('P')).toEqual({ type: 'togglePause' });
    expect(keyToCommand('l')).toEqual({ type: 'toggleLocalhost' });
    expect(keyToCommand('t')).toEqual({ type: 'cycleProtocol' });
    expect(keyToCommand('i')).toEqual({ type: 'cycleDirection' });
  });

  it('ignores unbound keys', () => {
    expect(keyToCommand('x')).toBeUndefined();
  });
});

describe('toFilter', () => {
  it('omits the protocol for "all"', () => {
    expect(toFilter(initialUiState).protocol).toBeUndefined();
  });

  it('passes a concrete protocol and direction through', () => {
    const filter = toFilter({ ...initialUiState, protocol: 'UDP', direction: 'in' });
    expect(filter).toMatchObject({ protocol: 'UDP', direction: 'in' });
  });
});

describe('scale mode', () => {
  it('cycles log → auto → fixed → log with the s key', () => {
    expect(keyToCommand('s')).toEqual({ type: 'cycleScale' });
    const seen = [initialUiState.scale];
    let state = initialUiState;
    for (let i = 0; i < 3; i++) {
      state = uiReducer(state, { type: 'cycleScale' });
      seen.push(state.scale);
    }
    expect(seen).toEqual(['log', 'auto', 'fixed', 'log']);
  });
});
