# Spec Delta

## ADDED Requirements

### Requirement: `addTags()` with nothing to add adds nothing
When what is passed to `addTags()` holds no value (only white space, `null`, or objects whose value is white space), `addTags()` SHALL return an empty list, add no tag, fire neither `add` nor `invalid`, and not throw, in mix mode as in normal mode.

#### Scenario: White space in mix mode (#1562)
- **WHEN** `addTags(' ')`, `addTags([' '])` or `addTags([{ value: ' ' }])` is called in mix mode
- **THEN** it returns an empty list, and nothing is thrown

#### Scenario: `null` in a list (#1562)
- **WHEN** `addTags([null])` is called in normal mode or in mix mode
- **THEN** it returns an empty list, and nothing is thrown
