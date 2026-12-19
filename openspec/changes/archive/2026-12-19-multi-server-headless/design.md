# Design

## Context

See `proposal.md - Why`. Today `app/src/useBridge.ts` owns one connection (`baseRef`,
`tokenRef`, one `BridgeStream`, one `appState`, one `connection`), `App.tsx` renders one
dashboard, `secureTokenStore.ts` stores a single token/theme/last-host, `BleClient`
connects one helper, and notifications/Live Activity are keyed globally. The Pi has been
prepared manually with plugin 0.1.3, `opencode.service` (systemd user + linger +
ExecStartPost warm-up so the plugin loads on boot), `agent-controller-helper.service`
(aarch64 build, BlueZ peripheral advertising), and loopback approval page on port 38964.

## Goals / Non-Goals

**Goals:**

- Keep multiple server connections live independently and expose one full dashboard page
  per server with swipe navigation.
- Persist server profiles/tokens/theme by server IP, migrating existing single-server data.
- Support headless pairing via SSH/helper CLI and an app add-server flow for manually
  added hosts such as the Pi.
- Keep existing bridge wire contract unchanged.

**Non-Goals:**

- Merging sessions from multiple servers into one combined list; each page remains one
  server, as requested.
- Aggregating Live Activity across servers; Live Activity follows the active page.
- Auto-updating helpers/plugins on remote servers from the app.
- Solving DHCP IP changes beyond documenting the per-IP theme tradeoff.

## Decisions

**1. Split `useBridge` into a ServerManager plus per-server runtimes.**
Introduce a `ServerProfile` model (`id`, `name`, `host`, `port`, `lastSeen`) persisted in
SecureStore/AsyncStorage and a `ServerRuntime` owned per profile containing connection
state, base/token refs, SSE stream, appState, pluginVersion/update state, lastUpdatedAt,
and reconnect/doorbell handlers. `ServerManager` owns profiles/active profile, migration
from the legacy single token/host/theme, add/remove, and shared network/notification/BLE
services. The runtime hook keeps the existing reducer and `applyEvent` logic unchanged so
each page continues using the current `SessionCard`, `HeroCard`, modals, and prompt
inputs.

**2. Persist themes by server IP (`themeByHost`).**
Store `themeByHost: Record<string, { skin, option }>` in secure/async storage keyed by the
server's host IP as requested. The existing global `SKIN_KEY`/`THEME_OPTION_KEY` migrates
to the current/first server's IP. Theme changes from Settings apply to the active page's
IP. Optional fallback on IP changes is deferred; the UI can show the server name/IP so
the user can re-pick a theme if DHCP moves the Pi.

**3. Horizontal pager over full dashboard pages.**
Render a horizontal `Animated.FlatList`/`ScrollView` with `pagingEnabled` containing one
`ServerPage` per profile; active index is persisted and reflected in the page indicator
and header server label. Each `ServerPage` supplies its own resolved theme to a
`Dashboard` component (extracted from the current AppScreen body) and keeps its modals,
scroll position, and prompt pickers local. Global UI (Tip, Demo, diagnostics, add-server
modal, settings) remains app-level; connection/theme controls in page settings operate
on that page's server. Swiping between pages does not rebuild streams.

**4. Per-server side channels.**
Notifications and permission/question identifiers are prefixed with the server id in the
notification registry (internal key) and include the server name in copy; tapping a
notification selects the matching page. Live Activity follows the active page's
`appState`/theme server. `BleClient` is refactored to scan/return multiple helper
candidates with identity + rendezvous, maintain a connection map keyed by server profile
(rendezvous IP maps to the profile), and route doorbells to the matching runtime; manual
LAN-only profiles simply have no BLE wake. `requestPluginUpdate` and prompt/model options
remain per runtime using each server's base/token.

**5. Headless pairing through helper loopback control + CLI.**
Extend the helper daemon's loopback server with `GET /pair/status` returning the current
pairing code and pending device (loopback only), and add CLI modes
`agent-controller-helper --pair-code`, `--pair-status`, `--pair-approve`, `--pair-deny`
that talk to the running helper over loopback (using the existing pending approval id
internally). The existing approval HTML page remains usable through
`ssh -L 38964:127.0.0.1:38964`. The app's manual add-server modal explains these two
headless paths and shows a waiting state while the request is pending; after approval it
stores the new profile token without touching existing profiles. `--selftest` covers
the CLI/loopback status and decision paths.

**6. Docs/skill update.**
Add a headless Linux/Raspberry Pi section to `skills/agent-controller-setup` and
`docs/install.md`: plugin package install, OpenCode systemd user unit with linger and
API warm-up, helper build/install and systemd user unit, BLE/LAN-only fallback, and
SSH-based pairing steps. The Pi provisioning already done in exploration is the
reference deployment; the skill gives repeatable commands for a fresh host.

## Risks / Trade-offs

- **Large `useBridge` refactor** → keep reducers/pure helpers intact and add focused
  manager/runtime tests; migrate one server first and preserve existing tests.
- **Storage migration errors** → read legacy keys first, write new profile/theme map,
  only remove legacy keys after successful write; keep a fallback default.
- **Two BLE helpers / identity collisions** → map by helper device id + rendezvous IP and
  verify rendezvous host matches profile; show BLE state per page.
- **Theme tied to DHCP IP** → document the limitation; UI shows which IP owns the theme.
- **Headless pairing security** → helper control endpoints and CLI only on loopback; the
  pairing code is still required for new pairings and helper never exposes tokens.
- **Multiple SSE streams/reconnect storms** → each runtime throttles independently; one
  offline server does not block another; keepalive churn is bounded.
- **Systemd/plugin lazy load on Pi** → documented ExecStartPost warm-up and helper
  `ExecStartPre` wait for bridge; verify after reboot.

## Migration Plan

On first launch, read legacy single-server token/host/port/name/theme and create Profile
#1 with the theme copied to its IP key; preserve existing data until new storage is
confirmed. Existing `/state`/`/options` endpoints remain compatible per server. Rollback
reverts app/helper changes; Pi's plugin/helper services remain independent of the app
change.
