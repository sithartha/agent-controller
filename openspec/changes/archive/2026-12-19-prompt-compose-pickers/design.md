# Design

## Context

See `proposal.md - Why`. The session prompt field is `InlineInput` in
`app/src/components.tsx`, rendered for inactive sessions from `SessionCard`; the same
component is reused for free-form question answers, where prompt pickers are not wanted.
The plugin bridge already discovers agents and models through its OpenCode context and
serves them on `/options`; OpenCode's local service exposes command (`/api/command`),
skill (`/api/skill`), and agent (`/api/agent`) catalogs with names and descriptions.

## Goals / Non-Goals

**Goals:**

- Provide compact `/` (commands) and `@` (skills + agents) catalogs to the phone.
- Rework the session prompt composer so Send sits below the input with square `/` and `@`
  buttons to its left.
- Show a scrollable picker of cards (name + description) and insert the chosen token into
  the prompt on tap.

**Non-Goals:**

- Listing, indexing, searching, or reading project files for mentions; the project may be
  arbitrarily large.
- Executing slash commands directly or changing how OpenCode resolves prompt text after
  the phone sends it; the app only inserts tokens into the prompt.
- Adding picker buttons to free-form question answer fields.
- Searching/typeahead filtering inside the picker list in this change.

## Decisions

**1. Add `GET /prompt-options` with three compact catalogs.**
The endpoint returns `{ status, commands, skills, agents }`, each an array of
`{ name, description? }`. It is authenticated like other LAN endpoints and accepts an
optional `sessionID` query parameter to forward session context to discovery. Slash
command templates, skill content/body, agent system prompts, and all file-system data
are intentionally stripped; file endpoints are never called. This keeps the payload small
and guarantees large projects are not scanned.
*Alternative:* reuse `/options`. Rejected because `/options` is the mode/model switcher
payload and prompt catalogs have different scoping (session location) and lifecycle.

**2. Discover catalogs independently and tolerate partial failures.**
When `sessionID` is supplied the provider accepts and logs it for location-aware
discovery; catalogs themselves are loaded in parallel from OpenCode's local service
`/api/command`, `/api/skill`, and `/api/agent` endpoints. Each mapping is wrapped
separately so a failure in one catalog yields an empty list for that catalog while the
others still return; entries are trimmed, deduplicated by name, hidden agents are
skipped, and descriptions are kept when provided. Skills and agents come from their
OpenCode catalogs (non-hidden agents; skills as reported); no `/api/fs/*` call is made.

**3. Prompt composer layout and picker component.**
`InlineInput` gains an optional `promptOptions` loader/context. For the session prompt it
renders a column: full-width multiline `TextInput` on top, then an action row below with
square `/` and `@` buttons (minimum 44×44 touch targets, theme-aware borders/backgrounds)
on the left and the Send button to their right. Question answer inputs omit the loader
and keep the previous compact layout.

Pressing `/` or `@` opens a modal picker (`PromptPickerModal`) with a bounded scrollable
`ScrollView`:
- `/` shows one list of command cards.
- `@` shows skills and agents grouped under "Skills" and "Agents" headings.
- Each card shows the item name prominently and its description below when present.
- While loading it shows a spinner/loading text; on failure or empty catalog it shows a
  clear message while keeping the modal closable and the typed prompt unchanged.
- Tapping a card closes the picker and inserts `/name ` or `@name ` into the prompt text:
  existing text is preserved, a separating space is added only when needed so tokens do
  not run into adjacent text, and the field stays ready for further typing.

The picker state lives inside `InlineInput` so it is local to each prompt field. The
loader is wired from `useBridge` through `App.tsx` → `SessionCard` → `InlineInput` using
the existing base URL/token refs and the new `fetchPromptOptions` client call.

**4. Contract and app mirrors stay in sync.**
Add `promptOptions: "/prompt-options"` to `contract/contract.json`, mirror it in
`app/src/contract.ts` (parity test), and document the request/payload in
`contract/README.md`. The app URL helper and `fetchPromptOptions` consume the contract
endpoint.

## Risks / Trade-offs

- **Catalog size (many skills/commands)** → return only name/description and render a
  bounded scrollable list; no file enumeration by design.
- **Location-scoped commands/skills** → pass `sessionID` from the composer and fall back
  to OpenCode's default location when the session location is unavailable; discovery
  errors still leave available catalogs usable.
- **Touch targets and keyboard overlap** → modal picker renders above the keyboard and
  buttons use minimum 44×44 targets; closing the picker restores the prompt field.
- **Question answer inputs accidentally gaining prompt buttons** → `InlineInput` picker
  controls are opt-in via a loader prop only passed by the session prompt caller; tests
  cover free-form question input without `/` and `@`.

## Migration Plan

Additive endpoint and UI change. Deploy plugin and app together for the full experience;
older apps ignore the new endpoint and newer apps show empty/error states if the bridge
does not provide it. No stored data migration; rollback is reverting the plugin/app/contract
changes.
