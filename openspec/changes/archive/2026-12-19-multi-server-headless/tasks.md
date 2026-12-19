# Tasks

## 1. Server profiles, persistence, and migration

- [x] 1.1 Add a `ServerProfile`/`ServerRuntime` model and persistence layer in `app/src` for multiple profiles (id, name, host, port, per-server token in SecureStore, active server id), including migration from legacy single token/host/name/theme keys into the first profile. Add pure unit tests for migration and profile token operations; verify with `cd app && npm test && npm run typecheck`.
- [x] 1.2 Add `themeByHost` persistence keyed by server IP with migration of the existing global theme and helpers to read/set a theme for a given host; add tests for per-IP isolation and persistence. Verify with `cd app && npm test && npm run typecheck`.
- [x] 1.3 Refactor `app/src/useBridge.ts` into a manager plus per-server runtime(s): independent connection state, SSE stream, snapshot, reconnect/backoff, plugin-version warning state, prompt/model/prompt-options loaders, and update-request action. Preserve existing single-server behavior and tests; add tests for two independent runtimes and one offline server. Verify with `cd app && npm test && npm run typecheck`.

## 2. Swipeable UI and server management

- [x] 2.1 Extract the current dashboard body into a reusable `DashboardPage`/`ServerPage` component that receives a server runtime + theme, and render a horizontal paging container with one page per profile, a server/page indicator, and persisted active index; ensure each page's modals/prompt inputs/plugin warning are scoped to that profile. Add component tests for two pages with independent themes and swipe/page selection; verify with `cd app && npm run test:components && npm run typecheck`.
- [x] 2.2 Apply Settings theme changes to the active server IP (`themeByHost`) instead of a global theme, and show the server name/IP in the page header/settings. Add tests verifying changing one page's theme leaves another page's theme unchanged; verify with `cd app && npm run test:components && npm run typecheck`.
- [x] 2.3 Add server management UI: add server manually by address/port, add via BLE-discovered helper, select page, remove/disconnect a profile; for manual/headless add show guidance to read the pairing code and approve over SSH/helper CLI, with a waiting-for-approval state that keeps existing connections alive. Add component/flow tests; verify with `cd app && npm run test:components && npm run typecheck`.

## 3. Per-server notifications, BLE, and Live Activity

- [x] 3.1 Key notifications/actionable resolution by server profile, include the server name in notification copy, and open/select the matching server page on notification tap; add tests for two servers producing same request IDs and notification target selection. Verify with `cd app && npm test && npm run typecheck`.
- [x] 3.2 Extend `app/src/bleClient.ts` (and manager wiring) to discover multiple helper peripherals, expose identity/rendezvous candidates, connect per profile, and route doorbells/rendezvous refresh by profile; keep LAN-only/manual profiles usable without BLE. Add unit tests for candidate mapping/routing; verify with `cd app && npm test && npm run typecheck`.
- [x] 3.3 Make Live Activity follow the active server page's state/theme (documenting active-page behavior when multiple pages exist) and ensure switching pages updates it; add tests for active page switching. Verify with `cd app && npm test && npm run typecheck`.

## 4. Headless helper pairing controls and setup docs

- [x] 4.1 Add loopback JSON pairing status and CLI control modes to `helper` (`--pair-code`, `--pair-status`, `--pair-approve`, `--pair-deny`) for headless approval over SSH while keeping the approval page and loopback-only restriction. Add/extend helper tests and `--selftest`; verify with `cd helper && cargo test` (or `cargo run --release -- --selftest` on the Pi) and rebuild/install on Pi.
- [x] 4.2 Update `skills/agent-controller-setup` (+ install/troubleshooting docs) with a headless Linux/Raspberry Pi setup path: plugin install, systemd/linger OpenCode service with API warm-up, helper service build/install, BLE/LAN-only fallback, headless pairing over SSH/loopback page. Verify with `./scripts/package-skill.sh` and follow the steps on a fresh shell against the Pi.

## 5. Integration checks

- [x] 5.1 Run the full plugin, contract, and app suites: `cd plugin && npm test`, `cd contract && node --test`, `cd app && npm test && npm run test:components && npm run typecheck`; run helper selftest on the Pi and verify both Pi services and plugin version 0.1.3.
- [x] 5.2 Validate the change artifacts: `openspec validate multi-server-headless --strict`.
