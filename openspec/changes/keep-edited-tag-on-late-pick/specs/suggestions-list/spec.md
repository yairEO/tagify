## ADDED Requirements

### Requirement: A suggestion picked in the input waits for the `suggestionClick` hook without touching other tags
When the user picks a suggestion for text typed in the input, and the `suggestionClick` hook agrees later, the suggestion SHALL become a new tag, also when the user edits another tag by then. That edit SHALL go on, with its focus. Until the hook answers, the typed text SHALL NOT be added when the focus leaves the input. When the hook refuses and the focus has left the input, the typed text SHALL be added as when the focus leaves it (#1762).

#### Scenario: Another tag is edited meanwhile
- **WHEN** the tags are `a` and `b`, `ban` is typed, the suggestion `banana` is chosen with a click or Enter, `a` is double-clicked, and the hook then resolves
- **THEN** the tags are `a`, `b` and `banana`, and `a` is still being edited

#### Scenario: The hook refuses late
- **WHEN** the hook rejects instead
- **THEN** the tags are `a`, `b` and `ban`, and `a` is still being edited

#### Scenario: The user leaves the field
- **WHEN** the suggestion is chosen with Enter, and the user clicks another field before the hook resolves
- **THEN** the tags are `a`, `b` and `banana`

#### Scenario: Mix mode
- **WHEN** the suggestion is chosen for the mention `@ban`, and another tag is edited before the hook resolves
- **THEN** the suggestion replaces the mention, and the edit goes on

#### Scenario: Text typed after the pick
- **WHEN** `addTagOnBlur` is `false`, and the user types on in the input and then edits another tag before the hook resolves
- **THEN** the text stays in the input, and no tag is added
