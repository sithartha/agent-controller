# Proposal

## Why

Two problems make the session card hard to read while an agent works:

- In dark themes (notably the HUD themes), shell/tool output falls back to unstyled default black text on a dark surface and is unreadable.
- Starting a shell/tool call overwrites the session's activity state, and a snapshot resync rebuilds history from only the latest activity text, so previously visible agent messages disappear from the card. New messages after the command should add to the history, while earlier messages remain accessible during execution.

## What Changes

- Keep agent activity messages as a separate, bounded history from tool execution state in the bridge. Tool start/output/end updates (`currentTool`, shell counts, live output lines) SHALL NOT overwrite or clear activity messages.
- Include recent activity history in the bridge session snapshot as an additive optional field so reconnect and periodic snapshot sync preserve earlier messages instead of collapsing them to the latest text; old clients ignore the extra field, and an older bridge without it falls back to local history.
- In the app, preserve activity history across tool events and snapshot updates; new agent messages after a shell command append/update the card's recent history while earlier messages remain available via the existing history control.
- Style the shell/tool output block (command and output lines) for every theme, including dark HUD themes, using theme text/surface/accent tokens with at least 4.5:1 text contrast; add automated contrast coverage across all skins.
- Keep the shell command/output as a separate live block on the session card; it does not become an activity message that replaces the conversation context.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `mobile-companion-app`: Recent activity history, accessible interface baseline, and a session shell-output block — preserve history through tool/shell activity and snapshot sync, and require readable shell/tool output in every theme.
- `opencode-mobile-bridge`: Agent state snapshot and session activity event — retain and expose bounded recent agent activity history separately from tool state, and never replace activity messages with tool names/output.

## Impact

- `plugin/src/activity.js` (and bridge snapshot/tests): track bounded agent activity history, stop tool events overwriting activity, include history in snapshots; contract session schema gets additive optional `activityHistory` field.
- `app/src/events.ts`, `app/src/components.tsx`, `app/src/useBridge.ts` (as needed): preserve/merge history on events and snapshots, keep shell output separate, show earlier messages.
- `app/src/styles.ts`, `app/src/theme.ts`, `app/test/contrast.test.ts` and session-card tests: add tool-output styles to HUD themes and verify contrast across all themes.
- `contract/contract.json` and fixtures/tests for additive optional session history; backwards compatibility for older bridge snapshots and clients.
