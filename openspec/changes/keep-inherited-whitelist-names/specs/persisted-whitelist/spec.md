## ADDED Requirements

### Requirement: Preserve allowed values when restoring a whitelist

When combining a configured object whitelist with a saved whitelist, the library SHALL retain allowed values that coincide with inherited JavaScript property names. Repeated values SHALL keep the configured item and its position.

#### Scenario: Inherited names remain available

- **GIVEN** a saved object whitelist and a configured whitelist containing `constructor`, `toString`, `valueOf`, `hasOwnProperty` and `__proto__`
- **WHEN** a field is created with the same persistence identifier
- **THEN** those configured entries remain present once, appear as suggestions and are accepted with whitelist enforcement enabled
- **AND** additional saved entries follow the configured ones
