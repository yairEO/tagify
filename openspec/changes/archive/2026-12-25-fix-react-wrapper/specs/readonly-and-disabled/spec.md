## ADDED Requirements

### Requirement: `tagify.userInput` does not unlock a locked field
`tagify.userInput = …` on a read-only or disabled field SHALL leave it locked, and SHALL apply once the last lock is lifted.

#### Scenario: switched on while locked
- **WHEN** a field with `userInput: false` is locked with `setReadonly(true)`, and `tagify.userInput = true` is set
- **THEN** nothing in it is editable, and the user can type after `setReadonly(false)`

#### Scenario: switched off while locked
- **WHEN** a field is locked with `setReadonly(true)`, and `tagify.userInput = false` is set
- **THEN** the user cannot type after `setReadonly(false)` either
