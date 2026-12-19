# Proposal

## Why

OpenCode models can expose selectable reasoning-effort variants (for example `none`,
`low`, `medium`, `high`, `max`), but the phone bridge currently reports only the model
itself and the app offers no way to pick the variant. Users choosing an agent's model
from the phone therefore cannot select the model's effort setting, even when OpenCode
supports it. The wire and UI layers already have partial `variant` support, so this is a
small, additive follow-up.

## What Changes

- Report each model's available effort/variant choices from OpenCode in `GET /options`
  (for example `variants: ["low", "medium", "high"]`) when the model exposes them.
- Preserve the selected variant when starting a new session or switching a session's
  model, forwarding `model.variant` to OpenCode's `switchModel`.
- Include the active variant in hydrated/restored session model identifiers so the card
  keeps showing `provider/model#variant` after a bridge restart.
- In the phone app's mode & model switcher (used both for starting a session and
  switching a session), show an effort choice when the selected model reports effort
  variants, and send the chosen variant with the model selection. Models without effort
  variants keep the current direct selection flow.
- Document the additive `variants` field in the shared contract README and cover the
  bridge and app behavior with tests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `opencode-mobile-bridge`: Agent and model options and switching now includes model
  effort variants, forwards the selected variant, and preserves it in snapshots after
  hydration.
- `mobile-companion-app`: Starting a session and switching an agent's model now offer
  the model's effort choices when supported and send the chosen effort with the model.

## Impact

- Bridge: `plugin/src/bridge.js` (`makeOptionsApplier`, model option mapping, hydration);
  plugin tests for options discovery and variant switching.
- App: `app/src/bridgeClient.ts` (`SessionOptions`/`ModelRef` types and request payloads),
  `app/src/components.tsx` (`SwitcherModal` effort step/selector), `app/App.tsx`
  (start/switch selection flow), `app/src/DemoScreen.tsx` demo options; app tests for
  model/effort selection and request payloads.
- Contract: `contract/README.md` documents the additive model `variants` field and
  variant-aware switch/start payload example. No breaking wire change; existing clients
  and models without variants remain compatible.
