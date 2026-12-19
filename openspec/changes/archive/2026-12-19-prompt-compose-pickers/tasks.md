# Tasks

## 1. Bridge prompt-options endpoint

- [x] 1.1 Add `GET /prompt-options` to `plugin/src/server.js` with `sessionID` query handling, authentication, and response `{ status, commands, skills, agents }`; validate the request returns `401` without a token and empty catalogs on partial failures. Verify with server tests in `plugin/test/server.test.js` and `cd plugin && npm test`.
- [x] 1.2 Implement compact OpenCode catalog discovery in `plugin/src/bridge.js` (commands, skills, non-hidden agents with `name` and optional `description`, accepting optional `sessionID`), stripping templates/content/system prompts and never calling file-list endpoints. Add focused plugin tests for mapping, deduplication, partial failure, and absence of file entries; verify with `cd plugin && npm test`.
- [x] 1.3 Add the new endpoint to `contract/contract.json`, mirror it in `app/src/contract.ts`, and document `/prompt-options` (query and compact payload) in `contract/README.md`. Verify with `cd contract && node --test` and `cd app && npm test`.

## 2. App prompt-options client and wiring

- [x] 2.1 Add `PromptOption`/`PromptOptions` types and `fetchPromptOptions` (including optional `sessionID` query and `promptOptionsUrl`) to `app/src/bridgeClient.ts`; expose a session-prompt loader through `app/src/sessionActions.ts`/`app/src/useBridge.ts` and wire it through `app/App.tsx` to `SessionCard`/`InlineInput`. Add client/session action tests for URL, query, payload mapping, and unauthorized/error behavior; verify with `cd app && npm test && npm run typecheck`.
- [x] 2.2 Update `app/src/DemoScreen.tsx` prompt wiring if needed so the demo session prompt composes with the same loader shape without network access. Verify with `cd app && npm test && npm run test:components`.

## 3. Prompt composer UI and pickers

- [x] 3.1 Rework `InlineInput` in `app/src/components.tsx` so session prompts render the multiline input above an action row with square `/` and `@` buttons (≥44pt targets) to the left of Send, while free-form question inputs keep their existing layout and do not show picker buttons. Add/adjust styles in `app/src/styles.ts` for every theme factory as needed. Verify with component tests in `app/test/dashboard.test.tsx` and `cd app && npm run test:components`.
- [x] 3.2 Add the scrollable prompt picker modal: `/` lists slash command cards, `@` lists Skills and Agents sections of cards, each card shows name + description, with loading/empty/error states; tapping a card inserts `/name` or `@name` into the prompt (preserving text with space separation) and closes the picker. Add component tests for both pickers, insertion, existing text preservation, loading/failure, and no project files; verify with `cd app && npm run test:components && npm run typecheck`.

## 4. Integration checks

- [x] 4.1 Run the full plugin, contract, and app suites: `cd plugin && npm test`, `cd contract && node --test`, and `cd app && npm test && npm run test:components && npm run typecheck`.
- [x] 4.2 Validate the change artifacts: `openspec validate prompt-compose-pickers --strict`.
