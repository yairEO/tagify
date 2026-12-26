## ADDED Requirements

### Requirement: Keys pressed in another field change nothing
While another form field, button or editable element has the focus, a key SHALL NOT open the list or change the value, in any mode. The `<body>`, or a box such as a modal `<dialog>` around the field, which gets the focus when the focused element is gone, is no other field: ArrowDown there SHALL still open the list.

#### Scenario: A listener focuses the next field after an edit (#1649)
- **WHEN** a tag is edited and saved with Enter, a listener of `change` focuses the next field, and ArrowDown, ArrowDown and Enter are pressed there
- **THEN** no list opens and the tags do not change

#### Scenario: A value chosen in a modal dialog
- **WHEN** a value is chosen with a click in a select field inside a modal dialog, and ArrowDown is pressed
- **THEN** the list opens
