## ADDED Requirements

### Requirement: Backspace inside a tag removes no other tag
In normal and select mode, Backspace in a field of its own inside a tag (a custom template) SHALL act only in that field, with the suggestions list open or closed, and also when the focus moves before the `beforeKeyDown` hook answers (#1633). Backspace in the text of a tag that is edited SHALL remove no other tag, also when the edit ends before the hook answers.

#### Scenario: The list is open
- **WHEN** a field holds `a`, `b` and `c`, the tag `a` contains an `<input>`, that input is clicked so that the list opens, `12` is typed in it and Backspace is pressed
- **THEN** the input in the tag holds `1`, the tags are `a`, `b` and `c`, and no `remove` fires

#### Scenario: A late hook
- **WHEN** in the same field Backspace is pressed in the input of the tag, and the focus moves to Tagify's input before the `beforeKeyDown` hook resolves
- **THEN** the tags are `a`, `b` and `c`, and no `remove` fires

#### Scenario: A late hook during an edit
- **WHEN** a field holds `aa`, `b` and `c`, `aa` is edited with the list open, Backspace is pressed, and the focus moves to Tagify's input before the `beforeKeyDown` hook resolves
- **THEN** the tags are `a`, `b` and `c`, and no `remove` fires

#### Scenario: Two presses before a late hook answers
- **WHEN** with `backspace: 'edit'` and `dropdown.enabled: 0` the list is open, and Backspace is pressed twice in the empty input, and the `beforeKeyDown` hook of the second press resolves after the first one started the edit
- **THEN** the last tag is edited, and `edit:start` fires once
