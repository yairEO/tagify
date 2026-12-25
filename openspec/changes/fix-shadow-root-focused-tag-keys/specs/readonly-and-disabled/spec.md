## ADDED Requirements

### Requirement: Locking a field ends an edit in a shadow root
Inside a shadow root, `setReadonly(true)` and `setDisabled(true)` SHALL end an open edit and save its text, as they do in the page (#1625).

#### Scenario: An open edit
- **WHEN** a field inside a shadow root holds `a` and `b`, the text of `b` is replaced with `c`, and `setReadonly(true)` is called
- **THEN** the edit ends, and the tags are `a` and `c` in the field, in `tagify.value` and in the original field

### Requirement: The keys of focusable tags change nothing in a locked field
With `a11y.focusableTags`, no key on a focused tag SHALL edit or remove it while the field is read-only or disabled.

#### Scenario: Keys in a locked field
- **WHEN** a field that holds `a` and `b` is locked with `setReadonly(true)` or `setDisabled(true)`, and Enter, Delete or Backspace is pressed on the focused tag `a`
- **THEN** the tags stay `a` and `b`, the focus stays where it was, and neither `edit:start` nor `remove` fires

### Requirement: Unlocking a field that is not locked keeps the focus
`setReadonly(false)` and `setDisabled(false)` SHALL NOT take the focus from a field that is not locked.

#### Scenario: Typing in a field that was not locked
- **WHEN** `b` is typed in a field that holds `a`, and `setReadonly(false)` is called
- **THEN** the input keeps the focus and the text `b`, and no tag is added
