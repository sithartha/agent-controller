# Design

## Context

The full-message modal is `MessageModal` in `app/src/components.tsx`, rendered by
`ActivityCard` when the user taps a message card. It shows the text with `LinkText` inside
a scroll view and a bottom action row containing only Close. `expo-clipboard` is already
used by the app for copying diagnostics, and `app/src/ui.tsx` provides `useReducedMotion`,
`PressableScale`, `FadeIn`, together with `DURATION`/`EASE` motion tokens.

## Goals / Non-Goals

**Goals:**

- Copy the full raw message text from the modal with one tap and keep the modal open.
- Provide unmistakable, polished animated feedback on success, with a reduced-motion path.
- Keep error handling visible without losing the message.

**Non-Goals:**

- Copying individual links or formatted/rich text; the plain message text is copied.
- Sharing, editing, or exporting messages to other apps.
- Changing how activity cards or history are rendered outside the modal.

## Decisions

**1. Bottom action row with Copy and Close.**
In `MessageModal`'s existing `confirmActions` row, add a primary **Copy** button before the
secondary **Close** button. Copy uses `Clipboard.setStringAsync(text)` with the exact modal
text (not the decoded link spans), and closes neither the modal nor its scroll position.

**2. Copy state machine and animation.**
Local state in `MessageModal`: `copyState: "idle" | "copied" | "error"`. On press, await
`Clipboard.setStringAsync(text)`; on success set `copied`, animate the button/check icon
with a short spring or timing transition (e.g. scale 0.85→1 + opacity fade of a "Copied"
label/check, using the existing motion tokens) and schedule a timer (around 1.5s) to
return to `idle`; clear the timer on unmount. If `useReducedMotion()` is true, skip the
animated values and switch the label/state immediately. On rejection/throw set `error` and
show a short failure message in the modal without changing the message text; the user can
retry.

Implementation can be a small `CopyMessageButton` inside `MessageModal` using
`Animated.Value` with `useNativeDriver: true`, or `PressableScale` + an animated
confirmation badge; keep the animation transform/opacity-only for performance. Add a
`accessibilityLiveRegion="polite"` status text so the copied/failed result is announced.

**3. Tests.**
Mock `expo-clipboard` in `app/test/setup.ts` with a `setStringAsync` jest mock. Extend the
existing full-message modal test in `app/test/dashboard.test.tsx` to assert the Copy
button exists, invokes `Clipboard.setStringAsync(longMessage)`, keeps the modal open, and
shows the copied confirmation; add tests for reset after timers and failure message. No
native rebuild is required because the dependency is already linked.

## Risks / Trade-offs

- **Animation test flakiness with fake timers** → use deterministic state/label assertions
  and advance Jest fake timers; avoid depending on native Animated driver internals.
- **Clipboard permission/clipboard failure** → catch errors and show an inline failure
  message while keeping the modal usable.
- **Label change shifting button width** → keep a stable minimum width or fixed action
  layout so Copy/Close do not jump during the confirmation animation.
