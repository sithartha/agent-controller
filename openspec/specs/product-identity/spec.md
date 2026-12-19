# product-identity Specification

## Purpose
Defines the product's brand identity so the app, helpers, documentation, and distribution assets ship under one trademark-safe name that cannot be confused with a third-party product.

## Requirements

### Requirement: Trademark-safe product name

The product SHALL be named "Agent Controller" on every user-facing surface, and that name, its app subtitle, icon, screenshots, and store keywords SHALL NOT contain a third-party registered trademark, including the OPENCODE mark.

#### Scenario: Store listing shows the new name
- **WHEN** a user views the app on the App Store or on the device home screen
- **THEN** the app is named "Agent Controller" and no OPENCODE mark appears in its name, subtitle, or icon

#### Scenario: Brand surfaces are mark-free
- **WHEN** the icon, splash screen, screenshots, store keywords, or in-app header are inspected
- **THEN** none of them displays or spells the OPENCODE mark

#### Scenario: Naming regression is caught before release
- **WHEN** a release is prepared
- **THEN** a check of the product name, subtitle, keywords, and icon metadata fails if a registered third-party mark is present

### Requirement: Consistent identity across surfaces

The same product name and mark SHALL identify the app, the macOS and cross-platform helpers, the setup skill, the documentation, and the published release assets, and a partial rename SHALL be treated as a release blocker.

#### Scenario: All surfaces agree
- **WHEN** a user moves from the App Store listing to the GitHub release, the helper download, and the install guide
- **THEN** every surface names the product "Agent Controller" and uses the same mark

#### Scenario: Rename is complete
- **WHEN** the repository is searched for the previous product name
- **THEN** remaining occurrences are limited to descriptive compatibility references, historical release notes, and archived planning artifacts

### Requirement: Stable distribution identifiers

The rename SHALL NOT change the App Store record, App ID, iOS bundle identifier, or helper bundle identifier, so existing installations keep updating, keep their store history, and keep previously granted macOS permissions.

#### Scenario: Existing user updates over the air
- **WHEN** an installed user updates from the last build published as "OpenCode Informer" to the renamed build
- **THEN** the update installs in place over the same bundle identifier and preserves the user's settings and pairing

#### Scenario: App Store history is retained
- **WHEN** the renamed build is submitted
- **THEN** it is submitted to the existing app record and no new app record is created

#### Scenario: Helper permissions survive
- **WHEN** the renamed macOS helper replaces the previous helper
- **THEN** its Bluetooth and login-item permissions continue to apply because its bundle identifier is unchanged

### Requirement: Legacy helper discovery window

The app SHALL recognize both the legacy and the current helper advertisement name for at least one release after the rename, and the helper SHALL advertise the current name.

#### Scenario: Old helper with renamed app
- **WHEN** the renamed app scans and finds a helper that still advertises the legacy name
- **THEN** the app identifies it as its companion and pairing proceeds

#### Scenario: New helper with renamed app
- **WHEN** the app scans and finds a helper advertising the current name
- **THEN** the app identifies it as its companion and pairing proceeds

#### Scenario: Unrelated peripheral
- **WHEN** a scanned peripheral advertises neither the companion service nor either known helper name
- **THEN** the app does not treat it as the companion

### Requirement: Descriptive third-party references

References to a third-party product SHALL be limited to factual compatibility statements and SHALL NOT be used as, or as part of, the product's name, icon, subtitle, keywords, or branding.

#### Scenario: Compatibility is still explained
- **WHEN** a user reads the app description or install guide
- **THEN** it may state which third-party CLI the companion works with, in plain descriptive prose

#### Scenario: Descriptive reference is not branding
- **WHEN** the app name, subtitle, icon, screenshots, or store keywords are rendered
- **THEN** the third-party mark does not appear in them
