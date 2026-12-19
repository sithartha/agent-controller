# Spec Delta

## ADDED Requirements

### Requirement: Plugin version reporting

The bridge SHALL report the version of the running plugin package as `pluginVersion` (a
semantic version string) in the authenticated `/state` snapshot and `/status` response.
The value SHALL come from the plugin's packaged metadata so it matches the installed
plugin version. Clients SHALL treat a missing `pluginVersion` as an unknown/outdated
plugin version for backward compatibility with older plugins.

#### Scenario: Version in state snapshot
- **WHEN** a paired client requests `/state` from an updated plugin
- **THEN** the response includes `pluginVersion` equal to the installed plugin version

#### Scenario: Version in status
- **WHEN** a paired client requests `/status` from an updated plugin
- **THEN** the response includes `pluginVersion` equal to the installed plugin version

#### Scenario: Older plugin omits the version
- **WHEN** a client connects to an older plugin whose responses do not include `pluginVersion`
- **THEN** the response remains valid and the client can detect that the plugin version is unknown
