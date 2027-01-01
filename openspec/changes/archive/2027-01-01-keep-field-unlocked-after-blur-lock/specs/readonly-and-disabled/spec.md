# readonly-and-disabled Specification Delta

## ADDED Requirements

### Requirement: A lock set by a `blur` listener keeps the settings
When `setReadonly(true)` or `setDisabled(true)` takes the focus out of the field, and a `blur` listener calls the same method, unlocking the field SHALL give back what it had before both calls (#1661).

#### Scenario: Locked by the app and by its blur listener
- **WHEN** the input of a field that holds `a` has the focus, a `blur` listener calls `setReadonly(true)`, the app calls `setReadonly(true)` and then `setReadonly(false)`, and `b` and Enter are pressed in the field
- **THEN** the field holds `a` and `b`
