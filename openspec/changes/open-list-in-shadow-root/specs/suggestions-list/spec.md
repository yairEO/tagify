## ADDED Requirements

### Requirement: A list placed next to the caret finds it in a shadow root
With `dropdown.position: 'text'`, the list SHALL be placed next to the caret also when the field is in a shadow root (#1780).

#### Scenario: Mix mode in a shadow root
- **WHEN** the pattern is typed in a mix-mode field in a shadow root
- **THEN** the list is shown next to the caret, not below the field

### Requirement: A click in a web component inside a tag is a click inside
A click in a field of a web component inside a tag SHALL leave the open list open.

#### Scenario: A field in an open shadow root
- **WHEN** the list is open, and a field in the shadow root of a web component inside a tag is clicked
- **THEN** the list stays open
