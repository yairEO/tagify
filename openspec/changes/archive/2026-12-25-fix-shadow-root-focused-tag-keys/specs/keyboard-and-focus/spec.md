## ADDED Requirements

### Requirement: The keys of focusable tags work in a shadow root
With `a11y.focusableTags`, the keys on a focused tag and on a focused × SHALL do inside a shadow root what they do in the page, in every engine (#1625).

#### Scenario: Removing with the keyboard
- **WHEN** a field that holds `a`, `b` and `c` is inside a shadow root, and Backspace is pressed on the focused tag `b`, or Backspace, Enter or Space on its focused ×
- **THEN** the tags are `a` and `c`, and the tag `c` has the focus

#### Scenario: Enter on a focused tag
- **WHEN** in the same field the tag `a` is focused and Enter is pressed
- **THEN** the tag `a` is edited, and `edit:start` fires once

### Requirement: A key on a focused tag removes that tag only
With the suggestions list open, Backspace on a focused tag or on its × SHALL remove that tag and no other.

#### Scenario: A focused tag in a shadow root
- **WHEN** a field inside a shadow root holds `a`, `b` and `c`, its list is open, the tag `a` is focused and Backspace is pressed
- **THEN** the tags are `b` and `c`, and `remove` fires once

#### Scenario: The × of the last tag, without a hide transition
- **WHEN** a field with `--tag-hide-transition: 0s` holds `a`, `b` and `c`, its list is open, Shift+Tab moves the focus from the input to the × of `c`, and Backspace is pressed
- **THEN** the tags are `a` and `b`, `remove` fires once, and the input has the focus

### Requirement: Enter edits a focused tag only when it can be edited
With `a11y.focusableTags`, Enter on a focused tag SHALL NOT edit it with `editTags: false`, with `userInput: false`, or when the tag is read-only, as a double-click does not.

#### Scenario: Tags that cannot be edited
- **WHEN** the tag `a` is focused and Enter is pressed, in a field with `editTags: false`, in one with `userInput: false`, and in one where `a` has `readonly: true`
- **THEN** no `edit:start` fires and the tag keeps the focus

#### Scenario: A select-mode value that cannot be edited
- **WHEN** a select-mode field with `userInput: false` holds `a`, its value is focused and Enter is pressed
- **THEN** the list opens, the value is not edited and keeps the focus
