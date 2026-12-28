## MODIFIED Requirements

### Requirement: Readonly tags in deleted text
In mix mode, a readonly tag SHALL stay in the field and in `value`, at the place of the deletion, when selected text that holds it is deleted, cut or typed over, also when the field is in a shadow root (#1753). It is the same element, unless a program deleted it without a `beforeinput` event, and it fires no `remove`. This holds for each of several readonly tags with the same value, which `duplicates: true` allows (#1779). The caret is then right before the tag: typing the pattern there SHALL open the list (in a shadow root, in Chromium and WebKit, it opens none anywhere in the field: #1780), Backspace SHALL delete the text before the tag, and undo SHALL NOT add the tag twice (#1760).

#### Scenario: The whole field in a shadow root
- **WHEN** a field in a shadow root holds `x [[a]] `, a readonly tag `ro` and ` z`, everything is selected, and Backspace or Delete is pressed
- **THEN** the field and `value` hold `ro` alone, and `remove` fires for `a` alone

#### Scenario: A part of the text in a shadow root
- **WHEN** a field in a shadow root holds `x `, a readonly tag `ro` and ` z`, the two spaces and the tag are selected, and Backspace is pressed
- **THEN** the field is `x`, `ro` and `z`
- **AND** after a character is typed and undo is pressed twice, `ro` is there once

#### Scenario: Typing the pattern after the deletion
- **WHEN** a field in a page holds `x `, a readonly tag `ro` and ` z`, everything is selected, Backspace or Delete is pressed, and `@k` is typed
- **THEN** the list opens, and the field holds `@k` and then `ro`

#### Scenario: Backspace again
- **WHEN** the field holds `xy `, a readonly tag `ro` and ` z`, the two spaces and the tag are selected, and Backspace is pressed twice
- **THEN** the field is `x`, `ro` and `z`

#### Scenario: Undo of text typed over a readonly tag
- **WHEN** everything in a field with a readonly tag `ro` is selected, `q` and `w` are typed, and undo is pressed
- **THEN** `qw` is no longer in the field, and `ro` is there once, as the same element

#### Scenario: A line made with Enter
- **WHEN** Enter splits `ab ` and a readonly tag `ro` after `a`, the second line is selected, Backspace is pressed, and `q` is typed
- **THEN** `q` is on the second line, before `ro`

#### Scenario: One of two equal readonly tags
- **WHEN** a field with `duplicates: true` holds `x `, a readonly tag `ro`, ` y `, another readonly tag `ro` and ` z`, the space before the second tag is selected together with that tag, and Backspace is pressed
- **THEN** the field holds `x `, `ro`, ` y`, `ro` and ` z`, and no `remove` fires
- **AND** the same happens when the field was loaded from `x [[ro]] y [[ro]] z` and `ro` is a readonly item of the whitelist
