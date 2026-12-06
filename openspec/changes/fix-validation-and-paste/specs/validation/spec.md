# Spec Delta

## Purpose

Defines how a `pattern` validates a new value in normal and select mode, and what happens to a refused value when `createInvalidTags` is `false`.

## ADDED Requirements

### Requirement: A `pattern` given as a string validates like the attribute
Outside mix mode, a `pattern` setting given as a string SHALL validate every new value as the same text in the field's `pattern` attribute does: compiled once with `new RegExp(string)`, without flags or anchors, it refuses a value that does not match with the reason "pattern mismatch" (`texts.pattern`), exactly as a RegExp setting does. In mix mode the string keeps its own meaning: what starts a tag.

#### Scenario: A string setting refuses a value that does not match
- **WHEN** the setting is `pattern: '^a'` and `addTags(['apple', 'banana'])` is called
- **THEN** the only tag is `apple`

#### Scenario: A refused value, in each way it can arrive
- **WHEN** the field has the tag `a`, the setting is `pattern: '^[a-z]+$'`, and `B1` is typed and Enter is pressed, or `B1` is pasted, or `B1` is given to `addTags()`
- **THEN** no tag is added, `invalid` fires once with the value `B1` and the reason "pattern mismatch", and Tagify's input is empty

#### Scenario: A refused value in the initial value
- **WHEN** the field's value is `a,B1` and the setting is `pattern: '^[a-z]+$'`
- **THEN** the only tag is `a`

### Requirement: The `pattern` attribute wins, and a pattern that is not valid is ignored
The field's `pattern` attribute SHALL win over a `pattern` setting, also a string. A string that is not a valid regular expression SHALL be ignored, as an invalid attribute is, without an error.

#### Scenario: The attribute wins over a string setting
- **WHEN** the field has the attribute `pattern="^a"`, the setting is `pattern: '^b'`, and `addTags(['apple', 'banana'])` is called
- **THEN** the only tag is `apple`

#### Scenario: A string that is not a regular expression
- **WHEN** the setting is `pattern: '['` and `addTags('x')` is called
- **THEN** no error is thrown and `x` becomes a tag

### Requirement: With `createInvalidTags: false` a refused value stays in the input
When `createInvalidTags` is `false`, a value that fails validation SHALL create no tag element at any moment, and its text SHALL stay in Tagify's input when it was typed and confirmed (Enter, or the focus leaving the field) or pasted, so that the user can correct it. The values that pass become tags. Several refused values stay in the input joined with the `delimiters` setting as it was written.

#### Scenario: A typed duplicate confirmed with Enter
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and `a` is typed and Enter is pressed
- **THEN** Tagify's input holds `a`, and the only tag is `a`

#### Scenario: A typed duplicate when the focus leaves the field
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, `a` is typed, and a button outside the field is clicked
- **THEN** Tagify's input holds `a`, and the only tag is `a`

#### Scenario: A value that does not match `pattern`, then a corrected one (#1074)
- **WHEN** `createInvalidTags` is `false`, `pattern` is `/^\d+$/`, and `abc` is typed and Enter is pressed
- **THEN** no tag element is added at any moment and Tagify's input holds `abc`
- **WHEN** the text is then replaced with `123` and Enter is pressed
- **THEN** `123` becomes the only tag

#### Scenario: A paste with refused and accepted values
- **WHEN** the field has the tags `tag1` and `tag2`, `createInvalidTags` is `false`, `blacklist` is `['bad']`, and `tag1, bad, ok` is pasted
- **THEN** the tags are `tag1`, `tag2` and `ok`, and Tagify's input holds `tag1,bad`
