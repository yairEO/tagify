## MODIFIED Requirements

### Requirement: A value that is not editable cannot be typed over
In select mode, the text of a selected value whose data has `editable: false` or `readonly: true` SHALL NOT change by typing, whether it is reached with a click or with Tab, also after a read-only field is unlocked (#1711, #1722). It SHALL still take the focus, and the list SHALL replace the value.

#### Scenario: Keys pressed in the text
- **WHEN** `{ value: 'Ann', editable: false }` is selected, its text is reached with a click or with Tab, Escape closes the list, Backspace, `x` and Enter are pressed, and the field is left
- **THEN** the text reads `Ann`, the original field still holds `{ value: 'Ann', editable: false }`, and no `add`, `change` or `remove` fires

#### Scenario: Keys that scroll the page
- **WHEN** the text of `{ value: 'Ann', editable: false }` has the focus, the list is closed, and Space, Backspace, Home, End, ArrowUp and ArrowDown are pressed
- **THEN** the browser's own action of each is prevented, and ArrowDown opens the list

#### Scenario: Another item chosen with the keyboard
- **WHEN** `{ value: 'Ann', editable: false }` is selected, Tab reaches its text, and `Bob` is chosen from the list with an arrow key and Enter
- **THEN** the value is `Bob`

#### Scenario: The value is read-only
- **WHEN** `{ value: 'Ann', readonly: true }` is selected, and the keys of the scenarios above are pressed
- **THEN** each has the same result as with `editable: false`
