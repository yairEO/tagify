## ADDED Requirements

### Requirement: A kept refused tag is checked again when the user deletes another tag
In mix mode with `keepInvalidTags: true`, when a tag is deleted with the keyboard or a cut, or is replaced by what is typed, pasted or added over it, the kept refused tags SHALL be checked again. One that is allowed now SHALL be in `value` and in the original field as a tag, with all its data (#1842). The list of a tag that is being typed SHALL stay as it is.

#### Scenario: Backspace deletes the first of two equal tags
- **WHEN** a field holds the tag `ann` and a kept duplicate of it with the `id` 7, and Backspace is pressed right after the first
- **THEN** the duplicate is no longer marked as refused, and the field holds it as a tag with its `id`

#### Scenario: A paste over the first tag
- **WHEN** the first of the two tags is selected and text is pasted over it
- **THEN** the duplicate is allowed, and the field holds it as a tag with its `id`
