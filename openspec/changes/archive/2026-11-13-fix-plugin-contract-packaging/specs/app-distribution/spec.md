# Spec Delta

## ADDED Requirements

### Requirement: Installable plugin release asset

Every app release that publishes the plugin SHALL include a plugin zip built from the corresponding plugin version, and that zip SHALL be installable on its own: unpacking it into the documented directory and pointing OpenCode at its entry SHALL load the plugin with no additional files, repository checkout, or separate contract copy.

#### Scenario: Plugin zip installs from the release alone

- **WHEN** a user downloads the plugin zip from a release and follows the documented install steps on a machine without the repository
- **THEN** OpenCode loads the plugin and the bridge answers on its local port

#### Scenario: Release process rejects an incomplete package

- **WHEN** the plugin package is built during a release and the bundled contract is missing or does not match the shared contract
- **THEN** packaging fails before any asset or checksum is published

#### Scenario: Release assets and compatibility row agree

- **WHEN** a release publishes `open-island-mobile-plugin-<version>.zip`
- **THEN** `SHA256SUMS` covers that asset and the compatibility row for the app version names the same plugin version

### Requirement: In-place repair of existing plugin installs

An installation made from an earlier plugin package that lacked its bundled contract SHALL be repairable in place from the current release, without a repository checkout and without re-pairing the phone. The published install documentation SHALL state the repair steps, and those steps SHALL keep the existing loader and the persisted pairing store.

#### Scenario: Repair an already-installed copy

- **WHEN** a user with an earlier install follows the documented repair steps with the current plugin zip
- **THEN** the plugin files are replaced in the same directory, OpenCode loads the plugin after a restart, and the bridge accepts the previously issued phone token

#### Scenario: Repair does not require the repository

- **WHEN** the user repairs their installation on a machine that has no checkout of this project
- **THEN** the downloaded release asset is the only file needed, and no manual contract copy is requested

#### Scenario: Repair keeps the loader working

- **WHEN** the plugin files are replaced in place
- **THEN** the existing loader path still resolves to the plugin entry and does not need to be rewritten by hand

