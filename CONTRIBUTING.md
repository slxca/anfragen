# Contributing

Thanks for helping. anfragen is deliberately small and readable; please keep it that way.

## Setup

Node.js >= 22 is required.

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build
```

Run this before every PR. It must report nothing.

## Rules

- TypeScript, ESM only, `strict`. Relative imports use the `.js` extension.
- No `any`, no non-null assertions (`!`), no `eslint-disable` comments.
- ESLint limits apply to source and tests: 250 lines per file, 35 lines per function, complexity 6, nesting depth 2. Split code instead of disabling a rule; prefer early returns.
- Keep `NetworkSource` adapters (`src/adapters`) strictly decoupled from the UI (`src/ui`); the UI only knows the interface in `src/types.ts`, so a source can be swapped later.
- Keep side effects (child processes, DNS) in adapters and hooks. Parsers, filters, formatters and reducers stay pure.
- Every exported symbol gets a concise TSDoc comment. Add inline comments only for non-obvious OS quirks or parsing rules.
- Tests live in `tests/**`, mirroring `src/**`. Every parser, filter, formatter, cache and reducer needs tests for a positive and a negative case.

## Pull requests

Keep PRs focused, describe the behaviour change, and include tests. By contributing you agree that your contribution is licensed under Apache-2.0.
