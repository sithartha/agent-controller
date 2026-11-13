# Tasks

## 1. Contract resolution in the plugin

- [x] 1.1 Rework `plugin/src/contract.js` to resolve the contract in this order:
      `OPEN_ISLAND_MOBILE_CONTRACT`, the packaged `../contract/contract.json`, then the
      repository `../../contract/contract.json`. Verify with
      `cd plugin && node --test test/` and a one-off `node -e` that `configFromEnv({})`
      still reports port `38963`.
- [x] 1.2 Add a descriptive failure for an unreadable contract: stable error code, every
      tried path, the reinstall remedy, and the original error as `cause`; ensure a failed
      `buildBridge()` registers no singleton. Verify with a unit test asserting the
      message, code, and that the global start key stays unset.
- [x] 1.3 Bump `ENTRY_VERSION` in `plugin/open-island-mobile.js` so cached module graphs
      reload. Verify a fresh start appends the new version to
      `/tmp/open-island-mobile-debug.log`.

## 2. Self-contained packaging

- [x] 2.1 Update `scripts/package-plugin.sh` to copy `contract/contract.json` into the
      staging tree, compare it byte-for-byte with the repository copy, and include
      `contract/` in the zip. Verify `unzip -l dist/plugin/<zip>` lists
      `contract/contract.json` and no `plugin/contract/` file exists in git.
- [x] 2.2 Extend `scripts/package-plugin.sh` to verify the built archive in a temporary
      directory outside the repository: the entry, `src/contract.js`, and the contract are
      present, and the packaged resolver returns the expected port and contract version.
      Verify the script fails when the bundled contract is removed or altered before
      zipping.
- [x] 2.3 Add `plugin/test/package.test.js` that builds a temporary install layout,
      imports its `src/contract.js` from an isolated cwd with a clean `HOME`, and asserts
      packaged resolution, contract-version parity with the repository, and the
      missing-contract diagnostic when the temp contract is deleted. Verify with
      `node --test plugin/test/package.test.js`.

## 3. Repair for existing installations

- [x] 3.1 Update `skills/opencode-informer-setup/scripts/check-setup.sh` to report whether
      the installed package contains `contract/contract.json` plus the installed plugin
      version, and to print the repair command when it is missing. Verify by running it
      against `XDG_CONFIG_HOME` pointed at a temp directory with and without the contract.
- [x] 3.2 Update `skills/opencode-informer-setup/scripts/install-plugin.sh` to unpack into
      a staging directory, verify the entry and `contract/contract.json`, and only then
      swap it into place; keep `--force` behavior and add the repair path the skill uses.
      Verify a zip missing the contract leaves the existing plugin directory unchanged and
      exits non-zero.
- [x] 3.3 Update `skills/opencode-informer-setup/SKILL.md` Phase 0/2 to detect an
      incomplete install and choose the fixed plugin version, and add the missing-contract
      entry to `references/troubleshooting.md`. Verify the documented commands match the
      updated scripts and that a simulated pre-fix install is repaired with the documented
      sequence.
- [x] 3.4 Add an upgrade/repair section to `docs/install.md` and `plugin/README.md` with
      exact download-and-replace commands that need no repository checkout and keep the
      loader and pairing store. Verify the commands in a temp `XDG_CONFIG_HOME` using the
      locally built zip.

## 4. Release and end-to-end verification

- [x] 4.1 Bump `plugin/package.json` to `0.1.2`, update the affected
      `docs/compatibility.md` rows to that version, and add the package self-containment
      and repair checks to `docs/release-checklist.md`. Verify `node -p` reports the new
      version and no row points at `0.1.1`.
- [x] 4.2 Build the release zip with `scripts/release-ipa.sh` and publish it with the next
      `app-v<version>` release and `SHA256SUMS`. Verify `shasum -a 256 -c SHA256SUMS`
      passes on the downloaded zip and that the asset contains the contract.
- [x] 4.3 Run the end-to-end repair check: install the pre-fix zip into an empty
      `XDG_CONFIG_HOME`, confirm activation fails with the diagnostic, repair with the new
      zip, restart, and confirm `/status` answers `401` with the previously issued token
      still accepted.
