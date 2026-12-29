## ADDED Requirements

### Requirement: Text typed before a tag that starts a line stays on that line
In mix mode, text typed right before a tag that is the first thing on its line SHALL go on that line, before the tag, and the line break SHALL stay: in a loaded value, after Enter, after a pasted line break, and before a tag chosen from the list there (#1809). Loading a value while the field has the focus SHALL leave the caret at the start of the text.

#### Scenario: A loaded value
- **WHEN** the field holds `one`, a line break, `[[a]] two`, the caret is right before the tag, and `y` is typed
- **THEN** the field holds `one`, a line break, `y`, the tag `a`, and ` two`

#### Scenario: Enter before a tag
- **WHEN** the field holds `one [[a]] two`, the caret is right before the tag, Enter is pressed, and `y` is typed
- **THEN** the field holds `one `, a line break, `y`, the tag `a`, and ` two`

#### Scenario: Backspace right after that Enter
- **WHEN** Enter is pressed right before the tag of `one [[a]] two`, and then Backspace
- **THEN** the field holds `one [[a]] two` again

#### Scenario: A pasted line break
- **WHEN** `x` and a line break are pasted right before the tag of `one [[a]] two`, and `y` is typed
- **THEN** the field holds `one x`, a line break, `y`, the tag `a`, and ` two`

#### Scenario: A tag chosen from the list on a loaded line
- **WHEN** the field holds `one` and a line break, `@` is typed on the second line, `a` is chosen, and `y` is typed right before the tag
- **THEN** the field holds `one`, a line break, `y`, and the tag `a`

#### Scenario: A value loaded while the field has the focus
- **WHEN** the field has the focus, `loadOriginalValues()` loads `one`, a line break, `[[a]] two`, and `y` is typed
- **THEN** the field starts with `yone`
