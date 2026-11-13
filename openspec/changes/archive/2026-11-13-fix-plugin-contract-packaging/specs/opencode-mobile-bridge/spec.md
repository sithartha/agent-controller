# Spec Delta

## ADDED Requirements

### Requirement: Self-contained plugin package

The published plugin package SHALL contain every file the plugin needs to start, including the wire contract, and SHALL start when unpacked into an otherwise empty directory with no access to the source repository or a sibling `contract/` directory. The packaged contract SHALL be produced from the repository's shared contract at packaging time so the two cannot drift.

#### Scenario: Clean install from the release zip

- **WHEN** the release plugin zip is unpacked into an empty directory and OpenCode loads its entry
- **THEN** the plugin resolves the wire contract from inside that package and starts the bridge, without reading any path outside the package

#### Scenario: Packaged contract matches the shared contract

- **WHEN** the plugin package is built
- **THEN** its bundled contract is byte-for-byte the repository's current `contract/contract.json`, so bridge defaults, endpoints, and schemas cannot diverge

#### Scenario: Running from the repository uses the shared contract

- **WHEN** the plugin is loaded directly from a working copy of the repository
- **THEN** it resolves `contract/contract.json` from the repository and no stale generated copy shadows it

#### Scenario: Fixed package replaces an earlier incomplete install

- **WHEN** the fixed package is unpacked over a directory left by an earlier release that had no bundled contract
- **THEN** the plugin loads the contract from the fixed package and leftover files from the earlier install do not shadow it

### Requirement: Actionable diagnostic when the contract is missing

When the plugin cannot read its wire contract, activation SHALL fail with a diagnostic that names the expected contract path and the recovery step, and SHALL NOT surface an unhandled file-system exception as the plugin error.

#### Scenario: Contract file is absent

- **WHEN** the installed package has no readable contract
- **THEN** the reported plugin error names the path it tried and tells the user to reinstall the current plugin package

#### Scenario: Failed activation leaves no half-started bridge

- **WHEN** activation fails because the contract is unreadable
- **THEN** the bridge does not listen on its port, no sessions are tracked, and OpenCode's own agent behavior is otherwise unchanged
