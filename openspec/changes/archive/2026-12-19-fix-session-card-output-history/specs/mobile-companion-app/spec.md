# Spec Delta

## MODIFIED Requirements

### Requirement: Recent activity history

The app SHALL show each activity message as its own nested card, SHALL show the latest message by default, and SHALL keep the two messages before it (up to three in total). Tapping a message SHALL open it in full in a modal. The app SHALL let the user reveal the earlier cards with a control. While a session has a pending question, the app SHALL show those recent cards by default so the context is visible, and it SHALL NOT replace them with the question title.

Starting, running, or ending a tool or shell command SHALL NOT replace, remove, or clear activity messages: while a shell command runs, the previous agent messages SHALL remain in the history and accessible through the existing latest and earlier controls, while the command and its live output are shown separately. New agent messages emitted after a shell command SHALL append to the recent history and become the latest message without discarding earlier messages.

When a session is restored from a snapshot, the app SHALL rebuild the history from the snapshot's recent activity history when provided; if an older bridge does not provide it, the app SHALL keep the existing local history for that session rather than collapsing it to the latest text.

#### Scenario: Latest message by default
- **WHEN** a session has several activity messages
- **THEN** its card shows only the latest as a nested card, with a control to reveal the earlier ones

#### Scenario: Read a message in full
- **WHEN** the user taps an activity message
- **THEN** the full message opens in a modal

#### Scenario: Reveal earlier messages
- **WHEN** the user activates the control
- **THEN** the earlier messages appear as their own nested cards

#### Scenario: Recent context before a question
- **WHEN** a session has a pending question
- **THEN** the card shows the recent message cards (up to the last three) and does not replace them with the question title

#### Scenario: History from a reconnect
- **WHEN** the app reconnects and fetches the snapshot
- **THEN** the card's history is restored from the snapshot's recent activity history when provided
- **AND** when an older snapshot omits the history, the previously shown local history is kept

#### Scenario: Shell command keeps earlier messages
- **WHEN** a session has agent messages and starts a shell command with live output
- **THEN** the earlier agent messages remain in the activity history and stay accessible
- **AND** the shell command and output are shown separately without replacing those messages

#### Scenario: New message after shell
- **WHEN** the assistant emits a new activity message after a shell command
- **THEN** the new message becomes the latest activity message
- **AND** the earlier messages remain available in the recent history

### Requirement: Accessible interface baseline

Every screen SHALL meet a baseline of visual and assistive-technology accessibility across all themes. Body, hint, placeholder, metadata, error text, and shell/tool output text SHALL have a contrast ratio of at least 4.5:1 against the surface behind it; large text and UI boundaries SHALL have at least 3:1. Text on filled buttons and selected controls SHALL be readable against that fill in every theme. Every interactive control SHALL have a visible pressed state and a touch target of at least 44×44pt. Selection state SHALL be conveyed to assistive technology through role, state, and accessible name, not by color alone. Screens SHALL remain usable at the largest Dynamic Type sizes and on devices with safe-area insets, and Reduce Motion SHALL remove or soften positional and looping motion while preserving state changes.

#### Scenario: Text contrast
- **WHEN** any theme and variant is active
- **THEN** body, hint, placeholder, metadata, and error text meet 4.5:1 against its surface, and button labels meet 4.5:1 against the button fill

#### Scenario: Shell output contrast
- **WHEN** shell/tool output or its command line is shown in any theme and variant
- **THEN** its text meets 4.5:1 against the tool-output block background

#### Scenario: Touch targets
- **WHEN** the user interacts with segments, layout toggles, Stop or Close controls, links, or theme checks
- **THEN** each target is at least 44×44pt or has an equivalent hit area

#### Scenario: Screen-reader selection
- **WHEN** a theme, variant, question option, switcher row, or layout is selected
- **THEN** assistive technology announces it as selected and names the control

#### Scenario: Dynamic Type
- **WHEN** the device uses the largest text size
- **THEN** text does not clip or overlap, cards grow with their content, and primary actions remain reachable

#### Scenario: Safe areas
- **WHEN** the app runs on a device with a notch, Dynamic Island, or home indicator
- **THEN** headers, content, and pinned controls respect the safe-area insets

#### Scenario: Reduce Motion
- **WHEN** Reduce Motion is enabled on the device
- **THEN** the hero collapse, attention loops, and decorative motion do not animate; state changes remain visible without movement

## ADDED Requirements

### Requirement: Session shell output block

The session card SHALL show the running shell command and its latest output lines in a dedicated shell-output block separate from activity-message cards. The block SHALL use the active theme's surface, border, text, and accent tokens with monospace type and SHALL NOT replace, hide, or clear activity messages. It SHALL remain readable in every theme and variant.

#### Scenario: Separate shell output block
- **WHEN** a shell command runs with output lines
- **THEN** the card shows the command and its output in the dedicated block
- **AND** the activity-history cards remain present

#### Scenario: Shell output updates live
- **WHEN** new output lines arrive for a running shell command
- **THEN** the block shows the latest lines
- **AND** the activity history does not change

#### Scenario: Shell output readable in dark themes
- **WHEN** the shell-output block is shown in any theme and variant, including dark HUD themes
- **THEN** the command and output text use theme-aware readable colours rather than the default text colour
- **AND** they meet 4.5:1 contrast against the block background
