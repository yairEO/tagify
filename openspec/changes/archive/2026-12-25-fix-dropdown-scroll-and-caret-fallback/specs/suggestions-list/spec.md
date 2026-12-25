## ADDED Requirements

### Requirement: "dropdown:scroll" gives the scrolled percentage of the list
`dropdown:scroll` SHALL give, as `e.detail.percentage`, a whole number from 0 at the start of the list to 100 at its end, whatever the borders of the list and the zoom or scale of the screen. It SHALL be 0 when the list has nothing to scroll (#1565).

#### Scenario: The end of a list with thick borders
- **WHEN** the list has borders of 10px and is scrolled to its end
- **THEN** the percentage is 100

#### Scenario: The end of a list on a scaled screen
- **WHEN** the screen has a scale of 1.25, and the end of the list is at a `scrollTop` that differs from what the rounded heights give
- **THEN** the percentage is 100

#### Scenario: A scrolled list is filtered to one item
- **WHEN** the list is scrolled to its end and the typed text then leaves one suggestion
- **THEN** the last percentage is 0

### Requirement: A list placed next to the caret is placed at the field when the caret is elsewhere
With `dropdown.position: 'text'`, the list SHALL be placed next to the caret wherever in the field the caret is, and as with `position: 'all'` when the page has no selection or its selection is outside the field (#1565).

#### Scenario: The list is shown by code while the caret is in another field
- **WHEN** `dropdown.position` is `'text'`, the caret was never in Tagify's field, another field has the focus, and `dropdown.show()` is called
- **THEN** the list is shown below Tagify's field and has its width

#### Scenario: The caret is at the start of the typed text
- **WHEN** `dropdown.position` is `'text'`, the list is open, and the caret is moved before the first typed character
- **THEN** the list is placed at the start of the text

#### Scenario: The list is shown by code while nothing is selected
- **WHEN** `dropdown.position` is `'text'`, the page has no selection, and `dropdown.show()` is called
- **THEN** the list is shown below the field and has its width
