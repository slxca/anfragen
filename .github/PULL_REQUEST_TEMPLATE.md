## Summary

<!-- Describe what this PR changes and why. Link the related issue if applicable. -->

Fixes #

## Type of Change

- [ ] Bug fix (non-breaking change fixing an issue)
- [ ] New feature (key binding, filter, column, platform adapter)
- [ ] UI / layout improvement
- [ ] Documentation update (`README.md`, `CONTRIBUTING.md`)
- [ ] Refactoring or test coverage improvement

## Quality & Architecture Checklist

- [ ] **Decoupling:** UI code depends only on the `NetworkSource` interface, never on a concrete adapter.
- [ ] **Code limits:** All modified/added files stay within ESLint limits (`<= 250` lines per file, `<= 35` lines per function, cyclomatic complexity `<= 6`, nesting depth `<= 2`).
- [ ] **Tests added:** Unit tests cover happy paths, boundary cases, and regressions.
- [ ] **Local verification passes:** `npm run lint && npm run typecheck && npm test && npm run build` exits with `0`.
- [ ] **Documentation updated:** `README.md` reflects any changed key bindings, flags, or supported platforms.

## Contributor Disclosure

- [ ] I have personally reviewed every line of this diff and can explain every design and implementation decision in my own words.
- [ ] I confirm that this contribution is submitted under the terms of the [Apache License 2.0](LICENSE).
