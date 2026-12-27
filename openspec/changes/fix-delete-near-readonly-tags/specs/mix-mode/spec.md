## ADDED Requirements

### Requirement: Delete near a readonly tag
In mix mode, Delete SHALL delete the character after the caret, and leave the caret in its place, wherever the readonly tags of the field are (#1690). Right before a readonly tag it SHALL change nothing. With `backspace: false`, Delete right after a tag changes nothing either.

#### Scenario: Right after a tag, with a readonly tag later
- **WHEN** the field holds `x [[a]] w ` and then a readonly tag `ro`, the caret is right after `a`, and Delete is pressed
- **THEN** the space after `a` is gone, and typed text lands right after `a`

#### Scenario: Right after the last tag, a readonly one
- **WHEN** the field holds `x `, a readonly tag `ro` and ` z`, the caret is right after `ro`, and Delete is pressed
- **THEN** the space after `ro` is gone, and typed text lands right after `ro`

#### Scenario: Right before a readonly tag
- **WHEN** the caret is right before a readonly tag, also in a shadow root, and Delete is pressed
- **THEN** nothing changes, and the tag is the same element
