## MODIFIED Requirements

### Requirement: Keys pressed in another field change nothing
While another form field, button or editable element has the focus, a key SHALL NOT open the list or change the value, in any mode. The same SHALL hold for a web component that is not around Tagify, when it has the focus itself or an element in its closed shadow root has it (#1774). The `<body>`, or a box such as a modal `<dialog>` around the field, which gets the focus when the focused element is gone, is no other field: ArrowDown there SHALL still open the list.

#### Scenario: A listener focuses the next field after an edit (#1649)
- **WHEN** a tag is edited and saved with Enter, a listener of `change` focuses the next field, and ArrowDown, ArrowDown and Enter are pressed there
- **THEN** no list opens and the tags do not change

#### Scenario: A value chosen in a modal dialog
- **WHEN** a value is chosen with a click in a select field inside a modal dialog, and ArrowDown is pressed
- **THEN** the list opens

#### Scenario: A field in a web component with a closed shadow root (#1774)
- **WHEN** the tag `a` of `a` and `b` is edited to `az` and saved with Enter, a listener of `change` focuses a field that holds `12` in the closed shadow root of a web component, and ArrowDown and Backspace are pressed there
- **THEN** the keys act on that field only, no list opens, and the tags are `az` and `b`

#### Scenario: A box in a web component around Tagify
- **WHEN** Tagify is inside a web component, a tag is edited and saved with Enter, a box in the closed shadow root of that component gets the focus, and ArrowDown is pressed
- **THEN** the list opens
