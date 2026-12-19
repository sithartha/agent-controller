# Design

## Context

OpenCode's model list exposes each model with a `variants` collection. In the running
OpenCode v2 API these are entries such as `none`, `low`, `medium`, `high`, `xhigh`, and
`max`, usually carrying `settings.reasoningEffort` and/or a `body` override (for example
DeepSeek's `none` variant disables thinking). `ModelRef` on the wire and in the app
already carries an optional `variant`, `normalizeModel` already renders a selected model
as `provider/id#variant`, and the switch/start endpoints already pass the model object
through to OpenCode. What is missing is discovery of the variants in `/options`, the
choice in the app's mode & model switcher, and preserving the variant when session state
is hydrated.

## Goals / Non-Goals

**Goals:**

- Discover and expose each model's effort variants through the existing `/options`
  response without breaking clients that ignore the new field.
- Let a user choose a model's effort both when starting a new session and when switching
  an existing session's model, and send the chosen `variant` with the model reference.
- Keep the selected effort visible in the session's model identifier (`#variant`) and
  across bridge restarts via hydration.

**Non-Goals:**

- Changing how OpenCode resolves or applies variant settings; the bridge only discovers
  and forwards variant IDs.
- Adding effort configuration to the OpenCode config or helper side.
- Exposing non-effort OpenCode settings as separate controls; OpenCode's model variants
  are the source of truth for the offered choices.

## Decisions

**1. Add an optional `variants: string[]` to each model in `/options`.**
The options response stays `{ agents: string[], models: ModelRef[] }` where each model is
`{ providerID, id, name?, variant?, variants?: string[] }`. `variants` contains the
variant IDs in the order OpenCode reports them, deduplicated and non-empty; when a model
has no variants the field is omitted. This is additive: the app can keep using the
existing model shape, and models without variants behave exactly as before.
*Alternative:* expand every model into one row per variant. Rejected because it clutters
the model list and loses the model → effort hierarchy the user expects.

**2. Treat OpenCode's model variants as the effort choices, without hardcoding names.**
The plugin maps the raw model `variants` collection (`Array<{ id, ... }>` as returned by
OpenCode v2, tolerating a string array or object map for compatibility) to variant IDs.
We do not filter on a fixed list like `low/medium/high`: providers vary (`none`, `xhigh`,
`max`, etc.), and OpenCode already decides which variants a model supports. If a model
reports variants, the app presents them as effort choices; if it reports none, the
effort step is skipped.

**3. Preserve the full model reference with variant everywhere sessions are updated.**
The existing optimistic `session.meta` event, `makeSwitchApplier`, `makeStartApplier`,
and `normalizeModel` already handle `variant` through the model object. The hydration
path is the gap: it currently formats only `providerID/id`. Extract/share the same
model-formatting logic so hydrated sessions keep `#variant` when OpenCode reports one.
`switchModel` and `start` continue to receive `{ providerID, id, variant? }` unchanged.

**4. App UX: effort is a conditional second step inside `SwitcherModal`.**
The modal already holds the agent/model selection state in `App.tsx` (`startDraft` for a
new session, `switcherSession` for an existing one). Give the modal a local selected
model/pending state: tapping a model without variants immediately reports the model as
today; tapping a model with variants reveals an "Effort" list for that model (with the
currently active variant checked when editing an existing session), and choosing an
effort calls `onSelectModel({ providerID, id, variant })`. The start flow then sends the
model (with variant) to `/sessions`; the switch flow sends it to `/switch`. For a draft,
store the pending model and variant until the effort is chosen so the session is not
created twice. Variant labels are the variant IDs with simple presentation capitalization
(or the raw ID when it is already meaningful) and accessibility labels include the model
and effort.

*Alternative:* show a variant submenu after the modal closes (a separate modal). Rejected
because it adds another transition and duplicates the modal's loading/error handling.

## Risks / Trade-offs

- **OpenCode `variants` shape could differ across plugin API versions** → normalize both
  arrays (of strings or objects with `id`/`name`) and object maps in the plugin, and ignore
  malformed entries rather than failing `/options`.
- **Forcing an effort choice could surprise users whose model has variants but whose
  preferred behavior is the model default** → only show the effort step when the model
  exposes variants, list all of them as reported (including `none` where provided), and
  keep models without variants as one-tap selections. The current variant is
  preselected/visible when editing an existing session.
- **Hydration may not have a variant in `session.model`** → format helper falls back to
  `provider/id` when no variant or `variant === "default"`, matching `normalizeModel`.
- **Existing tests/fixtures assume minimal model objects** → keep `variants` optional in
  TypeScript types and test fixtures, and add new focused tests without rewriting old
  expectations unnecessarily.

## Migration Plan

No data migration or server change is required. Ship the plugin and app together so the
app can display `variants` returned by `/options`; older apps continue to ignore the
additive field, and newer apps gracefully handle bridges that do not send it. Rollback is
simply reverting the plugin/app changes; session model strings without variants remain
valid.
