# Spec Delta

## ADDED Requirements

### Requirement: Plugin version check and update warning

On connecting to an OpenCode server, the app SHALL compare the server plugin's reported
`pluginVersion` with the plugin version required by the app. When the reported version is
missing, unparseable, or older than the required version, the app SHALL show a warning
that names the required plugin version (and the detected version when known) and states
that mismatched versions may cause errors. The warning SHALL contain two actions: **Ask
agent to update**, which starts an update request through an agent using the
`agent-controller-setup` skill, and **I'll update myself**, which dismisses the warning
for the current connection so the user can update the plugin manually. The warning SHALL
clear automatically once the server reports a compatible plugin version.

#### Scenario: Outdated plugin warning
- **WHEN** the app connects to a server whose plugin version is older than the version required by the app
- **THEN** the app shows a warning with the required plugin version, the detected version, and the warning that version mismatch may cause errors

#### Scenario: Missing version is outdated
- **WHEN** the app connects to an older plugin that does not report a version
- **THEN** the app treats the plugin as needing an update and shows the warning with the required plugin version

#### Scenario: Compatible plugin shows no warning
- **WHEN** the app connects to a plugin whose reported version satisfies the app's required version
- **THEN** the app does not show the plugin update warning

#### Scenario: Ask agent to update
- **WHEN** the user activates the **Ask agent to update** action
- **THEN** the app creates an OpenCode session through the bridge and sends a prompt asking the agent to update the Agent Controller plugin to the required version using the `agent-controller-setup` skill, and shows that the request was sent

#### Scenario: Update manually
- **WHEN** the user activates the **I'll update myself** action
- **THEN** the app dismisses the warning for the current connection without changing the plugin

#### Scenario: Warning clears after update
- **WHEN** the server later reports a compatible plugin version
- **THEN** the app clears the update warning automatically

#### Scenario: Update request failure
- **WHEN** the agent update request cannot be sent
- **THEN** the warning remains visible, the failure is reported, and the app does not send any token or secret in the prompt
