## ADDED Requirements

### Requirement: An edit waits for the `suggestionClick` hook
When the user chooses a suggestion while editing a tag, the edit SHALL stay as it is until the `suggestionClick` hook answers, also when the focus leaves the tag. When the hook agrees, the suggestion SHALL replace that tag. When it refuses and the focus has left the tag, the typed text SHALL be saved as when the focus leaves it (#1740).

#### Scenario: The hook agrees late
- **WHEN** the tag `abc` is edited to `ban`, the suggestion `banana` is chosen with a click or Enter, and the hook resolves later
- **THEN** the tag is `banana`, no tag is added, and one `edit:updated` fires

#### Scenario: The hook refuses late
- **WHEN** the hook rejects instead
- **THEN** the tag is `ban`

#### Scenario: The user went on to another field
- **WHEN** the user clicks another field before the hook resolves
- **THEN** the tag is `banana`, and the focus stays in the other field

#### Scenario: The edit was cancelled
- **WHEN** Escape ends the edit before the hook resolves
- **THEN** the tag is `abc`, and no tag is added
