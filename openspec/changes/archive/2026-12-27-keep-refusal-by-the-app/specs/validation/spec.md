## ADDED Requirements

### Requirement: A tag that the app refused stays refused
With `keepInvalidTags`, a tag that the app refused, by `__isValid` set to a reason through `replaceTag()` or in a listener of `edit:beforeUpdate`, SHALL stay refused with that reason, and out of `tagify.value` and the original field of normal mode, when other tags are removed or edited. It SHALL be checked by Tagify's own rules again once its text is edited, and SHALL become valid when `replaceTag()` is called with `__isValid: true`.

#### Scenario: Another tag is removed (#1683)
- **WHEN** a field with `keepInvalidTags: true` holds `a` and `b`, the app refuses `b` through `replaceTag()`, and the × of `a` is clicked
- **THEN** `b` is still refused, with the app's reason as its title, and the original field is empty

#### Scenario: A duplicate that the app refused too
- **WHEN** the app refuses a kept duplicate through `replaceTag()`, and the tag it duplicates is removed
- **THEN** the duplicate is still refused, with the app's reason

#### Scenario: Refused at the end of an edit
- **WHEN** a listener of `edit:beforeUpdate` sets `__isValid` to a reason
- **THEN** the edited tag is refused with that reason

#### Scenario: Another tag removed during its edit
- **WHEN** text is typed in a tag that the app refused, another tag is removed, and Escape is pressed
- **THEN** the tag has its text from before the edit, and is still refused with the app's reason

#### Scenario: Edited to another text
- **WHEN** a tag that the app refused is edited to a text that Tagify refuses as a duplicate, and the tag it duplicates is then edited
- **THEN** the tag is valid

## MODIFIED Requirements

### Requirement: A refused tag that becomes valid keeps its data
With `keepInvalidTags`, a refused tag that becomes valid SHALL keep all its data: its `value`, its text, its `class` and `title`, and every other property, in `tagify.value`, in the original field and on screen. While it is refused, its marks SHALL be on its element only and SHALL not change its data. A typed edit SHALL keep every property it does not change. A refused tag that becomes valid while it is being edited SHALL get its data from before the edit.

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
