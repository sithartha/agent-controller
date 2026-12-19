# Spec Delta

## ADDED Requirements

### Requirement: Prompt composer actions and pickers

For a session's prompt input, the app SHALL render the text field above an action row, with the **Send** button in that row below the input and square `/` and `@` buttons to its left. The app SHALL keep the Send action enabled only when the prompt contains non-whitespace text, as before for the prompt. Tapping `/` SHALL open a scrollable picker of the slash commands reported by the bridge; tapping `@` SHALL open a scrollable picker of the skills and agents reported by the bridge. Each picker item SHALL be rendered as a card showing the item's name and, when present, its description. Tapping a picker item SHALL insert its token into the prompt field (`/name` for a command, `@name` for a skill or agent), preserving existing prompt text, and close the picker. The pickers SHALL NOT list project files. Loading, empty, and fetch-failure states SHALL be shown within the picker without losing the typed prompt. Free-form question answer inputs SHALL NOT show the `/` and `@` picker buttons.

#### Scenario: Composer layout
- **WHEN** a session's prompt input is shown
- **THEN** the Send button is below the text field and the square `/` and `@` buttons sit to the left of Send in the same row

#### Scenario: Slash command picker
- **WHEN** the user taps `/` on a session prompt
- **THEN** a scrollable list of slash command cards appears, each showing its name and description

#### Scenario: Mention picker
- **WHEN** the user taps `@` on a session prompt
- **THEN** a scrollable list of skill and agent cards appears, each showing its name and description and with no project files listed

#### Scenario: Insert a slash command
- **WHEN** the user selects a command card
- **THEN** `/name` is inserted into the prompt while keeping the existing text, and the picker closes

#### Scenario: Insert a mention
- **WHEN** the user selects a skill or agent card
- **THEN** `@name` is inserted into the prompt while keeping the existing text, and the picker closes

#### Scenario: Picker loading and failure
- **WHEN** the bridge is loading or fails to provide prompt options
- **THEN** the picker shows a loading or failure message and the typed prompt remains intact

#### Scenario: Question answer input has no pickers
- **WHEN** the app shows a free-form question answer input
- **THEN** it does not display the `/` and `@` picker buttons
