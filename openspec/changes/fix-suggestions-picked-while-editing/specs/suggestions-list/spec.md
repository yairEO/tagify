## ADDED Requirements

### Requirement: The "no match" item chosen during an edit saves the typed text
When the user edits a tag and chooses the item of `dropdownItemNoMatch`, the typed text SHALL be validated and saved, as when the edit is confirmed with Enter and no list is shown (#1726).

#### Scenario: Text that matches no suggestion
- **WHEN** the text of a tag is replaced with `zzz`, and the "no match" item is chosen with a click or Enter
- **THEN** the tag is `zzz` in normal, mix and select mode, and no `remove` fires

### Requirement: A suggestion chosen during an edit is saved whole
A suggestion chosen while a tag is edited SHALL replace the tag with its whole value, also when the value holds a delimiter (#1727).

#### Scenario: A comma in the suggestion
- **WHEN** an edited tag is emptied, and the suggestion `New York, NY` is chosen
- **THEN** the one tag is `New York, NY`

### Requirement: A suggestion chosen during an edit is validated
A suggestion chosen while a tag is edited SHALL be validated after `transformTag`, as when it is chosen for a new tag. A refused one SHALL fire `invalid` and SHALL NOT be saved. In normal and mix mode the edit SHALL then stay open with the text of the suggestion and the focus in it, unless `editTags.keepInvalid` is `false` (#1728).

#### Scenario: `validate` refuses the suggestion
- **WHEN** `validate` refuses `bar`, the tag `abc` is edited, and the suggestion `bar` is chosen
- **THEN** `invalid` fires once, the saved value is still `abc`, and the tag stays in edit mode, showing `bar`
- **AND** Escape brings `abc` back

#### Scenario: The focus leaves the refused suggestion
- **WHEN** with `tagTextProp: 'name'` the refused suggestion `Bob` was chosen for the tag `Ann`, and the user clicks elsewhere
- **THEN** the saved tag is still `Ann`: the name `Bob` is not saved with the `value` of `Ann`
