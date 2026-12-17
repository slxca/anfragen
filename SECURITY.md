# Security Policy

## Supported Versions

Security fixes are backported only to the latest minor release line while `anfragen` is in `0.x` development:

| Version | Supported          |
| ------- | ------------------ |
| 0.1.x   | :white_check_mark: |
| < 0.1.0 | :x:                |

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues, discussions, or pull requests.

Instead, report vulnerabilities privately via GitHub Security Advisories:

- **Report URL:** https://github.com/slxca/anfragen/security/advisories/new

Please include as much of the following as possible so the issue can be reproduced quickly:

- Affected `anfragen` version, Node.js version and OS (macOS / Linux)
- Crafted `nettop` / `ss` output or a process / host name that triggers the issue
- Description of the security impact (for example, command injection, terminal escape sequence injection via process names or hostnames, or child processes that survive exit)

### Response & Disclosure Timeline

- **Acknowledgment:** You can expect an initial response within **72 hours**.
- **Assessment & Updates:** Once reproduced, you will receive status updates at least every **7 days** while a fix is prepared.
- **Coordinated Disclosure:** If accepted, a patched release and advisory will be published before public details are shared. If declined (for example, if the behavior is intentional or out of scope), you will receive a clear explanation.

## Scope & Security Model

`anfragen` is read-only. It spawns the system tools `nettop` (macOS, wrapped in `script`) or `ss` (Linux), parses their output, and performs reverse DNS lookups for remote addresses. It needs no root privileges, opens no listening sockets, and sends no data anywhere except those DNS queries.

- **In scope:** Command injection in the spawned tools, terminal escape sequence injection through untrusted process or host names, child processes left running after exit, and crashes caused by malformed tool output.
- **Out of scope:** Connections or processes that the operating system does not expose without root (for example other users' processes in `ss`), and the contents of reverse DNS answers themselves.
