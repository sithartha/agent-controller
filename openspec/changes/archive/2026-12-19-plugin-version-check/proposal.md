# Proposal

## Why

The phone app and the OpenCode plugin are released independently, and a phone can pair
with an older plugin running on the OpenCode server. Version mismatches can silently
break behavior, so the app should detect an outdated plugin on connection, tell the user
which plugin version the app requires, warn that mismatched versions can cause errors,
and offer a one-tap way to ask an agent to update the plugin using the setup skill or to
let the user update it manually.

## What Changes

- Report the running plugin's version from the bridge (`package.json` version) in the
  authenticated state/status responses; bump the plugin version for this feature and
  update the compatibility documentation accordingly.
- On connect, the app compares the server plugin version against the version required by
  the app. When the plugin version is missing, unparseable, or older than required, the
  app shows a persistent warning on the dashboard naming the required version (and the
  detected version when known) and explaining that version mismatch may cause errors.
- The warning contains two buttons:
  - **Ask agent to update** — creates an OpenCode session and sends a prompt asking the
    agent to update the Agent Controller plugin to the required version using the
    `agent-controller-setup` skill, reporting that the request was sent.
  - **I'll update myself** — dismisses the warning for the current connection so the user
    can update the plugin manually.
- Update the `agent-controller-setup` skill with an explicit plugin-update path so the
  agent can replace the existing plugin in place without re-pairing.
- The warning clears automatically once the connected plugin reports a compatible
  version.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `opencode-mobile-bridge`: state/status responses report the bridge's plugin version.
- `mobile-companion-app`: connection handling checks the plugin version, shows the
  mismatch warning with required version and two actions, and sends the update request
  to an agent.
- `setup-skill`: the skill covers updating an existing plugin to a requested version
  while preserving pairing.

## Impact

- Plugin: `plugin/src/bridge.js`, `plugin/src/server.js` (plugin version in snapshot and
  `/status`), `plugin/package.json` version bump; plugin/contract tests.
- Contract: `contract/contract.json` schema/fixture + `contract/README.md` document the
  additive `pluginVersion` field.
- App: new version-check helper and required-version constant, `app/src/bridgeClient.ts`
  state parsing/types, `app/src/useBridge.ts` connection state (`pluginCompatibility` and
  update-request action), warning UI component/banner in the dashboard plus styles,
  `app/test/...` unit and component tests.
- Skill/docs: `skills/agent-controller-setup/SKILL.md` update path and
  `docs/compatibility.md` row for the new plugin version.
