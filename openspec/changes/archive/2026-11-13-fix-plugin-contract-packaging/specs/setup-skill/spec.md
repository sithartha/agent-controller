# Spec Delta

## ADDED Requirements

### Requirement: Repair an existing installation

The skill SHALL detect an installed plugin whose package is incomplete, meaning its bundled wire contract is missing, and SHALL offer an in-place repair from the matching release instead of a full reinstall. The repair SHALL select a plugin version known to be self-contained for the user's app version, SHALL keep the existing loader and the persisted pairing store, and SHALL verify the plugin after OpenCode restarts without asking the user to pair the phone again.

#### Scenario: Incomplete installation is detected

- **WHEN** the skill inspects an installation whose plugin package has no bundled contract
- **THEN** it reports the installation as incomplete, names the repair action, and asks before replacing any files

#### Scenario: Repair preserves pairing

- **WHEN** the skill repairs an incomplete installation and OpenCode restarts
- **THEN** the bridge answers with its previous tokens and the already-paired phone reconnects without a new approval

#### Scenario: Repair selects a self-contained version

- **WHEN** the compatibility row for the user's app version still names a plugin version that lacks the bundled contract
- **THEN** the skill says the listed version is known broken and installs the fixed plugin version instead, or asks before doing so

#### Scenario: A broken download is not installed

- **WHEN** the downloaded plugin zip does not contain its bundled contract or its entry file
- **THEN** the skill leaves the existing installation untouched, reports the missing file, and does not ask the user to restart OpenCode

#### Scenario: Troubleshooting points to repair

- **WHEN** setup fails because the plugin reported a missing contract file
- **THEN** the skill's troubleshooting guidance directs the agent to the repair step rather than reinstalling every component
