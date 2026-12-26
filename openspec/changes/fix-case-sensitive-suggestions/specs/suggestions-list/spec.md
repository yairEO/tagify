## ADDED Requirements

### Requirement: Whether an item is already a tag follows `caseSensitive`
With `dropdown.caseSensitive`, a whitelist item SHALL count as already selected only when a tag has its value in the same case. An item of another case SHALL be suggested, SHALL not be marked as selected, and SHALL give its data to the tag made of it.

#### Scenario: An item that differs from a tag only in case (#1658)
- **WHEN** `caseSensitive` is `true`, `fuzzySearch` is `false`, the whitelist is `[{ value: 'aa', id: 1 }, { value: 'AA', id: 2 }]`, the field holds the tag `aa`, and `AA` is typed and Enter pressed
- **THEN** `AA` was suggested, and the tags are `aa` with `id: 1` and `AA` with `id: 2`

#### Scenario: With `includeSelectedTags`
- **WHEN** the same list is opened with `includeSelectedTags: true`
- **THEN** it holds `aa` and `AA`, and only `aa` is marked as selected
