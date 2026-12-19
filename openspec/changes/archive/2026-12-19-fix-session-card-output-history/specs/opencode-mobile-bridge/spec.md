# Spec Delta

## MODIFIED Requirements

### Requirement: Agent state snapshot

The bridge SHALL expose a snapshot of current agent sessions, including each session's identifier, title (the session name OpenCode shows), agent name, model identifier, working directory, phase, current tool (if any), latest activity text, recent activity history (a bounded list of recent agent messages, most recent last), and the count of running agents. Tool execution state (current tool, shell count, live output lines) SHALL be kept separate from activity messages: starting, ending, or updating a tool SHALL NOT overwrite the latest activity text or clear or replace the recent activity history. On startup the bridge SHALL seed the snapshot from OpenCode's session list so sessions opened before the bridge started are not missing: it SHALL include sessions active within the last hour, at most 20, newest first, and SHALL NOT raise notifications or doorbells for seeded sessions. Sessions opened later SHALL continue to appear through the normal event flow.

#### Scenario: Snapshot while agents run

- **WHEN** a paired client requests the snapshot while one or more sessions are running
- **THEN** the response reports every tracked session and a running-agent count that matches the sessions in a running state

#### Scenario: Snapshot with no agents

- **WHEN** a paired client requests the snapshot with no active sessions
- **THEN** the response reports an empty session list and a running-agent count of zero

#### Scenario: Agent and model are reported

- **WHEN** a paired client requests the snapshot while a session is running under a particular agent and model
- **THEN** the snapshot reports that session's agent name and model identifier, and reflects a later switch to a different agent or model

#### Scenario: Session title is reported

- **WHEN** a session has a title in OpenCode
- **THEN** the snapshot reports that title for the session, and reflects a later change to it

#### Scenario: Session opened before the bridge started

- **WHEN** the bridge starts while a session opened earlier is still recent
- **THEN** the first snapshot includes that session with its title, directory, agent and model

#### Scenario: Old history is not seeded

- **WHEN** the bridge starts and OpenCode has months of old sessions
- **THEN** only sessions active within the last hour are seeded, at most 20

#### Scenario: Seeding is silent

- **WHEN** the bridge seeds recent sessions at startup
- **THEN** it does not raise completion or attention notifications for them

#### Scenario: Activity history survives tool activity

- **WHEN** a session has agent messages and then starts, runs, or finishes a tool or shell command
- **THEN** the snapshot still includes the recent agent messages in order
- **AND** the latest activity text remains the latest agent message rather than the tool name or output

#### Scenario: Activity history survives a snapshot request

- **WHEN** a paired client requests the snapshot after several agent messages and a tool run
- **THEN** the snapshot reports the recent activity history so the client can restore earlier messages

### Requirement: Session activity event

The bridge SHALL emit a session activity event when a session's latest agent activity changes (such as the assistant's latest text), carrying the session identifier and the activity text, and SHALL append new agent text to the session's recent activity history. Tool start, output, and end updates SHALL NOT emit a replacement activity message and SHALL NOT modify the activity history, so clients can show a compact per-session summary and earlier messages without losing them when a shell command runs.

#### Scenario: Assistant text changes

- **WHEN** a session emits new activity text
- **THEN** the bridge streams a session activity event with that session and text

#### Scenario: Activity text is current in the snapshot

- **WHEN** a client requests the snapshot after activity text changed
- **THEN** the session reports the latest activity text and includes the new message in its recent activity history

#### Scenario: Tool activity does not replace a message

- **WHEN** a session starts, outputs, or finishes a tool without new assistant text
- **THEN** no activity message is replaced or removed
- **AND** the session's latest activity text and activity history stay unchanged

#### Scenario: New assistant text after a shell command

- **WHEN** the assistant emits new text after a shell command has run
- **THEN** the bridge streams a session activity event with the new text
- **AND** the snapshot's activity history contains the earlier messages followed by the new message
