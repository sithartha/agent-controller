# Proposal

## Why

On 2026-11-28 Apple forwarded a trademark complaint (case `APP289721-F`) from Anomaly Innovations, Inc., owner of the registered OPENCODE mark (USPTO Registration No. 8267298). The claimant demands that the app stop using OPENCODE in its app name, icon, and brand identity, and Apple can remove the app or terminate the developer account if the matter is not resolved. The app must ship under a new, trademark-safe identity.

## What Changes

- Rename the product from **OpenCode Informer** to **Agent Controller** everywhere the name acts as the product's brand: iOS display name, slug and URL scheme, Android label, macOS/Linux/Windows helper names, GitHub repository links, documentation, screenshots, and App Store metadata.
- **BREAKING** (user-visible): the home-screen name and App Store listing change. The App Store record, App ID `6819440186`, iOS bundle ID `ru.opencode.informer`, and helper bundle ID `ru.opencode.informer.helper` stay unchanged so updates, TestFlight builds, reviews, and existing macOS permission grants continue.
- Replace the product mark and icon set (`OI` → `AD`): new app icon, splash icon, Android adaptive icons, favicon, header/hero mark, and terminal skin art, plus regenerated App Store screenshots.
- Rename the release surface: IPA/DMG/plugin asset names, GitHub Pages privacy-policy URL, skill folder and Agensi listing, and install/release scripts follow the new name.
- Change the BLE helper advertisement local name in lockstep on both sides, while keeping the app able to recognize the legacy advertisement name for one release so already-installed helpers keep pairing.
- Keep OPENCODE only as a factual compatibility reference (for example "works with the OpenCode CLI") in prose that needs it; remove it from the app name, subtitle, keywords, icon, screenshots, and branding.
- Add a trademark policy: the brand name, icon, keywords, and store listing must not contain a third-party mark, so a future rename cannot reintroduce the risk silently.

## Capabilities

### New Capabilities

- `product-identity`: trademark-safe product naming and brand identity across the app, helpers, documentation, distribution assets, and store listing, including the legacy-name compatibility window.

### Modified Capabilities

- `app-distribution`: install documentation and published asset names reference the new product name and repository URLs.
- `setup-skill`: the setup skill's name, folder, trigger description, and repository/listing links use the new product name.

## Impact

- App: `app/app.json`, `app/App.tsx`, `app/src/bleRendezvous.ts`, `app/src/themeMark.tsx`, `app/src/terminalArt.tsx`, `app/assets/*`, generated `app/ios/*` and `app/android/*` after `expo prebuild`.
- Helpers: `mac-helper/Resources/Info.plist`, `mac-helper/Package.swift`, `mac-helper/scripts/*`, `helper/Cargo.toml`, `helper/src/*` (menu/pairing strings), `.github/workflows/helper.yml`.
- Docs and distribution: `README.md`, `ROADMAP.md`, `docs/*`, `screenshots/*`, `scripts/release-ipa.sh`, `scripts/package-skill.sh`, `skills/opencode-informer-setup/*`.
- External: App Store Connect listing, GitHub repository rename, GitHub Pages URL, published release assets. Claimant/Case correspondence is tracked outside this change.
- Compatibility: app and helper must be updated together for the new advertisement name; older helpers remain discoverable through the legacy-name window.
