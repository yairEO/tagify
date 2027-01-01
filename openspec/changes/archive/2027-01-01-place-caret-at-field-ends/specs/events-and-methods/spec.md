## MODIFIED Requirements

### Requirement: `setRangeAtStartEnd()` places the caret at the start or the end
`setRangeAtStartEnd(start, node)` SHALL place the caret at the start of the node when `start` is `true`, and at its end when it is `false`. In mix mode the start of the input is before its first text or tag, and its end is after the last one.

#### Scenario: At the start
- **WHEN** the input holds `abc`, `tagify.setRangeAtStartEnd(true, tagify.DOM.input)` is called and `X` is typed
- **THEN** the input reads `Xabc`

#### Scenario: At the end
- **WHEN** the input holds `abc`, the caret is moved to its start, `tagify.setRangeAtStartEnd(false, tagify.DOM.input)` is called and `Y` is typed
- **THEN** the input reads `abcY`

#### Scenario: At the start in mix mode
- **WHEN** a mix-mode field holds `one`, a line break and the tag `a`, `tagify.setRangeAtStartEnd(true, tagify.DOM.input)` is called and `X` is typed
- **THEN** the field holds `Xone`, a line break and the tag `a`

#### Scenario: At the end in mix mode
- **WHEN** the same field has the focus, `tagify.setRangeAtStartEnd(false, tagify.DOM.input)` is called, Enter is pressed, and `addMixTags()` adds the tag `b`
- **THEN** the field holds its text and the tag `a`, a line break, and the tag `b`
