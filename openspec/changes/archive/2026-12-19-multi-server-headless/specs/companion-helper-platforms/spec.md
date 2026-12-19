# Spec Delta

## ADDED Requirements

### Requirement: Headless pairing control

The cross-platform helper SHALL support servers without a local screen by exposing a
loopback-only pairing status and CLI control so an operator over SSH can read the current
pairing code, inspect a pending pairing request, and approve or deny it. The existing
approval page on loopback SHALL remain available (including through an SSH tunnel). The
helper SHALL continue to work in LAN-only mode when BLE advertising is unavailable.

#### Scenario: Read pairing code over SSH
- **WHEN** an operator runs the helper's pair-code command on a headless server
- **THEN** the helper prints the current pairing code from the bridge over loopback

#### Scenario: Inspect pending pairing
- **WHEN** a phone requests pairing and an operator asks the helper for pairing status
- **THEN** the helper reports that a pairing request is pending and which device asked

#### Scenario: Approve a headless pairing
- **WHEN** the operator runs the helper's approve command while a pairing request is pending
- **THEN** the helper relays approval to the bridge and the phone pairing completes

#### Scenario: Deny a headless pairing
- **WHEN** the operator runs the helper's deny command while a pairing request is pending
- **THEN** the helper relays denial and the request is rejected

#### Scenario: Loopback only
- **WHEN** a non-loopback client tries to read or control pairing state
- **THEN** the helper rejects the request and exposes no pairing data

#### Scenario: BLE unavailable on a headless server
- **WHEN** the helper cannot advertise BLE on a headless server
- **THEN** it continues serving loopback pairing control and the LAN bridge remains usable without background BLE wake
