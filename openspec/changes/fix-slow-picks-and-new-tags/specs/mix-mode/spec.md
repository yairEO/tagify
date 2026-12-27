## ADDED Requirements

### Requirement: The "no match" item makes a tag of the typed mention
In mix mode, choosing the item of `dropdownItemNoMatch` SHALL make a tag of the mention that is being typed, in its place, and SHALL leave the rest of the text as it is. When no mention is being typed it SHALL add nothing (#1741).

#### Scenario: A mention after some text
- **WHEN** `@zzz` is typed after `Hello dear `, and the "no match" item is chosen with a click or Enter
- **THEN** the original field holds `Hello dear [[{"value":"zzz","prefix":"@"}]]`

#### Scenario: No mention
- **WHEN** the app calls `dropdown.show('zzz')`, and the "no match" item is clicked
- **THEN** the text stays as it is, and there is no tag
