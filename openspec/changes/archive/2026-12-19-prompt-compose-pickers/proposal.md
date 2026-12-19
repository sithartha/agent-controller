# Proposal

## Why

When sending a follow-up prompt from the phone, the user can type free text but cannot
easily pick an OpenCode slash command, skill, or agent. The desktop TUI lets users open
picker lists for `/` commands and `@` mentions and insert the chosen item into the
prompt; the phone's prompt composer should offer the same discoverability without
scanning the project's files, which may be very large.

## What Changes

- Move the prompt composer's **Send** button below the text input and place two square
  buttons to its left: `/` and `@`.
- Tapping `/` opens a scrollable picker of OpenCode slash commands; each list item is a
  card with the command name and its description.
- Tapping `@` opens a scrollable picker of OpenCode skills and agents; each list item is
  a card with the item name and its description. Project file mentions are explicitly
  excluded so large repositories are never scanned or listed.
- Tapping an item in either picker inserts its token into the prompt field (`/name` for a
  command, `@name` for a skill or agent) and closes the picker while preserving existing
  prompt text.
- Expose the compact command, skill, and agent catalogs from the bridge through a new
  authenticated endpoint so the app does not need to know OpenCode's internals.
- The slash and mention pickers apply only to the session prompt input, not to free-form
  question answers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `opencode-mobile-bridge`: exposes the discovered slash commands, skills, and agents
  for prompt composition, with compact name/description items and no project file
  enumeration.
- `mobile-companion-app`: the session prompt composer places Send below the input with
  square `/` and `@` picker buttons beside it, shows scrollable item cards, and inserts
  the selected item into the prompt.

## Impact

- Bridge: `plugin/src/bridge.js`, `plugin/src/server.js`, `plugin/src/contract.js` (new
  prompt-options endpoint and OpenCode catalog discovery through the local service or
  plugin context); plugin tests for discovery, compact mapping, and no file access.
- App: `app/src/bridgeClient.ts`, `app/src/sessionActions.ts`, `app/src/useBridge.ts`,
  `app/src/components.tsx` (`InlineInput` layout and new picker modal),
  `app/src/styles.ts`, `app/App.tsx` (session prompt wiring); app and component tests.
- Contract: `contract/contract.json` endpoint declaration and `contract/README.md`
  documentation for the additive prompt-options payload.
- Non-goal: indexing, searching, or listing project files for `@` mentions.
