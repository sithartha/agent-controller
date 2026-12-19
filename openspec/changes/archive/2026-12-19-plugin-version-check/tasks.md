# Tasks

## 1. Plugin version reporting and compatibility metadata

- [x] 1.1 Add a plugin version helper that reads `plugin/package.json` (works from repo and packaged layouts) and include `pluginVersion` in the bridge `/state` snapshot and `/status` response; keep `/state` additive for older clients. Add plugin tests asserting the version matches `package.json` and that unauthorized responses remain `401`; verify with `cd plugin && npm test`.
- [x] 1.2 Bump the plugin version in `plugin/package.json` for this change, document `pluginVersion` as an optional field in `contract/contract.json` (schema/fixture if applicable) and `contract/README.md`, and update `docs/compatibility.md` to name the new plugin version for the current app row. Verify with `cd contract && node --test`, `./scripts/package-plugin.sh`, and `cd plugin && npm test`.
- [x] 1.3 Update `skills/agent-controller-setup/SKILL.md` with the explicit plugin-update procedure (compatibility row, `install-plugin.sh --app-version <app> --plugin-version <required> --force`, preserve pairing, verify contract, remind OpenCode restart) and cover the update path in `skills/agent-controller-setup/references/troubleshooting.md` if needed. Verify with `./scripts/package-skill.sh` and a read-through of the skill steps.

## 2. App plugin version check and update request

- [x] 2.1 Add `app/src/pluginVersion.ts` with `REQUIRED_PLUGIN_VERSION` matching the updated plugin version and a pure semantic-version compatibility helper (`missing`, `unparseable`, older, equal, newer); add tests for all cases in `app/test/pluginVersion.test.ts`. Verify with `cd app && npm test && npm run typecheck`.
- [x] 2.2 Extend snapshot/state parsing in `app/src/bridgeClient.ts` (and `Snapshot` type in `app/src/events.ts` as needed) with optional `pluginVersion`; add a pure `buildPluginUpdatePrompt(requiredVersion)` and a request action that creates a session via `POST /sessions` then sends the update prompt via `POST /prompt` using the existing bridge endpoints. Add tests for snapshot parsing, prompt content (no secrets), and start+prompt request flow in `app/test/bridgeClient.test.ts`/`app/test/sessionActions.test.ts`. Verify with `cd app && npm test && npm run typecheck`.
- [x] 2.3 Wire plugin version tracking into `app/src/useBridge.ts` (`pluginVersion` from snapshots, per-connection dismissal, compatibility/outdated state, ask-agent-update action with busy/error/sent state) and expose it to `App.tsx`; add tests for the pure state/reducer helpers if extracted. Verify with `cd app && npm test && npm run typecheck`.

## 3. Dashboard warning UI

- [x] 3.1 Add a `PluginUpdateWarning` card in `app/src/components.tsx` showing the required plugin version, detected version when known, the mismatch-may-cause-errors warning, and two buttons: **Ask agent to update** (busy/error/sent feedback) and **I'll update myself** (dismiss). Add theme-aware styles in `app/src/styles.ts` for base/HUD themes. Verify with component tests in `app/test/dashboard.test.tsx` and `cd app && npm run test:components`.
- [x] 3.2 Render the warning on the dashboard in `app/App.tsx` only when connected, outdated, and not dismissed, and ensure it clears automatically when a compatible version is reported. Verify with component rendering tests for outdated/compatible/dismissed states and `cd app && npm run test:components && npm run typecheck`.

## 4. Integration checks

- [x] 4.1 Run `cd plugin && npm test`, `cd contract && node --test`, `cd app && npm test && npm run test:components && npm run typecheck`, and `./scripts/package-plugin.sh`.
- [x] 4.2 Validate the change artifacts: `openspec validate plugin-version-check --strict`.
