# Proposal

## Why

When the user opens an agent's activity message in the full-message modal there is no way
to copy it, forcing manual selection. A one-tap copy action with clear animated
confirmation lets users reuse agent output elsewhere without leaving the modal.

## What Changes

- Add a **Copy** button at the bottom of the full agent message modal alongside Close.
- On press, copy the full raw message text to the device clipboard and show an animated
  confirmation (label/icon morph and spring/opacity transition), respecting the system
  reduced-motion setting.
- Keep the confirmation briefly and reset the button (or show a copy error state if the
  clipboard write fails) without closing the modal.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mobile-companion-app`: adds a full-message copy action with clipboard copy and
  animated confirmation to the per-session message modal.

## Impact

- App: `app/src/components.tsx` (`MessageModal` and copy animation), `app/src/styles.ts`
  if any new style keys are needed, `app/test/setup.ts` mock for `expo-clipboard`,
  `app/test/dashboard.test.tsx` component tests.
- No bridge, contract, native dependency, or platform configuration changes; `expo-clipboard`
  is already a dependency.
