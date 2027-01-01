# mix-mode

## ADDED Requirements

### Requirement: `backspace: false` keeps tags, not text
In mix mode with `backspace: false`, Backspace and Delete with the caret in a text SHALL delete the character before or after it, and SHALL leave a tag right before or after the caret, also when the field is in a shadow root (#1831). Delete right after a tag, or at the end of a text node, changes nothing.

#### Scenario: In a text in a shadow root
- **WHEN** a field in a shadow root, with `backspace: false`, holds `one`, `xy` is typed after it and Backspace is pressed
- **THEN** the field holds `onex`

#### Scenario: Next to a tag in a shadow root
- **WHEN** that field holds `one `, a tag and ` two`, and Backspace is pressed right after the tag, or Delete right before it
- **THEN** nothing changes

## MODIFIED Requirements

### Requirement: Backspace after a paste before a tag deletes the pasted text
In mix mode, Backspace in the input with the caret right after a text and right before a tag SHALL delete the last character of the text and leave the tag, whatever the `backspace` setting says (#1828). When a tag, or a field inside one, has the focus, the key SHALL stay with it.

#### Scenario: Text is pasted right before a tag
- **WHEN** the field holds `one `, a tag and ` two`, `new` is pasted right before the tag, and Backspace is pressed
- **THEN** the field holds `one ne`, the tag and ` two`

#### Scenario: With `backspace: false`
- **WHEN** the same is done with `backspace: false`
- **THEN** the field holds the same
