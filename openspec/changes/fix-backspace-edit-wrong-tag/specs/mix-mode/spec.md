## ADDED Requirements

### Requirement: Backspace edits the tag right before the caret
In mix mode with `backspace: 'edit'`, Backspace SHALL edit the tag right before the caret, and no other (#1687). With no tag there, with a readonly one, or with text selected, it SHALL edit nothing and act as with `backspace: true`. After a tag with `editable: false` it SHALL change nothing. Delete SHALL edit no tag.

#### Scenario: Right after an edit
- **WHEN** the field holds `[[a]] w [[b]] z`, `a` is edited to `ac` and confirmed with Enter, and Backspace is pressed
- **THEN** the tag `ac` is edited, with the caret at its end

#### Scenario: Delete after a tag
- **WHEN** the caret is right after `a`, and Delete is pressed
- **THEN** the space after `a` is deleted, and no edit starts

#### Scenario: No tag before the caret
- **WHEN** the caret is at the end of the text, and Backspace is pressed
- **THEN** the last character is deleted, and no edit starts

#### Scenario: Selected text after a tag
- **WHEN** the two characters right after `a` are selected, and Backspace is pressed
- **THEN** they are deleted, and no edit starts

#### Scenario: A readonly tag
- **WHEN** the caret is right after a readonly tag, and Backspace is pressed
- **THEN** the tag stays, and no edit starts

#### Scenario: A late hook
- **WHEN** the caret is after the space that follows a tag, Backspace is pressed, and the `beforeKeyDown` hook resolves after the space is deleted
- **THEN** no edit starts

#### Scenario: The caret at the end of the field
- **WHEN** the field ends with a tag, `setRangeAtStartEnd(false, tagify.DOM.input)` puts the caret at its end, and Backspace is pressed
- **THEN** that tag is edited

#### Scenario: In a shadow root
- **WHEN** the field is in a shadow root, and Backspace is pressed right after an edit of the first of two tags
- **THEN** the first tag is edited
