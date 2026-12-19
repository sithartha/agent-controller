# Spec Delta

## ADDED Requirements

### Requirement: Prompt composition catalogs

The bridge SHALL expose the slash commands, skills, and agents available in OpenCode so a paired client can offer prompt-composition pickers. The catalogs SHALL be returned by an authenticated `GET /prompt-options` request as `{ status, commands, skills, agents }`, where each entry carries a `name` and, when OpenCode provides it, a `description`. Entries SHALL be compact and SHALL NOT include slash command templates, skill content, agent system prompts, or any project file list. The bridge SHALL NOT enumerate or scan project files for this endpoint. When a requested catalog cannot be loaded from OpenCode, the endpoint SHALL still return the catalogs that succeeded instead of failing the whole response.

#### Scenario: Slash commands reported
- **WHEN** a paired client requests the prompt options and OpenCode reports slash commands
- **THEN** the response includes each command's name and description

#### Scenario: Skills and agents reported
- **WHEN** a paired client requests the prompt options and OpenCode reports skills and agents
- **THEN** the response includes each skill's and agent's name and description

#### Scenario: No project files
- **WHEN** a paired client requests the prompt options for any session
- **THEN** the response contains no project file entries and the bridge does not scan the project directory for files

#### Scenario: Partial discovery failure
- **WHEN** one catalog source fails while other catalogs succeed
- **THEN** the response reports empty or omitted entries for the failed catalog and still includes the available catalogs

#### Scenario: Unauthorized prompt options
- **WHEN** a client requests prompt options without a valid token
- **THEN** the bridge responds `401 Unauthorized` and discloses no catalog data
