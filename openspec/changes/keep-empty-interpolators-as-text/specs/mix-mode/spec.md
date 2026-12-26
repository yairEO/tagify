## MODIFIED Requirements

### Requirement: What is no tag data between the interpolators is the text of a tag
In mix mode, what stands between the interpolators SHALL be the data of a tag only when it is a JSON object. Anything else, other JSON (`null`, a boolean, a number, a string or an array) included, SHALL be the text of the tag, whole, also when it holds a delimiter, when it is loaded and when it is pasted with `pasteAsTags`. When nothing or only white space stands there, it SHALL make no tag, and SHALL stay in the text with its interpolators.

#### Scenario: Loaded (#1657)
- **WHEN** `a [[null]] [[true]] [["homer"]] [[1]] b` is loaded
- **THEN** nothing throws, and the tags are `null`, `true`, `"homer"` (with its quotes) and `1`

#### Scenario: The text is in the whitelist
- **WHEN** the whitelist is `[{ value: 'null', id: 7 }]` and `[[null]]` is loaded
- **THEN** the tag has that `id`

#### Scenario: Pasted
- **WHEN** `x [[null]] y` is pasted with `pasteAsTags`
- **THEN** the only tag is `null`

#### Scenario: Text that holds a delimiter
- **WHEN** the settings are `delimiters: ','` and `mixTagsInterpolator: ['{{', '}}']`, and `{{[1,2]}} {{a, b}} c` is loaded
- **THEN** the tags are `[1,2]` and `a, b`

#### Scenario: Nothing between the interpolators
- **WHEN** `array[[]] [[{"value":"aa"}]] [[ ]] y` is loaded
- **THEN** the only tag is `aa`, and the field holds the same text
