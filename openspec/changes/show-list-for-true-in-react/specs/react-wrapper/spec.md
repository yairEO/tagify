## ADDED Requirements

### Requirement: `showDropdown` opens and closes the list
When the `showDropdown` prop changes to `true`, the suggestions list SHALL open for the text typed in the field, with all suggestions when there is none, and in mix mode always. When it changes to a string, the list SHALL be filtered by that string. When it changes to `false`, the list SHALL close.

#### Scenario: true in an empty field
- **WHEN** the whitelist is `['a1', 'b1']` and `showDropdown` changes to `true`
- **THEN** the list shows `a1` and `b1`

#### Scenario: true with typed text
- **WHEN** the user typed `b` and `showDropdown` changes to `true`
- **THEN** the list shows only `b1`

#### Scenario: a string
- **WHEN** `showDropdown` changes to `'a'`
- **THEN** the list shows only `a1`
