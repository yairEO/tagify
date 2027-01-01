## ADDED Requirements

### Requirement: Zero-width spaces alone are no change
In mix mode, `change` SHALL NOT fire when the saved text differs only by zero-width spaces from what it was at the load or at the last `change`, unless undo brought tags back. This SHALL NOT change what is saved: the zero-width spaces stay in the original field.

#### Scenario: A letter typed and deleted
- **WHEN** a field where a tag comes first, starts a line or follows another tag gets a letter that is deleted again, and loses the focus
- **THEN** no `change` fires

#### Scenario: Text before a tag typed again
- **WHEN** the field holds `h ` and a tag, `h ` is deleted and typed again, and the field loses the focus
- **THEN** no `change` fires

#### Scenario: Another text
- **WHEN** a letter is typed in such a field and stays, and the field loses the focus
- **THEN** `change` fires once, with the saved text
