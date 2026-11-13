# Proposal

## Why

A user report shows the released OpenCode plugin failing to load on a clean install:

```
ENOENT: no such file or directory, open '/Users/anvil/.config/opencode/contract/contract.json'
    at loadContract (.../open-island-mobile-plugin/src/contract.js:15:25)
```

`plugin/src/contract.js` reads the wire contract from `../../contract/contract.json`
relative to its own file, but `scripts/package-plugin.sh` ships only
`open-island-mobile.js`, `package.json`, `README.md` and `src/`. The path therefore
resolves outside the installed package — `~/.config/opencode/contract/contract.json` — and
the release `dist/plugin/open-island-mobile-plugin-0.1.1.zip` confirms no contract file is
inside. Every install from the published zip is broken the same way, and the failure
happens before `setup()`'s fail-open guards run, so OpenCode surfaces it as a plugin load
error.

## What Changes

- Ship the wire contract inside the plugin package and resolve it from the package first,
  keeping the repository path as a development fallback.
- Make the plugin packaging script produce a self-contained zip and verify it: the zip
  must contain the contract, and importing the packaged entry from a simulated install
  directory must resolve configuration without touching the repository.
- Replace the bare `ENOENT` on an unreadable contract with an actionable diagnostic that
  names the expected path and the remedy (reinstall the current plugin zip), so a future
  packaging regression is obvious instead of cryptic.
- Provide an in-place repair path for already-installed copies: overlay the fixed zip on
  the existing plugin directory, keep the existing loader, and preserve persisted pairing
  tokens so phones do not re-pair. The setup skill's install and check scripts detect a
  pre-fix install (no packaged contract) and report or perform that repair.
- Document the package layout, the repair steps for existing installs, and the plugin
  README troubleshooting entry.
- Bump the plugin version, rebuild the release zip, and add the compatibility row so the
  fix is publishable.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `opencode-mobile-bridge`: add a requirement that the plugin is self-contained (loads
  its contract from inside its own package) and that a missing contract fails with an
  actionable diagnostic instead of an unhandled file-system error.
- `app-distribution`: add that the published plugin release asset must be installable on
  its own, without the repository or a separate contract copy, that the packaged
  contract is verified before publication, and that existing installs can be repaired in
  place from the release.
- `setup-skill`: add that the setup skill detects an incomplete plugin installation and
  repairs it in place, choosing a fixed plugin version and preserving pairing state.

## Impact

- `plugin/src/contract.js` — contract resolution order and failure message.
- `plugin/open-island-mobile.js` — entry version bump so cached module graphs reload.
- `scripts/package-plugin.sh` — copy the contract, verify zip contents and packaged
  resolution.
- `plugin/test/` — new packaging/self-containment test.
- `plugin/package.json` and `docs/compatibility.md` — version bump and released row.
- `skills/opencode-informer-setup/scripts/install-plugin.sh` and `check-setup.sh` —
  repair mode, contract check after unpack, and a clear "incomplete install" report.
- `skills/opencode-informer-setup/SKILL.md` and
  `skills/opencode-informer-setup/references/troubleshooting.md` — repair phase and the
  missing-contract recovery entry.
- `plugin/README.md`, `docs/install.md`, `docs/release-checklist.md` — layout, repair,
  and upgrade docs.
- No wire-protocol, contract-content, helper, or app changes. Existing pre-fix installs
  are repaired in place from the new zip; pairing state on disk is untouched.
