# mix-mode

## ADDED Requirements

### Requirement: Backspace after a paste before a tag deletes the pasted text
In mix mode, Backspace in the input with the caret right after a text and right before a tag SHALL delete the last character of the text and leave the tag, whatever the `backspace` setting says (#1828; in a shadow root not yet with `backspace: false`). When a tag, or a field inside one, has the focus, the key SHALL stay with it.

#### Scenario: Text is pasted right before a tag
- **WHEN** the field holds `one `, a tag and ` two`, `new` is pasted right before the tag, and Backspace is pressed
- **THEN** the field holds `one ne`, the tag and ` two`

#### Scenario: With `backspace: false`
- **WHEN** the same is done with `backspace: false`
- **THEN** the field holds the same
