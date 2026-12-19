# App Store metadata — Agent Controller

Copy-paste values for App Store Connect. Character limits noted.

## App information

- **App name** (≤30): `Agent Controller`
- **Subtitle** (≤30): `Monitor your coding agents`
- **Bundle ID:** `ru.opencode.informer`
- **SKU:** `ru.opencode.informer` (immutable in App Store Connect, not shown to users)
- **Primary language:** English (U.S.)
- **Primary category:** Developer Tools
- **Secondary category (optional):** Utilities
- **Content rights:** does not contain third-party content
- **Copyright:** `© 2026 Anton Budnik`
- **Age rating:** 4+ (answer "None" to all content questions)

## URLs

- **Support URL:** `https://github.com/sithartha/agent-controller`
- **Marketing URL (optional):** `https://github.com/sithartha/agent-controller`
- **Privacy Policy URL:** `https://sithartha.github.io/agent-controller/privacy-policy.html`

## Promotional text (≤170)

"Your coding agents, on your phone. See live activity, approve permissions, answer questions, and manage sessions over your own Wi-Fi — with a Lock Screen Live Activity. Local only, no server."

## Description (≤4000)

```
Agent Controller mirrors your coding agents from your Mac to your iPhone.

Watch every agent session live, get notified the moment one needs you, and approve or
answer right from your phone — over your own Wi-Fi, with a Bluetooth wake so it works even
when your phone is locked. No account, no server; nothing leaves your devices.

FEATURES
• Live dashboard of agent sessions with agent (mode), model, phase, current tool and
  recent activity
• Approve or deny permission requests, and answer questions with options or free text
• Start a new session, stop a running turn, and close sessions — from the phone
• Switch a session's agent (mode) and model
• Lock Screen & Dynamic Island Live Activity with a glanceable agent count
• Actionable notifications to allow / deny / answer
• Interactive demo with sample data — try it without a Mac

HOW IT WORKS
The app talks to your coding-agent CLI on your own Mac over your local network (Wi-Fi)
and Bluetooth Low Energy. It needs the free OpenCode CLI and a small companion (a plugin
plus a macOS helper) running on that Mac. There is no cloud service and no account.

PRIVACY
The app collects no personal data. Privacy policy:
https://sithartha.github.io/agent-controller/privacy-policy.html
```

## Keywords (≤100, comma-separated)

```
agent,coding,developer,terminal,approval,remote,bluetooth,cli,devtool,liveactivity
```

## What's New (1.1.0)

```
What's New
• Connect to multiple OpenCode servers at once and swipe between full dashboard pages — for example a MacBook and a Raspberry Pi.
• Each server keeps its own connection, theme (remembered by IP), sessions and plugin warning.
• Add servers from the main screen, rename any server by tapping its address line, and see all servers as theme-coloured chips with status dots and attention counts.
• Pair headless servers over SSH with helper commands and a tap-to-copy pairing command.
• Prompt composer / command and @ mention pickers, model effort variants, copy full agent messages, and live shell output.

Fixed
• Per-server pairing tokens now persist in Keychain across restarts and updates, so you no longer need to re-pair after every install.
• Re-pairing an existing profile now shows the pairing dialog with a waiting state and clear errors; headless helper codes stay current after code rotation.
• Fixed prompt input lag when text wraps onto additional lines.
• Fixed server status and name refresh after rename, and BLE wake routing for multiple helpers.
```

## What's New (1.0.2)

```
Agent Controller is the new name for this app. The icon, name, and branding are new;
your settings, pairing, and sessions carry over. The app now pairs with both the new
and the previous helper, so you can update the helper after the app.
```

## What's New (first version)

```
Initial release.
```

## Screenshots (plan)

At minimum provide the 6.9" iPhone size (1320 × 2868, e.g. iPhone 16 Pro Max). If you also
capture 6.7" (1290 × 2796) that is fine; iPad is not required (`supportsTablet: false`).

Suggested set (light + dark are both fine; App Review only needs accurate screens):

1. **Dashboard** — hero with the agent count and the sparkles start button, plus session
   cards (agent · model, activity).
2. **Permission** — a session card with an Allow / Deny permission prompt (orange).
3. **Question** — a question card with option buttons and the free-text field (blue).
4. **Modes & models** — the mode/model switcher (build / plan).
5. **Lock Screen Live Activity** — the Live Activity showing the agent count and status
   dots (capture from the Lock Screen).
6. *(Optional)* **Demo mode** — Settings → Try the demo, to show it works without a Mac.

## App Privacy (App Store Connect → App Privacy)

- **Data collection:** **No, we do not collect data from this app** → "Data Not Collected".
- **Tracking:** No.
- **Third-party SDKs that collect data:** none.

## App Review Information

- **Contact:** Anton Budnik, gsithartha@gmail.com  (phone optional)
- **Demo account:** not applicable (no login)
- **Notes:** paste `docs/review-notes.md` (explains the local-only architecture, that a Mac
  companion is required, and how to use the built-in **Demo** to evaluate without a Mac).

## Version release

- **Release option:** Manual release (recommended) — approve, then release when ready,
  or Phased Release for a gradual rollout.

## Checklist before Submit for Review

- [ ] Build `1.1.0 (30)` processed and selectable in the version's Build section
- [ ] Screenshots uploaded (6.9" iPhone at minimum)
- [ ] Description, subtitle, keywords, promotional text filled
- [ ] Support URL and Privacy Policy URL set
- [ ] Age rating answered (4+)
- [ ] App Privacy completed (Data Not Collected)
- [ ] Review notes pasted
- [ ] App icon has no alpha channel (already fixed in the project)
