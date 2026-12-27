## ADDED Requirements

### Requirement: Moving through the value changes nothing
In select mode, when the focus leaves the value and nothing was typed in its text, the value SHALL keep all its data, and no `add` or `change` SHALL fire, whatever the tag shows next to that text (#1696). This holds when the text is what `tagTextProp` or, without one, `value` holds. When text was typed, only the text of the value SHALL be saved, without other text in the tag.

#### Scenario: A button in the tag
- **WHEN** a custom template shows a button "edit" after the text of the value `Ann`, and Tab is pressed until the next field has the focus
- **THEN** the focus went to the text, the button and the next field, and the value is `Ann`

#### Scenario: A value without the `tagTextProp` property
- **WHEN** with `tagTextProp: 'name'`, `{ value: 'Ann', id: 7 }` is selected, and Tab is pressed until the next field has the focus
- **THEN** the original field still holds `{ value: 'Ann', id: 7 }`

#### Scenario: A value with a space at its end
- **WHEN** `replaceTag()` sets `{ value: 'Bob ', id: 8 }`, and Tab moves from its text to the next field
- **THEN** no `add` fires, and the original field still holds `{ value: 'Bob ', id: 8 }`

#### Scenario: Text typed next to a label
- **WHEN** a custom template shows the label "new" after the text of the value `Ann`, `Eve` is typed over the text, and the field is left with Tab
- **THEN** the value is `Eve`

#### Scenario: Text typed in a template without the class of the text
- **WHEN** a custom template shows the value `Ann` in an editable element without the class `tagText`, next to the label "new", `Eve` is typed over it, and the field is left with Tab
- **THEN** the value is `Eve`
