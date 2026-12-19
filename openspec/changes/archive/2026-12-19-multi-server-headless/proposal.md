# Proposal

## Why

The app currently models one OpenCode server at a time: one address, one token, one SSE
stream, one snapshot, one theme, and one BLE helper. A user with both a MacBook and a
Raspberry Pi running OpenCode cannot watch or act on both without repeatedly
disconnecting and re-pairing. The Pi is also headless — there is no screen or local UI
to read a pairing code or tap an approval button — so connecting to it needs an
SSH-friendly, headless pairing path.

The Pi (`raspberrypi`, `192.168.1.204`) has been prepared for exploration with OpenCode,
the 0.1.3 plugin, a systemd user service, a built aarch64 helper, and BlueZ BLE
advertising. This change covers the app and helper changes needed to make multi-server
and headless use first-class.

## What Changes

- **Multiple server profiles in the app**: persist a list of Servers (MacBook, Pi, …),
  each with its own address/port, display name, per-server pairing token in SecureStore,
  connection status, SSE stream, sessions/pending state, plugin-version warning state,
  and reconnect loop. The existing single-server state and stored token/address migrate
  into the first profile.
- **Swipeable server screens**: show one complete dashboard page per server with its own
  theme; horizontal swipe switches pages (with a visible server/page indicator). The
  theme is stored per server IP (`themeByHost`) as requested and changing Settings on a
  page updates only that server's theme.
- **Server management**: add a server manually by address for headless/Pi hosts, add
  discovered helpers, switch pages, and remove/disconnect a server without affecting
  the others. Each server surfaces its own connection state and plugin-version warning.
- **Per-server notifications and wake**: notifications and actionable requests include
  the server identity, open the matching page, and resolve against the right bridge;
  BLE helper discovery/wake supports multiple helpers (a Pi helper can advertise BLE
  when available, otherwise Pi works LAN-only without background wake).
- **Headless pairing**: add helper CLI control (`--pair-code`, `--pair-status`,
  `--pair-approve`, `--pair-deny`) and loopback status support so a user with no screen
  can read the current code and approve a phone pairing request over SSH; the existing
  helper approval page remains available through an SSH tunnel. The app's add-server
  flow explains the headless pairing steps and waits for approval.
- **Documentation/skill**: document headless Linux/Raspberry Pi setup (plugin,
  systemd/linger service, helper service, pairing over SSH) under the setup skill and
  install docs.
- **Not breaking the wire contract**: each server remains an independent instance of the
  existing bridge contract; no bridge protocol change is required.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mobile-companion-app`: multi-server profiles and persistence, swipeable per-server
  screens, per-IP theme storage, per-server connection/notifications/plugin warning,
  and add/remove server flows including headless manual pairing.
- `companion-helper-platforms`: headless helper CLI control and loopback pairing status
  for servers without a local UI.
- `setup-skill`: headless Linux/Raspberry Pi installation and SSH-based pairing guidance.

## Impact

- App: `app/src/useBridge.ts` refactored into server-manager/per-server runtimes;
  `app/src/secureTokenStore.ts` and `app/src/tokenStore.ts` for profile/token/theme
  persistence and migration; `app/App.tsx` into a pager with `DashboardPage` per server;
  `app/src/components.tsx` server indicator/switcher/add-server modal; `app/src/bleClient.ts`
  multi-helper discovery/connection; notification/live-activity mapping by server; tests.
- Helper: `helper/src/main.rs`, `helper/src/loopback.rs` (JSON pairing status + CLI control
  commands), tests/selftest.
- Docs/skill: `skills/agent-controller-setup`, `docs/install.md`, compatibility notes;
  local Pi systemd setup becomes the reference headless deployment.
- No contract version bump required; each bridge speaks the existing wire contract.
