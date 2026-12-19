# Spec Delta

## ADDED Requirements

### Requirement: Multiple server profiles

The app SHALL let the user keep multiple OpenCode server profiles (for example a MacBook
and a Raspberry Pi) simultaneously. Each profile SHALL persist at least its display name,
host address, port, and per-server pairing token in secure storage. The app SHALL
maintain an independent connection state, SSE stream, session snapshot, pending
requests, plugin-version check state, reconnect timers, and last-updated state for every
profile, so one server being unreachable does not stop updates from another. Existing
single-server stored token, address, name, and theme SHALL migrate into the first
profile on upgrade.

#### Scenario: Two servers connected at once
- **WHEN** the user has paired a MacBook profile and a Pi profile and both are reachable
- **THEN** the app keeps both connections open and updates each profile's sessions and pending requests independently

#### Scenario: One server offline
- **WHEN** the Pi becomes unreachable while the MacBook remains reachable
- **THEN** the Pi profile reports its own connection state and reconnects in the background while the MacBook page continues updating

#### Scenario: Existing installation migrates
- **WHEN** the updated app launches with an existing single-server pairing
- **THEN** the stored token, address, name, and theme become the first server profile without requiring a new pairing

#### Scenario: Remove one server
- **WHEN** the user removes one server profile
- **THEN** its token, session state, and stream are removed without disconnecting or modifying other profiles

### Requirement: Swipeable per-server screens and per-IP themes

The app SHALL present one complete dashboard page per server profile and SHALL let the
user switch between pages with a horizontal swipe and a visible page/server indicator.
Each page SHALL render its server's sessions, pending requests, prompts, settings, and
plugin-version warning using that server's own theme. Theme selections SHALL be stored
per server IP address and changing a theme on one page SHALL NOT change the theme of
another server. The app SHALL persist the active server page selection. Notifications
SHALL include the server identity and open the corresponding server page; the Live
Activity SHALL reflect the currently active server page.

#### Scenario: Swipe to another server
- **WHEN** the user swipes horizontally to another server page
- **THEN** the full dashboard for that server is shown with its own theme and active connection state

#### Scenario: Independent themes by IP
- **WHEN** the user selects a different theme on the Pi page
- **THEN** only the theme stored for the Pi IP changes while the MacBook page keeps its own theme

#### Scenario: Theme persists by server IP
- **WHEN** the app relaunches after a theme was chosen for a server IP
- **THEN** that server page restores the theme stored for that IP

#### Scenario: Notification targets its server
- **WHEN** a permission or question notification from the Pi is tapped
- **THEN** the app opens or selects the Pi page and shows the pending request there

#### Scenario: Plugin warning is per server
- **WHEN** the Pi plugin version is outdated while the MacBook plugin is compatible
- **THEN** only the Pi page shows the plugin update warning

### Requirement: Add a headless server by address

The app SHALL let the user add a server from the main screen by entering its address,
including a headless server without a local UI, and pair it using the pairing code and
approval steps appropriate to that server without showing a port field (the standard
bridge port is used unless a BLE helper supplies another). The add-server flow SHALL
explain that for a headless host the code can be read and the request approved from
another terminal over SSH, with a tap-to-copy helper command, and SHALL keep the existing
servers connected while the new profile is being paired. The app SHALL also support
adding a server discovered through a BLE helper.

#### Scenario: Add Pi by address
- **WHEN** the user opens Add server from the main screen and enters the Pi's address and pairing code
- **THEN** the app requests pairing with the entered code and, after approval, creates a new Pi profile alongside existing profiles

#### Scenario: Headless guidance
- **WHEN** the user is pairing a manually added headless server
- **THEN** the app shows how to obtain the pairing code and approve the request from a terminal over SSH and lets the user copy the helper command with a tap

#### Scenario: Pairing waits for approval
- **WHEN** the pairing request is pending on a headless server
- **THEN** the app shows a waiting state and completes the profile once the request is approved without disturbing other server connections

### Requirement: Rename a server profile

The app SHALL let the user rename a server profile by tapping the server name/address
line in the main screen header, opening a rename modal with the current name, Save and
Cancel actions, and validation that rejects an empty name. The new name SHALL be
persisted with the profile and shown in the header and connection status without
changing the server address, token, theme, or connection.

#### Scenario: Rename from the header
- **WHEN** the user taps the server line in the header, enters a new name, and saves
- **THEN** the profile keeps its address and connection while the new name appears in the header and status

#### Scenario: Empty name is rejected
- **WHEN** the user tries to save an empty server name in the rename modal
- **THEN** the app shows a validation message and keeps the previous name

### Requirement: Stable prompt input growth

Prompt and free-form answer inputs SHALL keep a fixed height with internal scrolling
instead of growing the surrounding dashboard layout when text wraps to more lines.
Focus measurement SHALL NOT be retriggered by content-size changes, so typing
multi-line prompts remains responsive and does not reflow the page.

#### Scenario: Prompt wraps to another line
- **WHEN** the user types enough text to wrap a prompt or answer field onto an additional line
- **THEN** the field scrolls internally and the dashboard layout stays stable without stutter
