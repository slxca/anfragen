# anfragen

Minimalist terminal UI that shows live network connections and their throughput.
Supports macOS (`nettop`) and Linux (`ss`). No root required.

```bash
npm install
npm run build
npm start
```

| Key | Action                        |
| --- | ----------------------------- |
| `q` | quit                          |
| `p` | pause / resume                |
| `l` | show / hide localhost         |
| `t` | cycle protocol (all/TCP/UDP)  |
| `i` | cycle direction (all/in/out)  |

## Architecture

```
src/
  cli.ts            entry point, signal handling
  types.ts          Connection, NetworkFilter, NetworkSource
  adapters/         NetworkSource implementations (swappable)
    macos/          nettop: source.ts (process) + parser.ts
    linux/          ss: source.ts (process) + parser.ts
    shared.ts       counters -> rates, used by both
  core/             pure helpers: filter, format, address, reverse-DNS cache
  ui/               Ink UI; only knows the NetworkSource interface
    App.tsx         root component
    components/     Header, FooterHints, ConnectionTable, TableRow, columns
    hooks/          useConnections, useTerminalSize
    model/          keyboard state reducer, row grouping, totals
tests/              mirrors src/
```
