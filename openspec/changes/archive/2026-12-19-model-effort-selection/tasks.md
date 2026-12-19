# Tasks

## 1. Bridge options discovery and variant forwarding

- [x] 1.1 In `plugin/src/bridge.js`, extend the model option mapping in `makeOptionsApplier` to report `variants` from OpenCode's model objects (`Array<{id,...}>`, string arrays, or object maps) as a deduplicated non-empty `string[]`, omitting the field when none exist. Verify with a focused plugin test for models with and without variants and run `cd plugin && npm test`.
- [x] 1.2 Normalize model hydration in `plugin/src/bridge.js` so seeded sessions keep the active `#variant` in `session.model` using the same formatting rules as `normalizeModel`. Verify with a hydration test covering a session with and without a variant and run `cd plugin && npm test`.
- [x] 1.3 Ensure start and switch paths forward `model.variant` unchanged (including optimistic `session.meta` updates and `makeStartApplier`/`makeSwitchApplier`), and add plugin tests asserting the forwarded model ref and updated snapshot model identifier. Verify with `cd plugin && npm test`.
- [x] 1.4 Update `contract/README.md` to document the additive `variants` field on `/options` model entries and show a variant-bearing `/sessions` or `/switch` example. Verify with `cd contract && node --test`.

## 2. App model/effort data flow

- [x] 2.1 In `app/src/bridgeClient.ts` (and related types in `app/src/sessionActions.ts`) extend model option types with optional `variants?: string[]` while keeping `ModelRef.variant?: string`; ensure `fetchOptions` retains variants and `postStart`/`postSwitch` serialize a model's `variant`. Add/extend tests in `app/test/bridgeClient.test.ts` and `app/test/sessionActions.test.ts`; verify with `cd app && npm test && npm run typecheck`.
- [x] 2.2 Update `app/src/DemoScreen.tsx` demo model options to include at least one model with effort variants so the switcher demo exercises the new step (optional sample data change). Verify with `cd app && npm test && npm run test:components`.

## 3. App effort selection UI

- [x] 3.1 Update `SwitcherModal` in `app/src/components.tsx` to accept model entries with optional `variants`, show an effort selection step/list when the chosen model has variants (checking the variant parsed from `currentModel`), call `onSelectModel` with `variant` on choice, and keep one-tap selection for models without variants. Verify with component tests in `app/test/dashboard.test.tsx` and run `cd app && npm run test:components`.
- [x] 3.2 Update `app/App.tsx` start/switch handlers so start drafts and session switches carry the selected model variant through `startSession`/`switchSession`, and current effort is derived from the session's `provider/id#variant` model string. Verify with app tests for the start and switch payloads and run `cd app && npm test && npm run test:components && npm run typecheck`.

## 4. Integration checks

- [x] 4.1 Run the full plugin, contract, and app test/typecheck suites: `cd plugin && npm test`, `cd contract && node --test`, and `cd app && npm test && npm run test:components && npm run typecheck`.
- [x] 4.2 Validate the change artifacts: `openspec validate model-effort-selection --strict`.
