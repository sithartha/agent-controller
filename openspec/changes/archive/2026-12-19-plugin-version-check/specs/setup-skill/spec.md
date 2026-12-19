# Spec Delta

## ADDED Requirements

### Requirement: Update an installed plugin on request

When the user or the phone app asks an agent to update the Agent Controller plugin to a
required version, the skill SHALL replace the existing plugin installation in place from
the matching official release, preserve the loader and persisted pairing data so the
phone does not need to pair again, verify the unpacked plugin has its bundled contract,
and tell the user to restart OpenCode so the new plugin loads.

#### Scenario: Update existing plugin in place
- **WHEN** the skill is asked to update an installed plugin to a required version
- **THEN** it downloads the matching official plugin archive, verifies it, replaces the plugin package without deleting pairing data, and reminds the user to restart OpenCode

#### Scenario: Pairing is preserved across update
- **WHEN** the plugin is updated through the skill
- **THEN** the existing loader and pairing store remain valid and the phone does not need a new pairing code

#### Scenario: Incomplete or corrupt archive
- **WHEN** the update archive fails verification or lacks the bundled contract
- **THEN** the existing installed plugin is left unchanged and the skill reports the failure
