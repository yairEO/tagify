## ADDED Requirements

### Requirement: An interpolator that belongs to no tag stays text
In mix mode, a `]]` before the first tag, and a `[[` that starts no tag, also one with nothing after it, SHALL stay in the text as they are, when a value is loaded and when text is pasted with `pasteAsTags`.

#### Scenario: The end of a tag before the first tag (#1654)
- **WHEN** `see array[0]] here [[{"value":"aa"}]] y` is loaded
- **THEN** the only tag is `aa`, and the field holds the same text

#### Scenario: The start of a tag with nothing after it (#1647)
- **WHEN** `x [[[[{"value":"aa"}]] array[[` is loaded
- **THEN** the only tag is `aa`, and the field holds the same text

#### Scenario: Pasted
- **WHEN** `@aa array[[` is pasted with `pasteAsTags`, and `aa` is in the whitelist
- **THEN** the tag `aa` is followed by the text ` array[[`
