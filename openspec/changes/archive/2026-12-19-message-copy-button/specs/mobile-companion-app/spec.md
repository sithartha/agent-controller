# Spec Delta

## ADDED Requirements

### Requirement: Copy the full agent message

When the user opens an agent message in the separate full-message modal, the modal SHALL
show a **Copy** action at the bottom alongside the close action. Pressing Copy SHALL copy
the complete raw message text to the device clipboard without closing the modal and SHALL
show an animated confirmation (a scale/opacity transition and a copied label or icon)
before returning to the idle state; when the system reduce-motion setting is enabled the
confirmation SHALL be shown without motion. If writing to the clipboard fails, the modal
SHALL keep the message visible and report the failure.

#### Scenario: Copy button shown in message modal
- **WHEN** the user opens the full-message modal
- **THEN** a Copy action is present at the bottom of the modal

#### Scenario: Copy message to clipboard
- **WHEN** the user presses Copy in the full-message modal
- **THEN** the full raw message text is written to the clipboard, the modal stays open, and an animated confirmation is shown

#### Scenario: Confirmation resets
- **WHEN** the animated copy confirmation finishes
- **THEN** the button returns to its idle Copy state

#### Scenario: Reduced motion
- **WHEN** reduce motion is enabled and the user presses Copy
- **THEN** the text is copied and the confirmation is shown without motion animation

#### Scenario: Clipboard failure
- **WHEN** the clipboard write fails
- **THEN** the modal stays open, the message remains visible, and a failure message is shown
