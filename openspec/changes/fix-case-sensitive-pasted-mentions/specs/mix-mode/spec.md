## ADDED Requirements

### Requirement: A pasted mention respects the case of the whitelist text
In mix mode with `pasteAsTags` and `dropdown.caseSensitive` enabled, a pasted mention SHALL match only whitelist text of the same case.

#### Scenario: Two entries differ only in case
- **WHEN** the whitelist is `[{ value: 'aa', id: 1 }, { value: 'AA', id: 2 }]` and the user pastes `@AA `
- **THEN** the tag has value `AA` and id `2`

#### Scenario: The only entry differs in case
- **WHEN** the whitelist contains only `aa` and the user pastes `@AA `
- **THEN** the text `@AA` remains in the field and no tag is added
