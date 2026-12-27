## ADDED Requirements

### Requirement: Tab is not caught inside the tag of the value
In select mode, Tab and Shift+Tab SHALL not return the focus to the element of the tag it was on, a field of a custom template or, with `a11y.focusableTags`, the × (#1674). Tab on the tag itself, which stands for the value, SHALL go past its × and its text.

#### Scenario: A field inside the tag
- **WHEN** a select field that holds `a`, with an `<input>` in its tag, stands between two fields, the first of them is focused, and Tab is pressed three times, then Shift+Tab three times
- **THEN** the focus goes to the text of the value, the `<input>` and the next field, and back the same way

#### Scenario: With `a11y.focusableTags`
- **WHEN** a select field that holds `a`, with `a11y.focusableTags`, stands between two fields, the first of them is focused, and Tab is pressed twice, then Shift+Tab four times
- **THEN** the focus goes to the tag and the next field, then to the text of the value, the ×, the tag and the first field
