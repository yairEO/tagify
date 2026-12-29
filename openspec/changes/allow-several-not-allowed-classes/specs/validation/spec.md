## ADDED Requirements

### Requirement: A refused tag may be marked with several classes
`classNames.tagNotAllowed` SHALL accept several classes separated by spaces, also names that are no valid CSS selector. A refused tag SHALL have all of them, and SHALL behave as with one class: it is not saved, it can become allowed, and then it loses them. A tag that has only some of these classes SHALL count as allowed, and SHALL keep them after an edit.

#### Scenario: The duplicated tag is removed (#1803)
- **WHEN** with `keepInvalidTags: true` and `tagNotAllowed: 'rounded bg-red/50 bold'`, `{ value: 'a', class: 'rounded' }` is added twice, and the × of the first tag is clicked, in normal or mix mode
- **THEN** the second tag is allowed and saved, has the class `rounded`, and has neither `bg-red/50` nor `bold`

#### Scenario: The duplicated tag is edited
- **WHEN** in the same field the first tag is edited to `ab`
- **THEN** both tags are allowed and saved, and both have the class `rounded`

#### Scenario: A refused tag is corrected while its removal waits
- **WHEN** with two classes, the `beforeRemoveTag` hook has not yet answered for a refused tag that is being taken away, and its value is replaced by an allowed one
- **THEN** the tag stays once the hook agrees
