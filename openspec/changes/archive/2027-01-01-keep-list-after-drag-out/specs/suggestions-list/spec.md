## ADDED Requirements

### Requirement: A press released outside the field leaves the list open
When the mouse is pressed in the field and released outside it, the suggestions list SHALL stay open and the field SHALL keep its focus class, in every mode. The next click outside SHALL close the list (#1413).

#### Scenario: Selecting text past the edge of the field
- **WHEN** `dropdown.enabled` is `0`, the mouse is pressed in the input, or on the value in select mode, and released on an empty part of the page
- **THEN** the list is open, and the field has the focus and the class `tagify--focus`

#### Scenario: A click outside after an edit that changed nothing
- **WHEN** with `a11y.focusableTags` and `dropdown.enabled: 0`, a tag is double-clicked and an empty part of the page is clicked
- **THEN** the list closes, and the tag has the focus
