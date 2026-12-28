## ADDED Requirements

### Requirement: Data set during an edit is saved
What the app sets on a tag with `getSetTagData()` while the tag is edited, apart from its text, SHALL be kept however the edit ends, in `tagify.value`, in the original field, and on screen where the template shows it and the tag is rendered again (#1786). When the user ends the edit by going to a field inside the tag, that field SHALL keep the focus and its text.

#### Scenario: A field of the tag, after a refusal
- **WHEN** the tag `{ value: 'a', quantity: '3' }` has a field whose number the app saves with `getSetTagData()`, `x` typed after its text is refused, `8` is typed in that field, and the text is corrected to `ay`
- **THEN** the original field holds `{ value: 'ay', quantity: '38' }`

#### Scenario: The typed text is dropped
- **WHEN** the same is done, and instead of the correction Escape is pressed, or the old text is typed again
- **THEN** the tag shows `38`, and the original field holds `{ value: 'a', quantity: '38' }`

#### Scenario: The number was typed before the edit (#1793)
- **WHEN** `8` is typed in that field, the text of the tag is edited to `ay`, and the field is clicked, in normal, mix or select mode
- **THEN** the field has the focus and holds `38`

#### Scenario: The user goes on in that field
- **WHEN** the text is corrected and the field in the tag is clicked, which ends the edit, and `9` is typed there
- **THEN** the field has the focus and holds `389`

#### Scenario: A refused text that is taken back
- **WHEN** with `editTags: { keepInvalid: false }` the app sets `quantity` to `38` while a text is typed that is then refused, in normal or select mode
- **THEN** the tag has its old text and the `quantity` `38`

#### Scenario: The edited duplicate becomes allowed
- **WHEN** the app sets `quantity` on a kept duplicate whose refused edit is open, and the tag it duplicates is removed
- **THEN** the tag is valid, with its text from before the edit and that `quantity`

## MODIFIED Requirements

### Requirement: A refused tag that becomes valid keeps its data
With `keepInvalidTags`, a refused tag that becomes valid SHALL keep all its data: its `value`, its text, its `class` and `title`, and every other property, in `tagify.value`, in the original field and on screen. While it is refused, its marks SHALL be on its element only and SHALL not change its data. A typed edit SHALL keep every property it does not change. A refused tag that becomes valid while it is being edited SHALL get its text from before the edit.

#### Scenario: The duplicated tag is removed (#1642)
- **WHEN** with `tagTextProp: 'name'` and `keepInvalidTags: true`, `{ value: '1', name: 'Ann', role: 'admin', class: 'vip', title: 'The boss' }` is added to a field that holds a tag with `value` `1`, and the × of the first tag is clicked, in normal or mix mode
- **THEN** the second tag is valid, shows `Ann`, has the class `vip` and the title `The boss`, and the original field holds all its data

#### Scenario: A tag refused through `replaceTag()`
- **WHEN** `replaceTag()` is called with the data of a tag and `__isValid` set to a reason, and then again with `__isValid: true`
- **THEN** the tag first has the reason as its title, then is valid with its own `class` and `title`

#### Scenario: A duplicate corrected by an edit
- **WHEN** a kept duplicate with a `class` and a `title` is edited to a text that is allowed
- **THEN** it is valid and still has that `class` and `title`

#### Scenario: The duplicated tag is removed while the duplicate is edited
- **WHEN** with `tagTextProp: 'name'`, a blacklisted name is being typed in a kept duplicate, and the tag it duplicates is removed
- **THEN** the edit ends, and the tag is valid with its name from before the edit, on screen, in `tagify.value` and in the original field

#### Scenario: Edited later in a full field
- **WHEN** a kept duplicate became valid, and is edited while the field holds `maxTags` tags
- **THEN** the edit is saved

#### Scenario: `replaceTag()` ends the edit of a duplicate
- **WHEN** the tag `a` of `a, b` is edited to `b`, `replaceTag()` is called with that tag only, and the other `b` is then removed
- **THEN** the edited tag is first refused, then valid, with the text `b`

