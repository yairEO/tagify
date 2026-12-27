## ADDED Requirements

### Requirement: A refused tag whose `value` is its text gets a new `value` with a new text
With `tagTextProp`, when the user edits a refused tag whose `value` came from its text, its `value` SHALL become that of the whitelist item with the new text, or else the new text (#1709). A `value` came from the text when it equals the `tagTextProp` text, or, after a refused edit, when that edit took it from the text. An edit SHALL NOT change any other `value`, nor that of an allowed tag.

#### Scenario: A typed tag is corrected
- **WHEN** with `tagTextProp: 'name'`, `keepInvalidTags: true` and `blacklist: ['foo']`, `foo` is typed and refused, and the tag is edited to `Cid`
- **THEN** the tag is allowed, and the original field holds `{ value: 'Cid', name: 'Cid' }`

#### Scenario: A typed tag is corrected to the text of a whitelist item
- **WHEN** with `enforceWhitelist` and the whitelist item `{ value: '2', name: 'Bob' }`, the refused `foo` is edited to `Bob`
- **THEN** the tag is allowed, and the original field holds `{ value: '2', name: 'Bob' }`

#### Scenario: A typed tag is corrected twice
- **WHEN** with `editTags: { keepInvalid: false }`, the refused `foo` is edited to `Bob`, a whitelist item that is refused too, and then to `Cid`
- **THEN** the tag is allowed, and the original field holds `{ value: 'Cid', name: 'Cid' }`

#### Scenario: The `value` is not the text, or the tag is allowed
- **WHEN** the refused `{ value: '9', name: 'foo' }` or `{ value: '9' }` is edited to `Cid`, and the allowed `{ value: 'Ann', name: 'Ann' }` to `Anna`
- **THEN** the original field holds `{ value: '9', name: 'Cid' }`, and `{ value: 'Ann', name: 'Anna' }`

#### Scenario: An id that was typed as the text
- **WHEN** the allowed `{ value: '9', name: 'Ann' }` is edited to `9`, which is refused and kept, and then to `Cid`
- **THEN** the original field holds `{ value: '9', name: 'Cid' }`

#### Scenario: The app refuses a tag that was allowed
- **WHEN** a typed tag was corrected to the whitelist item `{ value: '2', name: 'Bob' }` and allowed, `replaceTag()` then marks it as refused, and the user edits it to `Bobby`
- **THEN** the original field holds `{ value: '2', name: 'Bobby' }`
