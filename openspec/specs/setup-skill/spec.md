# setup-skill Specification

## Purpose

Defines a portable agent skill that installs and configures Agent Controller — the phone app, the OpenCode plugin, and the platform helper — and its publication as a free listing on the Agensi skill marketplace.

## Requirements

### Requirement: Portable skill package

The project SHALL contain an agent skill in the SKILL.md open-standard format, in a folder whose name matches the skill's `name`, with YAML frontmatter containing `name` and `description` and only agent-agnostic fields, and with a body of numbered installation and configuration steps.

#### Scenario: Skill loads in a supporting agent
- **WHEN** the skill folder is installed into an agent that supports SKILL.md
- **THEN** the agent loads it, matches it from the description, and follows its steps without agent-specific configuration

#### Scenario: Name and folder agree
- **WHEN** the package is inspected
- **THEN** the folder name equals the frontmatter `name`, is `agent-controller-setup`, and uses only lowercase letters, digits, and hyphens

#### Scenario: Description states triggers
- **WHEN** a user asks to install, set up, pair, or troubleshoot Agent Controller
- **THEN** the description's trigger phrases make the agent select this skill

### Requirement: End-to-end setup coverage

The skill SHALL guide the agent through installing the OpenCode plugin, installing the helper appropriate to the host platform, installing the phone app through one of its distribution channels, and completing pairing and a first successful connection.

#### Scenario: macOS host
- **WHEN** the user's OpenCode runs on macOS
- **THEN** the skill installs the menu-bar helper from its signed release and uses the plugin bridge

#### Scenario: Linux or Windows host
- **WHEN** the user's OpenCode runs on Linux or Windows
- **THEN** the skill installs the matching cross-platform helper binary and explains pairing approval for a headless host

#### Scenario: Phone app installation
- **WHEN** the phone app is not installed
- **THEN** the skill offers the App Store channel when available and the sideloaded IPA channel otherwise, with the trade-offs of each

#### Scenario: Verification closes the loop
- **WHEN** all components are installed
- **THEN** the skill verifies the bridge responds, pairing is approved, and the phone shows live agent activity

### Requirement: Version-aware installation

The skill SHALL select component versions from the published compatibility matrix rather than assuming the newest of each component works together, and SHALL report the versions it installed.

#### Scenario: Matching versions are chosen
- **WHEN** the skill installs the plugin and helper for a given app version
- **THEN** it installs the versions that the compatibility matrix lists for that app version

#### Scenario: Unknown app version
- **WHEN** the user's app version has no row in the compatibility matrix
- **THEN** the skill says so and asks before installing a combination that is not documented

#### Scenario: Versions are reported
- **WHEN** setup finishes
- **THEN** the skill prints the installed plugin, helper, and app versions

### Requirement: Safe by construction

The skill SHALL install only from the project's official release URLs, SHALL NOT download and pipe remote scripts into a shell, SHALL NOT read or transmit credentials, tokens, or environment secrets, and SHALL ask for confirmation before replacing an existing installation or running a destructive command.

#### Scenario: Downloads are attributable
- **WHEN** the skill downloads a plugin, helper, or IPA
- **THEN** the source is a documented GitHub release asset or repository file of this project

#### Scenario: No secret handling
- **WHEN** the skill inspects the environment
- **THEN** it does not read pairing tokens, Apple credentials, or shell secrets, and does not send them anywhere

#### Scenario: Existing installation is protected
- **WHEN** a component is already installed
- **THEN** the skill asks before overwriting it and states what will change

#### Scenario: Passes marketplace security review
- **WHEN** the skill package is submitted to Agensi
- **THEN** its file structure, file types, commands, network access, and content pass the automated 8-point security scan without findings

### Requirement: Free Agensi listing

The skill SHALL be published on Agensi as a free listing with a marketplace-ready zip, a listing description, and tags, and the listing SHALL link to the project repository and the latest app release.

#### Scenario: Package is accepted by the marketplace
- **WHEN** the owner uploads the packaging output in the Creator Dashboard
- **THEN** the upload contains a valid SKILL.md and supporting files and is accepted for review

#### Scenario: Listing is discoverable
- **WHEN** a user searches Agensi for Agent Controller, coding-agent companion, or agent monitoring skills
- **THEN** the listing's title, description, and tags make the skill findable and state who it is for

#### Scenario: Listing is free
- **WHEN** a user views the listing
- **THEN** it shows no price and can be used without a purchase

#### Scenario: Listing points home
- **WHEN** a user reads the listing
- **THEN** it links to `https://github.com/sithartha/agent-controller` and to the latest app release

### Requirement: Documented maintenance

The project SHALL document how the skill is packaged, submitted, and updated when component versions or install steps change.

#### Scenario: Re-release updates the listing
- **WHEN** the app or a helper version changes
- **THEN** documented steps cover updating the skill's version guidance and re-submitting the package

#### Scenario: Troubleshooting is covered
- **WHEN** setup fails in a known way, such as a BLE adapter without LE advertising, a denied local-network permission, or a plugin that did not load
- **THEN** the skill's reference material gives the recovery step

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
