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
* **Small and keyboard-driven:** five keys, a dark-mode-friendly palette, no mouse, no config file.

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

 q quit  p pause  l local hidden  t proto all  i dir in+out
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

### Key bindings

| Key | Action |
| :--- | :--- |
| `q` | Quit |
| `p` | Pause / resume (freezes the view; collection resumes with the next sample) |
| `l` | Show / hide localhost connections (hidden by default) |
| `t` | Cycle protocol: all → TCP → UDP |
| `i` | Cycle direction: all → in → out |

The footer always shows the current filter values. With direction `in` or `out`, the RATE column shows only that direction; otherwise it shows the total with an arrow for the dominant direction.

### Columns

| Column | Meaning |
| :--- | :--- |
| `PROTO` | `TCP` or `UDP` |
| `PROCESS` | Owning process; `×N` means N identical connections were merged |
| `TARGET` | Remote hostname (reverse DNS, resolved in the background) or IP address |
| `PORT` | Remote port |
| `RATE` | Current throughput in B/s, KB/s or MB/s with `↓` incoming / `↑` outgoing |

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
  cli.ts            entry point, signal handling
  types.ts          Connection, NetworkFilter, NetworkSource
  adapters/         NetworkSource implementations (swappable)
    macos/          nettop: source.ts (process) + parser.ts
    linux/          ss: source.ts (process) + parser.ts
    shared.ts       counters -> rates, used by both
  core/             pure helpers: filter, format, address, reverse-DNS cache
  ui/               Ink UI; only knows the NetworkSource interface
    components/     Header, FooterHints, ConnectionTable, TableRow, columns
    hooks/          useConnections, useTerminalSize
    model/          keyboard state reducer, row grouping, totals
tests/              mirrors src/
```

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
