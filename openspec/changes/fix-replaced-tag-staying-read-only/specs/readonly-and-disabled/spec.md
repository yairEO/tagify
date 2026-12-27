## ADDED Requirements

### Requirement: A tag with `readonly: false` is not read-only
A tag whose data has a false `readonly` SHALL look and act as a tag without the property, whether `addTags()`, `replaceTag()` or the value of the field made it (#950, #1735). `replaceTag()` and mix mode SHALL keep the property in the saved data.

#### Scenario: A read-only tag that is unlocked
- **WHEN** a field holds `{ value: 'a', readonly: true }`, and `replaceTag()` gives that tag `{ value: 'a', readonly: false }`
- **THEN** the tag has a ×, a double-click edits it, and so does Backspace in the input with `backspace: 'edit'`

#### Scenario: The value of a mix-mode field
- **WHEN** a mix-mode field is created with the value `[[{"value":"a","readonly":false}]]`, the tag is double-clicked, and `b` and Enter are typed
- **THEN** the field holds `[[{"value":"ab","readonly":false}]]`
