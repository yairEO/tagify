## ADDED Requirements

### Requirement: An edit of a tag without the `tagTextProp` property is saved
With `tagTextProp`, when the user edits the text of a tag whose data lacks that property, the new text SHALL be saved in that property, and the rest of the data SHALL stay (#1700). When the text is not changed, the data SHALL stay as it was, whatever text the template shows.

#### Scenario: The text is changed
- **WHEN** with `tagTextProp: 'name'`, `x` is typed at the end of the tag `{ value: 'Ann', id: 7 }`, and the edit is confirmed with Enter or a click outside
- **THEN** the tag shows `Annx`, and the original field holds `{ value: 'Ann', id: 7, name: 'Annx' }`

#### Scenario: Select mode, typed before the edit starts
- **WHEN** in select mode the value gets the focus with Tab, `x` is typed at its end, its text is clicked, and the focus leaves the field
- **THEN** the original field holds `{ value: 'Ann', id: 7, name: 'Annx' }`

#### Scenario: The text is not changed
- **WHEN** a custom template shows the property `nick`, and the edit of `{ value: '7', nick: 'Ann' }` is confirmed with the text as it was
- **THEN** the original field holds the same data, and no `edit:updated` fires

#### Scenario: The text is refused
- **WHEN** the edit to `Annx` is refused, and `replaceTag(tagElm)` then ends the edit
- **THEN** the tag shows `Ann`, and the original field holds the data without a `name`

#### Scenario: The empty tag of `addEmptyTag()`
- **WHEN** `addEmptyTag()` is called, `Ann` is typed, and Enter is pressed
- **THEN** the original field holds `{ value: 'Ann', name: 'Ann' }`

#### Scenario: The name of a whitelist item typed in the empty tag
- **WHEN** the whitelist is `[{ value: 'Ann', name: 'Bob' }, { value: '1', name: 'Ann' }]`, `addEmptyTag()` is called, `Ann` is typed, and Enter is pressed with no list open
- **THEN** the original field holds `{ value: '1', name: 'Ann' }`

#### Scenario: `tagify.value` during a refused edit
- **WHEN** the edit to `Annx` is refused and still open
- **THEN** the entry in `tagify.value` has no `name`
