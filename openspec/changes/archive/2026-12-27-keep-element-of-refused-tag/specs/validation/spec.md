## ADDED Requirements

### Requirement: A refused tag that becomes valid stays the same element
With `keepInvalidTags`, a refused tag that becomes valid while it is not being edited SHALL keep its element, unless its template gives a valid tag another kind of element, and SHALL look as its template shows a valid tag. It SHALL keep the focus, and a click on its × that began before SHALL remove it.

#### Scenario: The duplicate has the focus (#1715)
- **WHEN** a field with `keepInvalidTags` and `a11y.focusableTags` holds `a` and a kept duplicate of it, the text of the first is deleted, and the duplicate is clicked
- **THEN** the first tag is removed, and the second is valid and has the focus

#### Scenario: A click on its × ends the edit that makes it valid (#1716)
- **WHEN** a field with `keepInvalidTags` holds `a` and a kept duplicate of it, the first is changed to `az`, and the × of the second is clicked
- **THEN** the only tag is `az`

#### Scenario: A custom template
- **WHEN** a custom template shows a refused tag with an attribute, an icon and a text that a valid one lacks, and the duplicate becomes valid
- **THEN** it has exactly the attributes and children that the template gives a valid tag

#### Scenario: It becomes valid while its removal waits
- **WHEN** the × of a kept duplicate is clicked, the first tag is edited while the `beforeRemoveTag` hook waits, and the hook then agrees
- **THEN** the duplicate leaves the page, `tagify.value` and the original field
