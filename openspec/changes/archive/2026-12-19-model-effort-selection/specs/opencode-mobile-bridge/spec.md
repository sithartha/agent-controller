# Spec Delta

## MODIFIED Requirements

### Requirement: Agent state snapshot

The bridge SHALL expose a snapshot of current agent sessions, including each session's identifier, title (the session name OpenCode shows), agent name, model identifier (including the active model's effort variant when one is selected, in the form `provider/model#variant`), working directory, phase, current tool (if any), latest activity text, and the count of running agents. On startup the bridge SHALL seed the snapshot from OpenCode's session list so sessions opened before the bridge started are not missing: it SHALL include sessions active within the last hour, at most 20, newest first, and SHALL preserve the active model variant in seeded sessions' model identifiers. It SHALL NOT raise notifications or doorbells for seeded sessions. Sessions opened later SHALL continue to appear through the normal event flow.

#### Scenario: Snapshot while agents run
- **WHEN** a paired client requests the snapshot while one or more sessions are running
- **THEN** the response reports every tracked session and a running-agent count that matches the sessions in a running state

#### Scenario: Snapshot with no agents
- **WHEN** a paired client requests the snapshot with no active sessions
- **THEN** the response reports an empty session list and a running-agent count of zero

#### Scenario: Agent and model are reported
- **WHEN** a paired client requests the snapshot while a session is running under a particular agent and model
- **THEN** the snapshot reports that session's agent name and model identifier, including the model's active effort variant when one is selected, and reflects a later switch to a different agent, model, or effort variant

#### Scenario: Session title is reported
- **WHEN** a session has a title in OpenCode
- **THEN** the snapshot reports that title for the session, and reflects a later change to it

#### Scenario: Session opened before the bridge started
- **WHEN** the bridge starts while a session opened earlier is still recent
- **THEN** the first snapshot includes that session with its title, directory, agent, and model, including the model's active effort variant when present

#### Scenario: Old history is not seeded
- **WHEN** the bridge starts and OpenCode has months of old sessions
- **THEN** only sessions active within the last hour are seeded, at most 20

#### Scenario: Seeding is silent
- **WHEN** the bridge seeds recent sessions at startup
- **THEN** it does not raise completion or attention notifications for them

### Requirement: Session lifecycle controls

The bridge SHALL accept authenticated requests from a paired client to start a new session, stop a session's current turn, and close a session, applying each through OpenCode, and SHALL never block or alter agent execution when such a request is unauthorized or fails. A start request MAY carry an agent and a model to apply to the new session; when present, the bridge SHALL apply them to the session it creates, including the model's effort variant when supplied.

#### Scenario: Start a new session
- **WHEN** a paired client requests a new session
- **THEN** the bridge creates an OpenCode session and it appears in the snapshot as an active session

#### Scenario: Start with a mode and model
- **WHEN** a paired client requests a new session and supplies an agent and/or a model
- **THEN** the bridge creates the session with that agent and model selected

#### Scenario: Start with a model effort variant
- **WHEN** a paired client requests a new session and supplies a model with an effort variant
- **THEN** the bridge creates the session with that model and variant selected, and the session's model identifier reflects the variant

#### Scenario: Stop a running session
- **WHEN** a paired client requests to stop a running session
- **THEN** the bridge interrupts the session's current turn and the session's phase becomes inactive

#### Scenario: Close a session
- **WHEN** a paired client requests to close a session
- **THEN** the bridge removes the session and it no longer appears in the snapshot

#### Scenario: Unauthorized or failing lifecycle request
- **WHEN** a lifecycle request is made without a valid token, or the underlying OpenCode call fails
- **THEN** the bridge reports the request as not applied and does not affect agent execution

### Requirement: Agent and model options and switching

The bridge SHALL expose the agents (modes) and models currently available to a session, and SHALL accept authenticated requests to switch a session's agent, model, or model effort variant, applying the switch through OpenCode. Because OpenCode modes and models are configurable, the bridge SHALL report them as discovered rather than a fixed set and SHALL never require a specific set of names. For each model that exposes selectable effort variants in OpenCode, the bridge SHALL report those variant identifiers in its options so a client can offer them; for models without effort variants the bridge SHALL omit the variants field.

#### Scenario: Options reported
- **WHEN** a paired client requests the selectable agents and models for a session
- **THEN** the bridge returns the agent names and model references currently available in OpenCode

#### Scenario: Model effort variants reported
- **WHEN** OpenCode reports that a model exposes selectable effort variants
- **THEN** the bridge includes those variant identifiers with that model's option entry without changing the model reference itself

#### Scenario: Model without effort variants reported
- **WHEN** OpenCode reports a model with no selectable effort variants
- **THEN** the bridge returns that model's option entry without a variants field

#### Scenario: Switch agent
- **WHEN** a paired client requests a session switch to a different agent
- **THEN** the bridge applies the switch and the session's agent reflects the new value

#### Scenario: Switch model
- **WHEN** a paired client requests a session switch to a different model
- **THEN** the bridge applies the switch and the session's model reflects the new value

#### Scenario: Switch model effort variant
- **WHEN** a paired client requests a session switch to a model with an effort variant
- **THEN** the bridge applies the model and variant through OpenCode and the session's model reflects the new value including the variant

#### Scenario: Unknown agent or model
- **WHEN** a client requests a switch to an agent or model that OpenCode does not offer
- **THEN** the bridge does not change the session and reports the request as not applied
