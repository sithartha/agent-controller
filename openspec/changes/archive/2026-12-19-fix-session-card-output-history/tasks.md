# Tasks

## 1. Contract and bridge activity history

- [x] 1.1 Add optional `activityHistory: string[]` to the session schema in `contract/contract.json`, update the shared TypeScript contract types/fixtures, and document the additive field in `contract/README.md`. Verify with `cd contract && node --test` and `cd app && npm test`.
- [x] 1.2 In `plugin/src/activity.js`, keep a bounded recent `activityHistory` per session, append `session.text.ended` messages, and stop `session.tool.called/success/failed` and shell output from overwriting `lastActivity` or changing the history; include `activityHistory` in snapshots. Update and add plugin tests for messages before/after shell and snapshot history. Verify with `cd plugin && npm test`.
- [x] 1.3 Confirm emitted stream events still match the contract and snapshot required fields, and add/update plugin tests for tool activity not replacing messages and history surviving snapshot requests. Verify with `cd plugin && npm test` and `cd contract && node --test`.

## 2. App activity history and card behavior

- [x] 2.1 Update `app/src/events.ts`: `stateFromSnapshot` accepts the previous local state and uses snapshot `activityHistory` when present, otherwise keeps existing local history before falling back to `lastActivity`; `tool.started`/`tool.ended`/`tool.output` only touch tool state; `session.activity` appends/merges bounded history. Add reducer tests for tool events, shell output, new message after shell, and snapshot with/without history. Verify with `cd app && npm test`.
- [x] 2.2 Update `app/src/useBridge.ts` snapshot sync paths (`syncState` and initial `fetchState`) to preserve local history via the merge from task 2.1 instead of replacing sessions blindly. Verify with `cd app && npm test && npm run typecheck`.
- [x] 2.3 Add component coverage in `app/test/dashboard.test.tsx` for the session card while a shell runs: previous activity cards remain accessible, new activity message becomes latest, and shell output stays in the dedicated block. Verify with `cd app && npm run test:components`.

## 3. Shell output styles across themes

- [x] 3.1 Extract/define shared shell-output styles (`toolOutput`, `toolOutputLine`, `toolOutputCommand`) and include them in every theme factory, including `createHudStyles` used by Nerv and The Force; use theme tokens with readable contrast (e.g. `badgeBg`/`badgeText`). Verify by rendering/inspecting styles across all `SKINS` and `cd app && npm run typecheck`.
- [x] 3.2 Extend `app/test/contrast.test.ts` to verify tool-output line and command foreground against the tool-output background are at least 4.5:1 for every skin and variant, and add a dashboard Jest test that renders the shell-output block in a dark HUD theme. Verify with `cd app && npm test && cd app && npm run test:components`.
- [x] 3.3 Update any affected theme docs/tests that enumerate required style keys so a missing theme style fails a test rather than silently falling back to default black. Verify with `cd app && npm test`.

## 4. Integration checks

- [x] 4.1 Run the full plugin, contract, and app test/typecheck suites. Verify with `cd plugin && npm test`, `cd contract && node --test`, and `cd app && npm test && npm run test:components && npm run typecheck`.
- [x] 4.2 Validate the change artifacts. Verify with `openspec validate fix-session-card-output-history --strict`.
