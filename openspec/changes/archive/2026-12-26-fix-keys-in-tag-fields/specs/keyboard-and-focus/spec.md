## ADDED Requirements

### Requirement: Enter on a focused tag or its × adds no suggestion
With `a11y.focusableTags` in normal mode, Enter on a focused tag that can be edited SHALL only edit it, and Enter on a focused × SHALL only remove its tag, with the suggestions list open or closed (#1634). In select mode, Enter on the focused value SHALL only choose the highlighted suggestion of an open list, and start no edit; without a highlighted one, or with `dropdown.position: 'manual'`, it SHALL edit the value. Enter or Space on its × SHALL remove the value and focus the input.

#### Scenario: A focused tag
- **WHEN** a field with `whitelist: ['x', 'y']`, `dropdown: { enabled: 0 }` and `a11y: { focusableTags: true }` holds `a` and `b`, `b` has the focus, and ArrowDown and Enter are pressed
- **THEN** the tags are `a` and `b`, `edit:start` fires, and no `add` fires

#### Scenario: A focused ×
- **WHEN** in the same field the × of `b` has the focus, and ArrowDown and Enter are pressed
- **THEN** the only tag is `a`, `remove` fires, and no `add` fires

#### Scenario: Typed text in the input
- **WHEN** with `addTagOnBlur: false` the input holds `x`, the × of `b` has the focus, and Enter is pressed
- **THEN** the only tag is `a`, the input still holds `x`, and no `add` fires

#### Scenario: Select mode
- **WHEN** in select mode with `enforceWhitelist` ArrowDown and Enter are pressed on the focused value, and then Backspace
- **THEN** the highlighted suggestion becomes the value, and Backspace removes it

### Requirement: The keys of a field inside a tag are for that field
In a field of its own inside a tag (a custom template), Enter, Tab and ArrowRight SHALL choose and complete no suggestion, also when the focus moves before the `beforeKeyDown` hook answers (#1634). In mix mode Backspace, Delete and Enter there SHALL act only in that field, whatever the setting `backspace` (#1653). Tagify SHALL not prevent these keys.

#### Scenario: Enter with the list open
- **WHEN** a field holds `a` and `b`, the tag `a` contains a `<textarea>`, that is clicked so that the list opens, and `12` and Enter are typed in it
- **THEN** it holds `12` and a line break, it keeps the focus, the tags are `a` and `b`, and no `add` fires

#### Scenario: A refused edit is open
- **WHEN** the edit of the tag `cc` into the duplicate `b` stays open, and Enter is pressed in a field inside the tag `a` with the list open
- **THEN** no suggestion is chosen, and the value still holds `cc`

#### Scenario: Backspace in mix mode
- **WHEN** a mix-mode field with `backspace: false` (or `'edit'`) holds the tags `a` and `b`, the tag `a` contains a field, and `12` and Backspace are typed in it
- **THEN** it holds `1` and keeps the focus, and no `edit:start` fires
