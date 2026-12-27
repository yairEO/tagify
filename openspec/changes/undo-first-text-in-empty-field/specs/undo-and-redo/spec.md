## ADDED Requirements

### Requirement: Undo takes back the first text of an empty mix field
In mix mode, undo SHALL take back the first text typed in a field that was empty when Tagify was created, and redo SHALL give it back in the same place, without a line break before it (#1739).

#### Scenario: The first text
- **WHEN** `Z` is typed in an empty mix field, then undo and redo
- **THEN** the field is empty after the undo, and holds `Z` on its first line after the redo

#### Scenario: Delete in an empty field
- **WHEN** Delete is pressed in an empty mix field with a placeholder
- **THEN** nothing is added to the field, and the placeholder stays
