# Design

## Context

See `proposal.md` — Why. Current constraints that shape the fix:

- The plugin is dependency-free ESM, installed as a directory referenced by a small loader
  file (`~/.config/opencode/plugins/open-island-mobile.js`).
- `plugin/src/contract.js` resolves `../../contract/contract.json` relative to its own
  module URL and calls that from `configFromEnv()`, which `buildBridge()` invokes before
  `setup()`'s fail-open `try` blocks.
- The shared contract is also embedded in the helper (`include_str!`) and mirrored in the
  app (`app/src/contract.ts` + parity test); the repository keeps one canonical
  `contract/contract.json`.
- `scripts/package-plugin.sh` stages only the entry, `package.json`, `README.md`, and
  `src/`; `scripts/release-ipa.sh` copies that zip into the app release and hashes it.
- The setup skill installs the zip into the standard directory and refuses to overwrite
  unless `--force`; pairing tokens live in
  `$XDG_STATE_HOME/open-island/pairing.json` (default `~/.local/state`), outside the
  plugin directory.

## Goals / Non-Goals

**Goals:**

- A release zip that starts from any empty directory, with no repository checkout and no
  extra files.
- One canonical contract in git; the packaged copy is generated and checked at build time.
- Development and tests keep reading the repository contract without a build step.
- A missing contract produces an actionable plugin error, and a failed activation leaves
  no half-started bridge.
- Existing pre-fix installations are repairable in place, preserving loader and pairing.
- The setup skill detects and repairs an incomplete install instead of reinstalling
  everything.

**Non-Goals:**

- No wire-protocol, contract schema, helper, or app changes.
- No change to the install directory, loader convention, or token store location.
- No automatic updater and no background migration: the user or the skill runs the repair.
- No committed duplicate of `contract/contract.json` inside `plugin/`.

## Decisions

### Package layout: generated `contract/contract.json` at the package root

The staged package becomes:

```
open-island-mobile.js
package.json
README.md
contract/contract.json   <- generated from the repo contract at packaging time
src/*.js
```

`plugin/src/contract.js` then resolves the package copy as `../contract/contract.json`
relative to itself and the repository copy as `../../contract/contract.json`. The repo
never commits `plugin/contract/contract.json`, so the shared file stays the only source.

Alternatives considered:

- **Contract inside `src/`** (`src/contract.json`): simplest URL, but mixes generated data
  with source and makes it harder to spot a stale copy.
- **Commit a copy under `plugin/`**: guarantees the package has a file without a build
  step, but creates a second source of truth that will drift silently.

### Resolution order and failure behavior

Resolution order:

1. `OPEN_ISLAND_MOBILE_CONTRACT` — explicit override for tests and emergency repair.
2. `../contract/contract.json` — the packaged copy.
3. `../../contract/contract.json` — the repository copy for development and tests.

If none exists, throw an error with a stable code and a message that names every path
tried and states the remedy: install the current `open-island-mobile-plugin-<version>.zip`
again, then restart OpenCode. Keep the original error as `cause` for debugging. Do not
read the old `~/.config/opencode/contract/contract.json` path implicitly: a stale
user-level file could shadow the packaged contract and reintroduce drift. Existing broken
installs are fixed by replacing the package, not by seeding that path.

Fail-open stays scoped to agent execution: if activation cannot read its contract, the
bridge must not start and must not register a global singleton; the error is reported once
by OpenCode. Swallowing the error (silent fail-open) was rejected because it leaves the
user with no bridge and no clue.

The entry's `ENTRY_VERSION` is bumped so OpenCode's content-hash cache re-imports the
module graph.

### Packaging and verification

`scripts/package-plugin.sh`:

- copies `contract/contract.json` into the staging tree and byte-compares it with the
  repository file before zipping;
- after zipping, lists the archive and fails if the entry, `src/contract.js`, or
  `contract/contract.json` is absent;
- unpacks the archive into a temporary directory and runs the packaged
  `src/contract.js` with `node`, from a working directory outside the repository, with
  `HOME`/`XDG_*` pointed at an empty temp directory, asserting the resolved port and
  contract version.

Build-time verification in the script catches a broken asset before it reaches
`release-ipa.sh`, while the release script continues to hash and publish the same zip.

Alternatives considered:

- **Unit test only**: fast but does not prove the actual archive contents.
- **GitHub Actions job**: useful later, but the publish path is a local script today;
  putting the check there protects both local and release builds.

### Test for self-containment and diagnostics

`plugin/test/package.test.js` builds a temporary install layout
(`<tmp>/pkg/{open-island-mobile.js,src/,contract/}`), then spawns a fresh Node process
with `cwd` inside the temp directory and `OPEN_ISLAND_MOBILE_CONTRACT` unset, importing
`<tmp>/pkg/src/contract.js`. It asserts:

- configuration resolves from the packaged copy;
- the contract version equals the repository contract version;
- with `contract/` removed, the failure is the descriptive error, not `ENOENT`, and names
  the packaged path plus the reinstall remedy.

The test runs even when the repository contract exists two levels above the temp package,
because the temp tree has no sibling `contract/` at that level.

### Repairing existing installs

Two layers, because old code cannot be patched by a new loader:

1. **Package replacement (primary).** The fixed zip contains everything the old install
   lacked. Repair is the same operation as install with `--force`: replace the plugin
   directory, keep the loader path, restart OpenCode. Tokens live outside the directory,
   so phones stay paired.
2. **Skill detection.** `check-setup.sh` reports whether the installed package contains
   `contract/contract.json` and prints the repair command when it does not.
   `install-plugin.sh` unpacks into a staging directory, verifies the entry and contract,
   and only then swaps it into place; on failure it leaves the existing directory intact.
   `SKILL.md` gains a repair branch in Phase 0/2, and
   `references/troubleshooting.md` gains the missing-contract entry pointing to it.

No hidden fallback path is added for old installs (see resolution decision); they are
repaired by replacing files, which also updates the plugin code. The compatibility rows
for affected app versions are updated to the fixed plugin version so the skill does not
select the broken one again.

### Release and versioning

- Bump `plugin/package.json` to `0.1.2` and `ENTRY_VERSION`.
- Rebuild with `scripts/package-plugin.sh`; publish through the next app release
  (`app-v<version>`), because both the install guide and the setup skill resolve plugin
  zips from that tag.
- Update `docs/compatibility.md` rows that pointed at 0.1.1, and add an upgrade/repair
  section to `docs/install.md` and the plugin README.
- `docs/release-checklist.md` gains a check that the packaged zip contains the contract
  and that the repair steps work from a clean machine.

## Risks / Trade-offs

- **Generated copy drifts from the shared contract** → byte comparison in packaging fails
  the build; no committed copy exists to drift.
- **Diagnostic test masked by the repository fallback** → the test uses an isolated temp
  tree two levels deep and clears the override variable.
- **Skill repair removes a working install if the download is broken** → staging unpack +
  content verification before the directory swap; failure leaves the old directory.
- **Users on an old compatibility row reinstall the broken version** → rows are updated
  with the release, and the skill treats the missing contract as "install the fixed
  version or ask" rather than blindly following the row.
- **Manual overlay leaves obsolete files** → resolution checks the packaged path first, so
  leftovers cannot shadow the contract; the skill path replaces the whole directory.
- **Publishing only in the next app release delays the fix** → release notes call out the
  plugin-only repair; if an app release is far away, the same verified zip can be attached
  to an interim app release without rebuilding the IPA.

## Migration Plan

1. Land the resolver, packaging, tests, skill, and docs changes; bump the plugin version.
2. Build and verify the zip (`./scripts/package-plugin.sh`), then publish it with the next
   `app-v<version>` release plus `SHA256SUMS`; update compatibility rows.
3. Existing users repair in place: download the new zip and replace the plugin directory
   (or run the skill's install/repair path), then restart OpenCode. No re-pairing.
4. Rollback: the previous zip remains on its release, but versions before the fix need a
   manual contract file, so rollback is only a temporary diagnostic step, not a supported
   end state.

## Open Questions

None.
