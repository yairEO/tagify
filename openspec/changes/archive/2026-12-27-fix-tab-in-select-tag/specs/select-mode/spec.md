## MODIFIED Requirements

### Requirement: Tab leaves a select field
In select mode, Tab SHALL move the focus to the next field, as from a `<select>` (decision 33): after typed text, and from the text of the value while the user edits it. The list SHALL close. From the text of a value that is not being edited, an element after it in the tag that can have the focus (a field of a custom template) comes first.

#### Scenario: Tab after text that matches no option
- **WHEN** `xyz`, which matches no option, is typed and Tab is pressed
- **THEN** `xyz` is selected, `add` fires once, and the next field has the focus (#725)

#### Scenario: Tab with `enforceWhitelist` after text that matches nothing
- **WHEN** with `enforceWhitelist`, `zz` is typed and Tab is pressed
- **THEN** nothing is selected, the input is empty, and the next field has the focus (#903)

#### Scenario: Tab from the text of the value
- **WHEN** with `enforceWhitelist`, the text of the value is clicked (the list opens) and Tab is pressed
- **THEN** the next field has the focus, the value is kept, and the list is closed

## ADDED Requirements

### Requirement: Tab is not caught inside the tag of the value
In select mode, Tab and Shift+Tab SHALL not return the focus to the element of the tag it was on, a field of a custom template or, with `a11y.focusableTags`, the × (#1674). Tab on the tag itself, which stands for the value, SHALL go on from the text, when the text can have the focus.

#### Scenario: A field inside the tag
- **WHEN** a select field that holds `a`, with an `<input>` in its tag, stands between two fields, the first of them is focused, and Tab is pressed three times, then Shift+Tab three times
- **THEN** the focus goes to the text of the value, the `<input>` and the next field, and back the same way

#### Scenario: With `a11y.focusableTags`
- **WHEN** a select field that holds `a`, with `a11y.focusableTags`, stands between two fields, the first of them is focused, and Tab is pressed twice, then Shift+Tab four times
- **THEN** the focus goes to the tag and the next field, then to the text of the value, the ×, the tag and the first field
