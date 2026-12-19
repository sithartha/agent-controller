# Tasks

## 1. Message modal copy action

- [x] 1.1 In `app/src/components.tsx`, add a **Copy** button at the bottom of `MessageModal` alongside Close that calls `expo-clipboard`'s `setStringAsync` with the full raw message text, keeps the modal open, and exposes an accessible status/label (`Copy message`, copied/failure feedback). Add any needed theme-aware styles in `app/src/styles.ts`. Verify with component tests in `app/test/dashboard.test.tsx` and `cd app && npm run test:components`.
- [x] 1.2 Add the copy confirmation animation (scale/opacity/check or label transition using existing motion tokens and native-driver-friendly transforms) with a timed reset to idle and a `useReducedMotion` fallback that skips motion; handle clipboard failure with a visible error message and retry. Verify with tests advancing fake timers for reset and failure in `app/test/dashboard.test.tsx`, and run `cd app && npm run test:components && npm run typecheck`.
- [x] 1.3 Add an `expo-clipboard` jest mock in `app/test/setup.ts`, and ensure the full-message modal test verifies Copy is shown, copies the exact message, keeps the modal open, and shows/reset confirmation; verify with `cd app && npm test && npm run test:components && npm run typecheck`.

## 2. Integration checks

- [x] 2.1 Run the full app and related suites: `cd app && npm test && npm run test:components && npm run typecheck` and `cd contract && node --test`.
- [x] 2.2 Validate the change artifacts: `openspec validate message-copy-button --strict`.
