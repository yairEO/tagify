# Select mode

## ADDED Requirements

### Requirement: A refused removal leaves the value as it was
In select mode, when Backspace in the open list asks to remove the value and the `beforeRemoveTag` hook refuses, at once or late, the text of the value SHALL stay as it was (#1865). When the user typed in the text since it was reached with Tab, Backspace SHALL delete there as in any text, except a space typed at the start or end, which is not saved.

#### Scenario: Backspace after Tab, and a hook that refuses
- **WHEN** Tab moves the focus into a select field that holds `apple`, the list opens, Backspace is pressed, the hook refuses, and the field is left
- **THEN** the value is `apple`, and neither `remove` nor `change` fires

#### Scenario: A letter typed before Backspace
- **WHEN** after Tab `x` is typed at the end of `apple`, Backspace is pressed, the hook refuses, and the field is left
- **THEN** the value is `apple`, and neither `remove` nor `change` fires
