# Spec Delta

## MODIFIED Requirements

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
