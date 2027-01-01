## MODIFIED Requirements

### Requirement: An array is the initial value of a field in mix mode
In mix mode, an array in `value` or `defaultValue` SHALL give the tags of its items on the first render, with no text between them and without an `add` or `change` event. A form reset SHALL bring them back, whether or not the component rendered since the user changed the field. When React runs the effects again, the field SHALL keep what the user changed. An empty array SHALL be as an empty string.

#### Scenario: strings
- **WHEN** `<MixedTags value={['a']}>` is mounted with the whitelist `[{ value: 'a', id: 1 }]`
- **THEN** the only content is the tag `a`, with `id: 1`

#### Scenario: an empty array
- **WHEN** `<MixedTags value={[]}>` is mounted
- **THEN** the field is empty

#### Scenario: a form reset
- **WHEN** `<MixedTags defaultValue={['a']}>` is in a form, the user changes the content, and the form is reset
- **THEN** the only content is the tag `a`
