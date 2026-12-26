## ADDED Requirements

### Requirement: A saved tag is loaded with its data
In mix mode, a tag that Tagify wrote in the field SHALL be loaded with the same data, also when its JSON holds the interpolators, or when one character of an interpolator stands right before or after it. The same SHALL hold for its source form pasted with `pasteAsTags`, when its data holds no whitelisted mention. After 100 broken tags (`[[{` that starts no saved tag), the rest of a text MAY be split at every interpolator.

#### Scenario: Nested arrays (#1646)
- **WHEN** `x [[{"value":"bb","area":[[0,0],[5,5]]}]] y` is loaded
- **THEN** the only tag is `bb`, with that `area`, and the field holds the same text

#### Scenario: A tag between brackets
- **WHEN** `x [[[{"value":"aa"}]]] y` is loaded
- **THEN** the only tag is `aa`, between `x [` and `] y`

#### Scenario: Braces as interpolators
- **WHEN** `mixTagsInterpolator` is `['{{', '}}']` and `{{{"value":"aa"}}} x` is loaded
- **THEN** the only tag is `aa`, and the field holds the same text

#### Scenario: An unfinished tag before a tag
- **WHEN** `[[{"value":"aa"} x [[{"value":"bb"}]] y` is loaded
- **THEN** the only tag is `bb`, and the text before it is kept

#### Scenario: Pasted
- **WHEN** `x [[{"value":"bb","area":[[0,0],[5,5]]}]] y` is pasted with `pasteAsTags`
- **THEN** the only tag is `bb`, with that `area`
