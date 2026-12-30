## ADDED Requirements

### Requirement: A refused tag is saved as plain text
In mix mode, a tag that is shown as refused SHALL be written to the original field as plain text, its `prefix` followed by its text, and not as a tag (#1682). Once it becomes allowed it SHALL be written as a tag, with its data. While the refused edit of an allowed tag is still open, the field SHALL hold that tag as it was before the edit. An allowed tag SHALL be written as a tag, also when its own `class` is that of a refused one.

#### Scenario: A reload
- **WHEN** a field with `blacklist: ['bad']` and `keepInvalidTags: true` holds `Ask `, `@bad` is typed and chosen, and the value of the field is loaded again
- **THEN** the field holds `Ask @bad`, that text is shown, and there is no tag

#### Scenario: A kept duplicate whose first tag is removed
- **WHEN** a field with `keepInvalidTags: true` holds the tag `a` and a kept duplicate of it, and the first is removed
- **THEN** the field holds the duplicate as a tag, with all its data

#### Scenario: A refusal by the app
- **WHEN** the app refuses the tag `ann`, whose `prefix` is `@`, by `__isValid` set to a reason through `replaceTag()`
- **THEN** the field holds `@ann` as text
