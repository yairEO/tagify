## ADDED Requirements

### Requirement: With `createInvalidTags: false` a refused value fires "invalid"
In normal mode, when `createInvalidTags` is `false` and `skipInvalid` is not set, a refused value SHALL fire `invalid` once, whichever way it arrived, with `e.detail` holding `data` (the value as Tagify checked it), `message` (the reason) and `tagify`, and no `tag` and no `index`. No tag element SHALL be created for it.

#### Scenario: a duplicate confirmed with Enter
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and `a` is typed and Enter is pressed
- **THEN** `invalid` fires once with the value `a` and the reason "already exists", its `e.detail` has the keys `data`, `message` and `tagify` only, and no tag element is added

#### Scenario: a value that does not match `pattern`
- **WHEN** `createInvalidTags` is `false`, `pattern` is `^\d+$`, and `abc` is typed and Enter is pressed
- **THEN** `invalid` fires once with the value `abc` and the reason "pattern mismatch"

#### Scenario: a value over `maxTags`
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, `maxTags` is `1`, and `b` is typed and Enter is pressed
- **THEN** `invalid` fires once with the value `b` and the reason "number of tags exceeded"

#### Scenario: a value the user did not give
- **WHEN** the field has the tag `a`, `createInvalidTags` is `false`, and `b,b` is written to the original field from outside, or code calls `addTags('a', true)`
- **THEN** `invalid` fires once for the refused `b`, or `a`, with the reason "already exists", and the text is dropped
