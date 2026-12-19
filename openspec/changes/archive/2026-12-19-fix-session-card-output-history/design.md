# Design

## Context

See `proposal.md` — Why.

Two concrete defects shape the approach:

1. `app/src/styles.ts` has `toolOutput`, `toolOutputLine`, and `toolOutputCommand` only in `createDefaultStyles`. The HUD factory (`createHudStyles`, used by Nerv and The Star Wars themes) does not define them, so `ToolOutputBlock` receives `undefined` styles and React Native falls back to default black text on the dark theme surface. Other factories inherit or spread the default styles, but there is no test that guarantees the shell-output styles exist with readable contrast in every skin.
2. Activity messages are stored in two different concepts at different layers:
   - `plugin/src/activity.js` only stores `lastActivity`. `session.tool.called` sets it to the tool name, and `session.text.ended` replaces it with the newest text. The snapshot contains no history.
   - `app/src/useBridge.ts` periodically calls `syncState()` (including after doorbells/reconnects), and `stateFromSnapshot()` rebuilds `activityHistory` from `lastActivity`. As a result, starting a shell tool or receiving a snapshot collapses the card history to `"shell"`/the latest tool state or to a single message.
   - `app/src/events.ts` already has an activity history reducer for live `session.activity` events, but snapshot replacement discards it, and `tool.started` writes the tool name into `lastActivity`.

## Goals / Non-Goals

**Goals:**

- Keep a bounded list of recent agent activity messages in the bridge and carry it through snapshots.
- Make tool/shell activity orthogonal to agent messages: tool events update tool/shell state only.
- Preserve local history in the app across live tool events and snapshot syncs, including compatibility with older bridges that do not send history.
- Keep shell command/output separate from activity cards and make it readable in every theme, including dark HUD themes.
- Add regression tests at plugin, contract parity, reducer, component, and theme-contrast levels.

**Non-Goals:**

- No new activity-message UI or history-count redesign beyond preserving existing recent-history controls.
- No change to assistant message generation or OpenCode event ingestion semantics beyond separating history from tool state.
- No changes to permissions/questions, notifications, BLE, helper, or Live Activity.
- No redesign of the HUD themes; this fixes missing/contrast styles within their existing palettes.

## Decisions

### 1. Agent messages and tool state are separate fields

In the bridge activity model, each session keeps:

- `lastActivity` — the latest agent activity text (existing observable field, never the tool name);
- `activityHistory` — a bounded array of recent agent messages, oldest to newest, capped consistently with the app's recent-history limit;
- existing tool fields (`currentTool`, `shells`, `toolLines`) for live tool state.

`session.text.ended` appends the new assistant message to `activityHistory` (deduplicating combined/duplicate text) while preserving the existing question-pending behavior for `lastActivity`. `session.tool.called`, `session.tool.success`, `session.tool.failed`, and shell output updates do not touch `lastActivity` or `activityHistory`. Starting a tool no longer clears the message context.

Alternative considered: have the app-only preserve history locally. Rejected because reconnect/snapshot replacement, background wake, and a fresh app launch would still lose history; the bridge owns the session state and must expose it in the snapshot.

### 2. Additive contract field

Extend the session snapshot schema/type with optional `activityHistory: string[]` (most recent last). `lastActivity` remains required and continues to carry the latest agent text. The change is additive and backward-compatible:

- old clients ignore the extra field;
- a new app receiving an old bridge snapshot falls back to its existing local history for known sessions, then to the latest activity text for a brand-new session;
- a new bridge keeps serving old clients with the existing required fields.

Update `contract/contract.json`, generated/shared app contract types, fixtures, and contract parity tests. No contract version break is required because no existing field changes type or meaning.

### 3. App state preserves history on events and snapshot merges

In `app/src/events.ts`:

- `session.activity` appends/merges new assistant messages into the bounded history; existing duplicate/combined-text handling is kept and tested.
- `tool.started` / `tool.ended` / `tool.output` update only tool state (`currentTool`, `shellCommand`, `toolLines`, shell count) and never write into `activityHistory` or replace `lastActivity`.
- Snapshot hydration accepts an optional previous state: if the snapshot session has `activityHistory`, use it; otherwise keep the previous local history for that session when present; otherwise seed from `lastActivity`. `useBridge.syncState()` and initial `fetchState` pass the current state into this merge instead of blindly replacing sessions.

The existing `ActivityHistory` component remains the only renderer of activity cards and keeps latest-by-default / reveal-earlier behavior. `ToolOutputBlock` remains a separate block on the session card.

### 4. Shared, theme-aware shell-output styles

Define the shell-output style block once (a small style factory/helper, e.g. `toolOutputStyles(t)`) and include it in every theme factory. Use theme tokens that already satisfy the app's contrast contract:

- block background: `t.badgeBg`; border: `t.border`;
- output lines and command: `t.badgeText` (command bold), monospace font so both are readable on `t.badgeBg` in light and dark themes, including HUD themes.

Export the helper (or expose the token values it uses) so a pure contrast test can iterate `SKINS` and verify `toolOutputLine`/`toolOutputCommand` foreground against `toolOutput` background ≥ 4.5:1, alongside a component test that renders `ToolOutputBlock` in a dark HUD theme and asserts the style is defined.

Alternative considered: only add the missing keys to `createHudStyles`. Rejected because the next theme factory could omit them again; one shared helper and a cross-skin test prevent regression.

## Risks / Trade-offs

- **[Duplicate messages when the bridge sends combined text and history]** → Keep the existing inclusion/dedup rule in the history reducer and cover combined snapshots/events with unit tests; normalize history before appending.
- **[Older bridge + newer app snapshot sync wipes history]** → Merge snapshots using local history as fallback when the snapshot omits `activityHistory`; add a regression test for `stateFromSnapshot` with and without history.
- **[History cap differs between plugin and app]** → Define one cap constant per side documented as consistent (aligned with the app's existing recent-history limit) and test trimming, ordering, and newest-last behavior.
- **[Snapshot resync still overwrites non-history tool state]** → Preserve existing snapshot authority for tool fields while only falling back for missing history; test periodic-sync scenario.
- **[Theme contrast test only checks theme tokens, not component styles]** → Export the shell-output style helper and test the actual foreground/background pair for every skin/variant in `contrast.test.ts`, plus a component test in the dark HUD theme.
- **[Changing `lastActivity` semantics breaks existing bridge tests expecting tool names]** → Update the affected plugin tests to assert tool state lives in `currentTool`/`toolLines` while `lastActivity` stays the latest agent message; keep snapshot required fields compatible.

## Migration Plan

No database or persisted-data migration. Deploy the plugin/bridge and app together (or app after bridge); old clients keep working with the additive field missing. Rollback is a code revert; no state is migrated, and sessions rebuild history from subsequent events/snapshots. No helper/BLE release is needed.
