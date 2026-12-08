# Tasks

## 1. App identity configuration and native projects

- [x] 1.1 Update `app/app.json`: `name` → `Agent Controller`, `slug` stays `opencode-informer` (EAS project identifier), `scheme` → `agentcontroller`, and rewrite the Bluetooth/local-network usage strings without the old name; keep `ios.bundleIdentifier`, `android.package`, `extra.eas.projectId`, and versions unchanged. Verify with `node -e "const c=require('./app/app.json').expo; console.log(c.name, c.slug, c.scheme, c.ios.bundleIdentifier, c.android.package)"`.
- [x] 1.2 In `app/app.json`, rename the Android label/`android.package`-adjacent display fields and the Live Activity `targetName` only if prebuild requires it; verify the Live Activity extension bundle identifier stays `ru.opencode.informer.LiveActivity`.
- [x] 1.3 Regenerate native projects with `cd app && npx expo prebuild -p ios -p android`, then confirm the generated workspace/target is `AgentController`, `CFBundleDisplayName` is `Agent Controller`, the URL scheme is `agentcontroller`, and the `LiveActivity` target plus `withLiveActivityView`, `withSceneLifecycle`, `withDevelopmentTeam` are intact (`plutil -p app/ios/AgentController/Info.plist`, `xcodebuild -list -workspace app/ios/AgentController.xcworkspace`).
- [x] 1.4 Keep the regenerated native projects reproducible from `app/app.json`: `app/ios` and `app/android` are gitignored, so verify `git status` lists no native files and `npx expo prebuild -p ios -p android --clean` recreates the `AgentController` targets and schemes.

## 2. In-app brand, copy, and artwork

- [x] 2.1 Replace the `OI` mark with `AD` in the header (`app/App.tsx`), the default mark (`app/src/themeMark.tsx`), and the terminal skin art (`app/src/terminalArt.tsx`); verify by grepping for the old art and by rendering the header in a simulator.
- [x] 2.2 Update in-app copy that names the product or the old brand (`app/App.tsx` intro, empty state, setup step) to say Agent Controller while keeping at most one factual "OpenCode CLI" compatibility reference; verify `cd app && npm run typecheck && npm test`.
- [x] 2.3 Produce the new app icon, splash icon, Android adaptive foreground/background/monochrome, and favicon in `app/assets/`, based on the `AD` gradient mark; verify `sips -g hasAlpha app/assets/icon.png` reports no alpha and the iOS 1024×1024 icon is present.
- [x] 2.4 Regenerate the App Store screenshot sets (`screenshots/6.1in`, `screenshots/6.3in`, `screenshots/rgb`, `screenshots/jpg`) from the renamed build so no image shows the `OI` header or the old name; verify each set has the same five screens and dimensions as before.
- [x] 2.5 Run the component and unit suites (`cd app && npm test && npm run test:components`) and confirm no snapshot or assertion still expects the old display name.

## 3. BLE discovery compatibility window

- [x] 3.1 Generalize helper name matching in `app/src/bleRendezvous.ts` to accept `AgentController` and the legacy `OpenCodeInformer` via the shared service UUID or either name; verify the new unit cases in `app/test/bleRendezvous.test.ts` cover new name, legacy name, and an unrelated peripheral.
- [x] 3.2 Update the macOS helper (`mac-helper/Sources`) to advertise `AgentController`, and the Rust helper (`helper/src`) to advertise the same name; verify `cd helper && cargo run --release --locked -- --selftest` and confirm `LOCAL_NAME` is `AgentController` (the hardware scan runs during device QA).
- [ ] 3.3 Exercise both pairings on device: renamed app with an old helper build, and renamed app with the new helper; record the result, and state in the release notes that the app must be updated before the helper.

## 4. Helper names and packaging

- [x] 4.1 Rename the macOS helper identity in `mac-helper/Resources/Info.plist`, `mac-helper/Package.swift`, and `mac-helper/scripts/package-app.sh` / `release-helper.sh` (display name `Agent Controller`, executable `AgentControllerHelper`, DMG `AgentControllerHelper-<version>.dmg`) while keeping `CFBundleIdentifier` unchanged; verify `cd mac-helper && swift build -c release` and that `package-app.sh` produces `dist/Agent Controller.app`.
- [x] 4.2 Rename the Rust crate and binary to `agent-controller-helper` in `helper/Cargo.toml`, update repository URL and user-facing strings in `helper/src/*` (pairing page title/footer, CLI help), and update `.github/workflows/helper.yml` artifact names; verify `cargo build --release --locked`, `cargo test`, and the `--selftest` run, then check the workflow YAML locally (CI runs on the next push).
- [x] 4.3 Update `mac-helper/README.md` and `helper/README.md` to the new names and verify every command in them runs as written.

## 5. Release tooling, docs, and setup skill

- [x] 5.1 Update `scripts/release-ipa.sh` to the `AgentController` workspace/scheme, archive path, and `AgentController-<version>-unsigned.ipa` output; verify a `SKIP_PREBUILD=1` dry run reaches packaging and the output name matches the docs.
- [x] 5.2 Update `docs/index.md`, `docs/install.md`, `docs/privacy-policy.md`, `docs/review-notes.md`, `docs/release-ipa.md`, `docs/release-checklist.md`, `docs/compatibility.md`, and `docs/app-store-metadata.md` to Agent Controller, the new asset names, and the new Pages URL; verify no brand-surface occurrence of the old name remains and cross-check each documented download name against `scripts/release-ipa.sh`.
- [x] 5.3 Update `README.md`, `ROADMAP.md`, `app/README.md`, and the release flows to the `agent-controller` repository URL and the `Agent Controller` name; verify every markdown link resolves (no `opencode-informer` links remain outside archives).
- [x] 5.4 Rename `skills/opencode-informer-setup` → `skills/agent-controller-setup` with `git mv`, update `SKILL.md` name/description/triggers, references, scripts, and `scripts/package-skill.sh`; verify `scripts/package-skill.sh` emits a zip whose root folder and frontmatter `name` are both `agent-controller-setup`.
- [x] 5.5 Update `docs/agensi-listing.md` (title, description, tags, links) and the purpose sentence of `openspec/specs/setup-skill/spec.md` for the new product name; verify `openspec validate setup-skill --type spec` and that no listing text names the old brand.
- [x] 5.6 Add a brand-regression check (`scripts/check-brand.sh` or equivalent) that fails on the OPENCODE mark in name, subtitle, keywords, icon metadata, asset names, or skill frontmatter, with an allowlist for descriptive compatibility prose, historical release notes, and archived changes; verify it fails on a seeded violation and passes on the clean tree.
- [x] 5.7 Wire the brand check into `scripts/release-ipa.sh` and the helper workflow so packaging aborts before publishing; verify the aborted path by seeding a violation locally.

## 6. Store listing and external rollout

- [x] 6.1 Confirm the name `Agent Controller` is available for the existing App Store record; if it is taken, stop and ask the owner for an approved variant before continuing.
- [x] 6.2 Update App Store Connect metadata on record `6819440186` (name, subtitle, keywords, promotional text, description, screenshots, support/marketing/privacy URLs) and submit the renamed build; verify the listing shows `Agent Controller` and the build attaches to the existing record rather than a new one.
- [ ] 6.3 Install the submitted build over the previous release and verify settings, pairing token, and the helper's Bluetooth/login-item permission survive the update.
- [x] 6.4 Rename the GitHub repository to `agent-controller`, re-enable Pages, and verify `https://sithartha.github.io/agent-controller/privacy-policy.html` serves the policy and the old repository link redirects.
- [ ] 6.5 Publish the renamed app and helper releases with `AgentController-<version>-unsigned.ipa`, `AgentControllerHelper-<version>.dmg`, and a `SHA256SUMS` file; verify each documented download name resolves and the checksums match.
- [ ] 6.6 Reply to Apple and the Claimant with case `APP289721-F` in the subject line, stating the rename and the removal of the mark from name, icon, and branding; verify the message is sent with the Claimant copied.
