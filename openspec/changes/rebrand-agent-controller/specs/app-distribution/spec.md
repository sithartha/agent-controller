# Spec Delta

## MODIFIED Requirements

### Requirement: Install documentation entry point

The project SHALL provide a single install page that covers both distribution channels (App Store/TestFlight and sideloaded IPA) and the order in which the app, plugin, and helper are installed and paired.

#### Scenario: New user follows one page
- **WHEN** a new user wants to install Agent Controller
- **THEN** one documented page tells them which channel to choose and what to install before pairing

#### Scenario: Channel differences are explicit
- **WHEN** a user compares the channels
- **THEN** the page states that the App Store build updates automatically while the sideloaded build must be replaced manually and expires on a free Apple ID

## ADDED Requirements

### Requirement: Release naming

Every release SHALL name the product by its current name in its title, notes, and asset file names, and the checksum file SHALL cover those exact asset names.

#### Scenario: Documented asset name resolves
- **WHEN** the install documentation names a downloadable asset
- **THEN** the corresponding release exposes an asset with exactly that name

#### Scenario: No stale product name in new releases
- **WHEN** a release is published after the rename
- **THEN** none of its titles, notes, or asset names uses the previous product name

#### Scenario: Checksums match published assets
- **WHEN** a user verifies the published checksums
- **THEN** the checksum file lists every published asset under the documented name
