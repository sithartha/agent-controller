# Spec Delta

## MODIFIED Requirements

### Requirement: Start a session from the hero

The app SHALL show a "+" control beside the hero's active-agent count that starts a new session through the bridge and opens a prompt field for it. Before creating the session the app SHALL let the user choose its mode (agent) and then its model from the modes and models the bridge reports, and SHALL then create the session with that selection. When the selected model reports effort variants, the app SHALL let the user choose an effort variant for that model and create the session with the chosen variant; when the selected model reports no effort variants, the app SHALL skip the effort choice and create the session with the model alone. When the bridge reports no modes or no models, the app SHALL skip that step rather than block the start.

#### Scenario: Start while connected
- **WHEN** the user taps "+" while connected to the bridge
- **THEN** the app lets the user choose a mode and a model and then requests a new session, its card appears, and the user can type and send its first prompt

#### Scenario: Choose mode and model before starting
- **WHEN** the user starts a session and the bridge reports modes and models
- **THEN** the app presents the modes first and then the models, and creates the session with the chosen mode and model

#### Scenario: Choose model effort before starting
- **WHEN** the user starts a session and selects a model that reports effort variants
- **THEN** the app presents that model's effort variants and creates the session with the chosen model and variant

#### Scenario: Model without effort variants before starting
- **WHEN** the user starts a session and selects a model that reports no effort variants
- **THEN** the app skips the effort choice and creates the session with the chosen model

#### Scenario: No modes or models reported
- **WHEN** the user starts a session and the bridge reports no modes or no models
- **THEN** the app skips that choice and still starts the session

#### Scenario: Start while disconnected
- **WHEN** the user taps "+" while not connected
- **THEN** the app does not create a session and reports that a connection is required

### Requirement: Switch agent and model

The app SHALL let the user switch a session's mode (agent), model, and the model's effort variant from the session's card, choosing from the agents, models, and effort variants the bridge reports, and SHALL reflect the change. When the user selects a model that reports effort variants, the app SHALL present those variants and send the chosen effort with the model switch; when the selected model reports no effort variants, the app SHALL switch the model without an effort choice. The app SHALL NOT assume a fixed set of modes, models, or effort variants; the options are whatever the bridge returns.

#### Scenario: Options come from the bridge
- **WHEN** the bridge reports a set of agents and models
- **THEN** the app offers exactly those options without hardcoding any names

#### Scenario: Switching the mode
- **WHEN** the user selects a different agent for a session
- **THEN** the app requests the switch and the card's agent label updates

#### Scenario: Switching the model
- **WHEN** the user selects a different model for a session
- **THEN** the app requests the switch and the card's model label updates

#### Scenario: Switching the model effort
- **WHEN** the user selects a model that reports effort variants and then selects one of those variants
- **THEN** the app requests the switch with the model and variant, and the card's model label reflects the selected effort

#### Scenario: Model without effort variants
- **WHEN** the user selects a model that reports no effort variants
- **THEN** the app requests the switch without an effort choice and the card's model label updates
