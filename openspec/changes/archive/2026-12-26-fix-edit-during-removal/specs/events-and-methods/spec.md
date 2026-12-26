## ADDED Requirements

### Requirement: An edit does not stop an agreed removal
A tag that `removeTags()` was asked to remove SHALL be removed once the `beforeRemoveTag` hook resolves, also when the user edited it before that, whatever its new text and however the edit ended. `remove` SHALL fire once, with the data that the last edit left. This SHALL hold for an edit that is still open when the hook resolves. A refused tag that Tagify takes back by itself SHALL stay when the user corrected it before the hook resolved, and SHALL go when the edit was cancelled. `removeTags()` called with the old element of a refused tag, after an edit made the tag valid, SHALL leave the tag.

#### Scenario: Confirmed without a change
- **WHEN** the field holds the tags `a` and `b`, the × of `a` is clicked, `a` is double-clicked, Enter is pressed, and the hook then resolves
- **THEN** `b` is the only tag on screen, in `tagify.value` and in the original field

#### Scenario: Confirmed with a new text
- **WHEN** the same happens, and `a` is changed to `ac`
- **THEN** `b` is the only tag, and `remove` fires once with the value `ac`

#### Scenario: Cancelled with Escape
- **WHEN** the same happens, and the edit ends with Escape
- **THEN** `b` is the only tag, and `remove` fires once with the value `a`

#### Scenario: The edit is still open
- **WHEN** the hook resolves while `a` is being edited, and Enter is pressed right after
- **THEN** `b` is the only tag, and `remove` fires once

#### Scenario: A kept refused tag that is corrected
- **WHEN** `keepInvalidTags` is `true`, the × of a refused tag is clicked, the tag is edited to a valid text, and the hook then resolves
- **THEN** the tag is neither on screen nor in `tagify.value`

#### Scenario: A refused tag that Tagify takes back
- **WHEN** a value of the `blacklist` is added, Tagify asks the hook a second later, the tag is edited to a valid text, and the hook then resolves
- **THEN** the corrected tag stays, and no `remove` fires

#### Scenario: A refused tag whose edit is cancelled
- **WHEN** the same happens, and the edit ends with Escape
- **THEN** the refused tag is no longer on screen

#### Scenario: A tag replaced by the app
- **WHEN** the × of `a` is clicked, `tagify.replaceTag()` replaces `a`, and the hook then resolves
- **THEN** the tag that took its place is removed
