## ADDED Requirements

### Requirement: The tag of `addEmptyTag()` is saved once its text is confirmed
The tag of `addEmptyTag()`, also with a given `value`, SHALL NOT be in `tagify.value` or the original field until the user confirms its text and the text is allowed. A text confirmed unchanged SHALL be checked and saved as a typed one. Escape SHALL remove the tag (#1742).

#### Scenario: A refused text
- **WHEN** the field holds `a`, `addEmptyTag({ value: 'x' })` is called, and the text is replaced with `a` and confirmed with Enter
- **THEN** the edit stays open, and the field holds only `a`

#### Scenario: The given text is confirmed
- **WHEN** Enter is pressed without typing
- **THEN** the field holds `a` and `x`

#### Scenario: Escape
- **WHEN** Escape is pressed, also after a refusal
- **THEN** the tag is gone, and the field holds only `a`
