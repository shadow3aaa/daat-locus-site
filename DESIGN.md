# Design Notes

## What the site represents (`dl-next`)

- **Daat Locus** is a local-first AI session workbench built with Rust, the custom GPU-rendered **Tessera** UI stack, and a Lean 4 formally verified backend kernel (`DL.Runtime.verified`).
- It targets Windows, macOS, Linux, Android, and Web (`wasm32-unknown-unknown`) at `/app/`, where SQLite persists over OPFS sync workers, secrets stay in non-extractable IndexedDB WebCrypto `AES-GCM` keys, and commands execute in a warm-snapshotted `v86` Alpine Linux VM over `virtio-9p`.
- **Execution model:** OS filesystem write sandboxes are removed. Commands run directly under three modes (`Automatic`, `Confirm`, `Full Access`) backed by LLM risk review and scoped command memory (session or project). Rejected commands are marked explicitly unexecuted; uncertain side effects are never silently replayed.
- **Built-in browser:** Native system WebView (`tessera-webview`) embedded as a desktop split pane or mobile workspace view with bottom-sheet tabs, one-click human takeover / hand-back, `@page` context attachment, and `snapshot_epoch`-fenced DOM actions.
- **Cross-device sessions:** Sessions stay bound to the device that owns their working directory and shell. Paired devices connect with single-use 10-minute `dl-pair://v1` invites over `(DeviceId, epoch)`-fenced E2EE WebSocket channels (LAN direct or blind relay) to browse online sessions and fork any history point into an independent local session.

## Aesthetic direction

- Palette derived from `dl-app`'s default `monet_seed = 0x3E5D9A` paired with warm stone neutrals in light mode (`#f6f5f1`) and cool charcoal in dark mode (`#0e1013`).
- Straightforward sans-serif headings (`IBM Plex Sans` + `Noto Sans Variable`, weight 600, tight tracking, no italics) and `IBM Plex Mono` for commands, identifiers, and protocol metadata.
- Architectural 1px hairlines and a subtle micro-grain surface overlay instead of numbered uppercase kickers, pulsing-dot pills, glowing borders, gradient headline text, or grid backgrounds.
- Brand wordmarks, favicon, terminal-mode SVGs (`automatic.svg`, `confirm.svg`, `full-access.svg`), and avatars (`orbit.svg`, `kite.svg`) come directly from the Daat Locus repository.

## Page structure

1. **Topbar** — Wordmark, section anchors, theme toggle, language toggle (`zh-CN` / `en`), GitHub link, and `/app/` Web launch button.
2. **Hero** — Plain headline, runtime summary, primary `/app/` launch CTA, native install anchor, and Apache-2.0 platform line.
3. **Interactive Workbench** — Working HTML/CSS/JS specimen of `dl-next` with terminal mode switching, confirmation actions, shared browser takeover, `@page` draft attachment, and cross-device session forking.
4. **Execution & Shared Browser** — Command review table and `tessera-webview` handoff mechanics.
5. **Devices & Cross-Device Fork** — Pairing/epoch semantics and protocol diagram.
6. **Architecture & Guarantees** — `DL.Runtime.verified`, Tessera UI, WASM + `v86` Linux, and Models / Search / MCP.
7. **Install & Launch** — Platform matrix, `/app/` entry, and copyable `dl-next` build commands.
