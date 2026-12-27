## ADDED Requirements

### Requirement: Leaving the field from a × ends its focus state
In every mode, when the focus goes from the × of a tag to an element outside the field and its list, the field SHALL close its list and lose the class `tagify--focus` (#1674).

#### Scenario: A × that stands last in the tag
- **WHEN** in select mode, with `a11y.focusableTags`, a custom template puts the × after the text, the list is open, and Tab moves the focus from the × to the next field, where ArrowDown and Enter are pressed
- **THEN** the list is closed and the value does not change
