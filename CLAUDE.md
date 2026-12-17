# anfragen – Project Rules

## Goal
Minimalist CLI tool showing live incoming/outgoing network traffic in the terminal (TypeScript / Node.js).

## Strict Code Quality Rules
- Clean Code & readability first: code must be understandable by a junior developer.
- Small units: max ~40 lines per function, max ~250 lines per file. Split early.
- Single responsibility: one clear job per module/function. Avoid clever one-liners or deep nesting (use early returns).
- Comments: explain *why* (non-obvious OS quirks, parsing logic, caching), not *what*. Add brief JSDoc only for exported functions/interfaces.
- Strict TypeScript (`strict: true`, no `any`).
- Architecture: strictly decouple `NetworkSource` adapters from UI/state so adapters can later be swapped (e.g. Rust binary).

## Testing & Verification
- Write focused unit tests (Vitest) for all parsers, filters, formatters, and caches.
- Run `npm test` and `npm run build` before finishing a task.
