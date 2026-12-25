## ADDED Requirements

### Requirement: An edited tag is validated by its text and its value
When a user edits a tag, the edit SHALL be refused when its text or, with `tagTextProp`, its `value` is refused. A refused edit SHALL fire `invalid` once and SHALL leave the tag in `tagify.value` and in the original field, unless `keepInvalidTags` keeps the refused edit. A custom `validate` SHALL decide with the whole tag data.

#### Scenario: A refused text with `tagTextProp` (#1624)
- **WHEN** with `tagTextProp: 'name'`, the tag `{ value: '1', name: 'Ann' }` is edited to `Annz`, which the blacklist, the `pattern` or `enforceWhitelist` refuses, and confirmed with Enter
- **THEN** `invalid` fires once with the reason, the edit stays open, and the value and the original field hold `{ value: '1', name: 'Ann' }`

#### Scenario: A refused text with `editTags.keepInvalid: false`
- **WHEN** the same edit is confirmed with `editTags: { keepInvalid: false }`
- **THEN** `invalid` fires once and the tag shows `Ann` again; an edit to `Anna` after it is saved

#### Scenario: A refused text kept by `keepInvalidTags`
- **WHEN** with `keepInvalidTags: true` and `editTags: { keepInvalid: false }`, the name of a tag is edited to a duplicate, and the other tag is then removed
- **THEN** the edited tag is first shown as refused and is in no value, then is valid with its new name

#### Scenario: Another tag edited while a refused edit stays open
- **WHEN** the edit of `Ann` to the blacklisted `Annz` stays open, and `Bob` is edited to `Bobby`, in normal or mix mode
- **THEN** the original field holds `Ann` and `Bobby`, and when in normal mode the open edit is then changed to a text that is allowed, it is saved

#### Scenario: A `validate` that reads the `value`
- **WHEN** with `tagTextProp: 'name'` and a `validate` that allows only `value` `1`, the tag `{ value: '1', name: 'Ann' }` is edited to `Anna`
- **THEN** the edit is saved, and no `invalid` fires

#### Scenario: A duplicate `value` made by `transformTag`
- **WHEN** with `tagTextProp: 'name'`, `transformTag` derives the `value` from the name, and a tag is edited to the name of another
- **THEN** `invalid` fires with "already exists", and both tags keep their data
