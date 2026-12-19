# Design

## Context

See `proposal.md - Why`. The plugin currently reports `{ connected, activeSessionCount }`
on `/status` and `model.snapshot()` on `/state`, with no version. The app connects by
calling `fetchState` (`/state`) and then opening the SSE stream; reconnects and
doorbells call `syncState`, which also uses `fetchState`. The plugin is packaged with its
`package.json`, and the setup skill already has an `install-plugin.sh` capable of
replacing an existing installation in place (`--force`) while preserving the loader and
pairing store.

## Goals / Non-Goals

**Goals:**

- Report the running plugin version from the bridge and compare it with the version the
  app requires during connection/resync.
- Show a clear warning naming the required version, with the mismatch consequence, and
  two actions: ask an agent to update via the setup skill, or dismiss to update manually.
- Trigger the agent update using existing bridge endpoints so it works even against an
  older plugin that does not know about the new version check.
- Define the plugin-update path in the setup skill and keep compatibility docs in sync.

**Non-Goals:**

- Automatically updating the plugin without user action or restarting OpenCode from the
  phone.
- Blocking connection or disabling approvals/session controls while the plugin is
  outdated; the warning is non-blocking.
- Comparing helper or app versions; only the OpenCode plugin version is checked.

## Decisions

**1. `pluginVersion` in `/state` and `/status`.**
Add a small version helper that reads the plugin's own `package.json` (present in both
the repository and packaged plugin) and expose its `version` as `pluginVersion` on the
`/state` snapshot and `/status` response. It is additive/optional in the contract; older
plugins simply omit it. The app keeps the snapshot field and updates its view on every
`syncState`/`fetchAndStream`.

**2. App required version and comparison.**
Add `app/src/pluginVersion.ts` with `REQUIRED_PLUGIN_VERSION` (bumped to match the new
plugin package version in this change) and a pure semantic-version comparator:
missing/unparseable installed version is incompatible; a version whose numeric
major/minor/patch is `>=` the required version is compatible. The required version is
shown verbatim in the warning. Bump `plugin/package.json` to the new version and update
`docs/compatibility.md` in the same change.

**3. Warning UI and state.**
`useBridge` tracks `pluginVersion` from snapshots and a per-connection dismissal flag
(`pluginWarningDismissed`). On connect, if connected and the version is incompatible, the
dashboard shows a `PluginUpdateWarning` card above the session area with the required
version, the detected version when known, and the text that mismatched versions may
cause errors. Actions:
- **Ask agent to update** calls a new action (`requestPluginUpdate`) that uses the
  existing `POST /sessions` to create a session titled for the update and then
  `POST /prompt` with a generated prompt asking the agent to update the Agent Controller
  plugin to the required version using the `agent-controller-setup` skill, preserving
  pairing and restarting OpenCode when done. The prompt contains only the required
  version and skill instructions—never tokens or secrets. While pending show a busy label;
  on success show "Asked the agent to update the plugin" and keep the warning available
  until the plugin reports a compatible version; on failure show an error and allow retry.
- **I'll update myself** sets the dismissal flag for the current connection only; the
  warning reappears on a new connection/launch if the plugin is still outdated.
The warning derives from the latest snapshot, so it clears automatically once a
compatible version is reported.

Using existing `/sessions` + `/prompt` rather than a new update endpoint is deliberate:
the server being updated may be an older plugin that cannot implement a new endpoint.

**4. Skill update path.**
Extend `skills/agent-controller-setup/SKILL.md` with an explicit update instruction: when
asked (by the app warning or the user) to update to a required plugin version, read the
compatibility row, run `install-plugin.sh --app-version <app-version> --plugin-version
<required-version> --force`, verify the bundled contract, keep pairing, and tell the
user to restart OpenCode. The existing script's staging/checksum/contract checks already
protect the installed plugin on a bad archive.

## Risks / Trade-offs

- **Old plugin omits `pluginVersion`** → treated as outdated and warning shown; update
  action still works through existing endpoints.
- **Agent update requires the setup skill on the Mac** → the prompt names the skill
  explicitly; if the skill is unavailable the agent reports it in the new session and the
  user can use the manual path.
- **Warning noise on every reconnect** → dismissal is per connection; compatible version
  clears it; warning is non-blocking.
- **Version drift between plugin package, app constant, and compatibility docs** → bump
  them together in one task and cover with a test that `REQUIRED_PLUGIN_VERSION` matches
  the documented current plugin version/constant.
- **App-created update session could use an unsuitable agent/model** → the existing
  session creation defaults apply; the prompt is self-contained and does not require
  tokens.

## Migration Plan

Plugin release bumps to the new package version and begins reporting `pluginVersion`.
Older plugins continue to work without the field; `GET /state` and `/status` remain
backward compatible. The app warning guides users to update the plugin; updating the
plugin in place preserves pairing, and after OpenCode restarts/reconnects the warning
clears. Rollback is reverting the app/plugin/docs changes; no persisted user data changes.
