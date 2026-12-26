## ADDED Requirements

### Requirement: The suggestions list of a locked field stays closed
`setReadonly(true)` and `setDisabled(true)` SHALL close an open suggestions list, whatever element of the field has the focus, and no key SHALL open it while the field is locked (#1645). A field that was locked SHALL NOT count as focused after it is unlocked, until it gets the focus again. A list with `dropdown.position: 'manual'` is the app's to close.

#### Scenario: ArrowDown on a tag of a locked field
- **WHEN** a field with `a11y.focusableTags`, the tags `a` and `b` and a whitelist is locked with `setDisabled(true)`, and ArrowDown twice and Enter are pressed on the focused tag `a`
- **THEN** no list opens, and the tags are `a` and `b`

#### Scenario: Locked while the list is open
- **WHEN** the list of such a field is open, Shift+Tab moves the focus to the × of `b`, the field is locked with `setReadonly(true)` or `setDisabled(true)`, and Enter is pressed
- **THEN** the list is closed, and the tags are `a` and `b`

#### Scenario: Unlocked again
- **WHEN** that field is unlocked, and ArrowDown is pressed while nothing in it has the focus
- **THEN** no list opens
