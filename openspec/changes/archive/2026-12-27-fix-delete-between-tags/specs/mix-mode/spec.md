## ADDED Requirements

### Requirement: Deleting next to a tag
In mix mode, a deletion SHALL change only what the user deleted. When it leaves nothing before a tag, it SHALL add no line break (#1751). When it takes the last text after the last tag, that tag SHALL stay in `tagify.value` and in the field (#1752). With nothing but a zero-width space between the caret and the tag after it, Delete SHALL remove that tag and fire one `remove` event; not with `backspace: false`, nor a readonly tag.

#### Scenario: Delete between two tags
- **WHEN** the field holds `[[a]][[b]] z`, the caret is right after `a`, and Delete is pressed
- **THEN** the field holds `a` and ` z` without a line break, and one `remove` event fires, for `b`

#### Scenario: The last text between two tags
- **WHEN** the field holds `[[a]]w[[b]]`, and Delete or Backspace deletes `w`
- **THEN** the field holds `a` and `b` without a line break, and no `remove` event fires

#### Scenario: The last text after the last tag
- **WHEN** the field holds `x [[a]]z`, the caret is right after `a`, and Delete is pressed
- **THEN** the field holds `x ` and `a`, and `tagify.value` holds `a`
