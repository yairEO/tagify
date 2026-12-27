## ADDED Requirements

### Requirement: Readonly tags in deleted text
In mix mode, a readonly tag SHALL stay in the field and in `value`, at the place of the deletion, when selected text that holds it is deleted, cut or typed over, also when the field is in a shadow root (#1753). It fires no `remove`. In a shadow root, in Chromium and WebKit, the caret is then right before the tag.

#### Scenario: The whole field in a shadow root
- **WHEN** a field in a shadow root holds `x [[a]] `, a readonly tag `ro` and ` z`, everything is selected, and Backspace or Delete is pressed
- **THEN** the field and `value` hold `ro` alone, and `remove` fires for `a` alone

#### Scenario: A part of the text in a shadow root
- **WHEN** a field in a shadow root holds `x `, a readonly tag `ro` and ` z`, the two spaces and the tag are selected, and Backspace is pressed
- **THEN** the field is `x`, `ro` and `z`
- **AND** after a character is typed and undo is pressed twice, `ro` is there once
