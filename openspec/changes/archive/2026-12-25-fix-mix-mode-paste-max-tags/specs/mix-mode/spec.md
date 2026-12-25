## ADDED Requirements

### Requirement: Pasted mentions respect maxTags
In mix mode with `pasteAsTags`, a pasted mention SHALL become a tag only while the field holds fewer than `maxTags` tags. Selected tags that the paste replaces SHALL not count. A mention beyond the limit SHALL stay in the field as it was pasted, and SHALL fire `invalid` with its `data` and the `message` "number of tags exceeded", unless `skipInvalid` is on.

#### Scenario: A mention pasted into a full field (#1619)
- **WHEN** `maxTags` is `1`, the field holds the tag `aa`, and `hi @bb ` is pasted at its end
- **THEN** the only tag is `aa`, the text `hi @bb ` follows it, and `invalid` has fired once, for `bb`

#### Scenario: More mentions than the limit in one paste (#1619)
- **WHEN** `maxTags` is `1` and `@aa @BB @cc ` is pasted into an empty field
- **THEN** the only tag is `aa`, the text ` @BB @cc ` follows it, and `invalid` has fired for `bb` and for `cc`

#### Scenario: A mention replaces the selected tag
- **WHEN** `maxTags` is `1`, the field holds only the tag `aa`, everything is selected, and `@bb ` is pasted
- **THEN** the only tag is `bb`, and no `invalid` has fired

#### Scenario: A part of a tag is selected
- **WHEN** `maxTags` is `1`, the selection starts in the text before the tag `aa` and ends inside it, and `@bb ` is pasted
- **THEN** the only tag is `aa`, `@bb` stays text, and `invalid` has fired for `bb`

#### Scenario: A tag in its source form
- **WHEN** `maxTags` is `1`, the field holds the tag `aa`, and `[[bb]] ` is pasted at its end
- **THEN** the only tag is `aa`, and the text `[[bb]] ` follows it

#### Scenario: With skipInvalid
- **WHEN** `skipInvalid` is on, `maxTags` is `1`, the field holds the tag `aa`, and `@bb ` is pasted at its end
- **THEN** the only tag is `aa`, the text `@bb ` follows it, and no `invalid` has fired
