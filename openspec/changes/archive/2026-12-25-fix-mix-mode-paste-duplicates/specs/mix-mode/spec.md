## ADDED Requirements

### Requirement: Pasted mentions are compared with the tags that stay
Whether two values are the same SHALL follow `dropdown.caseSensitive`, also when a mix-mode value is loaded. In mix mode with `pasteAsTags` and duplicates not allowed, a pasted mention SHALL become a tag only when no tag of the field, and no tag before it in the same paste, has its value. Selected tags that the paste replaces SHALL not count. A refused mention SHALL stay in the field as it was pasted.

#### Scenario: A mention repeated in one paste (#1629)
- **WHEN** `@aa @AA ` is pasted into an empty field
- **THEN** the only tag is `aa`, the text ` @AA ` follows it, and no `invalid` has fired

#### Scenario: A mention pasted over the same selected tag (#1630)
- **WHEN** the field holds `x [[aa]] y`, everything is selected, and `x @aa y` is pasted
- **THEN** the only tag is `aa`, between `x ` and ` y`

#### Scenario: A source form takes the last room
- **WHEN** `maxTags` is `2`, the field holds the tag `aa`, and `[[bb]] @cc ` is pasted at its end
- **THEN** the tags are `aa` and `bb`, the text ` @cc ` follows them, and `invalid` has fired for `cc`

#### Scenario: Values that differ only in case
- **WHEN** `dropdown.caseSensitive` is `true` and `[[{"value":"a"}]] and [[{"value":"A"}]]` is loaded
- **THEN** the tags are `a` and `A`

### Requirement: The text after a mix-mode tag is kept
In mix mode, the text after a tag SHALL be kept whole when a value is loaded and when text is pasted with `pasteAsTags`, also when it holds the end of a source form (`]]`).

#### Scenario: Pasted
- **WHEN** `@aa b]] c` is pasted into an empty field
- **THEN** the tag `aa` is followed by the text ` b]] c`

#### Scenario: Loaded
- **WHEN** `parseMixTags()` gets `[[{"value":"b"}]] three]] four`
- **THEN** the field holds the same text
