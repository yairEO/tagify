## MODIFIED Requirements

### Requirement: Escape during the edit of a tag keeps the tag
Escape during the edit of a tag SHALL bring the tag back as it was before the edit, also when its `value` is the number 0, is missing (#1708) or is an empty text (#1745). Only a tag that `addEmptyTag()` made, also with a given `value` (#1742), and whose first edit is still open, SHALL be removed.

#### Scenario: A tag whose value is 0, in mix mode
- **WHEN** a mix-mode field holds `[[{"value":0}]] w`, the tag is double-clicked, `Q` is typed, Escape is pressed, and `x` is typed at the end of the field
- **THEN** the field shows the tag `0` and holds `[[{"value":0}]] wx`

#### Scenario: A tag with a name and no value, or an empty one, in mix mode
- **WHEN** the same is done with `tagTextProp: 'name'` and the tag `{"name":"Ann"}` or `{"value":"","name":"Ann"}`
- **THEN** the tag shows `Ann`, and the field holds it with the data it had

#### Scenario: The empty tag of `addEmptyTag()`
- **WHEN** `addEmptyTag()` is called and Escape is pressed
- **THEN** the tag is gone

#### Scenario: A given value
- **WHEN** `addEmptyTag({ value: 'x' })` is called and Escape is pressed
- **THEN** the tag is gone, and `x` is not in the field
