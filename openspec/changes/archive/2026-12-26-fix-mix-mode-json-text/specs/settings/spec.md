## ADDED Requirements

### Requirement: `delimiters: null` splits nothing
With `delimiters: null`, which is the default in mix mode, or an empty string, a text SHALL become one tag, whole, also when it holds the word "null".

#### Scenario: The word "null" in a value
- **WHEN** the setting is `delimiters: null` and `addTags('a,null b')` is called
- **THEN** the only tag it adds is `a,null b`

#### Scenario: The word "null" is typed
- **WHEN** the setting is `delimiters: null`, and `nullish x` is typed and confirmed with Enter
- **THEN** the only tag it adds is `nullish x`
