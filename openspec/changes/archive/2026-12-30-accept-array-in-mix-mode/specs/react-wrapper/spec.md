## MODIFIED Requirements

### Requirement: Equal tags are not loaded again
When the `value` prop becomes an array that holds the current tags in their order, the tag elements SHALL stay, and in mix mode the text around them too. An object is equal when it has the same properties in the same order; a string or a number is equal to a tag that has that `value` and no other data. With a whitelist of objects, an array of strings SHALL be loaded again, since its tags may get other data from it.

#### Scenario: a new array with the same strings
- **WHEN** `value` is `['a', 'b']` and the parent renders again with another array `['a', 'b']`
- **THEN** the tag elements are the same ones as before

#### Scenario: the whitelist arrives later
- **WHEN** `value` is `['a']`, and the parent renders again with another `['a']` and the whitelist `[{ value: 'a', id: 1 }]`
- **THEN** the tag has `id: 1`

#### Scenario: another property
- **WHEN** `value` changes from `[{ value: 'a', id: 1 }]` to `[{ value: 'a', id: 2 }]`
- **THEN** the tag has `id: 2`

#### Scenario: the same objects in mix mode
- **WHEN** a `<MixedTags>` with the whitelist `[{ value: 'a', id: 1 }]` holds the text `one` and the tag `a`, and `value` becomes `[{ value: 'a', id: 1 }]`
- **THEN** the text `one` stays
