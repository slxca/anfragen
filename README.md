# anfragen

[![CI](https://github.com/slxca/anfragen/actions/workflows/ci.yml/badge.svg)](https://github.com/slxca/anfragen/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/anfragen)](https://www.npmjs.com/package/anfragen)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Sponsor](https://img.shields.io/github/sponsors/slxca?label=Sponsor&logo=github&color=ea4aaa)](https://github.com/sponsors/slxca)

A minimalist terminal UI that shows **live incoming and outgoing network traffic per process** on **macOS** and **Linux**. No root, no packet capture, no configuration.

## Why `anfragen`?

"Which app is talking to the internet right now, and to whom?" usually means opening Activity Monitor, parsing `lsof` output, or installing a packet sniffer that needs `sudo`. `anfragen` answers it in one command:

* **Per process, per connection:** protocol, process name, target host, port and current rate.
* **Zero setup:** reads the data your OS already exposes (`nettop` on macOS, `ss` on Linux). Runs without root privileges.
* **Readable by default:** busiest connections first, idle ones dimmed, identical connections merged (`claude ×5`), IP addresses resolved to hostnames in the background.
* **Small and keyboard-driven:** a dark-mode-friendly palette, no mouse, no config file.

### Example output

```text
$ npx anfragen

 anfragen  ● live
 ↓ 12.3 KB/s  ↑ 7.5 KB/s  46 connections

 PROTO PROCESS            TARGET                             PORT         RATE
 UDP   Spotify Helper ×2  35.186.224.28                       443  ↓ 19.6 KB/s
 TCP   Discord Canary     162.159.135.234                     443    ↓ 186 B/s
 TCP   webstorm           server-99-86-240…r.cloudfront.net   443    ↓ 994 B/s
 TCP   apsd               17.57.146.58                       5223        0 B/s

 q quit  p pause  l local hidden  t proto all  i dir in+out  s scale log …
```

---

## Quickstart

Requires `Node.js >= 22` on macOS or Linux (on Linux, `ss` from `iproute2` must be installed, which is the default on most distributions).

Run directly via `npx`:

```bash
npx anfragen
```

Or install it globally:

```bash
npm install -g anfragen
anfragen
```

On start, `anfragen` checks the npm registry for a newer release and shows a hint in the header and after quitting. Update with `npm install -g anfragen@latest`. Disable the check with `ANFRAGEN_NO_UPDATE_CHECK=1` (also off for `CI` / `NO_UPDATE_NOTIFIER`, and in `--json` mode).

### Features

* Live **↓ IN / ↑ OUT graph** (braille sparkline) with `log`, `auto` or `fixed` scale, plus rolling average and peak.
* **Group** by connection, process or target; **sort** by rate, total, process, target or port.
* **Session totals** per row (`TOTAL` column on terminals ≥ 100 columns) and a **detail drawer** with the full hostname, IP, PID, port, protocol, totals and active time.
* **Search** by process, host, IP, PID or port; the graph follows the filtered view.
* **Smart domains:** noisy cloud reverse-DNS names shorten to `googlecloud`, `aws-ec2` or `cloudfront`.
* **Alerts:** rows at or above a rate threshold (default 1 MB/s) are highlighted.
* **Export** the current view to JSON, or stream NDJSON for scripts (`--json`).
* Runs in the alternate screen and redraws cleanly on resize.

### Key bindings

| Key | Action |
| :--- | :--- |
| `↑` / `↓` | Select a row |
| `Enter` | Toggle the detail drawer for the selected row |
| `/` | Search (type to filter; `Enter` keeps the filter, `Esc` clears it) |
| `g` | Cycle grouping: connection → process → target |
| `o` | Cycle sort: rate → total → process → target → port |
| `d` | Toggle smart domain shortening |
| `s` | Cycle graph scale: log → auto → fixed |
| `l` | Show / hide localhost connections (hidden by default) |
| `t` | Cycle protocol: all → TCP → UDP |
| `i` | Cycle direction: all → in → out |
| `p` | Pause / resume (freezes the view and stops session totals) |
| `e` | Export the current view to `anfragen-export-<timestamp>.json` |
| `Esc` | Close the drawer, then clear a kept search |
| `q` | Quit |

While typing a search, every key is text, so `q` does not quit. The footer shows the current setting of each toggle.

### CLI flags

| Flag | Meaning |
| :--- | :--- |
| `--port <n>` | Only connections to remote port `n` |
| `--process <name>` | Only processes whose name contains `name` (case-insensitive) |
| `--interface <name>` | Reserved: the adapters don't report interfaces yet, so this exits with an error |
| `--json` | No UI: print one JSON snapshot per line (NDJSON) per tick; stop with `Ctrl+C` |
| `--refresh-ms <n>` | UI redraw interval, at least 10 (default 50) |
| `--alert-mb <n>` | Highlight rows at or above `n` MB/s (default 1) |

Flags accept `--flag value` or `--flag=value`.

```bash
anfragen --process chrome --port 443
anfragen --json | jq '.totals'
```

### Columns

| Column | Meaning |
| :--- | :--- |
| `DIR` | `IN`, `OUT` or `↕` for both |
| `PROTO` | `TCP` or `UDP` |
| `PROCESS` | Owning process; `×N` means N connections were merged |
| `TARGET` | Remote hostname (reverse DNS, resolved in the background) or IP address |
| `PORT` | Remote port |
| `RATE` | Current throughput with `↓` incoming / `↑` outgoing; with direction `in`/`out` only that direction |
| `TOTAL` | Bytes moved this session (wide terminals only) |

---

## How it works

| Platform | Source | Notes |
| :--- | :--- | :--- |
| macOS | `nettop` | Run under `script` so it flushes every line instead of in 64 KB blocks, which would delay the first screen by 10+ seconds. |
| Linux | `ss -tunpi` | Polled once per second. Without root, processes of other users show as `unknown`. |

Both tools report cumulative byte counters, so rates are computed from the difference between two samples. A connection seen for the first time shows `0 B/s` until the next sample.

The UI only knows the `NetworkSource` interface, so another data source (for example a Rust binary) can be plugged in without touching the UI. See [CONTRIBUTING.md](CONTRIBUTING.md) for the layout.

---

## Architecture

```text
src/
  cli.ts, cli-args.ts   entry point, flag parsing, signal handling
  json-mode.ts          headless NDJSON mode (no Ink)
  terminal-screen.ts    alternate screen helpers
  types.ts              Connection, NetworkFilter, NetworkSource
  adapters/             NetworkSource implementations (swappable)
    macos/ linux/       nettop / ss: source.ts (process) + parser.ts
    shared.ts           counters -> rates
  core/                 pure, UI-free logic: filter, launch-filter, group, sort,
                        session-totals, smart-domain, export, traffic-history,
                        dns-cache, format, address, direction
  ui/                   Ink UI; only knows the NetworkSource interface
    App.tsx             layout only; hooks/useAppController wires everything
    components/         Header, TopPanel, ConnectionTable, TableRow, FooterHints, ...
    hooks/              useConnections, useViewModel, useKeyboard, useExport, ...
    model/              UI state reducer, key routing, rows, selection, layout math
tests/                  mirrors src/
```

Data flows one way: adapter → `useConnections` (totals, DNS) → `useViewModel` (filter → group → sort → rows) → components. Everything below `ui/` is pure and unit-tested. `npm run lint` enforces small functions (≤ 35 lines, complexity ≤ 6) and files (≤ 250 lines).

---

## Privacy & permissions

`anfragen` is read-only. It spawns `nettop` or `ss`, parses their output and performs reverse DNS lookups for the remote addresses it shows. It opens no listening sockets and sends no data anywhere else. See [SECURITY.md](SECURITY.md) for the full model.

---

## Further documentation

* [CONTRIBUTING.md](CONTRIBUTING.md) — Local setup, strict lint/complexity rules, and PR guidelines
* [SECURITY.md](SECURITY.md) — Vulnerability reporting and security scope
* [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — Community guidelines

## License & Support

Licensed under [Apache-2.0](LICENSE). If `anfragen` is useful to you, consider supporting maintenance via [GitHub Sponsors](https://github.com/sponsors/slxca).
