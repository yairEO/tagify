## MODIFIED Requirements

### Requirement: After a chosen suggestion the caret is at the end of the input
Outside mix mode, when a suggestion is chosen and text stays in Tagify's input (with `dropdown.clearOnSelect: false`, or a refused value with `createInvalidTags: false`), the caret SHALL be at the end of that text. With `clearOnSelect`, a refused value chosen with Enter or Tab SHALL be selected instead (#1843).

#### Scenario: `clearOnSelect: false` (#600)
- **WHEN** `dropdown.clearOnSelect` is `false`, `b_` is typed, the suggestion `b_1` is clicked, and `2` is typed
- **THEN** the tag `b_1` is added, and Tagify's input holds `b_2`

#### Scenario: `clearOnSelect: false` and Enter (#1843)
- **WHEN** the same is done with the caret before the `_`, and with Enter on the highlighted `b_1`
- **THEN** Tagify's input holds `b_2`

#### Scenario: A suggestion chosen for a tag while text waits in the input (#1843)
- **WHEN** with `addTagOnBlur: false`, `xyz` is typed, a tag is edited, a suggestion is chosen for it with Enter, a listener of `edit:updated` focuses the input, and `w` is typed
- **THEN** the input holds `xyzw`
