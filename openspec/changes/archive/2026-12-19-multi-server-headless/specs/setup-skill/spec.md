# Spec Delta

## ADDED Requirements

### Requirement: Headless server setup and pairing

The setup skill SHALL cover installing and running Agent Controller on a headless Linux
server such as a Raspberry Pi, including the OpenCode plugin, a persistent OpenCode
service, the cross-platform helper service, systemd/linger configuration, and pairing
without a local UI using SSH and the helper's headless pairing controls.

#### Scenario: Headless host setup
- **WHEN** the user asks to set up Agent Controller on a headless Linux or Raspberry Pi host
- **THEN** the skill installs the plugin, configures an auto-starting OpenCode service and helper service, and verifies the bridge and helper are running

#### Scenario: Headless pairing over SSH
- **WHEN** the phone initiates pairing with the headless server
- **THEN** the skill explains how to read the current pairing code and approve the request over SSH or through the loopback approval page

#### Scenario: No BLE advertising fallback
- **WHEN** the headless host cannot advertise BLE
- **THEN** the skill reports LAN-only mode and explains that manual address connection works without background BLE wake
