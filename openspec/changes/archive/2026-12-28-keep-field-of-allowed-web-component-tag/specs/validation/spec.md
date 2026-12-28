## MODIFIED Requirements

### Requirement: A refused tag that becomes valid keeps its data
With `keepInvalidTags`, a refused tag that becomes valid SHALL keep all its data: its `value`, its text, its `class` and `title`, and every other property, in `tagify.value`, in the original field and on screen. While it is refused, its marks SHALL be on its element only and SHALL not change its data. A typed edit SHALL keep every property it does not change. A refused tag that becomes valid while it is being edited SHALL get its text from before the edit. When the tag element is itself a web component, what the component changed on its own tag SHALL stay, unless the template gives an allowed tag other children than a refused one, and data that the app set with `getSetTagData()` since the tag was rendered need not show on it.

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

#### Scenario: The refused tag is a web component (#1785)
- **WHEN** the template makes the tag a web component that keeps the text of its field in an attribute of the tag, a kept duplicate gets `127` in that field, and the tag it duplicates is removed, in normal or mix mode
- **THEN** the duplicate is valid without the marks of the refusal, and its field still holds `127` and the focus
